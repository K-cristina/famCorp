import { memberRepository, type MemberRepository } from "@/db/repositories/member-repository";
import { cashflowRepository, type CashflowRepository } from "@/db/repositories/cashflow-repository";
import { liabilityRepository, type LiabilityRepository } from "@/db/repositories/liability-repository";
import { goalRepository, type GoalRepository } from "@/db/repositories/goal-repository";
import { assetRepository, type AssetRepository } from "@/db/repositories/asset-repository";
// ✅ 架构重构：移除 accountRepository 依赖，以 Asset 为唯一事实来源
import type { 
  CashflowProjectionResult, 
  ProjectionParams,
  YearlyCashflowProjection,
  Member,
  Cashflow,
  Liability,
  Goal,
  Asset,
} from "@/types/entities";
import { nowIso } from "@/lib/id";

export interface CashflowProjectionService {
  /**
   * 执行现金流预测
   * @param familyId 家庭ID
   * @param params 预测参数 (可选,有默认值)
   */
  project(familyId: string, params?: Partial<ProjectionParams>): Promise<CashflowProjectionResult>;
  
  /**
   * 获取或生成预测结果 (带缓存)
   */
  getOrGenerate(familyId: string, params?: Partial<ProjectionParams>): Promise<CashflowProjectionResult>;
}

const DEFAULT_PARAMS: ProjectionParams = {
  startYear: new Date().getFullYear(),
  endAge: 90,
  incomeGrowthRate: 0.03, // 3%
  inflationRate: 0.025,   // 2.5%
  investmentReturnRate: 0.04, // 4%
};

export class LocalCashflowProjectionService implements CashflowProjectionService {
  constructor(
    private readonly members: MemberRepository,
    private readonly cashflows: CashflowRepository,
    private readonly liabilities: LiabilityRepository,
    private readonly goals: GoalRepository,
    private readonly assets: AssetRepository,
    // ✅ 架构重构：移除 accounts 依赖
  ) {}

