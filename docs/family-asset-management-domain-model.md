# 家庭资产管理 MVP：领域模型与数据库设计

## 1. 设计目标

这一版只服务 MVP，不追求一步到位覆盖所有家庭办公室场景，而是保证先支撑下面这个闭环：

- 建立家庭画像
- 录入资产、负债、收支
- 形成家庭财务报表
- 计算核心风险指标
- 生成目标导向配置建议
- 支持家庭 CFO 问答调用结构化数据

因此，领域模型必须优先满足三件事：

1. 能表达“家庭成员差异”
2. 能表达“家庭目标优先级”
3. 能表达“资产为谁服务、服务什么目标”

## 2. 建模原则

### 2.1 核心主线：人-事-钱

MVP 不以“账户中心”建模，而以三类对象联动建模：

- 人：家庭成员、角色、责任、生命周期
- 事：家庭目标、决策事项、风险事件
- 钱：账户、资产、负债、现金流、配置建议

### 2.2 三类 ID 设计

建议所有核心表统一使用：

- `id`：UUID，业务主键
- `family_id`：家庭主键，用于多租户隔离
- `created_at` / `updated_at`：审计字段

如后期要支持软删除，可统一加入：

- `deleted_at`

### 2.3 MVP 与后续版本边界

MVP 先做：

- 单家庭
- 手工录入为主
- 单币种为主
- 快照式资产视图
- 月度现金流
- 规则驱动风险评分

后续版本再做：

- 银行/券商自动同步
- 多币种
- 更细颗粒度总账
- 家庭会议流程审批
- 多版本配置方案比较

## 3. 领域模型总览

MVP 建议拆成 8 个核心聚合。

1. Family：家庭主体
2. Member：家庭成员
3. Account：账户
4. Asset：资产
5. Liability：负债
6. Cashflow：收支流水
7. Goal：家庭目标
8. Analysis：风险、报表、配置建议结果

其中最重要的关系如下：

- 一个 `Family` 有多个 `Member`
- 一个 `Family` 有多个 `Account`
- 一个 `Account` 可承载多个 `Cashflow`
- 一个 `Family` 有多个 `Asset` 和 `Liability`
- 一个 `Goal` 可关联多个 `Member`
- 一个 `Goal` 可被多个 `Asset` 支撑
- 一个 `Analysis` 来自某次计算任务，对应某个家庭当前状态

## 4. 核心实体设计

## 4.1 家庭主体：families

代表一个家庭治理单元。

### 表结构建议

- `id`
- `name`
- `family_stage`
- `base_currency`
- `country_code`
- `timezone`
- `decision_mode`
- `status`
- `created_at`
- `updated_at`

### 字段说明

- `family_stage`：如新婚、育儿、教育、养老
- `decision_mode`：如共同决策、主决策人、协商制
- `status`：active / archived

### 为什么需要这张表

它是所有数据的归属根节点，也为后续多家庭、多租户扩展留接口。

## 4.2 家庭成员：members

成员不是附属字段，而是整个系统最核心的实体之一。

### 表结构建议

- `id`
- `family_id`
- `name`
- `role_in_family`
- `birth_date`
- `gender`
- `marital_role`
- `is_primary_contact`
- `employment_status`
- `annual_income`
- `income_stability_score`
- `risk_preference`
- `health_status`
- `dependency_level`
- `care_responsibility_level`
- `notes`
- `created_at`
- `updated_at`

### 关键业务含义

- `income_stability_score`：用于风险评分
- `dependency_level`：表示是否为被抚养/依赖成员
- `care_responsibility_level`：表示照护负担强度
- `risk_preference`：不是直接决定投资，而是配置建议参考变量之一

### 枚举建议

- `role_in_family`：self / spouse / child / parent / other
- `employment_status`：employed / self_employed / retired / student / unemployed
- `risk_preference`：conservative / balanced / growth

## 4.3 家庭目标：goals

目标是连接“人”和“钱”的中间层，是本产品与普通记账软件的关键差异。

### 表结构建议

- `id`
- `family_id`
- `name`
- `goal_type`
- `target_amount`
- `target_date`
- `priority_score`
- `rigidity_type`
- `target_member_id`
- `owner_member_id`
- `current_funded_amount`
- `funding_gap`
- `status`
- `description`
- `created_at`
- `updated_at`

### 字段说明

- `goal_type`：education / retirement / housing / emergency / travel / business / care
- `rigidity_type`：mandatory / important / optional
- `target_member_id`：这个目标主要为谁服务
- `owner_member_id`：这个目标由谁主要负责推进

### 建议

`funding_gap` 可以作为缓存字段保存，也可以实时计算。MVP 阶段可保存，便于展示和问答。

## 4.4 家庭账户：accounts

账户是资金载体，不是业务核心，但它是现金流归集入口。

### 表结构建议

- `id`
- `family_id`
- `name`
- `account_type`
- `institution_name`
- `currency`
- `owner_member_id`
- `current_balance`
- `liquidity_level`
- `is_joint_account`
- `status`
- `created_at`
- `updated_at`

### 枚举建议

- `account_type`：cash / debit / credit / brokerage / pension / insurance_cash_value / other
- `liquidity_level`：high / medium / low

