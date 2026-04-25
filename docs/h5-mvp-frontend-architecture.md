# 手机 H5 MVP：页面信息架构、前端数据层接口与文件架构

## 1. 目标

这份设计不是产品说明，而是开发输入。

目标是让当前 MVP 可以直接开始前端开发，并满足：

- 手机 H5 优先
- 本地优先存储
- 可快速转发测试
- 支持后续接 AI 分析
- 后续可迁移到 App 或云端

## 2. MVP 交付边界

首版只做一个家庭、一个本地用户，不做注册登录，不做多人同步。

首版能力只保留 6 个：

1. 家庭初始化建档
2. 家庭成员管理
3. 资产负债录入
4. 现金流录入与汇总
5. 目标录入与缺口展示
6. 风险与配置报告 + CFO 问答

## 3. 页面信息架构

建议采用手机 H5 的 4 个一级导航。

1. 首页
2. 资产
3. 目标
4. 我的

风险报告和 CFO 问答从首页进入，不单独做底部一级 tab。

## 4. 页面结构

## 4.1 启动页 `/`

作用：

- 判断是否已有本地家庭数据
- 决定进入初始化向导还是首页

状态：

- 无数据：跳转 `/onboarding`
- 有数据：跳转 `/home`

## 4.2 初始化向导 `/onboarding`

分 4 步。

### Step 1 家庭基础信息

字段：

- 家庭名称
- 家庭阶段
- 主要决策方式
- 基础币种

动作：

- 下一步

### Step 2 家庭成员

字段：

- 姓名
- 角色
- 出生日期
- 就业状态
- 年收入
- 风险偏好

动作：

- 添加成员
- 编辑成员
- 删除成员
- 下一步

### Step 3 资产负债

字段：

- 账户
- 资产
- 负债

动作：

- 添加账户
- 添加资产
- 添加负债
- 下一步

### Step 4 家庭目标

字段：

- 目标名称
- 目标类型
- 目标金额
- 目标时间
- 优先级
- 对应成员

动作：

- 添加目标
- 完成建档

完成后：

- 自动触发一次 `financial_report` 和 `risk_scan`
- 跳转 `/home`

## 4.3 首页 `/home`

定位：家庭驾驶舱。

模块建议：

- 顶部家庭卡片
- 家庭净资产概览
- 本月现金流概览
- 风险提示卡
- 目标进度卡
- 本月建议动作
- 入口区：体检报告、配置建议、CFO 问答

核心卡片字段：

### 家庭概览卡

- 家庭名称
- 家庭阶段
- 总资产
- 总负债
- 净资产

### 现金流卡

- 本月收入
- 本月支出
- 本月结余

### 风险卡

- 风险评分
- Top 3 风险

### 目标卡

- 目标数
- 最紧急目标
- 总资金缺口

### 动作卡

- 3 条最高优先级建议

## 4.4 资产页 `/assets`

分 4 个分段：

- 账户
- 资产
- 负债
- 流水

### 账户列表

显示：

- 名称
- 类型
- 余额

### 资产列表

显示：

- 名称
- 资产类型
- 四桶分类
- 当前价值
- 关联目标

### 负债列表

显示：

- 名称
- 类型
- 剩余本金
- 月供

### 流水列表

显示：

- 时间
- 分类
- 金额
- 收入/支出标签

动作：

- 新增
- 编辑
- 删除
- 按月筛选

## 4.5 目标页 `/goals`

展示：

- 目标列表
- 每个目标的已筹集金额
- 资金缺口
- 目标优先级
- 受益成员

单个目标详情页 `/goals/:id`：

- 基础信息
- 责任成员
- 支撑资产
- 目标缺口
- AI 配置建议

## 4.6 体检报告页 `/reports`

展示最近一次分析结果。

模块：

- 财务总览
- 现金流诊断
- 风险诊断
- 资产配置建议
- 本月行动计划

动作：

- 重新生成报告
- 分享截图

## 4.7 CFO 问答页 `/assistant`

展示：

- 历史问答
- 快捷问题
- 输入框

快捷问题建议：

- 我们家现在最大的风险是什么
- 先还贷还是先投资
- 教育金准备够不够
- 哪项支出最该控制

问答结果结构：

- 结论
- 原因
- 数据依据
- 建议动作

## 4.8 我的 `/me`

首版只放轻量内容：

- 本地数据状态
- 导出数据
- 清空本地数据
- 关于产品

## 5. 关键用户流

## 5.1 首次使用

1. 打开 H5
2. 进入初始化向导
3. 建立家庭、成员、资产负债、目标
4. 自动生成首份体检报告
5. 进入首页查看建议

## 5.2 日常记账

1. 首页进入资产页
2. 新增流水
3. 返回首页更新本月收支

## 5.3 看建议

1. 首页进入体检报告
2. 查看风险与配置建议
3. 接受一条推荐动作

## 5.4 问 CFO

1. 首页进入问答页
2. 输入问题
3. 系统读取本地数据和最近分析
4. 调 AI 接口
5. 写回 `assistant_messages` 和 `analysis_outputs`

