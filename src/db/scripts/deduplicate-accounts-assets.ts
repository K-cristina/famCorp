/**
 * 账户与资产重复数据清洗脚本
 * 
 * 用途: 清理测试数据中 Account 和 Asset 的重复记录
 * 执行时机: 在填充测试数据后手动调用
 * 
 * 原则:
 * - 以 Asset 为唯一事实来源
 * - 如果资产已关联账户且价值相等，保留资产，清空账户余额
 * - 或者：删除重复的资产记录，仅保留账户（取决于业务偏好）
 */

import { accountRepository } from "@/db/repositories/account-repository";
import { assetRepository } from "@/db/repositories/asset-repository";
import type { Account, Asset } from "@/types/entities";

export interface DeduplicationReport {
  totalAccounts: number;
  totalAssets: number;
  duplicatesFound: number;
  duplicatesRemoved: string[]; // 被删除的资产ID
  accountsUpdated: string[];   // 被更新余额的账户ID
}

/**
 * 执行去重清洗
 * 
 * @param familyId 家庭ID
 * @param strategy 去重策略
 *   - "keep_asset": 保留资产记录，清空账户余额（推荐）
 *   - "keep_account": 保留账户记录，删除重复资产
 * @returns 清洗报告
 */
export async function deduplicateAccountsAndAssets(
  familyId: string,
  strategy: "keep_asset" | "keep_account" = "keep_asset"
): Promise<DeduplicationReport> {
  console.log("[数据清洗] 开始检查账户与资产重复...");
  
  const [accounts, assets] = await Promise.all([
    accountRepository.listByFamily(familyId),
    assetRepository.listByFamily(familyId),
  ]);

  console.log(`[数据清洗] 当前数据: ${accounts.length} 个账户, ${assets.length} 个资产`);

  const report: DeduplicationReport = {
    totalAccounts: accounts.length,
    totalAssets: assets.length,
    duplicatesFound: 0,
    duplicatesRemoved: [],
    accountsUpdated: [],
  };

  // 构建账户映射
  const accountMap = new Map<string, Account>();
  accounts.forEach(acc => accountMap.set(acc.id, acc));

  // 查找重复
  const duplicates: Array<{ asset: Asset; account: Account }> = [];

  for (const asset of assets) {
    if (!asset.accountId) continue;
    
    const account = accountMap.get(asset.accountId);
    if (!account) continue;

    // 判断是否重复：资产价值与账户余额接近（允许0.01误差）
    const isDuplicate = Math.abs(asset.currentValue - account.currentBalance) < 0.01;
    
    // 额外条件：资产类型为现金或存款（这些最容易与账户重复）
    const isCashLikeAsset = ["cash", "deposit"].includes(asset.assetType);

    if (isDuplicate && isCashLikeAsset) {
      duplicates.push({ asset, account });
      console.log(
        `[数据清洗] 发现重复: Asset "${asset.name}" (¥${asset.currentValue.toLocaleString()}) ` +
        `matches Account "${account.name}" (¥${account.currentBalance.toLocaleString()})`
      );
    }
  }

  report.duplicatesFound = duplicates.length;

  if (duplicates.length === 0) {
    console.log("[数据清洗] 未发现重复记录");
    return report;
  }

  // 执行去重
  if (strategy === "keep_asset") {
    // 策略A: 保留资产，清空账户余额
    console.log(`[数据清洗] 采用策略: 保留资产，清空 ${duplicates.length} 个账户余额`);
    
    for (const { asset, account } of duplicates) {
      // 更新账户余额为0
      await accountRepository.update(account.id, { currentBalance: 0 });
      report.accountsUpdated.push(account.id);
      
      console.log(
        `[数据清洗] 清空账户 "${account.name}" 余额 (保留资产 "${asset.name}")`
      );
    }
  } else {
    // 策略B: 保留账户，删除重复资产
    console.log(`[数据清洗] 采用策略: 保留账户，删除 ${duplicates.length} 个重复资产`);
    
    for (const { asset, account } of duplicates) {
      // 删除资产记录
      await assetRepository.remove(asset.id);
      report.duplicatesRemoved.push(asset.id);
      
      console.log(
        `[数据清洗] 删除资产 "${asset.name}" (保留账户 "${account.name}")`
      );
    }
  }

  console.log(`[数据清洗] 完成！处理了 ${duplicates.length} 个重复记录`);
  return report;
}

/**
 * 验证数据一致性
 * 
 * 检查所有关联资产的账户余额是否等于其下资产总值
 */
