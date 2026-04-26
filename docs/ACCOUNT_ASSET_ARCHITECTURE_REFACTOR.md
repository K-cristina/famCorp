# 账户与资产架构重构设计

**日期**: 2026-04-25  
**状态**: 设计中 → 待实施  
**优先级**: P0 (高)

---

## 一、问题背景

### 1.1 现状分析

当前系统中存在两种记录资金的方式：

| 实体 | 语义 | 主要字段 | 用途 |
|------|------|----------|------|
| **Account** | 金融机构载体 | `currentBalance` | 银行卡、证券账户等容器 |
| **Asset** | 具体金融工具 | `currentValue` | 货币基金、股票、房产等 |

**关联关系**:
```typescript
interface Asset {
  accountId: string | null;  // ← 可选关联到账户
  currentValue: number;       // ← 资产市值
}

interface Account {
  currentBalance: number;     // ← 账户余额
}
```

### 1.2 核心矛盾

**场景示例** (测试数据):
```typescript
// 账户记录
const ccbChecking = await accountRepository.create({
  name: "建行活期",
  currentBalance: 45000,  // ← 账户余额
});

// 资产记录（关联到同一账户）
await assetRepository.create({
  accountId: ccbChecking.id,
  name: "建行活期存款",
  currentValue: 45000,  // ← 与账户余额相同！
});
```

**问题**:
- ❌ DashboardService 简单累加：`totalAssets = accounts.balance + assets.value`
- ❌ 结果：45k + 45k = **90k** (重复计算)
- ❌ 现金流预测也面临同样问题

---

## 二、架构设计原则

### 2.1 单一事实来源（Single Source of Truth）

**核心原则**: **以 Asset 为唯一价值事实来源，Account 仅作为组织容器**

```
┌──────────────────────────────────────────────┐
│           领域模型分层                         │
├──────────────────────────────────────────────┤
│                                              │
│  Presentation Layer (UI)                     │
│  ├─ 显示账户列表及其余额                      │
│  └─ 显示资产列表及其市值                      │
│                                              │
│  Domain Layer (业务逻辑)                      │
│  ├─ Account: 容器/分类维度                    │
│  │   └─ 用于组织资产、展示机构信息             │
│  ├─ Asset: 价值载体 (SSOT)                    │
│  │   └─ 所有财务计算基于 Asset.currentValue   │
│  └─ 聚合根: Family                           │
│      └─ totalAssets = Σ(Asset.currentValue)  │
│                                              │
│  Infrastructure Layer (数据持久化)            │
│  ├─ accounts 表: 存储账户元数据               │
│  └─ assets 表: 存储资产价值 (含accountId FK)  │
│                                              │
└──────────────────────────────────────────────┘
```

### 2.2 语义边界明确

| 维度 | Account | Asset |
|------|---------|-------|
| **本质** | 容器/载体 | 内容/价值 |
| **类比** | 钱包 | 钱包里的钱 |
| **价值来源** | 聚合其下资产 | 直接记录市值 |
| **计算角色** | 分组维度 | 事实来源 |
| **可为空** | accountId 可为 null | - |

**规则**:
1. ✅ 每个计入净资产的 Asset 应关联到一个 Account（可选，但推荐）
2. ✅ Account.currentBalance 应等于其下所有 Asset.currentValue 之和（由系统维护或用户确认）
3. ❌ 禁止同时通过 Account 和 Asset 计算总资产

---

## 三、重构方案

### 3.1 计算逻辑统一

#### 方案A: 纯 Asset 聚合（推荐）

**优点**:
- ✅ 简单清晰，无歧义
- ✅ 符合"资产为体"的领域模型
- ✅ 易于扩展（支持资产分级、分类统计）

**实现**:
```typescript
// dashboard-service.ts
async getDashboard(familyId: string): Promise<DashboardViewModel> {
  const [goals, accounts, assets, liabilities, monthlyCashflow] = await Promise.all([
    this.goals.listByFamily(familyId),
    this.accounts.listByFamily(familyId),
    this.assets.listByFamily(familyId),
    this.liabilities.listByFamily(familyId),
    this.cashflows.getMonthlySummary(familyId, currentMonth),
  ]);

  // ✅ 修复：仅基于 Asset 计算总资产
  const totalAssets = assets.reduce((sum, asset) => sum + asset.currentValue, 0);
  
  // 可选：按流动性分组统计
  const liquidAssets = assets
    .filter(a => a.liquidityLevel === "high")
    .reduce((sum, a) => sum + a.currentValue, 0);
  
  const totalLiabilities = liabilities.reduce(
    (sum, l) => sum + l.principalBalance, 0
  );
  
  const netWorth = totalAssets - totalLiabilities;

  return {
    familyName: family.name,
    totalAssets,        // ← 仅包含 Asset
    totalLiabilities,
    netWorth,
    // ... 其他字段
  };
}
```

