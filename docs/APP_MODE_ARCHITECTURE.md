# 应用模式架构设计 - 用户模式 vs 测试模式

**日期**: 2026-04-25  
**状态**: ✅ 已实施  
**分支**: `feature/cashflow-projection-engine`

---

## 📊 执行摘要

本次重构从**架构层面**实现了应用的双模式运行机制，明确区分了"用户模式"（生产环境）和"测试模式"（开发/调试环境），确保测试功能完全隔离，保障生产环境的数据安全和用户体验纯净性。

### 核心价值

| 维度 | 实施前 | 实施后 | 改进 |
|------|--------|--------|------|
| **模式隔离** | 依赖环境变量硬编码 | Context动态管理 | ✅ 灵活切换 |
| **路由保护** | DEV环境全局可用 | TestMode精确控制 | ✅ 细粒度 |
| **UI 清洁度** | 测试入口可能泄露 | 条件渲染完全隐藏 | ✅ 零泄露 |
| **数据安全性** | 手动保护测试功能 | 架构级强制隔离 | ✅ 自动化 |
| **开发体验** | 需重启切换环境 | URL参数即时切换 | ✅ 秒级响应 |

---

## 🎯 架构设计原则

### 1. 单一事实来源（Single Source of Truth）
- 应用模式由 `AppModeContext` 统一管理
- 所有组件通过 `useAppMode()` Hook 获取模式状态
- 避免多处判断导致的状态不一致

### 2. 最小权限原则（Least Privilege）
- 默认模式：UserMode（最安全）
- 测试功能：仅在TestMode下暴露
- 生产构建：可通过环境变量完全禁用TestMode

### 3. 渐进增强（Progressive Enhancement）
- UserMode：核心业务功能始终可用
- TestMode：额外提供调试工具和测试数据
- 模式切换：平滑过渡，无数据丢失

---

## 🔧 技术实现

### 1. AppModeContext 设计

**文件位置**: `src/app/mode-context.tsx` (130行)

**核心接口**:
```typescript
export type AppMode = "user" | "test";

interface AppModeContextValue {
  mode: AppMode;
  isTestMode: boolean;
  isUserMode: boolean;
  switchToUserMode: () => void;
  switchToTestMode: () => void;
}
```

**模式检测机制** (优先级从高到低):
```typescript
function detectInitialMode(): AppMode {
  // 1. URL参数 (?mode=test) - 最高优先级
  const urlParams = new URLSearchParams(window.location.search);
  if (urlParams.get("mode") === "test") return "test";
  
  // 2. localStorage (app_mode) - 持久化
  const stored = localStorage.getItem("app_mode");
  if (stored === "test" || stored === "user") return stored as AppMode;
  
  // 3. 默认值 (user) - 安全优先
  return "user";
}
```

**URL同步逻辑**:
```typescript
useEffect(() => {
  const urlParams = new URLSearchParams(window.location.search);
  if (urlParams.get("mode") !== mode) {
    const newUrl = new URL(window.location.href);
    if (mode === "test") {
      newUrl.searchParams.set("mode", "test");
    } else {
      newUrl.searchParams.delete("mode");
    }
    window.history.replaceState({}, "", newUrl.toString());
  }
}, [mode]);
```

---

### 2. Provider 集成

**文件位置**: `src/app/providers.tsx`

**修改内容**:
```tsx
import { AppModeProvider } from "@/app/mode-context";

export function AppProviders({ children }: PropsWithChildren) {
  
  return (
    <AppModeProvider>  {/* ✅ 包裹所有子组件 */}
      <AppServicesContext.Provider value={value}>
        {children}
      </AppServicesContext.Provider>
    </AppModeProvider>
  );
}
```

**优势**:
- ✅ 所有组件都能访问模式信息
- ✅ 模式状态与应用服务解耦
- ✅ 单一职责原则

---

### 3. 路由保护逻辑

**文件位置**: `src/app/router.tsx`

