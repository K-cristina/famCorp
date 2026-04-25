import { assistantRepository, type AssistantRepository } from "@/db/repositories/assistant-repository";
import { assetRepository } from "@/db/repositories/asset-repository";
import { cashflowRepository } from "@/db/repositories/cashflow-repository";
import { goalRepository } from "@/db/repositories/goal-repository";
import { liabilityRepository } from "@/db/repositories/liability-repository";
import type {
  AssistantAnswer,
  AssistantConversationViewModel,
} from "@/types/view-models";

/* ------------------------------------------------------------------ */
/*  本地规则引擎：基于关键词匹配 + 家庭数据计算，返回结构化回答       */
/*  AI 后端接入后可替换为远程调用                                      */
/* ------------------------------------------------------------------ */

interface Rule {
  match(question: string): boolean;
  buildAnswer(familyId: string): Promise<AssistantAnswer>;
}

/** 判断问题是否包含某个关键词集合中的至少一个 */
function hits(question: string, keywords: string[]): boolean {
  const q = question.toLowerCase();
  return keywords.some((k) => q.includes(k));
}

/** 格式化金额 */
function money(n: number): string {
  return n.toLocaleString("zh-CN", { maximumFractionDigits: 0 });
}

const RULES: Rule[] = [
  // ---- 风险相关 ----
  {
    match: (q) => hits(q, ["风险", "危险", "最大问题", "隐患", "担忧"]),
    async buildAnswer(familyId) {
      const [assets, liabilities, cashflows] = await Promise.all([
        assetRepository.listByFamily(familyId),
        liabilityRepository.listByFamily(familyId),
        cashflowRepository.listByFamily(familyId),
      ]);

      const currentMonth = new Date().toISOString().slice(0, 7);
      const monthlyExpense = cashflows
        .filter((c) => c.flowType === "expense" && c.occurredAt.startsWith(currentMonth))
        .reduce((s, c) => s + c.amount, 0);

      const liquidAssets = assets
        .filter((a) => a.liquidityLevel === "high")
        .reduce((s, a) => s + a.currentValue, 0);

      const emergencyMonths = monthlyExpense > 0 ? Math.round((liquidAssets / monthlyExpense) * 10) / 10 : 0;
      const totalDebt = liabilities.reduce((s, l) => s + l.principalBalance, 0);

      const risks: string[] = [];
      if (emergencyMonths < 6) {
        risks.push(`应急金仅覆盖 ${emergencyMonths} 个月支出（建议 6 个月），缺口约 ¥${money(monthlyExpense * 6 - liquidAssets)}`);
      }
      if (liabilities.some((l) => l.liabilityType === "car_loan" && (l.interestRate ?? 0) > 0.04)) {
        risks.push("车贷利率偏高，建议有闲余资金时提前还清");
      }
      if (assets.filter((a) => a.riskLevel === "high").length > 0) {
        risks.push("高风险资产存在，需关注波动对家庭财务的影响");
      }
      if (risks.length === 0) {
        risks.push("当前未发现重大风险，家庭财务状况基本健康");
      }

      return {
        conclusion: emergencyMonths < 6
          ? `家庭最大风险是应急金不足（${emergencyMonths} 个月覆盖），建议优先补充。`
          : "当前家庭财务风险整体可控。",
        reasons: risks,
        evidence: [
          `流动资产：¥${money(liquidAssets)}`,
          `月度支出：¥${money(monthlyExpense)}`,
          `总负债：¥${money(totalDebt)}`,
          `应急金覆盖月数：${emergencyMonths}`,
        ],
        suggestedActions:
          emergencyMonths < 6
            ? [`每月额外储蓄 ¥${money(Math.ceil((monthlyExpense * 6 - liquidAssets) / 6))}，6 个月内补足应急金`]
            : ["继续保持当前财务纪律，定期检视资产配置"],
      };
    },
  },

  // ---- 还贷 vs 投资 ----
  {
    match: (q) => hits(q, ["还贷", "贷款", "提前还"]) && hits(q, ["投资", "理财", "先还"]),
    async buildAnswer(familyId) {
      const liabilities = await liabilityRepository.listByFamily(familyId);
      const assets = await assetRepository.listByFamily(familyId);

      const loans = liabilities.filter((l) => ["mortgage", "car_loan"].includes(l.liabilityType));
      const highInterestLoans = loans.filter((l) => (l.interestRate ?? 0) > 0.04);
      const investmentAssets = assets.filter((a) => a.riskLevel === "high");
      const avgReturn = investmentAssets.length > 0
        ? investmentAssets.reduce((s, a) => s + (a.expectedReturnRate ?? 0), 0) / investmentAssets.length
        : 0;

      const shouldPayFirst = highInterestLoans.length > 0 && avgReturn < 0.04;

      return {
        conclusion: shouldPayFirst
          ? "建议优先偿还高利率贷款（利率 > 4%），因为投资收益难以覆盖利息成本。"
          : "在保持应急金充足的前提下，可适度投资理财，不必急于提前还贷。",
        reasons: [
          highInterestLoans.length > 0
            ? `有 ${highInterestLoans.length} 笔贷款利率超过 4%，利息成本较高`
            : "当前贷款利率合理，低于投资预期回报",
          investmentAssets.length > 0
            ? `当前投资组合预期收益率约 ${(avgReturn * 100).toFixed(1)}%`
            : "当前缺少投资资产，建议建立基础投资组合",
        ],
        evidence: [
          ...loans.map((l) => `${l.name}：本金 ¥${money(l.principalBalance)}，利率 ${((l.interestRate ?? 0) * 100).toFixed(1)}%`),
        ],
        suggestedActions: shouldPayFirst
          ? ["优先还清车贷等高利率贷款", "保留 6 个月应急金后再考虑投资"]
          : ["每月结余按比例分配：60% 储蓄/还贷 + 40% 投资", "关注低风险固收类产品作为起步"],
      };
    },
  },

  // ---- 教育金 ----
  {
    match: (q) => hits(q, ["教育", "上学", "学费", "教育金", "小孩", "孩子"]),
    async buildAnswer(familyId) {
      const goals = await goalRepository.listByFamily(familyId);
      const eduGoals = goals.filter((g) => g.goalType === "education");

      if (eduGoals.length === 0) {
        return {
          conclusion: "尚未设置教育金目标，建议先在「目标管理」中创建。",
          reasons: ["没有教育金目标数据，无法进行缺口分析"],
          evidence: [],
          suggestedActions: ["前往「目标管理」添加教育金目标", "填写目标金额和预计入学时间"],
        };
      }

      const eduGoal = eduGoals[0];
      const yearsLeft = eduGoal.targetDate
        ? Math.max(0, Math.round((new Date(eduGoal.targetDate).getTime() - Date.now()) / (365.25 * 24 * 3600 * 1000)))
        : null;
      const monthlyNeeded = yearsLeft && yearsLeft > 0
        ? Math.ceil(eduGoal.targetAmount / (yearsLeft * 12))
        : null;

      return {
        conclusion: eduGoal.fundingGap > 0
          ? `教育金目标「${eduGoal.name}」当前缺口 ¥${money(eduGoal.fundingGap)}，${yearsLeft ? `距目标还有 ${yearsLeft} 年，每月需定投约 ¥${money(monthlyNeeded ?? 0)}。` : "建议尽早开始储备。"}`
          : `教育金目标「${eduGoal.name}」资金充足，当前进度良好。`,
        reasons: [
          `目标金额：¥${money(eduGoal.targetAmount)}`,
          eduGoal.fundingGap > 0 ? `当前缺口：¥${money(eduGoal.fundingGap)}` : "资金已达标",
          yearsLeft ? `距目标年限：${yearsLeft} 年` : "未设目标时间",
        ],
        evidence: [
          `目标名称：${eduGoal.name}`,
          `优先级评分：${eduGoal.priorityScore}/100`,
          `刚性程度：${eduGoal.rigidityType === "mandatory" ? "刚性需求" : "弹性需求"}`,
        ],
        suggestedActions: eduGoal.fundingGap > 0
          ? [
              ...(monthlyNeeded ? [`每月定投 ¥${money(monthlyNeeded)} 到教育金专户`] : []),
              "选择低风险、期限匹配的固收或指数基金",
              "考虑教育金保险锁定部分资金",
            ]
          : ["教育金已充足，可关注资金增值效率"],
      };
    },
  },

  // ---- 保险/保障 ----
  {
    match: (q) => hits(q, ["保险", "保障", "重疾", "医疗"]),
    async buildAnswer(_familyId) {
      return {
        conclusion: "建议检视家庭保险配置，重点关注经济支柱的重疾险和定期寿险。",
        reasons: [
          "经济支柱（主要收入来源）一旦发生重疾或意外，会对家庭现金流造成毁灭性打击",
          "房贷等刚性负债意味着需要足额寿险覆盖",
          "子女教育金是刚性需求，需确保不受家庭变故影响",
        ],
        evidence: ["当前为基础保障阶段，详细保障缺口分析需接入保险数据"],
        suggestedActions: [
          "优先为家庭经济支柱配置重疾险（保额 ≥ 年收入 3 倍）",
          "配置定期寿险（保额覆盖房贷 + 3 年生活费）",
          "为子女配置意外险和医疗险",
        ],
      };
    },
  },

  // ---- 养老 ----
  {
    match: (q) => hits(q, ["养老", "退休", "养老金"]),
    async buildAnswer(familyId) {
      const goals = await goalRepository.listByFamily(familyId);
      const retirementGoals = goals.filter((g) => g.goalType === "retirement");

      if (retirementGoals.length === 0) {
        return {
          conclusion: "尚未设置养老金目标。建议尽早规划，利用复利效应积累。",
          reasons: ["没有养老金目标数据，无法进行缺口分析"],
          evidence: [],
          suggestedActions: ["前往「目标管理」添加养老金储备目标", "建议目标金额为退休后年支出的 25 倍（4% 法则）"],
        };
      }

      const goal = retirementGoals[0];
      return {
        conclusion: `养老金目标「${goal.name}」需要储备 ¥${money(goal.targetAmount)}${goal.fundingGap > 0 ? `，当前缺口 ¥${money(goal.fundingGap)}。` : "，资金储备进展良好。"}`,
        reasons: [
          `目标金额：¥${money(goal.targetAmount)}`,
          goal.fundingGap > 0 ? `缺口：¥${money(goal.fundingGap)}` : "已达标",
          "养老金储备宜早不宜迟，复利效应随时间显著放大",
        ],
        evidence: [`优先级评分：${goal.priorityScore}/100`],
        suggestedActions: [
          "开设养老金定投账户，每月固定投入",
          "配置长期稳健型资产（债券基金 + 宽基指数）",
          "利用公积金和企业年金等政策工具",
        ],
      };
    },
  },

  // ---- 通用财务状况 ----
  {
    match: (q) => hits(q, ["怎么样", "好不好", "财务", "总览", "整体", "状况"]),
    async buildAnswer(familyId) {
      const [assets, liabilities, cashflows] = await Promise.all([
        assetRepository.listByFamily(familyId),
        liabilityRepository.listByFamily(familyId),
        cashflowRepository.listByFamily(familyId),
      ]);

      const currentMonth = new Date().toISOString().slice(0, 7);
      const monthIncome = cashflows
        .filter((c) => c.flowType === "income" && c.occurredAt.startsWith(currentMonth))
        .reduce((s, c) => s + c.amount, 0);
      const monthExpense = cashflows
        .filter((c) => c.flowType === "expense" && c.occurredAt.startsWith(currentMonth))
        .reduce((s, c) => s + c.amount, 0);
      const totalAssets = assets.reduce((s, a) => s + a.currentValue, 0);
      const totalLiabilities = liabilities.reduce((s, l) => s + l.principalBalance, 0);
      const netWorth = totalAssets - totalLiabilities;
      const surplusRate = monthIncome > 0 ? Math.round((monthIncome - monthExpense) / monthIncome * 100) : 0;

      return {
        conclusion: surplusRate >= 30
          ? `家庭财务状况良好，本月结余率 ${surplusRate}%，净资产 ¥${money(netWorth)}。`
          : `本月结余率 ${surplusRate}%，建议控制支出提升储蓄能力。`,
        reasons: [
          `本月收入 ¥${money(monthIncome)}，支出 ¥${money(monthExpense)}`,
          `结余率 ${surplusRate}%（建议 ≥ 30%）`,
          `净资产 ¥${money(netWorth)}`,
        ],
        evidence: [
          `总资产：¥${money(totalAssets)}`,
          `总负债：¥${money(totalLiabilities)}`,
          `资产负债率：${totalAssets > 0 ? Math.round(totalLiabilities / totalAssets * 100) : 0}%`,
        ],
        suggestedActions:
          surplusRate < 30
            ? ["梳理支出结构，减少非必要消费", "设定每月储蓄目标并自动转入专用账户"]
            : ["将结余按比例分配到各目标储备", "定期检视资产配置是否与目标匹配"],
      };
    },
  },
];

