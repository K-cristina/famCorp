import type {
  AccountType,
  AnalysisOutputType,
  AnalysisType,
  AssetBucket,
  AssetType,
  CashflowSource,
  CashflowType,
  DecisionMode,
  EmploymentStatus,
  FamilyStage,
  GoalType,
  LiquidityLevel,
  LiabilityType,
  RecordStatus,
  RigidityType,
  RiskLevel,
  RiskPreference,
  RoleInFamily,
  SessionType,
  TriggerSource,
} from "@/types/entities";

export interface CreateFamilyInput {
  name: string;
  familyStage: FamilyStage;
  baseCurrency: string;
  countryCode?: string | null;
  timezone: string;
  decisionMode: DecisionMode;
}

export type UpdateFamilyInput = Partial<CreateFamilyInput> & {
  status?: RecordStatus;
};

export interface CreateMemberInput {
  familyId: string;
  name: string;
  roleInFamily: RoleInFamily;
  birthDate?: string | null;
  gender?: string | null;
  maritalRole?: string | null;
  isPrimaryContact?: boolean;
  employmentStatus?: EmploymentStatus | null;
  annualIncome?: number;
  incomeStabilityScore?: number;
  riskPreference?: RiskPreference;
  healthStatus?: string | null;
  dependencyLevel?: number;
  careResponsibilityLevel?: number;
  notes?: string | null;
}

export type UpdateMemberInput = Partial<CreateMemberInput> & {
  status?: RecordStatus;
};

export interface CreateGoalInput {
  familyId: string;
  name: string;
  goalType: GoalType;
  targetAmount: number;
  targetDate?: string | null;
  priorityScore: number;
  rigidityType: RigidityType;
  targetMemberIds?: string[];
  ownerMemberId?: string | null;
  description?: string | null;
}

export type UpdateGoalInput = Partial<CreateGoalInput> & {
  currentFundedAmount?: number;
  fundingGap?: number;
  status?: RecordStatus;
};

export interface CreateAccountInput {
  familyId: string;
  name: string;
  accountType: AccountType;
  institutionName?: string | null;
  currency?: string;
  ownerMemberId?: string | null;
  currentBalance?: number;
  liquidityLevel?: LiquidityLevel;
  isJointAccount?: boolean;
}

export type UpdateAccountInput = Partial<CreateAccountInput> & {
  status?: RecordStatus;
};

export interface CreateAssetInput {
  familyId: string;
  accountId?: string | null;
  name: string;
  assetType: AssetType;
  assetBucket: AssetBucket;
  ownerMemberId?: string | null;
  currentValue?: number;
  costBasis?: number;
  currency?: string;
  expectedReturnRate?: number | null;
  riskLevel?: RiskLevel;
  liquidityLevel?: LiquidityLevel;
  goalId?: string | null;
  isPledged?: boolean;
  notes?: string | null;
}

export type UpdateAssetInput = Partial<CreateAssetInput> & {
  status?: RecordStatus;
};

export interface CreateLiabilityInput {
  familyId: string;
  name: string;
  liabilityType: LiabilityType;
  ownerMemberId?: string | null;
  principalBalance?: number;
  interestRate?: number | null;
  monthlyPayment?: number;
  maturityDate?: string | null;
  securedByAssetId?: string | null;
  purpose?: string | null;
  riskLevel?: RiskLevel;
}

export type UpdateLiabilityInput = Partial<CreateLiabilityInput> & {
  status?: RecordStatus;
};

export interface CreateCashflowInput {
  familyId: string;
  accountId?: string | null;
  memberId?: string | null;
  flowType: CashflowType;
  categoryLevel1: string;
  categoryLevel2?: string | null;
  amount: number;
  currency?: string;
  occurredAt: string;
  isRecurring?: boolean;
  counterparty?: string | null;
  notes?: string | null;
  source?: CashflowSource;
}

export type UpdateCashflowInput = Partial<CreateCashflowInput>;

export interface CashflowQuery {
  month?: string;
  flowType?: CashflowType;
}

export interface CreateAnalysisRunInput {
  familyId: string;
  analysisType: AnalysisType;
  triggerSource?: TriggerSource;
  inputSnapshotVersion?: number;
}

export interface CreateAnalysisOutputInput {
  familyId: string;
  outputType: AnalysisOutputType;
  summary?: string | null;
  score?: number | null;
  resultJson: string;
  version?: number;
}

export interface CreateAssistantSessionInput {
  familyId: string;
  sessionType?: SessionType;
}

export interface CreateAssistantMessageInput {
  sessionId: string;
  familyId: string;
  role: "system" | "user" | "assistant" | "tool";
  messageText: string;
  structuredPayloadJson?: string;
}

export interface BootstrapFamilyPayload {
  family: CreateFamilyInput;
  members: Array<Omit<CreateMemberInput, "familyId">>;
  goals: Array<Omit<CreateGoalInput, "familyId">>;
}
