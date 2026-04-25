import { goalRepository } from "@/db/repositories/goal-repository";
import { assetRepository } from "@/db/repositories/asset-repository";
import type { GoalProgressViewModel } from "@/types/view-models";

/**
 * 目标规划服务：计算目标进度、关联资产与目标
 */
export class LocalGoalPlanningService {
  /**
   * 获取家庭所有目标的进度信息
   * @param familyId 家庭ID
   * @returns 目标进度视图模型数组
   */
  async getGoalProgress(familyId: string): Promise<GoalProgressViewModel[]> {
    // 并行获取目标和资产数据
    const [goals, assets] = await Promise.all([
      goalRepository.listByFamily(familyId),
      assetRepository.listByFamily(familyId),
    ]);

    // 为每个目标计算进度
    return goals.map((goal) => {
      // 筛选出关联到该目标的资产（通过 goalId 字段）
      const linkedAssets = assets.filter((asset) => asset.goalId === goal.id);

      // 计算已筹资金总额
      const fundedAmount = linkedAssets.reduce(
        (sum, asset) => sum + asset.currentValue,
        0
      );

      // 计算资金缺口（不低于0）
      const fundingGap = Math.max(0, goal.targetAmount - fundedAmount);

      return {
        goalId: goal.id,
        name: goal.name,
        targetAmount: goal.targetAmount,
        fundedAmount,
        fundingGap,
        priorityScore: goal.priorityScore,
        targetDate: goal.targetDate,
      };
    });
  }

  /**
   * 将资产关联到目标
   * @param assetId 资产ID
   * @param goalId 目标ID
   */
  async linkAssetToGoal(assetId: string, goalId: string): Promise<void> {
    await assetRepository.update(assetId, { goalId });
  }
}

export const goalPlanningService = new LocalGoalPlanningService();