/** 兜底回答：未命中任何规则时返回 */
async function fallbackAnswer(question: string): Promise<AssistantAnswer> {
  return {
    conclusion: "感谢你的提问。这个问题暂时需要 AI 深度分析，本地规则引擎还无法完整回答。",
    reasons: [
      "当前使用的是本地规则引擎，仅支持风险、还贷、教育金、保险、养老、整体财务状况等话题。",
    ],
    evidence: [`你的问题："${question}"`],
    suggestedActions: [
      "试试问我关于风险、还贷、教育金、保险或养老的问题",
      "AI 后端接入后可以回答更多个性化问题",
    ],
  };
}

/* ------------------------------------------------------------------ */
/*  Service 实现                                                       */
/* ------------------------------------------------------------------ */

export class LocalAssistantService {
  constructor(private readonly assistant: AssistantRepository) {}

  async askQuestion(familyId: string, question: string): Promise<AssistantAnswer> {
    // 1. 获取或创建会话
    let session = await this.assistant.getLatestSession(familyId);
    if (!session || session.endedAt !== null) {
      session = await this.assistant.createSession({ familyId });
    }

    // 2. 写入用户消息
    try {
      await this.assistant.appendMessage({
        sessionId: session.id,
        familyId,
        role: "user",
        messageText: question,
      });
    } catch (err) {
      console.warn("[Assistant] Failed to save user message:", err);
    }

    // 3. 匹配规则引擎
    let answer: AssistantAnswer;
    try {
      const matched = RULES.find((r) => r.match(question));
      answer = matched
        ? await matched.buildAnswer(familyId)
        : await fallbackAnswer(question);
    } catch (err) {
      console.error("[Assistant] Rule engine failed:", err);
      answer = await fallbackAnswer(question);
    }

    // 4. 写入助手回答
    try {
      await this.assistant.appendMessage({
        sessionId: session.id,
        familyId,
        role: "assistant",
        messageText: answer.conclusion,
        structuredPayloadJson: JSON.stringify(answer),
      });
    } catch (err) {
      console.warn("[Assistant] Failed to save assistant message:", err);
    }

    return answer;
  }

  async getConversation(familyId: string): Promise<AssistantConversationViewModel> {
    const session = await this.assistant.getLatestSession(familyId);
    if (!session) {
      return { sessionId: null, messages: [] };
    }
    const messages = await this.assistant.listMessages(session.id);
    return {
      sessionId: session.id,
      messages: messages.map((m) => ({
        id: m.id,
        role: m.role,
        text: m.messageText,
        createdAt: m.createdAt,
      })),
    };
  }
}

export const assistantService = new LocalAssistantService(assistantRepository);