## 6. 状态管理建议

建议分 3 类状态。

### UI 状态

例如：

- 当前 tab
- 弹窗开关
- 筛选条件
- 表单状态

这类状态放页面本地或轻量全局 store。

### 领域状态

例如：

- 当前家庭
- 当前成员列表
- 当前资产负债
- 当前目标

这类状态来自本地 repository 查询结果。

### 异步任务状态

例如：

- 正在生成报告
- 正在调用 AI
- 是否同步成功

这类状态由 service 层统一管理。

## 7. 前端数据层设计

建议前端按 5 层拆。

1. `db`
2. `repositories`
3. `services`
4. `agents` 或 `ai`
5. `features`

## 8. 本地数据层接口设计

下面的接口是推荐的 TypeScript 设计方向。

## 8.1 DB Adapter

职责：

- 封装本地存储驱动
- 当前可接 IndexedDB
- 后续可换 SQLite WASM

```ts
export interface DBAdapter {
  init(): Promise<void>;
  clearAll(): Promise<void>;
  transaction<T>(fn: () => Promise<T>): Promise<T>;
}
```

如果是表仓储模式，不一定暴露通用 SQL，而是通过 repository 操作。

## 8.2 Repository 接口

每张核心表一个 repository。

### FamilyRepository

```ts
export interface FamilyRepository {
  getCurrentFamily(): Promise<Family | null>;
  createFamily(input: CreateFamilyInput): Promise<Family>;
  updateFamily(id: string, patch: UpdateFamilyInput): Promise<Family>;
}
```

### MemberRepository

```ts
export interface MemberRepository {
  listByFamily(familyId: string): Promise<Member[]>;
  getById(id: string): Promise<Member | null>;
  create(input: CreateMemberInput): Promise<Member>;
  update(id: string, patch: UpdateMemberInput): Promise<Member>;
  remove(id: string): Promise<void>;
}
```

### GoalRepository

```ts
export interface GoalRepository {
  listByFamily(familyId: string): Promise<Goal[]>;
  getById(id: string): Promise<Goal | null>;
  create(input: CreateGoalInput): Promise<Goal>;
  update(id: string, patch: UpdateGoalInput): Promise<Goal>;
  remove(id: string): Promise<void>;
}
```

### AccountRepository

```ts
export interface AccountRepository {
  listByFamily(familyId: string): Promise<Account[]>;
  create(input: CreateAccountInput): Promise<Account>;
  update(id: string, patch: UpdateAccountInput): Promise<Account>;
  remove(id: string): Promise<void>;
}
```

### AssetRepository

```ts
export interface AssetRepository {
  listByFamily(familyId: string): Promise<Asset[]>;
  create(input: CreateAssetInput): Promise<Asset>;
  update(id: string, patch: UpdateAssetInput): Promise<Asset>;
  remove(id: string): Promise<void>;
}
```

### LiabilityRepository

```ts
export interface LiabilityRepository {
  listByFamily(familyId: string): Promise<Liability[]>;
  create(input: CreateLiabilityInput): Promise<Liability>;
  update(id: string, patch: UpdateLiabilityInput): Promise<Liability>;
  remove(id: string): Promise<void>;
}
```

### CashflowRepository

```ts
export interface CashflowRepository {
  listByFamily(familyId: string, query?: CashflowQuery): Promise<Cashflow[]>;
  create(input: CreateCashflowInput): Promise<Cashflow>;
  update(id: string, patch: UpdateCashflowInput): Promise<Cashflow>;
  remove(id: string): Promise<void>;
  getMonthlySummary(familyId: string, month: string): Promise<MonthlyCashflowSummary>;
}
```

### AnalysisRepository

```ts
export interface AnalysisRepository {
  createRun(input: CreateAnalysisRunInput): Promise<AnalysisRun>;
  completeRun(runId: string, outputs: CreateAnalysisOutputInput[]): Promise<void>;
  listOutputs(familyId: string, type?: AnalysisOutputType): Promise<AnalysisOutput[]>;
  getLatestOutput(familyId: string, type: AnalysisOutputType): Promise<AnalysisOutput | null>;
}
```

### AssistantRepository

```ts
export interface AssistantRepository {
  createSession(input: CreateAssistantSessionInput): Promise<AssistantSession>;
  listMessages(sessionId: string): Promise<AssistantMessage[]>;
  appendMessage(input: CreateAssistantMessageInput): Promise<AssistantMessage>;
  getLatestSession(familyId: string): Promise<AssistantSession | null>;
}
```

## 9. Service 层接口设计

Service 层不直接面向表，而是面向业务能力。

## 9.1 OnboardingService

```ts
export interface OnboardingService {
  bootstrapFamily(payload: BootstrapFamilyPayload): Promise<{ familyId: string }>;
  hasCompletedOnboarding(): Promise<boolean>;
}
```

作用：

- 一次性创建家庭初始化数据
- 完成后触发首轮分析

## 9.2 DashboardService

