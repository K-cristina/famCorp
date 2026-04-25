export const dashboardSeed = {
  familyName: "Chen Family",
  familyStage: "education",
  totalAssets: 4636000,
  totalLiabilities: 1702000,
  netWorth: 2934000,
  monthlyIncome: 46300,
  monthlyExpense: 37500,
  monthlySurplus: 8800,
  riskScore: 64,
  topRisks: ["应急金不足", "信用卡高息负债", "收入集中度偏高"],
  goalCount: 4,
  urgentGoalName: "家庭应急金",
  totalFundingGap: 2885000,
  recommendedActions: [
    { id: "1", title: "补足应急金", priority: "critical", status: "accepted" },
    { id: "2", title: "清理信用卡", priority: "critical", status: "pending" },
  ],
};