  async project(
    familyId: string, 
    params?: Partial<ProjectionParams>
  ): Promise<CashflowProjectionResult> {
    const mergedParams = { ...DEFAULT_PARAMS, ...params };
    
    // 获取所有必要数据
    const [members, cashflows, liabilities, goals, assets] = await Promise.all([
      this.members.listByFamily(familyId),
      this.cashflows.listByFamily(familyId),
      this.liabilities.listByFamily(familyId),
      this.goals.listByFamily(familyId),
      this.assets.listByFamily(familyId),
      // ✅ 架构重构：不再需要 accounts，以 Asset 为唯一事实来源
    ]);
    
    // 🔍 调试日志：打印关键数据
    console.log("[现金流预测] 原始数据统计:");
    console.log("  - 成员数:", members.length);
    console.log("  - 流水记录数:", cashflows.length);
    console.log("  - 负债数:", liabilities.length);
    console.log("  - 目标数:", goals.length);
    console.log("  - 资产数:", assets.length);
    
    // 验证数据完整性
    if (members.length === 0) {
      throw new Error("请先添加家庭成员");
    }
    
    // 计算基准值
    const baseAnnualIncome = this.calculateBaseIncome(members, cashflows);
    const baseAnnualExpense = this.calculateBaseExpense(cashflows);
    const initialCashBalance = this.calculateInitialCashBalance(assets);  // ✅ 简化：仅需 assets
    
    // 🔍 调试日志：打印基准值
    console.log("[现金流预测] 基准值计算:");
    console.log("  - 基准年收入:", baseAnnualIncome.toLocaleString());
    console.log("  - 基准年支出:", baseAnnualExpense.toLocaleString());
    console.log("  - 初始现金余额:", initialCashBalance.toLocaleString());
    console.log("  - 月结余率:", ((baseAnnualIncome - baseAnnualExpense) / baseAnnualIncome * 100).toFixed(1) + "%");
    
    // 确定预测范围
    const currentYear = mergedParams.startYear;
    const oldestMember = this.getOldestMember(members);
    const currentAge = this.calculateAge(oldestMember.birthDate);
    const endYear = currentYear + (mergedParams.endAge - currentAge);
    
    // 执行逐年预测
    const yearlyData: YearlyCashflowProjection[] = [];
    let cashBalance = initialCashBalance;
    let bankruptcyYear: number | null = null;
    
    for (let year = currentYear; year <= endYear; year++) {
      const yearsFromStart = year - currentYear;
      
      // 计算各项指标
      const income = this.calculateProjectedIncome(
        baseAnnualIncome,
        yearsFromStart,
        mergedParams.incomeGrowthRate,
        members,
        year
      );
      
      const expense = this.calculateProjectedExpense(
        baseAnnualExpense,
        yearsFromStart,
        mergedParams.inflationRate,
        goals,
        year
      );
      
      const debtPayment = this.calculateProjectedDebtPayment(
        liabilities,
        year
      );
      
      const investmentReturn = cashBalance > 0 
        ? cashBalance * mergedParams.investmentReturnRate 
        : 0;
      
      const netCashflow = income + investmentReturn - expense - debtPayment;
      cashBalance += netCashflow;
      
      const isBankruptcy = cashBalance < 0;
      if (isBankruptcy && bankruptcyYear === null) {
        bankruptcyYear = year;
      }
      
      // 🔍 调试日志：打印第一年详细计算
      if (year === currentYear) {
        console.log(`\n[现金流预测] ========== 第一年(${year})详细计算 ==========`);
        console.log("  收入:", income.toLocaleString());
        console.log("  支出:", expense.toLocaleString());
        console.log("  负债还款:", debtPayment.toLocaleString());
        console.log("  投资收益:", investmentReturn.toLocaleString());
        console.log("  净现金流:", netCashflow.toLocaleString());
        console.log("  年初现金余额:", (cashBalance - netCashflow).toLocaleString());
        console.log("  年末现金余额:", cashBalance.toLocaleString());
        console.log("  是否破产:", isBankruptcy);
        console.log(`==========================================\n`);
        
        // 检查是否有大额目标支出
        const goalPayments = goals.filter((g: Goal) => {
          if (!g.targetDate) return false;
          return new Date(g.targetDate).getFullYear() === year;
        });
        if (goalPayments.length > 0) {
          console.log("  ⚠️ 当年大额目标支出:");
          goalPayments.forEach((g: Goal) => {
            console.log("    *", g.name, ":", g.targetAmount.toLocaleString());
          });
        }
      }
      
      yearlyData.push({
        year,
        averageAge: currentAge + yearsFromStart,
        totalIncome: income + investmentReturn,
        totalExpense: expense,
        debtPayment,
        netCashflow,
        cashBalance,
        isBankruptcy,
      });
    }
    
    // 找出最低现金余额
    const minBalanceEntry = yearlyData.reduce((min, entry) => 
      entry.cashBalance < min.cashBalance ? entry : min
    );
    
    return {
      familyId,
      params: mergedParams,
      yearlyData,
      bankruptcyYear,
      minCashBalance: minBalanceEntry.cashBalance,
      minCashBalanceYear: minBalanceEntry.year,
      generatedAt: nowIso(),
    };
  }

  async getOrGenerate(
    familyId: string, 
    params?: Partial<ProjectionParams>
  ): Promise<CashflowProjectionResult> {
    // TODO: 实现缓存逻辑 (从 projection_snapshots 读取)
    // 如果缓存存在且未过期,直接返回
    // 否则调用 project() 生成新结果并保存
    
    return this.project(familyId, params);
  }

  // ==================== 私有辅助方法 ====================

  private calculateBaseIncome(members: Member[], cashflows: Cashflow[]): number {
    const last12Months = this.getLast12MonthsCashflows(cashflows);
    const totalIncome = last12Months
      .filter((cf) => cf.flowType === "income")
      .reduce((sum, cf) => sum + cf.amount, 0);
    
    // 如果流水不足,使用成员年收入
    if (totalIncome === 0) {
      return members.reduce((sum, m) => sum + m.annualIncome, 0);
    }
    
    return totalIncome;
  }

