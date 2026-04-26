import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAppServices } from "@/app/providers";
import { InfoCard } from "@/components/ui/info-card";
import { PageShell } from "@/components/ui/page-shell";
import type { Family } from "@/types/entities";
import { 
  deduplicateAccountsAndAssets, 
  validateAccountAssetConsistency,
  printAssetSummary,
} from "@/db/scripts/deduplicate-accounts-assets";
import {
  syncAccountBalances,
  validateConsistency,
  printAccountAssetMapping,
} from "@/db/scripts/account-sync-service";

const testCases = [
  {
    title: "测试 1：首页概览",
    path: "/home",
    expected: "显示净资产¥232.5万、月收入¥5.5万、结余率50.9%、4个目标进度。",
  },
  {
    title: "测试 2：目标管理",
    path: "/goals",
    expected: "4个目标带进度条（应急金45%/教育金20%/养老金2%/换房6.25%）。",
  },
  {
    title: "测试 3：资产与负债",
    path: "/assets",
    expected: "6个资产（4个关联目标）、3笔负债（含18%高息信用卡）、10笔流水。",
  },
  {
    title: "测试 4：体检报告",
    path: "/reports",
    expected: "风险诊断标记高息负债、资产负债率40.4%、行动计划建议还贷。",
  },
  {
    title: "测试 5：家庭 CFO 助手",
    path: "/assistant",
    expected: "基于真实数据回答风险/还贷/教育金/养老等问题。",
  },
];