**Account 的作用**:
```typescript
// 按账户分组展示资产
const assetsByAccount = assets.reduce((map, asset) => {
  const accountId = asset.accountId ?? "unlinked";
  if (!map[accountId]) {
    map[accountId] = [];
  }
  map[accountId].push(asset);
  return map;
}, {} as Record<string, Asset[]>);

// 计算每个账户的总资产
const accountSummaries = accounts.map(account => ({
  ...account,
  totalAssetValue: assetsByAccount[account.id]?.reduce(
    (sum, a) => sum + a.currentValue, 0
  ) ?? 0,
}));
```

---

#### 方案B: Account 聚合其下 Asset（备选）

**适用场景**: 如果希望 Account 成为主要展示维度

**实现**:
```typescript
// 新增服务方法
export interface AssetAggregationService {
  /**
   * 按账户聚合资产价值
   */
  aggregateByAccount(familyId: string): Promise<AccountWithAssets[]>;
  
  /**
   * 计算家庭总资产（去重）
   */
  calculateTotalAssets(familyId: string): Promise<number>;
}

class LocalAssetAggregationService implements AssetAggregationService {
  async aggregateByAccount(familyId: string): Promise<AccountWithAssets[]> {
    const [accounts, assets] = await Promise.all([
      this.accounts.listByFamily(familyId),
      this.assets.listByFamily(familyId),
    ]);

    // 构建账户ID -> 资产列表映射
    const assetsByAccountId = new Map<string, Asset[]>();
    const unlinkedAssets: Asset[] = [];

    assets.forEach(asset => {
      if (asset.accountId) {
        if (!assetsByAccountId.has(asset.accountId)) {
          assetsByAccountId.set(asset.accountId, []);
        }
        assetsByAccountId.get(asset.accountId)!.push(asset);
      } else {
        unlinkedAssets.push(asset);
      }
    });

    // 组装结果
    return accounts.map(account => ({
      ...account,
      assets: assetsByAccountId.get(account.id) ?? [],
      totalAssetValue: assetsByAccountId.get(account.id)?.reduce(
        (sum, a) => sum + a.currentValue, 0
      ) ?? 0,
    }));
  }

  async calculateTotalAssets(familyId: string): Promise<number> {
    const assets = await this.assets.listByFamily(familyId);
    return assets.reduce((sum, a) => sum + a.currentValue, 0);
  }
}
```

---

### 3.2 现金流预测服务重构

#### 当前实现（临时补丁）

```typescript
// cashflow-projection-service.ts (当前)
private calculateInitialCashBalance(assets: Asset[], accounts: Account[]): number {
  // ⚠️ 手动去重逻辑
  const linkedAccountIds = new Set(
    assets.filter(a => a.accountId).map(a => a.accountId!)
  );
  
  const unlinkedAccountBalances = accounts
    .filter(acc => !linkedAccountIds.has(acc.id))
    .reduce((sum, acc) => sum + acc.currentBalance, 0);
  
  const liquidAssets = assets
    .filter(a => a.liquidityLevel === "high")
    .reduce((sum, a) => sum + a.currentValue, 0);
  
  return unlinkedAccountBalances + liquidAssets;
}
```

**问题**: 
- ❌ 服务层承担去重责任，违反单一职责原则
- ❌ 逻辑复杂，易出错
- ❌ 与其他服务不一致

#### 重构后（推荐）

```typescript
// cashflow-projection-service.ts (重构后)
async project(familyId: string, params?: Partial<ProjectionParams>): Promise<CashflowProjectionResult> {
  const mergedParams = { ...DEFAULT_PARAMS, ...params };
  
  // 获取必要数据
  const [members, cashflows, liabilities, goals, assets] = await Promise.all([
    this.members.listByFamily(familyId),
    this.cashflows.listByFamily(familyId),
    this.liabilities.listByFamily(familyId),
    this.goals.listByFamily(familyId),
    this.assets.listByFamily(familyId),  // ← 不再需要 accounts
  ]);
  
  // ✅ 简化：直接基于 Asset 计算
  const initialCashBalance = this.calculateInitialCashBalance(assets);
  
  // ... 其余逻辑不变
}

private calculateInitialCashBalance(assets: Asset[]): number {
  // ✅ 简洁清晰：高流动性资产总和
  return assets
    .filter(a => a.liquidityLevel === "high")
    .reduce((sum, a) => sum + a.currentValue, 0);
}
```

**优势**:
- ✅ 无需关心 Account，逻辑简化
- ✅ 与 DashboardService 一致
- ✅ 易于测试和维护