## 4.5 家庭资产：assets

MVP 不做复杂持仓引擎，先做资产主表 + 分类字段。

### 表结构建议

- `id`
- `family_id`
- `account_id`
- `name`
- `asset_type`
- `asset_bucket`
- `owner_member_id`
- `current_value`
- `cost_basis`
- `currency`
- `expected_return_rate`
- `risk_level`
- `liquidity_level`
- `goal_id`
- `is_pledged`
- `notes`
- `created_at`
- `updated_at`

### 关键字段

- `asset_type`：cash / deposit / bond / fund / stock / house / insurance / pension / gold / other
- `asset_bucket`：survival / stability / growth / legacy
- `goal_id`：MVP 先支持一个资产主要服务一个目标

### 为什么这样设计

MVP 重点不是交易级投研，而是“资产用于什么目标”。所以 `asset_bucket` 和 `goal_id` 非常重要。

## 4.6 家庭负债：liabilities

### 表结构建议

- `id`
- `family_id`
- `name`
- `liability_type`
- `owner_member_id`
- `principal_balance`
- `interest_rate`
- `monthly_payment`
- `maturity_date`
- `secured_by_asset_id`
- `purpose`
- `risk_level`
- `created_at`
- `updated_at`

### 枚举建议

- `liability_type`：mortgage / consumer_loan / car_loan / business_loan / credit_card / private_loan / other

### 关键点

`secured_by_asset_id` 可以把房贷和房产连起来，后续便于算净值和风险。

## 4.7 收支流水：cashflows

这是家庭报表的基础来源。

### 表结构建议

- `id`
- `family_id`
- `account_id`
- `member_id`
- `flow_type`
- `category_level_1`
- `category_level_2`
- `amount`
- `currency`
- `occurred_at`
- `is_recurring`
- `counterparty`
- `notes`
- `source`
- `created_at`
- `updated_at`

### 枚举建议

- `flow_type`：income / expense / transfer
- `source`：manual / import / ai_inferred

### 一级分类建议

收入：

- salary
- business
- investment
- rental
- transfer_in

支出：

- housing
- food
- transport
- education
- medical
- insurance
- childcare
- eldercare
- debt_payment
- discretionary

### MVP 做法

不做严格借贷记账，先做“分类现金流 + 月度聚合”即可支持 MVP 报表和风险分析。

## 4.8 家庭关系与责任映射：member_goal_links

这张表很重要，用来表达目标和成员不是一对一关系。

### 表结构建议

- `id`
- `family_id`
- `member_id`
- `goal_id`
- `relation_type`
- `responsibility_weight`
- `benefit_weight`
- `created_at`
- `updated_at`

### 关系类型

- `relation_type`：owner / beneficiary / supporter / dependent

### 价值

它能表达：

- 孩子的教育目标由父母共同承担
- 老人的医疗目标由子女支持
- 养老目标是夫妻共同受益

## 4.9 分析任务：analysis_runs

AI 和规则引擎每次分析都应该有记录，方便审计和回溯。

### 表结构建议

- `id`
- `family_id`
- `analysis_type`
- `input_snapshot_version`
- `status`
- `trigger_source`
- `started_at`
- `completed_at`
- `created_at`
- `updated_at`

### 枚举建议

- `analysis_type`：financial_report / risk_scan / allocation_plan / qa_session
- `trigger_source`：manual / scheduled / agent / system_event

## 4.10 分析结果：analysis_outputs

保存结构化输出，支持页面展示和问答引用。

### 表结构建议

- `id`
- `analysis_run_id`
- `family_id`
- `output_type`
- `summary`
- `score`
- `result_json`
- `version`
- `created_at`

### output_type 建议

- balance_sheet
- cashflow_report
- risk_report
- allocation_recommendation
- action_plan
- qa_answer

### 为什么用 JSON

MVP 阶段分析结果迭代很快，用 `result_json` 可以减少频繁改表。

## 5. 辅助实体建议

下面这些表不是 MVP 必须首发，但建议预留。

## 5.1 配置建议动作表：recommended_actions

用于记录系统建议是否被采纳。

- `id`
- `family_id`
- `analysis_run_id`
- `title`
- `action_type`
- `priority_level`
- `status`
- `due_date`
- `owner_member_id`
- `payload_json`
- `created_at`
- `updated_at`

## 5.2 规则命中记录表：rule_hits

用于解释为什么给出某个风险或建议。

- `id`
- `family_id`
- `analysis_run_id`
- `rule_code`
- `rule_name`
- `severity`
- `evidence_json`
- `created_at`

## 5.3 AI 会话表：assistant_sessions

用于保存家庭 CFO 问答上下文。

- `id`
- `family_id`
- `session_type`
- `started_at`
- `ended_at`
- `created_at`

## 5.4 AI 消息表：assistant_messages

- `id`
- `session_id`
- `role`
- `message_text`
- `structured_payload_json`
- `created_at`

## 6. 表关系建议

下面是 MVP 的主关系。

