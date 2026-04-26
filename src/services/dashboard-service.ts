import { accountRepository, type AccountRepository } from "@/db/repositories/account-repository";
import { assetRepository, type AssetRepository } from "@/db/repositories/asset-repository";
import { cashflowRepository, type CashflowRepository } from "@/db/repositories/cashflow-repository";
import { familyRepository, type FamilyRepository } from "@/db/repositories/family-repository";
import { goalRepository, type GoalRepository } from "@/db/repositories/goal-repository";
import { liabilityRepository, type LiabilityRepository } from "@/db/repositories/liability-repository";
import type { DashboardViewModel } from "@/types/view-models";

export interface DashboardService {
  getDashboard(familyId: string): Promise<DashboardViewModel>;
}

export class LocalDashboardService implements DashboardService {
  constructor(
    private readonly families: FamilyRepository,
    private readonly goals: GoalRepository,
    private readonly accounts: AccountRepository,
    private readonly assets: AssetRepository,
    private readonly liabilities: LiabilityRepository,
    private readonly cashflows: CashflowRepository,
  ) {}

  async getDashboard(familyId: string): Promise<DashboardViewModel> {
    const family = await this.families.getCurrentFamily();
    if (!family || family.id !== familyId) {
      throw new Error("Family not found");
    }

    const currentMonth = new Date().toISOString().slice(0, 7);
    const [goals, accounts, assets, liabilities, monthlyCashflow] = await Promise.all([
      this.goals.listByFamily(familyId),
      this.accounts.listByFamily(familyId),
      this.assets.listByFamily(familyId),
      this.liabilities.listByFamily(familyId),
      this.cashflows.getMonthlySummary(familyId, currentMonth),
    ]);
    
    // ✅ 架构重构：以 Asset 为唯一事实来源，不再累加 Account.balance
    // 理由：Asset.currentValue 是真实价值，Account.currentBalance 可能与 Asset 重复
    const totalAssets = assets.reduce((sum, asset) => sum + asset.currentValue, 0);
    
    const totalLiabilityValues = liabilities.reduce(
      (sum, liability) => sum + liability.principalBalance,
      0,
    );
    const netWorth = totalAssets - totalLiabilityValues;
    
    // 可选：按流动性分组统计（用于后续功能扩展）
    const liquidAssets = assets
      .filter(a => a.liquidityLevel === "high")
      .reduce((sum, a) => sum + a.currentValue, 0);
    
    console.log("[Dashboard] 资产计算详情:");
    console.log("  - 总资产 (仅Asset):", totalAssets.toLocaleString());
    console.log("  - 高流动性资产:", liquidAssets.toLocaleString());
    console.log("  - 总负债:", totalLiabilityValues.toLocaleString());
    console.log("  - 净资产:", netWorth.toLocaleString());
    console.log("  - 账户数量:", accounts.length, "(仅用于组织，不参与计算)");
    console.log("  - 资产数量:", assets.length);

    const urgentGoal = goals.slice().sort((a, b) => b.priorityScore - a.priorityScore)[0] ?? null;
    const totalFundingGap = goals.reduce((sum, goal) => sum + goal.fundingGap, 0);

    return {
      familyName: family.name,
      familyStage: family.familyStage,
      totalAssets,
      totalLiabilities: totalLiabilityValues,
      netWorth,
      monthlyIncome: monthlyCashflow.income,
      monthlyExpense: monthlyCashflow.expense,
      monthlySurplus: monthlyCashflow.surplus,
      riskScore: null,
      topRisks: goals.length ? ["完成资产与现金流录入后生成风险报告"] : [],
      goalCount: goals.length,
      urgentGoalName: urgentGoal?.name ?? null,
      totalFundingGap,
      recommendedActions: goals.slice(0, 3).map((goal) => ({
        id: goal.id,
        title: `优先推进「${goal.name}」`,
        priority: goal.rigidityType,
        status: "pending",
      })),
    };
  }
}

export const dashboardService = new LocalDashboardService(
  familyRepository,
  goalRepository,
  accountRepository,
  assetRepository,
  liabilityRepository,
  cashflowRepository,
);
