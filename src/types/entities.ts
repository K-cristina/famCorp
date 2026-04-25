export type RecordStatus = "active" | "inactive" | "archived";
export type FamilyStage =
  | "newlywed"
  | "childraising"
  | "education"
  | "wealth_accumulation"
  | "retirement"
  | "legacy";
export type DecisionMode = "joint" | "primary_decider" | "consultative";
export type RoleInFamily = "self" | "spouse" | "child" | "parent" | "other";
export type EmploymentStatus =
  | "employed"
  | "self_employed"
  | "retired"
  | "student"
  | "unemployed";
export type RiskPreference = "conservative" | "balanced" | "growth";
export type GoalType =
  | "education"
  | "retirement"
  | "housing"
  | "emergency"
  | "travel"
  | "business"
  | "care"
  | "other";
export type RigidityType = "mandatory" | "important" | "optional";
export type AccountType =
  | "cash"
  | "debit"
  | "credit"
  | "brokerage"
  | "pension"
  | "insurance_cash_value"
  | "other";
export type LiquidityLevel = "high" | "medium" | "low";
export type AssetType =
  | "cash"
  | "deposit"
  | "bond"
  | "fund"
  | "stock"
  | "house"
  | "insurance"
  | "pension"
  | "gold"
  | "other";
export type AssetBucket = "survival" | "stability" | "growth" | "legacy";
export type RiskLevel = "low" | "medium" | "high";
export type LiabilityType =
  | "mortgage"
  | "consumer_loan"
  | "car_loan"
  | "business_loan"
  | "credit_card"
  | "private_loan"
  | "other";
export type CashflowType = "income" | "expense" | "transfer";
export type CashflowSource = "manual" | "import" | "ai_inferred";
export type MemberGoalRelation = "owner" | "beneficiary" | "supporter" | "dependent";
export type AnalysisType =
  | "financial_report"
  | "risk_scan"
  | "allocation_plan"
  | "qa_session";
export type AnalysisStatus = "pending" | "running" | "completed" | "failed";
export type TriggerSource = "manual" | "scheduled" | "agent" | "system_event";
export type AnalysisOutputType =
  | "balance_sheet"
  | "cashflow_report"
  | "risk_report"
  | "allocation_recommendation"
  | "action_plan"
  | "qa_answer";
export type ActionType =
  | "fund_emergency"
  | "rebalance_assets"
  | "buy_insurance"
  | "reduce_debt"
  | "adjust_budget"
  | "create_goal_plan"
  | "other";
export type PriorityLevel = "low" | "medium" | "high" | "critical";
export type ActionStatus = "pending" | "accepted" | "rejected" | "done" | "expired";
export type Severity = "info" | "warning" | "high" | "critical";
export type SessionType = "family_cfo" | "risk_consult" | "goal_planning";
export type AssistantRole = "system" | "user" | "assistant" | "tool";

