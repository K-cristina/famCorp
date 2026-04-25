import { analysisRepository, type AnalysisRepository } from "@/db/repositories/analysis-repository";
import type { FullReportViewModel } from "@/types/view-models";
import type { AnalysisOutputType } from "@/types/entities";

const REPORT_OUTPUT_TYPES: AnalysisOutputType[] = [
  "risk_report",
  "balance_sheet",
  "cashflow_report",
  "action_plan",
];

const FALLBACK_REPORTS: Record<AnalysisOutputType, string> = {
  risk_report: "风险诊断报告尚未生成，请点击「重新生成」。",
  balance_sheet: "资产负债表尚未生成，请点击「重新生成」。",
  cashflow_report: "现金流分析尚未生成，请点击「重新生成」。",
  action_plan: "行动计划尚未生成，请点击「重新生成」。",
  allocation_recommendation: "资产配置建议尚未生成。",
  qa_answer: "暂无问答记录。",
};

const PLACEHOLDER_REPORTS: Record<string, string> = {
  risk_report: "📊 风险诊断（示例数据）\n\n家庭整体风险等级：中等偏低\n• 负债收入比：21.1%（安全阈值内）\n• 应急金覆盖：约 2.2 个月支出（建议 6 个月）\n• 保障配置：基本保险已覆盖，建议补充重疾险\n\n建议优先关注应急金储备。",
  balance_sheet: "📋 资产负债表（示例数据）\n\n家庭净资产：约 1,598,000 元\n• 资产总额：约 3,870,000 元（含房产 350 万）\n• 负债总额：约 1,560,000 元（房贷 + 车贷）\n• 流动资产：约 457,000 元\n\n资产负债率 40.3%，处于健康水平。",
  cashflow_report: "💰 现金流分析（示例数据）\n\n月度收入：55,000 元\n月度支出：28,500 元\n月结余：26,500 元\n结余率：48.2%\n\n储蓄能力优秀。最大支出项为居住支出（房贷 7,800 元/月）。",
  action_plan: "🎯 行动计划（示例数据）\n\n1.【紧急】建立应急金储备至 171,000 元（当前约 77,000 元，缺口 94,000 元）\n2.【重要】为小明开设教育金定投计划\n3.【建议】考虑补充家庭重疾险保障\n4.【长期】坚持月定投，加速养老金储备",
};

function buildSummary(outputType: AnalysisOutputType, resultJson: string): string {
  try {
    const parsed = JSON.parse(resultJson);
    return parsed.summary ?? parsed.conclusion ?? FALLBACK_REPORTS[outputType];
  } catch {
    return resultJson || FALLBACK_REPORTS[outputType];
  }
}

export class LocalReportService {
  constructor(private readonly analysis: AnalysisRepository) {}

  async generateInitialReport(familyId: string): Promise<void> {
    const existing = await this.analysis.listOutputs(familyId);
    // 已有任何报告输出则跳过
    if (existing.length > 0) {
      return;
    }
    await this.regenerateReport(familyId);
  }

  async regenerateReport(familyId: string): Promise<void> {
    const run = await this.analysis.createRun({
      familyId,
      analysisType: "financial_report",
      triggerSource: "manual",
    });

    const outputs = REPORT_OUTPUT_TYPES.map((outputType) => ({
      familyId,
      analysisRunId: run.id,
      outputType,
      summary: PLACEHOLDER_REPORTS[outputType] ?? FALLBACK_REPORTS[outputType],
      score: outputType === "risk_report" ? 72 : null,
      resultJson: JSON.stringify({ status: "placeholder", summary: PLACEHOLDER_REPORTS[outputType], note: "当前为本地示例数据，接入 AI 分析后将生成个性化报告。" }),
      version: 1,
    }));

    await this.analysis.completeRun(run.id, outputs);
  }

  async getLatestReport(familyId: string): Promise<FullReportViewModel | null> {
    const [risk, balance, cashflow, action] = await Promise.all(
      REPORT_OUTPUT_TYPES.map((type) => this.analysis.getLatestOutput(familyId, type)),
    );

    if (!risk && !balance && !cashflow && !action) {
      return null;
    }

    return {
      financialSummary: balance ? buildSummary(balance.outputType, balance.resultJson) : FALLBACK_REPORTS.balance_sheet,
      cashflowSummary: cashflow ? buildSummary(cashflow.outputType, cashflow.resultJson) : FALLBACK_REPORTS.cashflow_report,
      riskSummary: risk ? buildSummary(risk.outputType, risk.resultJson) : FALLBACK_REPORTS.risk_report,
      allocationSummary: "资产配置分析将在后续版本接入。",
      actionSummary: action ? buildSummary(action.outputType, action.resultJson) : FALLBACK_REPORTS.action_plan,
    };
  }
}

export const reportService = new LocalReportService(analysisRepository);