  private calculateBaseExpense(cashflows: Cashflow[]): number {
    const last12Months = this.getLast12MonthsCashflows(cashflows);
    return last12Months
      .filter((cf) => cf.flowType === "expense")
      .reduce((sum, cf) => sum + cf.amount, 0);
  }

  private calculateInitialCashBalance(assets: Asset[]): number {
    // ✅ 架构重构：简洁清晰，仅基于 Asset 计算高流动性资产
    const liquidAssets = assets
      .filter(a => a.liquidityLevel === "high")
      .reduce((sum, a) => sum + a.currentValue, 0);
    
    console.log("[现金流预测] 初始现金余额 (高流动性资产):", liquidAssets.toLocaleString());
    
    return liquidAssets;
  }

  private getOldestMember(members: Member[]): Member {
    return members.reduce((oldest: Member | null, current: Member) => {
      if (!oldest) return current;
      const oldestAge = this.calculateAge(oldest.birthDate);
      const currentAge = this.calculateAge(current.birthDate);
      return currentAge > oldestAge ? current : oldest;
    }, null) || members[0];
  }

  private calculateAge(birthDate: string | null): number {
    if (!birthDate) return 35; // 默认年龄
    const birth = new Date(birthDate);
    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      age--;
    }
    return age;
  }

  private getLast12MonthsCashflows(cashflows: Cashflow[]): Cashflow[] {
    const now = new Date();
    const twelveMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 12, 1);
    
    return cashflows.filter((cf) => {
      const date = new Date(cf.occurredAt);
      return date >= twelveMonthsAgo;
    });
  }

  private calculateProjectedIncome(
    baseIncome: number,
    yearsFromStart: number,
    growthRate: number,
    members: Member[],
    currentYear: number
  ): number {
    // 检查是否有人退休
    const hasRetired = members.some((m) => {
      const age = this.calculateAge(m.birthDate) + yearsFromStart;
      return age >= 60;
    });
    
    if (hasRetired) {
      // 退休后收入减少70%
      return baseIncome * Math.pow(1 + growthRate, yearsFromStart) * 0.3;
    }
    
    return baseIncome * Math.pow(1 + growthRate, yearsFromStart);
  }

  private calculateProjectedExpense(
    baseExpense: number,
    yearsFromStart: number,
    inflationRate: number,
    goals: Goal[],
    currentYear: number
  ): number {
    let expense = baseExpense * Math.pow(1 + inflationRate, yearsFromStart);
    
    // 添加大额目标支出
    goals.forEach((goal) => {
      if (goal.targetDate) {
        const goalYear = new Date(goal.targetDate).getFullYear();
        if (goalYear === currentYear) {
          expense += goal.targetAmount;
        }
      }
    });
    
    return expense;
  }

  private calculateProjectedDebtPayment(
    liabilities: Liability[],
    currentYear: number
  ): number {
    // ✅ 修复：只计算当前年份仍在还款期内的负债
    // 判断标准：负债的到期年份 >= 当前年份
    const activeLiabilities = liabilities.filter((l) => {
      if (!l.maturityDate) return true; // 无到期日，视为持续还款
      const maturityYear = new Date(l.maturityDate).getFullYear();
      return currentYear <= maturityYear; // 当前年份 <= 到期年份，说明还在还款期内
    });
    
    if (activeLiabilities.length === 0) {
      return 0;
    }
    
    const totalMonthlyPayment = activeLiabilities.reduce((sum, l) => sum + l.monthlyPayment, 0);
    const annualPayment = totalMonthlyPayment * 12;
    
    console.log(`[现金流预测] ${currentYear}年负债还款明细:`);
    activeLiabilities.forEach(l => {
      console.log(`  - ${l.name}: 月供¥${l.monthlyPayment.toLocaleString()} × 12 = ¥${(l.monthlyPayment * 12).toLocaleString()}`);
    });
    console.log(`  - 合计: ¥${annualPayment.toLocaleString()}`);
    
    return annualPayment;
  }
}

// 导出单例
export const cashflowProjectionService = new LocalCashflowProjectionService(
  memberRepository,
  cashflowRepository,
  liabilityRepository,
  goalRepository,
  assetRepository,
  // ✅ 架构重构：移除 accountRepository
);