export interface Family {
  id: string;
  name: string;
  familyStage: FamilyStage;
  baseCurrency: string;
  countryCode: string | null;
  timezone: string;
  decisionMode: DecisionMode;
  status: RecordStatus;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface Member {
  id: string;
  familyId: string;
  name: string;
  roleInFamily: RoleInFamily;
  birthDate: string | null;
  gender: string | null;
  maritalRole: string | null;
  isPrimaryContact: boolean;
  employmentStatus: EmploymentStatus | null;
  annualIncome: number;
  incomeStabilityScore: number;
  riskPreference: RiskPreference;
  healthStatus: string | null;
  dependencyLevel: number;
  careResponsibilityLevel: number;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface Goal {
  id: string;
  familyId: string;
  name: string;
  goalType: GoalType;
  targetAmount: number;
  targetDate: string | null;
  priorityScore: number;
  rigidityType: RigidityType;
  targetMemberIds: string[];
  ownerMemberId: string | null;
  currentFundedAmount: number;
  fundingGap: number;
  status: RecordStatus;
  description: string | null;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface Account {
  id: string;
  familyId: string;
  name: string;
  accountType: AccountType;
  institutionName: string | null;
  currency: string;
  ownerMemberId: string | null;
  currentBalance: number;
  liquidityLevel: LiquidityLevel;
  isJointAccount: boolean;
  status: RecordStatus;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface Asset {
  id: string;
  familyId: string;
  accountId: string | null;
  name: string;
  assetType: AssetType;
  assetBucket: AssetBucket;
  ownerMemberId: string | null;
  currentValue: number;
  costBasis: number;
  currency: string;
  expectedReturnRate: number | null;
  riskLevel: RiskLevel;
  liquidityLevel: LiquidityLevel;
  goalId: string | null;
  isPledged: boolean;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface Liability {
  id: string;
  familyId: string;
  name: string;
  liabilityType: LiabilityType;
  ownerMemberId: string | null;
  principalBalance: number;
  interestRate: number | null;
  monthlyPayment: number;
  maturityDate: string | null;
  securedByAssetId: string | null;
  purpose: string | null;
  riskLevel: RiskLevel;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface Cashflow {
  id: string;
  familyId: string;
  accountId: string | null;
  memberId: string | null;
  flowType: CashflowType;
  categoryLevel1: string;
  categoryLevel2: string | null;
  amount: number;
  currency: string;
  occurredAt: string;
  isRecurring: boolean;
  counterparty: string | null;
  notes: string | null;
  source: CashflowSource;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface MemberGoalLink {
  id: string;
  familyId: string;
  memberId: string;
  goalId: string;
  relationType: MemberGoalRelation;
  responsibilityWeight: number;
  benefitWeight: number;
  createdAt: string;
  updatedAt: string;
}

export interface AnalysisRun {
  id: string;
  familyId: string;
  analysisType: AnalysisType;
  inputSnapshotVersion: number;
  status: AnalysisStatus;
  triggerSource: TriggerSource;
  startedAt: string | null;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AnalysisOutput {
  id: string;
  analysisRunId: string;
  familyId: string;
  outputType: AnalysisOutputType;
  summary: string | null;
  score: number | null;
  resultJson: string;
  version: number;
  createdAt: string;
}

export interface RecommendedAction {
  id: string;
  familyId: string;
  analysisRunId: string | null;
  title: string;
  actionType: ActionType;
  priorityLevel: PriorityLevel;
  status: ActionStatus;
  dueDate: string | null;
  ownerMemberId: string | null;
  payloadJson: string;
  createdAt: string;
  updatedAt: string;
}

export interface RuleHit {
  id: string;
  familyId: string;
  analysisRunId: string;
  ruleCode: string;
  ruleName: string;
  severity: Severity;
  evidenceJson: string;
  createdAt: string;
}

export interface AssistantSession {
  id: string;
  familyId: string;
  sessionType: SessionType;
  startedAt: string;
  endedAt: string | null;
  createdAt: string;
}

export interface AssistantMessage {
  id: string;
  sessionId: string;
  familyId: string;
  role: AssistantRole;
  messageText: string;
  structuredPayloadJson: string;
  createdAt: string;
}

// ==================== 现金流预测相关类型 ====================

/**
 * 预测参数配置
 */
export interface ProjectionParams {
  /** 起始年份 (默认当前年份) */
  startYear: number;
  /** 结束年龄 (默认90岁) */
  endAge: number;
  /** 年收入增长率 (默认3%) */
  incomeGrowthRate: number;
  /** 年通胀率 (默认2.5%) */
  inflationRate: number;
  /** 投资收益率 (默认4%) */
  investmentReturnRate: number;
}

/**
 * 年度现金流预测结果
 */
export interface YearlyCashflowProjection {
  /** 年份 */
  year: number;
  /** 家庭主要成员平均年龄 */
  averageAge: number;
  /** 总收入 */
  totalIncome: number;
  /** 总支出 */
  totalExpense: number;
  /** 负债还款 */
  debtPayment: number;
  /** 净现金流 */
  netCashflow: number;
  /** 年末现金余额 */
  cashBalance: number;
  /** 是否出现资金断裂 */
  isBankruptcy: boolean;
}

/**
 * 现金流预测完整结果
 */
export interface CashflowProjectionResult {
  /** 家庭ID */
  familyId: string;
  /** 预测参数 */
  params: ProjectionParams;
  /** 年度预测数据 */
  yearlyData: YearlyCashflowProjection[];
  /** 首次破产年份 (null表示不会破产) */
  bankruptcyYear: number | null;
  /** 最低现金余额 */
  minCashBalance: number;
  /** 最低现金余额对应年份 */
  minCashBalanceYear: number | null;
  /** 预测生成时间 */
  generatedAt: string;
}

/**
 * 预测快照 (用于存储到IndexedDB)
 */
export interface ProjectionSnapshot {
  id: string;
  familyId: string;
  params: ProjectionParams;
  result: CashflowProjectionResult;
  createdAt: string;
  expiresAt: string; // 过期时间 (7天后)
}