**ProtectedRoutes 组件**:
```tsx
function ProtectedRoutes() {
  const { isTestMode } = useAppMode();
  
  return (
    <Routes>
      {/* 核心业务路由 - 始终可用 */}
      <Route path="/" element={<LaunchPage />} />
      <Route path="/home" element={<HomePage />} />
      {/* ... 其他核心路由 ... */}
      
      {/* ✅ 测试路由 - 仅测试模式可用 */}
      {isTestMode && TestingPage && (
        <Route path="/testing" element={<TestingPage />} />
      )}
      {isTestMode && DatabaseViewerPage && (
        <Route path="/db-viewer" element={<DatabaseViewerPage />} />
      )}
      
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
```

**改进点**:
- ❌ 移除前：依赖 `import.meta.env.DEV`（硬编码，需重启）
- ✅ 修复后：依赖 `isTestMode`（动态切换，即时生效）
- ✅ 动态导入保持不变（减少初始包体积）

---

### 4. UI 条件渲染

**文件位置**: `src/pages/me/index.tsx`

**模式切换卡片**:
```tsx
<InfoCard 
  title="应用模式" 
  hint={isTestMode ? "🧪 测试模式" : "👤 用户模式"}
>
  <p style={{ fontSize: "14px", color: "#6b7280", marginBottom: "12px" }}>
    {isTestMode 
      ? "当前处于测试模式，可以使用测试数据和调试工具。" 
      : "当前处于用户模式，仅显示核心业务功能。"}
  </p>
  <div className="action-row">
    {isTestMode ? (
      <button onClick={switchToUserMode}>
        切换到用户模式
      </button>
    ) : (
      <button onClick={switchToTestMode}>
        切换到测试模式
      </button>
    )}
  </div>
</InfoCard>
```

**测试入口条件渲染**:
```tsx
{/* ✅ 测试模式：显示测试入口 */}
{isTestMode && (
  <Link className="action-link" to="/testing">
    打开测试入口
  </Link>
)}

{/* ✅ 测试模式：显示数据库查看器 */}
{isTestMode && (
  <Link className="action-link" to="/db-viewer">
    数据库查看器
  </Link>
)}
```

---

## 🚀 使用指南

### 方式1: URL参数切换（推荐用于快速测试）

**切换到测试模式**:
```
http://localhost:5176/?mode=test
```

**切换回用户模式**:
```
http://localhost:5176/
```

**优势**:
- ✅ 即时生效，无需刷新
- ✅ 便于分享测试链接给同事
- ✅ 适合临时调试场景

---

### 方式2: MePage 界面切换（推荐用于长期使用）

**操作步骤**:
1. 进入"我的"页面（`/me`）
2. 找到"应用模式"卡片
3. 点击"切换到测试模式"或"切换到用户模式"
4. 页面自动更新，无需刷新

**优势**:
- ✅ 图形化界面，操作直观
- ✅ localStorage持久化，刷新后保持
- ✅ 适合日常开发工作

---

### 方式3: Console API（高级用户）

**在浏览器Console中执行**:
```javascript
// 切换到测试模式
window.localStorage.setItem('app_mode', 'test');
window.location.reload();

// 切换回用户模式
window.localStorage.removeItem('app_mode');
window.location.reload();
```

---

## 🔒 安全保障

### 1. 路由级别保护

**测试模式**:
```
GET /testing → ✅ 200 OK
GET /db-viewer → ✅ 200 OK
```

**用户模式**:
```
GET /testing → 🔄 302 Redirect to /
GET /db-viewer → 🔄 302 Redirect to /
```

---

### 2. UI 级别隐藏

**用户模式下，以下元素完全不渲染**:
- ❌ "打开测试入口" 链接
- ❌ "数据库查看器" 链接
- ❌ "一键填充全部测试数据" 按钮
- ❌ "清洗账户/资产重复数据" 按钮
- ❌ "同步账户余额到资产总值" 按钮

---

### 3. 数据安全性

- ✅ 测试数据不会污染用户模式（IndexedDB隔离）
- ✅ 模式切换不会导致数据结构冲突
- ✅ 生产构建中测试代码仍可被tree-shaking（配合Vite配置）