---

### 3.3 数据一致性约束

#### 建议添加的业务规则

**规则1**: Asset 创建时验证 accountId 有效性

```typescript
// asset-repository.ts
async create(input: CreateAssetInput): Promise<Asset> {
  // 如果指定了 accountId，验证其存在性
  if (input.accountId) {
    const account = await indexedDbAdapter.getById<Account>("accounts", input.accountId);
    if (!account) {
      throw new Error(`Account ${input.accountId} not found`);
    }
  }
  
  // ... 创建逻辑
}
```

**规则2**: Account 删除前检查关联资产

```typescript
// account-repository.ts
async remove(id: string): Promise<void> {
  // 检查是否有资产关联到此账户
  const linkedAssets = await indexedDbAdapter.getAllByIndex<Asset>(
    "assets", "accountId", id
  );
  
  if (linkedAssets.length > 0) {
    throw new Error(
      `Cannot delete account: ${linkedAssets.length} assets are linked to it. ` +
      `Please reassign or delete these assets first.`
    );
  }
  
  await indexedDbAdapter.delete("accounts", id);
}
```

**规则3**: 提供工具函数同步 Account.balance 与其下 Asset 总值

```typescript
// 新增服务方法
export interface AccountSyncService {
  /**
   * 同步账户余额为其下资产总值
   */
  syncAccountBalance(accountId: string): Promise<void>;
  
  /**
   * 同步所有账户余额
   */
  syncAllAccountBalances(familyId: string): Promise<void>;
}

class LocalAccountSyncService implements AccountSyncService {
  async syncAccountBalance(accountId: string): Promise<void> {
    const assets = await indexedDbAdapter.getAllByIndex<Asset>(
      "assets", "accountId", accountId
    );
    
    const totalValue = assets.reduce((sum, a) => sum + a.currentValue, 0);
    
    const account = await indexedDbAdapter.getById<Account>("accounts", accountId);
    if (!account) throw new Error("Account not found");
    
    account.currentBalance = totalValue;
    account.updatedAt = nowIso();
    
    await indexedDbAdapter.put("accounts", account);
  }
}
```

---

## 四、数据迁移策略

### 4.1 现有测试数据分析

**当前测试数据结构** (`src/pages/testing/index.tsx`):

```typescript
// 账户
- 建行活期: ¥45,000
- 招行活期: ¥32,000
- 中信证券: ¥180,000
- 公积金账户: ¥120,000
  小计: ¥377,000

// 资产
- 建行活期存款 (关联建行账户): ¥45,000  ← 重复！
- 余额宝货币基金: ¥25,000
- 沪深300指数基金: ¥80,000
- 自住房产: ¥3,500,000
- 投资性房产: ¥1,200,000
- 黄金ETF: ¥50,000
  小计: ¥4,900,000
```

**问题**: 
- "建行活期存款"资产与"建行活期"账户重复记录 ¥45,000

### 4.2 迁移方案

#### 方案A: 保留 Account，清理重复 Asset（推荐）

**步骤**:
1. 识别所有 `asset.accountId` 非空的资产
2. 检查资产的 `currentValue` 是否等于对应账户的 `currentBalance`
3. 如果相等，删除该资产记录（因为账户已代表这笔钱）
4. 或者：将账户余额设为0，仅保留资产记录

**脚本示例**:
```typescript
// 数据清洗脚本
async function deduplicateAccountsAndAssets(familyId: string) {
  const [accounts, assets] = await Promise.all([
    accountRepository.listByFamily(familyId),
    assetRepository.listByFamily(familyId),
  ]);

  const assetsToDelete: string[] = [];

  for (const asset of assets) {
    if (!asset.accountId) continue;
    
    const account = accounts.find(a => a.id === asset.accountId);
    if (!account) continue;
    
    // 如果资产价值等于账户余额，且资产类型为现金/存款
    if (
      Math.abs(asset.currentValue - account.currentBalance) < 0.01 &&
      ["cash", "deposit"].includes(asset.assetType)
    ) {
      // 标记为待删除（保留账户作为事实来源）
      assetsToDelete.push(asset.id);
      console.log(`Duplicate found: Asset "${asset.name}" matches Account "${account.name}"`);
    }
  }

  // 执行删除
  for (const assetId of assetsToDelete) {
    await assetRepository.remove(assetId);
    console.log(`Deleted duplicate asset: ${assetId}`);
  }

  console.log(`Cleaned up ${assetsToDelete.length} duplicate assets`);
}
```

#### 方案B: 保留 Asset，清空 Account.balance（备选）

**适用场景**: 如果希望 Asset 成为唯一事实来源