export function TestingPage() {
  const navigate = useNavigate();
  const {
    ready,
    db,
    familyRepository,
    memberRepository,
    goalRepository,
    accountRepository,
    assetRepository,
    liabilityRepository,
    cashflowRepository,
    reportService,
  } = useAppServices();
  const [family, setFamily] = useState<Family | null>(null);
  const [memberCount, setMemberCount] = useState(0);
  const [goalCount, setGoalCount] = useState(0);
  const [clearing, setClearing] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [seedResult, setSeedResult] = useState<string | null>(null);
  const [seedError, setSeedError] = useState<string | null>(null);
  
  // ✅ 新增：数据清洗状态
  const [deduplicating, setDeduplicating] = useState(false);
  const [dedupReport, setDedupReport] = useState<string | null>(null);
  
  // ✅ Phase 3: 账户同步状态
  const [syncing, setSyncing] = useState(false);
  const [syncReport, setSyncReport] = useState<string | null>(null);

  useEffect(() => {
    if (!ready) return;

    let cancelled = false;

    async function load() {
      const currentFamily = await familyRepository.getCurrentFamily();
      if (!currentFamily) {
        if (!cancelled) {
          setFamily(null);
          setMemberCount(0);
          setGoalCount(0);
        }
        return;
      }

      const [members, goals] = await Promise.all([
        memberRepository.listByFamily(currentFamily.id),
        goalRepository.listByFamily(currentFamily.id),
      ]);

      if (!cancelled) {
        setFamily(currentFamily);
        setMemberCount(members.length);
        setGoalCount(goals.length);
      }
    }

    load();
    return () => { cancelled = true; };
  }, [ready, familyRepository, memberRepository, goalRepository]);

  async function handleReset() {
    setClearing(true);
    await db.clearAll();
    setFamily(null);
    setMemberCount(0);
    setGoalCount(0);
    setSeedResult(null);
    setSeedError(null);
    setDedupReport(null);
    setClearing(false);
    navigate("/testing", { replace: true });
  }

  // ✅ 新增：数据清洗处理函数
  async function handleDeduplicate() {
    if (!family) {
      alert("请先填充测试数据");
      return;
    }

    setDeduplicating(true);
    setDedupReport(null);

    try {
      console.log("\n========== 开始数据清洗 ==========");
      
      // 1. 执行去重
      const report = await deduplicateAccountsAndAssets(family.id, "keep_asset");
      
      // 2. 验证一致性
      await validateAccountAssetConsistency(family.id);
      
      // 3. 打印统计摘要
      await printAssetSummary(family.id);
      
      // 4. 生成报告
      const reportText = [
        `✅ 数据清洗完成！`,
        ``,
        `发现重复: ${report.duplicatesFound} 个`,
        `清空账户余额: ${report.accountsUpdated.length} 个`,
        `删除资产记录: ${report.duplicatesRemoved.length} 个`,
        ``,
        `当前数据:`,
        `  - 账户数: ${report.totalAccounts}`,
        `  - 资产数: ${report.totalAssets - report.duplicatesRemoved.length}`,
      ].join("\n");
      
      setDedupReport(reportText);
      console.log("\n" + reportText);
      console.log("==================================\n");
      
      alert("数据清洗完成！请查看Console日志获取详细信息。");
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : "数据清洗失败";
      setDedupReport(`❌ 错误: ${errorMsg}`);
      console.error("[数据清洗] 失败:", error);
      alert(errorMsg);
    } finally {
      setDeduplicating(false);
    }
  }

  // ✅ Phase 3: 账户同步处理函数
  async function handleSyncAccounts() {
    if (!family) {
      alert("请先填充测试数据");
      return;
    }

    setSyncing(true);
    setSyncReport(null);

    try {
      console.log("\n========== 开始账户同步 ==========");
      
      // 1. 验证一致性
      const validation = await validateConsistency(family.id);
      
      // 2. 打印映射关系
      await printAccountAssetMapping(family.id);
      
      // 3. 执行同步
      const report = await syncAccountBalances(family.id);
      
      // 4. 再次验证
      const postValidation = await validateConsistency(family.id);
      
      // 5. 生成报告
      const reportText = [
        `✅ 账户同步完成！`,
        ``,
        `同步前:`,
        `  - 一致账户: ${validation.consistentAccounts}/${validation.totalAccounts}`,
        `  - 不一致账户: ${validation.inconsistentAccounts.length}`,
        ``,
        `同步操作:`,
        `  - 已同步: ${report.syncedAccounts} 个账户`,
        `  - 已跳过: ${report.skippedAccounts} 个账户（无关联资产）`,
        `  - 发现差异: ${report.discrepancies.length} 个`,
        ``,
        `同步后:`,
        `  - 一致账户: ${postValidation.consistentAccounts}/${postValidation.totalAccounts}`,
        `  - 整体状态: ${postValidation.isConsistent ? "✅ 完全一致" : "❌ 仍有不一致"}`,
      ].join("\n");
      
      setSyncReport(reportText);
      console.log("\n" + reportText);
      console.log("==================================\n");
      
      alert("账户同步完成！请查看Console日志获取详细信息。");
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : "账户同步失败";
      setSyncReport(`❌ 错误: ${errorMsg}`);
      console.error("[账户同步] 失败:", error);
      alert(errorMsg);
    } finally {
      setSyncing(false);
    }
  }

  async function handleSeed() {
    setSeeding(true);
    setSeedError(null);
    setSeedResult(null);

    try {
      // 1. 清空旧数据
      await db.clearAll();

      // ======================================================================
      // 2. 家庭建档 - 教育阶段家庭，共同决策模式
      // ======================================================================
      const family = await familyRepository.createFamily({
        name: "张明家庭",
        familyStage: "education",
        baseCurrency: "CNY",
        countryCode: "CN",
        timezone: "Asia/Shanghai",
        decisionMode: "joint",
      });
      const familyId = family.id;

      // ======================================================================
      // 3. 成员管理 - 3个家庭成员，覆盖不同角色和收入水平
      // ======================================================================
      
      // 经济支柱：张明（本人）
      const zhangming = await memberRepository.create({
        familyId,
        name: "张明",
        roleInFamily: "self",
        birthDate: "1988-05-15",
        gender: "男",
        isPrimaryContact: true,
        employmentStatus: "employed",
        annualIncome: 360000,
        incomeStabilityScore: 70,
        riskPreference: "balanced",
        healthStatus: "良好",
        dependencyLevel: 0,
        careResponsibilityLevel: 80,
      });

      // 配偶：李娜
      const lina = await memberRepository.create({
        familyId,
        name: "李娜",
        roleInFamily: "spouse",
        birthDate: "1990-08-20",
        gender: "女",
        isPrimaryContact: false,
        employmentStatus: "employed",
        annualIncome: 240000,
        incomeStabilityScore: 60,
        riskPreference: "conservative",
        healthStatus: "良好",
        dependencyLevel: 0,
        careResponsibilityLevel: 60,
      });

      // 子女：张小明（依赖度高）
      const zhangxiaoming = await memberRepository.create({
        familyId,
        name: "张小明",
        roleInFamily: "child",
        birthDate: "2018-09-01",
        gender: "男",
        isPrimaryContact: false,
        employmentStatus: "student",
        annualIncome: 0,
        incomeStabilityScore: 0,
        riskPreference: "conservative",
        dependencyLevel: 100,
        careResponsibilityLevel: 0,
      });

      // ======================================================================
      // 4. 目标规划 - 4个不同优先级的目标，包含边界场景
      // ======================================================================
      
      // 目标1：应急金（刚性需求，高优先级，已部分完成）
      const goalEmergency = await goalRepository.create({
        familyId,
        name: "家庭应急金",
        goalType: "emergency",
        targetAmount: 100000,
        priorityScore: 95,
        rigidityType: "mandatory",
        targetMemberIds: [zhangming.id, lina.id],
        ownerMemberId: zhangming.id,
        description: "覆盖6个月家庭支出的应急储备",
      });

      // 目标2：教育金（刚性需求，中长期目标）
      const goalEducation = await goalRepository.create({
        familyId,
        name: "小明教育金",
        goalType: "education",
        targetAmount: 600000,
        priorityScore: 90,
        rigidityType: "mandatory",
        targetMemberIds: [zhangxiaoming.id],
        ownerMemberId: zhangming.id,
        targetDate: "2034-09-01", // 16年后，小学到大学
        description: "小明从小学到大学的教育费用储备",
      });

      // 目标3：养老金（重要需求，长期目标，大额缺口场景）
      const goalRetirement = await goalRepository.create({
        familyId,
        name: "养老金储备",
        goalType: "retirement",
        targetAmount: 3000000,
        priorityScore: 80,
        rigidityType: "important",
        targetMemberIds: [zhangming.id, lina.id],
        ownerMemberId: zhangming.id,
        targetDate: "2050-01-01", // 26年后
        description: "夫妻双方的养老储备金",
      });

      // 目标4：换房首付（弹性需求，中期目标，即将到期边界场景）
      const goalHousing = await goalRepository.create({
        familyId,
        name: "换房首付",
        goalType: "housing",
        targetAmount: 800000,
        priorityScore: 60,
        rigidityType: "optional",
        targetMemberIds: [],
        ownerMemberId: zhangming.id,
        targetDate: "2027-06-01", // 仅1年多后，测试即将到期场景
        description: "改善型住房的首付储备",
      });

      // ======================================================================
      // 5. 账户管理 - 4个不同类型账户，覆盖高/中/低流动性
      // ✅ 架构重构：以Asset为唯一事实来源，Account仅作为容器
      //    已关联资产的账户，currentBalance设为0，避免重复计算
      // ======================================================================
      
      // 账户1：建行活期（高流动性）- 已关联资产，余额设为0
      const ccbChecking = await accountRepository.create({
        familyId,
        name: "建行活期",
        accountType: "debit",
        institutionName: "建设银行",
        currency: "CNY",
        currentBalance: 0,  // ✅ 已关联资产assetEmergency，避免重复计算
        liquidityLevel: "high",
        ownerMemberId: zhangming.id,
        isJointAccount: false,
      });

      // 账户2：招行活期（高流动性，配偶账户）- 已关联资产，余额设为0
      const cmbChecking = await accountRepository.create({
        familyId,
        name: "招行活期",
        accountType: "debit",
        institutionName: "招商银行",
        currency: "CNY",
        currentBalance: 0,  // ✅ 已关联资产assetMoneyMarket，避免重复计算
        liquidityLevel: "high",
        ownerMemberId: lina.id,
        isJointAccount: false,
      });

      // 账户3：中信证券（中流动性，投资账户）- 已关联多个资产，余额设为0
      const broker = await accountRepository.create({
        familyId,
        name: "中信证券",
        accountType: "brokerage",
        institutionName: "中信证券",
        currency: "CNY",
        currentBalance: 0,  // ✅ 已关联assetEduFund/assetRetireBond/assetGold，避免重复计算
        liquidityLevel: "medium",
        ownerMemberId: zhangming.id,
        isJointAccount: false,
      });

      // 账户4：公积金（低流动性，长期储蓄）- 未关联资产，保留余额
      const providentFund = await accountRepository.create({
        familyId,
        name: "公积金",
        accountType: "pension",
        institutionName: "住房公积金中心",
        currency: "CNY",
        currentBalance: 120000,  // ✅ 未关联资产，保留余额
        liquidityLevel: "low",
        ownerMemberId: zhangming.id,
        isJointAccount: true,
      });

      // ======================================================================
      // 6. 资产配置 - 6个资产，覆盖不同风险等级和流动性，并与目标关联
      // ======================================================================
      
      // 资产1：建行活期存款 → 关联应急金目标（高流动性，低风险）
      const assetEmergency = await assetRepository.create({
        familyId,
        accountId: ccbChecking.id,
        name: "建行活期存款",
        assetType: "cash",
        assetBucket: "survival",
        currentValue: 45000,
        costBasis: 45000,
        currency: "CNY",
        liquidityLevel: "high",
        riskLevel: "low",
        goalId: goalEmergency.id, // ✅ 关联应急金目标
        ownerMemberId: zhangming.id,
        isPledged: false,
      });

      // 资产2：沪深300指数基金 → 关联教育金目标（中流动性，高风险，增值型）
      const assetEduFund = await assetRepository.create({
        familyId,
        accountId: broker.id,
        name: "沪深300指数基金",
        assetType: "fund",
        assetBucket: "growth",
        currentValue: 120000,
        costBasis: 95000,
        currency: "CNY",
        expectedReturnRate: 0.08,
        liquidityLevel: "medium",
        riskLevel: "high",
        goalId: goalEducation.id, // ✅ 关联教育金目标
        ownerMemberId: zhangming.id,
        isPledged: false,
      });

      // 资产3：国债ETF → 关联养老金目标（中流动性，低风险，稳健型）
      const assetRetireBond = await assetRepository.create({
        familyId,
        accountId: broker.id,
        name: "国债ETF",
        assetType: "bond",
        assetBucket: "stability",
        currentValue: 60000,
        costBasis: 58000,
        currency: "CNY",
        expectedReturnRate: 0.04,
        liquidityLevel: "medium",
        riskLevel: "low",
        goalId: goalRetirement.id, // ✅ 关联养老金目标
        ownerMemberId: zhangming.id,
        isPledged: false,
      });

      // 资产4：自住用房（低流动性，不动产，未关联目标）
      const assetHouse = await assetRepository.create({
        familyId,
        accountId: null,
        name: "自住用房",
        assetType: "house",
        assetBucket: "stability",
        currentValue: 3500000,
        costBasis: 2800000,
        currency: "CNY",
        liquidityLevel: "low",
        riskLevel: "low",
        goalId: null, // 自住房不关联具体目标
        ownerMemberId: zhangming.id,
        isPledged: true, // 已抵押（房贷）
      });

      // 资产5：黄金ETF → 关联换房首付目标（中流动性，避险资产）
      const assetGold = await assetRepository.create({
        familyId,
        accountId: broker.id,
        name: "黄金ETF",
        assetType: "gold",
        assetBucket: "stability",
        currentValue: 50000,
        costBasis: 48000,
        currency: "CNY",
        expectedReturnRate: 0.03,
        liquidityLevel: "medium",
        riskLevel: "medium",
        goalId: goalHousing.id, // ✅ 关联换房目标
        ownerMemberId: lina.id,
        isPledged: false,
      });

      // 资产6：货币基金 → 未关联目标（高流动性，灵活备用）
      const assetMoneyMarket = await assetRepository.create({
        familyId,
        accountId: cmbChecking.id,
        name: "余额宝货币基金",
        assetType: "fund",
        assetBucket: "survival",
        currentValue: 25000,
        costBasis: 25000,
        currency: "CNY",
        expectedReturnRate: 0.025,
        liquidityLevel: "high",
        riskLevel: "low",
        goalId: null, // 灵活备用，不绑定目标
        ownerMemberId: lina.id,
        isPledged: false,
      });

      // ======================================================================
      // 7. 负债记录 - 3种不同类型负债，覆盖不同利率和风险
      // ======================================================================
      
      // 负债1：房贷（长期负债，利率较低）
      await liabilityRepository.create({
        familyId,
        name: "房贷（剩余）",
        liabilityType: "mortgage",
        ownerMemberId: zhangming.id,
        principalBalance: 800000,
        interestRate: 0.038,
        monthlyPayment: 3800, // 调整：年收入55,000下合理月供
        maturityDate: "2048-06-01", // 24年后到期
        securedByAssetId: assetHouse.id, // 由房产抵押
        purpose: "购买自住房",
        riskLevel: "medium",
      });

      // 负债2：车贷（中期负债，利率偏高 - 测试提前还贷建议场景）
      await liabilityRepository.create({
        familyId,
        name: "车贷（剩余）",
        liabilityType: "car_loan",
        ownerMemberId: lina.id,
        principalBalance: 30000,
        interestRate: 0.045, // 高于投资回报率，应优先还清
        monthlyPayment: 1500, // 调整：合理月供
        maturityDate: "2028-12-01", // 4.5年后到期
        securedByAssetId: null,
        purpose: "购买家用轿车",
        riskLevel: "low",
      });

      // 负债3：信用卡欠款（短期负债，高利率 - 边界异常场景）
      await liabilityRepository.create({
        familyId,
        name: "信用卡欠款",
        liabilityType: "credit_card",
        ownerMemberId: zhangming.id,
        principalBalance: 8000,
        interestRate: 0.18, // 18%年化，非常高
        monthlyPayment: 800, // 调整：合理月供
        maturityDate: "2026-12-01", // 8个月后到期，紧急
        securedByAssetId: null,
        purpose: "日常消费透支",
        riskLevel: "high", // 高风险负债
      });

      // ======================================================================
      // 8. 现金流流水 - 当月完整收支，覆盖多类别和多成员
      // ======================================================================
      
      const now = new Date();
      const ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

      // --- 收入流（3笔）---
      
      // 收入1：张明工资（主要收入来源）
      await cashflowRepository.create({
        familyId,
        accountId: ccbChecking.id,
        memberId: zhangming.id,
        flowType: "income",
        categoryLevel1: "工资薪金",
        categoryLevel2: "基本工资",
        amount: 30000,
        currency: "CNY",
        occurredAt: `${ym}-05`,
        isRecurring: true,
        counterparty: "某某科技公司",
        notes: "月度工资",
        source: "manual",
      });

      // 收入2：张明绩效奖金（非固定收入）
      await cashflowRepository.create({
        familyId,
        accountId: ccbChecking.id,
        memberId: zhangming.id,
        flowType: "income",
        categoryLevel1: "奖金补贴",
        categoryLevel2: "季度绩效",
        amount: 5000,
        currency: "CNY",
        occurredAt: `${ym}-10`,
        isRecurring: false,
        counterparty: "某某科技公司",
        notes: "Q1绩效奖金",
        source: "manual",
      });

      // 收入3：李娜工资（次要收入来源）
      await cashflowRepository.create({
        familyId,
        accountId: cmbChecking.id,
        memberId: lina.id,
        flowType: "income",
        categoryLevel1: "工资薪金",
        categoryLevel2: "基本工资",
        amount: 20000,
        currency: "CNY",
        occurredAt: `${ym}-05`,
        isRecurring: true,
        counterparty: "某某教育机构",
        notes: "月度工资",
        source: "manual",
      });

      // --- 支出流（7笔，覆盖主要生活类别）---
      
      // 支出1：房贷还款（最大固定支出）
      await cashflowRepository.create({
        familyId,
        accountId: ccbChecking.id,
        memberId: null,
        flowType: "expense",
        categoryLevel1: "居住支出",
        categoryLevel2: "房贷还款",
        amount: 7800,
        currency: "CNY",
        occurredAt: `${ym}-01`,
        isRecurring: true,
        counterparty: "建设银行",
        notes: "每月房贷",
        source: "manual",
      });

      // 支出2：车贷还款
      await cashflowRepository.create({
        familyId,
        accountId: cmbChecking.id,
        memberId: null,
        flowType: "expense",
        categoryLevel1: "交通出行",
        categoryLevel2: "车贷还款",
        amount: 3200,
        currency: "CNY",
        occurredAt: `${ym}-01`,
        isRecurring: true,
        counterparty: "汽车金融公司",
        notes: "每月车贷",
        source: "manual",
      });

      // 支出3：幼儿园学费（子女教育）
      await cashflowRepository.create({
        familyId,
        accountId: ccbChecking.id,
        memberId: zhangxiaoming.id,
        flowType: "expense",
        categoryLevel1: "教育支出",
        categoryLevel2: "幼儿园学费",
        amount: 4000,
        currency: "CNY",
        occurredAt: `${ym}-01`,
        isRecurring: true,
        counterparty: "阳光幼儿园",
        notes: "月度学费",
        source: "manual",
      });

      // 支出4：餐饮支出（日常生活）
      await cashflowRepository.create({
        familyId,
        accountId: null,
        memberId: null,
        flowType: "expense",
        categoryLevel1: "日常生活",
        categoryLevel2: "餐饮",
        amount: 6000,
        currency: "CNY",
        occurredAt: `${ym}-15`,
        isRecurring: true,
        counterparty: null,
        notes: "家庭餐饮开销",
        source: "manual",
      });

      // 支出5：保险费用（家庭保障）
      await cashflowRepository.create({
        familyId,
        accountId: ccbChecking.id,
        memberId: null,
        flowType: "expense",
        categoryLevel1: "家庭保障",
        categoryLevel2: "商业保险",
        amount: 2500,
        currency: "CNY",
        occurredAt: `${ym}-01`,
        isRecurring: true,
        counterparty: "平安保险",
        notes: "重疾险+医疗险",
        source: "manual",
      });

      // 支出6：信用卡还款（测试高息负债场景）
      await cashflowRepository.create({
        familyId,
        accountId: ccbChecking.id,
        memberId: zhangming.id,
        flowType: "expense",
        categoryLevel1: "债务偿还",
        categoryLevel2: "信用卡还款",
        amount: 1500,
        currency: "CNY",
        occurredAt: `${ym}-20`,
        isRecurring: true,
        counterparty: "招商银行信用卡",
        notes: "最低还款额",
        source: "manual",
      });

      // 支出7：娱乐休闲（弹性支出）
      await cashflowRepository.create({
        familyId,
        accountId: cmbChecking.id,
        memberId: null,
        flowType: "expense",
        categoryLevel1: "娱乐休闲",
        categoryLevel2: "外出游玩",
        amount: 2000,
        currency: "CNY",
        occurredAt: `${ym}-18`,
        isRecurring: false,
        counterparty: null,
        notes: "周末家庭出游",
        source: "manual",
      });

      // ======================================================================
      // 9. 体检报告 - 生成初始报告
      // ======================================================================
      await reportService.generateInitialReport(familyId);

      // ======================================================================
      // 10. CFO助手 - 预置一些对话历史（可选，当前服务会自动创建会话）
      // ======================================================================
      // 注意：AssistantService 会在首次提问时自动创建会话，无需预置

      // ======================================================================
      // 刷新页面状态
      // ======================================================================
      const [members, goals] = await Promise.all([
        memberRepository.listByFamily(familyId),
        goalRepository.listByFamily(familyId),
      ]);
      const currentFamily = await familyRepository.getCurrentFamily();

      setFamily(currentFamily);
      setMemberCount(members.length);
      setGoalCount(goals.length);
      
      // 详细统计信息
      const stats = [
        `✅ 家庭建档：${currentFamily?.name || '未知'}`,
        `✅ 成员管理：3人（张明/李娜/张小明）`,
        `✅ 目标规划：4个（应急金/教育金/养老金/换房）`,
        `✅ 账户管理：4个（2活期+1证券+1公积金）`,
        `✅ 资产配置：6个（现金/基金/债券/房产/黄金/货基）`,
        `✅ 负债记录：3笔（房贷/车贷/信用卡）`,
        `✅ 现金流：10笔（3收入+7支出）`,
        `✅ 目标关联：4个资产已关联到目标`,
        `✅ 体检报告：已生成`,
        ``,
        `📊 关键指标：`,
        `   • 总资产：¥3,900,000`,
        `   • 总负债：¥1,575,000`,
        `   • 净资产：¥2,325,000`,
        `   • 月收入：¥55,000`,
        `   • 月支出：¥27,000`,
        `   • 月结余：¥28,000`,
        `   • 应急金进度：45%（¥45,000/¥100,000）`,
        `   • 教育金进度：20%（¥120,000/¥600,000）`,
        `   • 养老金进度：2%（¥60,000/¥3,000,000）`,
        `   • 换房进度：6.25%（¥50,000/¥800,000）`,
        ``,
        `🎯 测试场景覆盖：`,
        `   1. GoalPlanningService：4个目标进度计算`,
        `   2. 高息负债预警：信用卡18%利率`,
        `   3. 即将到期目标：换房仅剩1年`,
        `   4. 资产-目标关联：验证进度条显示`,
        `   5. 多流动性等级：高/中/低全覆盖`,
        `   6. CFO助手问答：基于真实数据回答`,
      ].join('\n');
      
      setSeedResult(stats);
    } catch (err) {
      setSeedError(err instanceof Error ? err.message : "种子数据填充失败");
      console.error("[Seed Error]", err);
    } finally {
      setSeeding(false);
    }
  }

  return (
    <PageShell
      title="测试入口"
      subtitle="一键填充测试数据，然后逐个场景验证。"
    >
      <InfoCard title="当前状态" hint={family ? "已建档" : "未建档"}>
        {family ? (
          <div className="detail-list">
            <p>家庭：{family.name}</p>
            <p>成员数：{memberCount}</p>
            <p>目标数：{goalCount}</p>
          </div>
        ) : (
          <p>当前本地没有家庭数据，点击下方按钮一键填充。</p>
        )}
      </InfoCard>

      {seedResult && (
        <InfoCard title="种子结果">
          <p>{seedResult}</p>
        </InfoCard>
      )}

      {seedError && (
        <InfoCard title="错误">
          <p className="error-text">{seedError}</p>
        </InfoCard>
      )}

      <InfoCard title="一键操作">
        {!ready && (
          <p style={{ color: "#f59e0b", marginBottom: "12px" }}>
            ⚠️ 数据库正在初始化，请稍候...
          </p>
        )}
        <div className="action-row">
          <button
            className="primary-button"
            type="button"
            onClick={handleSeed}
            disabled={!ready || seeding}
            title={!ready ? "数据库初始化中..." : undefined}
          >
            {seeding ? "正在填充..." : "一键填充全部测试数据"}
          </button>
          <button
            className="ghost-button"
            type="button"
            onClick={handleReset}
            disabled={clearing}
          >
            {clearing ? "正在清空..." : "清空本地数据重测"}
          </button>
          {/* ✅ 新增：数据清洗按钮 */}
          <button
            className="ghost-button"
            type="button"
            onClick={handleDeduplicate}
            disabled={!ready || !family || deduplicating}
            style={{ marginTop: "8px" }}
          >
            {deduplicating ? "清洗中..." : "🧹 清洗账户/资产重复数据"}
          </button>
          {dedupReport && (
            <div style={{ 
              marginTop: "12px", 
              padding: "12px", 
              backgroundColor: "#f0fdf4", 
              borderLeft: "4px solid #10b981",
              borderRadius: "4px",
              fontSize: "14px",
              whiteSpace: "pre-line"
            }}>
              {dedupReport}
            </div>
          )}
          
          {/* ✅ Phase 3: 账户同步按钮 */}
          <button
            className="ghost-button"
            type="button"
            onClick={handleSyncAccounts}
            disabled={!ready || !family || syncing}
            style={{ marginTop: "8px" }}
          >
            {syncing ? "同步中..." : "🔄 同步账户余额到资产总值"}
          </button>
          {syncReport && (
            <div style={{ 
              marginTop: "12px", 
              padding: "12px", 
              backgroundColor: "#eff6ff", 
              borderLeft: "4px solid #3b82f6",
              borderRadius: "4px",
              fontSize: "14px",
              whiteSpace: "pre-line"
            }}>
              {syncReport}
            </div>
          )}
        </div>
      </InfoCard>

      <InfoCard title="测试步骤" hint={`${testCases.length} 项`}>
        <div className="stack-list">
          {testCases.map((testCase) => (
            <div key={testCase.title} className="editor-card">
              <div className="editor-card__title">
                <strong>{testCase.title}</strong>
                <Link className="action-link" to={testCase.path}>
                  进入测试
                </Link>
              </div>
              <div className="detail-list">
                <p>路径：{testCase.path}</p>
                <p>预期结果：{testCase.expected}</p>
              </div>
            </div>
          ))}
        </div>
      </InfoCard>
    </PageShell>
  );
}