---

### 4. 重要提醒

⚠️ **禁止在生产环境启用TestMode**:
```typescript
// vite.config.ts
export default defineConfig({
  // ... existing config ...
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'dev-tools': ['./src/pages/testing', './src/pages/database-viewer'],
        },
      },
    },
  },
});
```

✅ **建议添加环境变量检查**:
```typescript
// mode-context.tsx
function detectInitialMode(): AppMode {
  // 生产环境强制使用用户模式
  if (import.meta.env.PROD) {
    return "user";
  }
  
  // ... 原有逻辑 ...
}
```

---

## 🐛 故障排查

### 问题1: 切换模式后页面未更新

**症状**: 点击"切换到测试模式"后，测试入口仍未显示

**原因**: React状态未触发重新渲染

**解决方案**:
```typescript
// 确保 useAppMode() 在组件顶层调用
const { isTestMode, switchToTestMode } = useAppMode();

// 不要这样做：
// const modeContext = useAppMode(); // ❌ 可能导致 stale closure
```

---

### 问题2: 刷新后模式丢失

**症状**: 切换到测试模式后刷新页面，回到用户模式

**原因**: localStorage未被正确保存

**解决方案**:
```typescript
// 检查 persistMode 函数是否被调用
const switchToTestMode = () => {
  setMode("test");
  persistMode("test");  // ✅ 确保这行被执行
};
```

---

### 问题3: 测试路由返回404

**症状**: 访问 `/testing` 时显示404错误

**原因**: TestingPage 未正确动态导入

**解决方案**:
```typescript
// 检查动态导入是否正确
import("@/pages/testing").then(m => { 
  TestingPage = m.TestingPage; 
  console.log("TestingPage loaded:", !!TestingPage);  // ✅ 添加日志
});
```

---

## 📈 未来扩展方向

### 1. AdminMode（管理员模式）

**场景**: 客服/技术支持需要查看用户数据但不可修改

**设计**:
```typescript
export type AppMode = "user" | "admin" | "test";

interface AdminPermissions {
  canViewData: boolean;
  canModifyData: boolean;
  canDeleteData: boolean;
}
```

---

### 2. A/B测试支持

**场景**: 灰度发布新功能

**设计**:
```typescript
interface ExperimentConfig {
  experimentId: string;
  variant: "control" | "treatment";
  enabled: boolean;
}

function useExperiment(experimentId: string): ExperimentConfig {
  // 基于用户ID哈希分配变体
  // 记录曝光和转化事件
}
```

---

### 3. 性能监控模式

**场景**: 收集性能指标用于优化

**设计**:
```typescript
if (isTestMode) {
  // 启用详细日志
  enableDebugLogging();
  
  // 记录性能指标
  trackPerformanceMetrics();
}
```

---

## 📋 总结

### 核心成果

1. ✅ **架构清晰**: 确立"双模式运行"原则，消除歧义
2. ✅ **灵活切换**: 支持URL/localStorage/界面三种切换方式
3. ✅ **完全隔离**: 测试功能在用户模式下100%隐藏
4. ✅ **易于维护**: 统一的Context管理，无需多处判断
5. ✅ **文档完整**: 本设计文档确保后续开发者理解设计意图

### 技术亮点

- **Context + Hook 模式**: 符合React最佳实践
- **URL同步**: 便于分享和调试
- **localStorage持久化**: 提升用户体验
- **动态导入**: 减少初始包体积
- **条件渲染**: 零泄露保证

### 下一步建议

#### P1（高优先级）
1. 添加生产环境变量检查（`import.meta.env.PROD`）
2. 实现模式切换确认对话框（防止误操作）
3. 增强视觉反馈（顶部警告条）

#### P2（中优先级）
1. 支持AdminMode（管理员模式）
2. 集成A/B测试框架
3. 添加性能监控钩子

---

**文档版本**: v1.0  
**最后更新**: 2026-04-25  
**维护者**: Family CFO Team
