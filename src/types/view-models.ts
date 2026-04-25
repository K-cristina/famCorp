export interface MonthlyCashflowSummary {
  month: string;
  income: number;
  expense: number;
  transfer: number;
  surplus: number;
}

export interface DashboardViewModel {
  familyName: string;
  familyStage: string;
  totalAssets: number;
  totalLiabilities: number;
  netWorth: number;
  monthlyIncome: number;
  monthlyExpense: number;
  monthlySurplus: number;
  riskScore: number | null;
  topRisks: string[];
  goalCount: number;
  urgentGoalName: string | null;
  totalFundingGap: number;
  recommendedActions: Array<{
    id: string;
    title: string;
    priority: string;
    status: string;
  }>;
}

export interface FullReportViewModel {
  financialSummary: string;
  cashflowSummary: string;
  riskSummary: string;
  allocationSummary: string;
  actionSummary: string;
}

export interface GoalProgressViewModel {
  goalId: string;
  name: string;
  targetAmount: number;
  fundedAmount: number;
  fundingGap: number;
  priorityScore: number;
  targetDate: string | null;
}

export interface AssistantAnswer {
  conclusion: string;
  reasons: string[];
  evidence: string[];
  suggestedActions: string[];
}

export interface AssistantConversationViewModel {
  sessionId: string | null;
  messages: Array<{
    id: string;
    role: string;
    text: string;
    createdAt: string;
  }>;
}
