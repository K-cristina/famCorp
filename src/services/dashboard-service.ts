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
    const urgentGoal = goals.slice().sort((a, b) => b.priorityScore - a.priorityScore)[0] ?? null;
    const totalFundingGap = goals.reduce((sum, goal) => sum + goal.fundingGap, 0);
    const totalAccountBalances = accounts.reduce((sum, account) => sum + account.currentBalance, 0);
    const totalAssetValues = assets.reduce((sum, asset) => sum + asset.currentValue, 0);
    const totalLiabilityValues = liabilities.reduce(
      (sum, liability) => sum + liability.principalBalance,
      0,
    );
    const totalAssets = totalAccountBalances + totalAssetValues;
    const netWorth = totalAssets - totalLiabilityValues;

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
