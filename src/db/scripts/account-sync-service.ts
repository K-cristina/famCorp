/**
 * 账户余额同步服务
 * 
 * 用途: 确保 Account.currentBalance 与其关联的 Asset 总值保持一致
 * 原则: 以 Asset 为唯一事实来源，Account 仅作为容器
 * 
 * 使用场景:
 * 1. 用户手动触发"同步账户余额"操作
 * 2. 批量数据迁移后的一致性修复
 * 3. 定期数据健康检查
 */

import { accountRepository } from "@/db/repositories/account-repository";
import { assetRepository } from "@/db/repositories/asset-repository";
import type { Account, Asset } from "@/types/entities";

export interface SyncReport {
  totalAccounts: number;
  syncedAccounts: number;
  skippedAccounts: number; // 无关联资产的账户
  discrepancies: Array<{
    accountId: string;
    accountName: string;
    currentBalance: number;
    calculatedBalance: number;
    difference: number;
  }>;
}

/**
 * 同步所有账户余额到其关联资产总值
 * 
 * @param familyId 家庭ID
 * @returns 同步报告
 */
export async function syncAccountBalances(familyId: string): Promise<SyncReport> {
  console.log("[AccountSync] 开始同步账户余额...");
  
  const accounts = await accountRepository.listByFamily(familyId);
  const assets = await assetRepository.listByFamily(familyId);
  
  const report: SyncReport = {
    totalAccounts: accounts.length,
    syncedAccounts: 0,
    skippedAccounts: 0,
    discrepancies: [],
  };
  
  for (const account of accounts) {
    // 查找关联到此账户的所有资产
    const linkedAssets = assets.filter(asset => asset.accountId === account.id);
    
    if (linkedAssets.length === 0) {
      // 无关联资产，跳过
      report.skippedAccounts++;
      console.log(`[AccountSync] 跳过 "${account.name}" - 无关联资产`);
      continue;
    }
    
    // 计算关联资产总值
    const calculatedBalance = linkedAssets.reduce((sum, asset) => sum + asset.currentValue, 0);
    
    // 检查是否需要同步
    const difference = Math.abs(account.currentBalance - calculatedBalance);
    const threshold = 0.01; // 允许0.01元的浮点误差
    
    if (difference > threshold) {
      // 记录差异
      report.discrepancies.push({
        accountId: account.id,
        accountName: account.name,
        currentBalance: account.currentBalance,
        calculatedBalance,
        difference: calculatedBalance - account.currentBalance,
      });
      
      // 执行同步
      await accountRepository.update(account.id, {
        currentBalance: calculatedBalance,
      });
      
      report.syncedAccounts++;
      console.log(
        `[AccountSync] ✅ 同步 "${account.name}": ` +
        `${account.currentBalance.toLocaleString()} → ${calculatedBalance.toLocaleString()} ` +
        `(差异: ${(calculatedBalance - account.currentBalance).toLocaleString()})`
      );
    } else {
      console.log(`[AccountSync] ✓ "${account.name}" 已一致 (${calculatedBalance.toLocaleString()})`);
    }
  }
  
  console.log("[AccountSync] 同步完成:", {
    总账户数: report.totalAccounts,
    已同步: report.syncedAccounts,
    已跳过: report.skippedAccounts,
    发现差异: report.discrepancies.length,
  });
  
  return report;
}

/**
 * 验证账户与资产的一致性（只读，不修改数据）
 * 
 * @param familyId 家庭ID
 * @returns 一致性报告
 */
export async function validateConsistency(familyId: string): Promise<{
  isConsistent: boolean;
  totalAccounts: number;
  consistentAccounts: number;
  inconsistentAccounts: Array<{
    accountId: string;
    accountName: string;
    currentBalance: number;
    assetTotal: number;
    difference: number;
  }>;
}> {
  console.log("[AccountSync] 开始验证一致性...");
  
  const accounts = await accountRepository.listByFamily(familyId);
  const assets = await assetRepository.listByFamily(familyId);
  
  const inconsistentAccounts: Array<{
    accountId: string;
    accountName: string;
    currentBalance: number;
    assetTotal: number;
    difference: number;
  }> = [];
  
  let consistentCount = 0;
  
  for (const account of accounts) {
    const linkedAssets = assets.filter(asset => asset.accountId === account.id);
    
    if (linkedAssets.length === 0) {
      // 无关联资产，视为一致
      consistentCount++;
      continue;
    }
    
    const assetTotal = linkedAssets.reduce((sum, asset) => sum + asset.currentValue, 0);
    const difference = Math.abs(account.currentBalance - assetTotal);
    
    if (difference > 0.01) {
      inconsistentAccounts.push({
        accountId: account.id,
        accountName: account.name,
        currentBalance: account.currentBalance,
        assetTotal,
        difference: assetTotal - account.currentBalance,
      });
    } else {
      consistentCount++;
    }
  }
  
  const isConsistent = inconsistentAccounts.length === 0;
  
  console.log("[AccountSync] 验证结果:", {
    总账户数: accounts.length,
    一致账户数: consistentCount,
    不一致账户数: inconsistentAccounts.length,
    整体一致性: isConsistent ? "✅ 一致" : "❌ 不一致",
  });
  
  if (!isConsistent) {
    console.warn("[AccountSync] 发现不一致的账户:");
    inconsistentAccounts.forEach(acc => {
      console.warn(
        `  - "${acc.accountName}": ` +
        `账户余额=${acc.currentBalance.toLocaleString()}, ` +
        `资产总值=${acc.assetTotal.toLocaleString()}, ` +
        `差异=${acc.difference.toLocaleString()}`
      );
    });
  }
  
  return {
    isConsistent,
    totalAccounts: accounts.length,
    consistentAccounts: consistentCount,
    inconsistentAccounts,
  };
}

/**
 * 打印账户-资产映射摘要
 * 
 * @param familyId 家庭ID
 */
export async function printAccountAssetMapping(familyId: string): Promise<void> {
  console.log("\n========== 账户-资产映射摘要 ==========");
  
  const accounts = await accountRepository.listByFamily(familyId);
  const assets = await assetRepository.listByFamily(familyId);
  
  for (const account of accounts) {
    const linkedAssets = assets.filter(asset => asset.accountId === account.id);
    
    console.log(`\n📂 ${account.name} (${account.accountType})`);
    console.log(`   账户余额: ¥${account.currentBalance.toLocaleString()}`);
    
    if (linkedAssets.length === 0) {
      console.log("   ⚠️  无关联资产");
    } else {
      console.log(`   关联资产 (${linkedAssets.length}个):`);
      linkedAssets.forEach(asset => {
        console.log(`     - ${asset.name}: ¥${asset.currentValue.toLocaleString()} (${asset.assetType})`);
      });
      
      const assetTotal = linkedAssets.reduce((sum, asset) => sum + asset.currentValue, 0);
      const match = Math.abs(account.currentBalance - assetTotal) < 0.01;
      console.log(`   资产总值: ¥${assetTotal.toLocaleString()} ${match ? "✅" : "❌ 不匹配"}`);
    }
  }
  
  console.log("\n========================================\n");
}