**步骤**:
1. 将所有 Account.currentBalance 设为 0
2. 确保所有资金都有对应的 Asset 记录
3. 更新 UI 不再显示账户余额，仅显示资产列表

---

### 4.3 向后兼容性

**API 变更**:
- ✅ `Account` 实体保持不变（向后兼容）
- ✅ `Asset.accountId` 保持可选（向后兼容）
- ⚠️ 计算逻辑变更：`totalAssets` 不再包含 `Account.balance`

**影响范围**:
| 模块 | 影响程度 | 修改内容 |
|------|----------|----------|
| DashboardService | 🔴 高 | 修改 totalAssets 计算逻辑 |
| CashflowProjectionService | 🟡 中 | 简化初始余额计算 |
| ReportsPage | 🟢 低 | 仅展示层，无需修改 |
| Testing Page | 🟡 中 | 可能需要调整测试数据 |

---

## 五、实施计划

### Phase 1: 核心服务重构（P0）

**任务**:
1. ✅ 修改 `DashboardService.getDashboard()` 仅基于 Asset 计算总资产
2. ✅ 修改 `CashflowProjectionService` 移除 Account 依赖
3. ✅ 添加单元测试验证去重逻辑

**预计时间**: 2-3 小时

---

### Phase 2: 数据一致性增强（P1）

**任务**:
1. 在 `AssetRepository.create()` 中添加 accountId 验证
2. 在 `AccountRepository.remove()` 中添加关联检查
3. 实现 `AccountSyncService` 同步工具

**预计时间**: 3-4 小时

---

### Phase 3: 测试数据清洗（P1）

**任务**:
1. 编写数据清洗脚本
2. 更新 `testing/index.tsx` 中的测试数据
3. 验证清洗后数据的一致性

**预计时间**: 2 小时

---

### Phase 4: UI 优化（P2）

**任务**:
1. AssetsPage 增加"按账户分组"视图
2. 显示每个账户下的资产明细
3. 添加"同步账户余额"操作按钮

**预计时间**: 4-6 小时

---

## 六、ER 图调整建议

### 当前 ER 图

```
┌──────────────┐       ┌──────────────┐
│   Account    │       │    Asset     │
├──────────────┤       ├──────────────┤
│ id (PK)      │───┐   │ id (PK)      │
│ familyId     │   └──→│ accountId(FK)│
│ currentBalance│      │ currentValue │
│ ...          │      │ ...          │
└──────────────┘      └──────────────┘
```

**问题**: 
- Account 和 Asset 都有价值字段，语义重叠

### 建议 ER 图

```
┌──────────────┐       ┌──────────────┐
│   Account    │       │    Asset     │
├──────────────┤       ├──────────────┤
│ id (PK)      │───┐   │ id (PK)      │
│ familyId     │   └──→│ accountId(FK)│
│ name         │      │ currentValue │ ← SSOT
│ accountType  │      │ assetType    │
│ ...          │      │ ...          │
└──────────────┘      └──────────────┘
     ↑
     │ 仅作为组织维度
     │ 不直接参与价值计算
```

**改进**:
- ✅ Account 不再有 `currentBalance`（或标记为 deprecated）
- ✅ Asset 是唯一价值来源
- ✅ 可通过视图/聚合查询计算账户余额

---

## 七、风险评估

| 风险 | 概率 | 影响 | 缓解措施 |
|------|------|------|----------|
| 现有用户数据不一致 | 中 | 高 | 提供数据清洗工具和迁移指南 |
| UI 展示逻辑需大幅调整 | 低 | 中 | 分阶段实施，先改后端再改前端 |
| 第三方集成依赖 Account.balance | 低 | 高 | 检查所有外部调用点，提供兼容层 |
| 性能下降（需聚合查询） | 低 | 低 | IndexedDB 查询速度快，影响可忽略 |

---

## 八、总结与建议

### 核心决策

✅ **采用方案A**: 以 Asset 为唯一事实来源，Account 仅作为容器

**理由**:
1. 符合领域驱动设计原则（资产是核心价值载体）
2. 简化计算逻辑，消除歧义
3. 易于扩展（支持资产分级、分类、目标关联）
4. 与现有测试数据兼容性较好

### 下一步行动

1. **立即执行** (今天):
   - 修改 `DashboardService` 和 `CashflowProjectionService`
   - 验证编译和基础功能

2. **本周内完成**:
   - 添加数据一致性约束
   - 清洗测试数据
   - 更新文档

3. **本月内完成**:
   - UI 优化（按账户分组展示）
   - 用户引导（如何正确录入账户和资产）

---

**文档版本**: v1.0  
**作者**: AI Assistant  
**审核状态**: 待团队评审
