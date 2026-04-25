import type { AIClient } from "@/ai/api/client";
import type { GenerateReportRequest, GenerateReportResponse } from "@/types/api";

export class ReportApi {
  constructor(private readonly client: AIClient) {}

  generateReport(payload: GenerateReportRequest) {
    return this.client.post<GenerateReportRequest, GenerateReportResponse>(
      "/reports/generate",
      payload,
    );
  }
}
