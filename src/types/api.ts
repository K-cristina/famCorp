export interface GenerateReportRequest {
  familyId: string;
  snapshot: unknown;
}

export interface GenerateReportResponse {
  outputs: Array<{
    outputType: string;
    summary: string;
    score?: number | null;
    resultJson: string;
  }>;
}

export interface AssistantQuestionRequest {
  familyId: string;
  question: string;
  context: unknown;
}

export interface AssistantQuestionResponse {
  conclusion: string;
  reasons: string[];
  evidence: string[];
  suggestedActions: string[];
  rawResultJson: string;
}