export async function validateAccountAssetConsistency(familyId: string): Promise<void> {
  console.log("[数据验证] 检查账户与资产一致性...");
  
  const [accounts, assets] = await Promise.all([
    accountRepository.listByFamily(familyId),
    assetRepository.listByFamily(familyId),
  ]);

  // 按账户分组资产
  const assetsByAccountId = new Map<string, Asset[]>();
  const unlinkedAssets: Asset[] = [];

  assets.forEach(asset => {
    if (asset.accountId) {
      if (!assetsByAccountId.has(asset.accountId)) {
        assetsByAccountId.set(asset.accountId, []);
      }
      assetsByAccountId.get(asset.accountId)!.push(asset);
    } else {
      unlinkedAssets.push(asset);
    }
  });

  let hasInconsistency = false;

  // 检查每个账户
  for (const account of accounts) {
    const linkedAssets = assetsByAccountId.get(account.id) ?? [];
    const totalAssetValue = linkedAssets.reduce((sum, a) => sum + a.currentValue, 0);

    if (linkedAssets.length > 0) {
      const diff = Math.abs(account.currentBalance - totalAssetValue);
      
      if (diff > 0.01) {
        console.warn(
          `[数据验证] ⚠️ 不一致: Account "${account.name}" ` +
          `(balance: ¥${account.currentBalance.toLocaleString()}) ` +
          `vs Assets (total: ¥${totalAssetValue.toLocaleString()}, diff: ¥${diff.toFixed(2)})`
        );
        hasInconsistency = true;
      } else {
        console.log(
          `[数据验证] ✅ 一致: Account "${account.name}" = ¥${account.currentBalance.toLocaleString()}`
        );
      }
    } else {
      console.log(
        `[数据验证] ℹ️ 无关联资产: Account "${account.name}" (balance: ¥${account.currentBalance.toLocaleString()})`
      );
    }
  }

  // 显示未关联资产
  if (unlinkedAssets.length > 0) {
    console.log(`[数据验证] ℹ️ 未关联账户的资产: ${unlinkedAssets.length} 个`);
    unlinkedAssets.forEach(asset => {
      console.log(`   - ${asset.name}: ¥${asset.currentValue.toLocaleString()}`);
    });
  }

  if (!hasInconsistency) {
    console.log("[数据验证] ✅ 所有账户与资产数据一致");
  } else {
    console.warn("[数据验证] ⚠️ 发现数据不一致，建议运行 deduplicateAccountsAndAssets()");
  }
}

/**
 * 打印资产统计摘要
 */
export async function printAssetSummary(familyId: string): Promise<void> {
  console.log("\n========== 资产统计摘要 ==========");
  
  const [accounts, assets] = await Promise.all([
    accountRepository.listByFamily(familyId),
    assetRepository.listByFamily(familyId),
  ]);

  // 总资产
  const totalAssets = assets.reduce((sum, a) => sum + a.currentValue, 0);
  console.log(`总资产 (Σ Asset): ¥${totalAssets.toLocaleString()}`);

  // 按流动性分组
  const liquidAssets = assets.filter(a => a.liquidityLevel === "high");
  const mediumAssets = assets.filter(a => a.liquidityLevel === "medium");
  const illiquidAssets = assets.filter(a => a.liquidityLevel === "low");

  console.log(`\n按流动性分组:`);
  console.log(`  - 高流动性: ${liquidAssets.length} 个, ¥${liquidAssets.reduce((s, a) => s + a.currentValue, 0).toLocaleString()}`);
  console.log(`  - 中流动性: ${mediumAssets.length} 个, ¥${mediumAssets.reduce((s, a) => s + a.currentValue, 0).toLocaleString()}`);
  console.log(`  - 低流动性: ${illiquidAssets.length} 个, ¥${illiquidAssets.reduce((s, a) => s + a.currentValue, 0).toLocaleString()}`);

  // 按资产类型分组
  const byType = new Map<string, { count: number; total: number }>();
  assets.forEach(asset => {
    if (!byType.has(asset.assetType)) {
      byType.set(asset.assetType, { count: 0, total: 0 });
    }
    const stat = byType.get(asset.assetType)!;
    stat.count++;
    stat.total += asset.currentValue;
  });

  console.log(`\n按资产类型分组:`);
  byType.forEach((stat, type) => {
    console.log(`  - ${type}: ${stat.count} 个, ¥${stat.total.toLocaleString()}`);
  });

  // 账户统计
  console.log(`\n账户统计:`);
  console.log(`  - 总账户数: ${accounts.length}`);
  console.log(`  - 账户总余额: ¥${accounts.reduce((s, a) => s + a.currentBalance, 0).toLocaleString()} (仅供参考，不参与净资产计算)`);

  console.log("==================================\n");
}
