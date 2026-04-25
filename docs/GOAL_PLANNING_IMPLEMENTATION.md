# GoalPlanningService 实现总结

## 实现日期
2026-04-24

## 实现内容

### 1. 核心服务实现
**文件**: `src/services/goal-planning-service.ts`

实现了 `LocalGoalPlanningService` 类,包含两个核心方法:

#### `getGoalProgress(familyId: string)`
- **功能**: 计算家庭所有目标的资金进度
- **逻辑**:
  1. 并行获取目标和资产数据
  2. 通过 `asset.goalId` 字段筛选关联到每个目标的资产
  3. 累加关联资产的 `currentValue` 作为已筹资金 (`fundedAmount`)
  4. 计算资金缺口: `Math.max(0, targetAmount - fundedAmount)`
  5. 返回符合 `GoalProgressViewModel` 接口的进度数组

#### `linkAssetToGoal(assetId: string, goalId: string)`
- **功能**: 将资产关联到指定目标
- **实现**: 调用 `assetRepository.update()` 更新资产的 `goalId` 字段

### 2. 依赖注入配置
**文件**: `src/app/providers.tsx`

- 导入 `goalPlanningService` 实例
- 在 `AppServices` 类型中添加 `goalPlanningService` 字段
- 在 `useMemo` 中注册服务,使其可通过 `useAppServices()` 全局访问

### 3. UI 集成 - 目标进度可视化
**文件**: `src/pages/goals/index.tsx`

#### 新增功能:
1. **状态管理**: 添加 `goalProgress` 状态存储目标进度数据
2. **数据加载**: 在 `loadData()` 中并行调用 `goalPlanningService.getGoalProgress()`
3. **辅助函数**: `getProgressByGoalId()` 快速查询目标进度
4. **进度条展示**: 
   - 显示已筹资金和资金缺口
   - 可视化进度条 (8px 高度,圆角)
   - 颜色编码:
     - 🟢 绿色 (#52c41a): 完成度 ≥ 100%
     - 🔵 蓝色 (#1890ff): 完成度 50%-99%
     - 🟡 黄色 (#faad14): 完成度 < 50%
   - 平滑过渡动画 (0.3s ease)
   - 显示完成度百分比

## 技术亮点

1. **性能优化**: 使用 `Promise.all()` 并行获取数据
2. **防御性编程**: 资金缺口不低于 0,进度百分比不超过 100%
3. **响应式设计**: 使用 `useMemo` 缓存 Map 查找表,避免重复计算
4. **用户体验**: 
   - 进度条颜色直观反映完成状态
   - 实时显示已筹/缺口金额
   - 平滑动画提升视觉体验

## 测试验证

### 手动测试步骤:
1. 启动开发服务器: `npm run dev`
2. 访问 `/testing` 页面
3. 点击"一键填充全部测试数据"
4. 访问 `/goals` 页面
5. 验证每个目标卡片显示:
   - ✅ 进度条
   - ✅ 已筹资金金额
   - ✅ 资金缺口金额
   - ✅ 完成度百分比
   - ✅ 正确的颜色编码

### 预期结果 (基于测试数据):
- **家庭应急金**: 已筹 ¥45,000 / 目标 ¥100,000 = 45% (黄色)
- **小明教育金**: 已筹 ¥0 / 目标 ¥600,000 = 0% (黄色)
- **养老金储备**: 已筹 ¥0 / 目标 ¥3,000,000 = 0% (黄色)
- **换房首付**: 已筹 ¥0 / 目标 ¥800,000 = 0% (黄色)

> 注意: 当前测试数据中只有"建行活期存款"关联了应急金目标,其他目标未关联资产。

## 后续优化建议

1. **资产关联 UI**: 在 AssetsPage 添加下拉选择框,允许用户手动关联资产到目标
2. **自动关联逻辑**: 根据目标类型智能推荐关联资产 (如教育金 → 低风险资产)
3. **进度通知**: 当目标完成度达到关键节点 (50%, 80%, 100%) 时提醒用户
4. **历史趋势**: 记录目标进度变化,生成折线图展示储蓄进展
5. **月度定额计算**: 根据剩余时间和缺口,计算每月需定投金额

## 相关文档
- HANDOVER.md - 第 V 节 "Service 实现状态"
- family-asset-management-domain-model.md - Goal 实体定义
- h5-mvp-frontend-architecture.md - ViewModel 设计