```mermaid
erDiagram
    families ||--o{ members : has
    families ||--o{ accounts : owns
    families ||--o{ assets : holds
    families ||--o{ liabilities : owes
    families ||--o{ cashflows : records
    families ||--o{ goals : sets
    families ||--o{ analysis_runs : triggers
    members ||--o{ accounts : owns
    members ||--o{ assets : owns
    members ||--o{ liabilities : owes
    members ||--o{ cashflows : causes
    members ||--o{ member_goal_links : joins
    goals ||--o{ member_goal_links : maps
    goals ||--o{ assets : backed_by
    accounts ||--o{ cashflows : contains
    analysis_runs ||--o{ analysis_outputs : produces
```

## 7. 索引与约束建议

MVP 阶段建议至少加这些索引。

### 主查询索引

- `members(family_id)`
- `accounts(family_id, status)`
- `assets(family_id, asset_bucket)`
- `liabilities(family_id, liability_type)`
- `cashflows(family_id, occurred_at)`
- `cashflows(family_id, flow_type, occurred_at)`
- `goals(family_id, status, target_date)`
- `analysis_runs(family_id, analysis_type, created_at desc)`

### 唯一性约束建议

- `member_goal_links(family_id, member_id, goal_id, relation_type)` 唯一

### 数据约束建议

- `target_amount >= 0`
- `current_value >= 0`
- `principal_balance >= 0`
- `amount >= 0`
- `priority_score` 限定在固定区间，如 1 到 100

## 8. MVP 关键计算口径

数据库只是存数据，MVP 还必须统一计算口径。

## 8.1 家庭净资产

公式：

- 总资产现值 - 总负债余额

## 8.2 月结余

公式：

- 月总收入 - 月总支出

## 8.3 应急金充足度

公式建议：

- 高流动资产 / 月均刚性支出

其中高流动资产可取：

- 现金
- 活期/货基
- 可快速赎回低风险资产

## 8.4 债务压力

公式建议：

- 月债务支出 / 月稳定收入

## 8.5 收入集中度

公式建议：

- 第一收入来源成员收入 / 家庭总收入

## 8.6 目标资金缺口

公式建议：

- 目标金额 - 已归集资产金额

## 9. 服务边界建议

数据库设计要配合服务边界，避免后续业务逻辑混乱。

MVP 建议拆成 5 个服务模块。

## 9.1 家庭画像服务

负责：

- 家庭主体
- 成员管理
- 角色和责任关系

对应表：

- `families`
- `members`
- `member_goal_links`

## 9.2 财务数据服务

负责：

- 账户
- 资产
- 负债
- 收支流水

对应表：

- `accounts`
- `assets`
- `liabilities`
- `cashflows`

## 9.3 目标规划服务

负责：

- 目标创建
- 目标优先级
- 目标缺口计算

对应表：

- `goals`
- `member_goal_links`
- `assets`

## 9.4 分析引擎服务

负责：

- 报表生成
- 风险评分
- 资产配置建议

对应表：

- `analysis_runs`
- `analysis_outputs`
- `rule_hits`

## 9.5 AI 对话服务

负责：

- 家庭 CFO 问答
- 历史问答上下文
- 引用分析结果

对应表：

- `assistant_sessions`
- `assistant_messages`
- `analysis_outputs`

## 10. API 初稿建议

为了后面做前后端联调，建议先按资源型接口定义。

### 家庭初始化

- `POST /families`
- `POST /families/{familyId}/members`
- `POST /families/{familyId}/accounts`
- `POST /families/{familyId}/assets`
- `POST /families/{familyId}/liabilities`
- `POST /families/{familyId}/goals`

### 数据查看

- `GET /families/{familyId}/dashboard`
- `GET /families/{familyId}/balance-sheet`
- `GET /families/{familyId}/cashflow-summary`
- `GET /families/{familyId}/goals`
- `GET /families/{familyId}/risks`
- `GET /families/{familyId}/allocation-plan`

### 分析触发

- `POST /families/{familyId}/analysis/report`
- `POST /families/{familyId}/analysis/risk-scan`
- `POST /families/{familyId}/analysis/allocation`

### AI 问答

- `POST /families/{familyId}/assistant/sessions`
- `POST /families/{familyId}/assistant/sessions/{sessionId}/messages`
- `GET /families/{familyId}/assistant/sessions/{sessionId}`

## 11. 推荐的 MVP 建表优先级

如果按开发顺序推进，建议这样排：

### 第一批：最先建

- `families`
- `members`
- `accounts`
- `assets`
- `liabilities`
- `cashflows`
- `goals`

这批建完就能支撑基础录入和总览。

### 第二批：分析能力接入时建

- `analysis_runs`
- `analysis_outputs`
- `rule_hits`

这批建完就能支撑报表、风险和配置建议沉淀。

### 第三批：智能问答与执行闭环时建

- `assistant_sessions`
- `assistant_messages`
- `recommended_actions`

## 12. 下一步最适合继续细化的内容

基于这份模型，下一步建议二选一：

1. 直接输出 PostgreSQL DDL 初稿
2. 基于这些实体继续画后端服务与 Agent 工作流

如果目标是尽快进入开发，第一个更合适。
如果目标是先把 AI 方案设计完整，第二个更合适。