```ts
export interface DashboardService {
  getDashboard(familyId: string): Promise<DashboardViewModel>;
}
```

聚合：

- 家庭信息
- 资产负债汇总
- 月度现金流
- 风险摘要
- 目标摘要
- 推荐动作

## 9.3 ReportService

```ts
export interface ReportService {
  generateInitialReport(familyId: string): Promise<void>;
  regenerateReport(familyId: string): Promise<void>;
  getLatestReport(familyId: string): Promise<FullReportViewModel | null>;
}
```

## 9.4 GoalPlanningService

```ts
export interface GoalPlanningService {
  getGoalProgress(familyId: string): Promise<GoalProgressViewModel[]>;
  linkAssetToGoal(assetId: string, goalId: string): Promise<void>;
}
```

## 9.5 AssistantService

```ts
export interface AssistantService {
  askQuestion(familyId: string, question: string): Promise<AssistantAnswer>;
  getConversation(familyId: string): Promise<AssistantConversationViewModel>;
}
```

## 10. AI 调用边界

AI 不直接操作页面，也不直接操作 IndexedDB。

建议调用链：

1. 页面触发 action
2. Service 聚合本地数据
3. 构造结构化 payload
4. 调用远端 AI API
5. 结果写回 `analysis_outputs` / `assistant_messages`
6. 页面重新读取本地数据展示

这样做的好处：

- 页面逻辑更轻
- AI 替换成本低
- 结果可追踪

## 11. 推荐 ViewModel 设计

UI 层不要直接吃数据库实体，建议通过 selector 或 service 输出 ViewModel。

例如首页使用：

```ts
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
```

## 12. MVP 文件架构

建议基于 `React + Vite + TypeScript`。

```text
src/
  app/
    router.tsx
    providers.tsx
    store.ts
  pages/
    launch/
      index.tsx
    onboarding/
      index.tsx
      steps/
        family-step.tsx
        members-step.tsx
        finance-step.tsx
        goals-step.tsx
    home/
      index.tsx
    assets/
      index.tsx
      sections/
        accounts-section.tsx
        assets-section.tsx
        liabilities-section.tsx
        cashflows-section.tsx
    goals/
      index.tsx
      goal-detail.tsx
    reports/
      index.tsx
    assistant/
      index.tsx
    me/
      index.tsx
  features/
    family/
      components/
      hooks/
      services/
    members/
      components/
      hooks/
      services/
    assets/
      components/
      hooks/
      services/
    goals/
      components/
      hooks/
      services/
    reports/
      components/
      hooks/
      services/
    assistant/
      components/
      hooks/
      services/
  components/
    ui/
    cards/
    forms/
    charts/
  db/
    adapter/
      indexeddb-adapter.ts
    schema/
      schema-sqlite.sql
    repositories/
      family-repository.ts
      member-repository.ts
      goal-repository.ts
      account-repository.ts
      asset-repository.ts
      liability-repository.ts
      cashflow-repository.ts
      analysis-repository.ts
      assistant-repository.ts
  services/
    onboarding-service.ts
    dashboard-service.ts
    report-service.ts
    goal-planning-service.ts
    assistant-service.ts
  ai/
    api/
      client.ts
      report-api.ts
      assistant-api.ts
    mappers/
      report-payload.ts
      assistant-payload.ts
  lib/
    uuid.ts
    date.ts
    money.ts
    validation.ts
  types/
    entities.ts
    inputs.ts
    view-models.ts
    api.ts
  mock/
    seed.ts
  styles/
    tokens.css
    global.css
  main.tsx
```

## 13. 实体类型建议

建议至少有 4 类 TypeScript 类型文件：

- `entities.ts`：数据库实体
- `inputs.ts`：创建和更新入参
- `view-models.ts`：页面展示模型
- `api.ts`：AI API 入参与出参

## 14. 开发顺序建议

为了最快看到结果，建议按下面顺序做。

### 第 1 批

- 路由骨架
- 启动页
- 初始化向导
- 本地数据库适配层
- `families`、`members`、`goals` 基础 CRUD

### 第 2 批

- 资产页
- `accounts`、`assets`、`liabilities`、`cashflows` CRUD
- 首页基础汇总

### 第 3 批

- 报告页
- `analysis_runs`、`analysis_outputs`
- 本地计算版 dashboard

### 第 4 批

- AI 报告生成
- CFO 问答
- 推荐动作闭环

## 15. 测试建议

至少做 3 类测试。

### 单元测试

- repository
- service
- 关键聚合计算

### 组件测试

- 初始化向导
- 首页卡片
- 目标详情

### 冒烟测试

- 首次建档
- 新增一条流水
- 生成一份报告
- 提问一次 CFO

## 16. 现在就可以进入开发的最小任务包

如果今天就开始写代码，我建议第一轮只做：

1. `router + pages` 骨架
2. `entities.ts / inputs.ts / view-models.ts`
3. `indexeddb-adapter.ts`
4. `family/member/goal` 三个 repository
5. `/onboarding` 和 `/home` 两页

做到这里，就已经能跑出第一个可演示版本。
