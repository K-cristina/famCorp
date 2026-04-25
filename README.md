# 家庭CFO - 家庭资产管理与配置系统

<div align="center">

**用公司治理思维管理家庭财务，让每个家庭都有自己的CFO**

[![React](https://img.shields.io/badge/React-19.1-blue)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-blue)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-6.3-purple)](https://vitejs.dev/)
[![License](https://img.shields.io/badge/license-Private-red)]()

</div>

---

## 📖 项目简介

家庭CFO是一个基于**"人-目标-资产"三元系统**的家庭财务管理应用。不同于传统记账软件，我们借鉴公司治理框架，帮助30-45岁已婚中产家庭：

✅ **看清财务现状** - 实时资产负债总览  
✅ **识别潜在风险** - 应急金/债务/收入集中度分析  
✅ **生成配置建议** - 目标导向的资产配置方案  
✅ **预测未来现金流** - 生命周期视角的财务规划  

**核心理念**：家庭的核心管理单位不是"账户"，也不是"资产"，而是**"人-目标-资产"三元系统**。

---

## ✨ 核心功能

### 1️⃣ 家庭资产负债管理
- 📊 **家庭驾驶舱**：净资产、负债率、月度现金流一目了然
- 💳 **多账户管理**：支持银行卡、证券账户、公积金等
- 🏠 **资产分类**：现金/基金/债券/房产/黄金等多类别
- 📈 **目标进度追踪**：可视化展示教育金/养老金/应急金等目标完成度

### 2️⃣ 生命周期现金流预测引擎 ⭐
- 🔮 **长期预测**：从当前年龄预测至90岁的年度现金流
- ⚠️ **破产预警**：自动检测资金断裂点并提前警告
- 🎯 **因素建模**：考虑收入增长(3%)、通胀(2.5%)、投资收益(4%)、退休等因素
- 📋 **详细报表**：逐年展示收入/支出/负债还款/净现金流

### 3️⃣ 智能目标规划
- 🎓 **多目标管理**：教育金/养老金/换房/旅游等
- 🔗 **资产关联**：将具体资产绑定到对应目标
- 📊 **进度计算**：自动计算已筹资金和缺口金额
- 🎨 **可视化进度条**：颜色编码直观反映完成状态

### 4️⃣ 财务体检报告
- 🛡️ **风险诊断**：应急金充足度/债务压力/收入集中度
- 💰 **收支分析**：月度结余率/支出结构/趋势变化
- 📝 **行动计划**：基于风险优先级给出可执行建议

### 5️⃣ CFO智能助手（本地规则引擎）
- 💬 **快捷问答**：6个常见财务问题一键查询
- 🔍 **关键词匹配**：风险/还贷/教育金/保险/养老等场景
- 📚 **结构化输出**：结论+原因+数据依据+建议动作

---

## 🛠️ 技术栈

| 层级 | 技术 | 版本 |
|------|------|------|
| **前端框架** | React + TypeScript | 19.1 / 5.8 |
| **构建工具** | Vite | 6.3 |
| **路由** | React Router DOM | 7.6 |
| **数据存储** | IndexedDB（自研Adapter封装） | — |
| **样式方案** | CSS Variables + BEM风格 | — |
| **状态管理** | React Context + useState | — |
| **UI组件** | 自研 PageShell + InfoCard | — |
| **代码压缩** | Terser | 5.46 |

**架构特点**：
- 🏗️ **分层架构**：Repository → Service → ViewModel → Component
- 💉 **依赖注入**：全局Context统一管理服务实例
- 🔄 **自动升级**：IndexedDB Schema运行时自动检测和升级
- 📦 **代码分割**：生产环境开发工具单独打包（28KB）

---

## 🚀 快速开始

### 前置要求
- Node.js >= 18.x
- npm >= 9.x

### 安装与运行

```bash
# 1. 克隆项目
git clone <repository-url>
cd famcorp-chatgpt

# 2. 安装依赖
npm install

# 3. 启动开发服务器
npm run dev

# 4. 访问应用
# 浏览器打开 http://localhost:5173
```

### 首次使用

1. **初始化家庭信息**
   - 访问首页，按向导填写家庭成员、收入、资产、负债、目标
   
2. **或使用测试数据（推荐）**
   ```
   访问 /testing 页面 → 点击"一键填充全部测试数据"
   ```
   测试数据包含：
   - 👨‍👩‍👦 张明家庭（3口之家）
   - 💰 6个资产（活期/基金/债券/房产/黄金/货基）
   - 🏦 4个账户（建行/招行/中信证券/公积金）
   - 🎯 4个目标（应急金/教育金/养老金/换房）
   - 💳 3笔负债（房贷/车贷/信用卡）
   - 📊 10笔当月流水

3. **体验核心功能**
   - 🏠 **首页**：查看家庭驾驶舱
   - 📈 **资产页**：管理账户和资产
   - 🎯 **目标页**：查看目标进度
   - 📊 **报告页**：查看现金流预测和体检报告
   - 💬 **助手页**：咨询财务问题

### 常用命令

```bash
# 开发模式（热更新）
npm run dev

# 生产构建
npm run build

# 预览生产构建
npm run preview

# TypeScript类型检查
npx tsc --noEmit
```

---

## 📁 项目结构

```
famcorp-chatgpt/
├── src/
│   ├── app/                    # 应用入口
│   │   ├── router.tsx          # 路由配置（9条路由）
│   │   └── providers.tsx       # 全局Context（依赖注入）
│   ├── pages/                  # 页面组件（8个）
│   │   ├── home/               # 家庭驾驶舱
│   │   ├── assets/             # 资产管理
│   │   ├── goals/              # 目标管理
│   │   ├── reports/            # 体检报告
│   │   ├── assistant/          # CFO助手
│   │   ├── onboarding/         # 初始化向导
│   │   ├── me/                 # 个人中心
│   │   └── testing/            # 测试工具（仅开发环境）
│   ├── services/               # 业务服务层
│   │   ├── dashboard-service.ts        # ✅ 首页数据聚合
│   │   ├── goal-planning-service.ts    # ✅ 目标进度计算
│   │   ├── cashflow-projection-service.ts  # ✅ 现金流预测引擎
│   │   ├── report-service.ts           # ⚠️ 占位实现
│   │   └── assistant-service.ts        # ⚠️ 本地规则引擎
│   ├── db/                     # 数据访问层
│   │   ├── adapter/            # IndexedDB适配器
│   │   └── repositories/       # 9个Repository
│   ├── types/                  # 类型定义
│   │   ├── entities.ts         # 14个实体 + 28个枚举
│   │   ├── view-models.ts      # 页面展示模型
│   │   └── inputs.ts           # 输入类型
│   └── components/ui/          # UI组件
│       ├── page-shell.tsx      # 页面外壳
│       └── info-card.tsx       # 信息卡片
├── docs/                       # 设计文档（详见docs/README.md）
├── db/scripts/                 # 数据库脚本（参考）
├── HANDOVER.md                 # 项目交接文档（完整索引）
└── package.json
```

---

## ⚠️ 已知问题与待办事项

### 🔴 当前痛点

#### 1. 界面混乱问题
- **缺少统一设计规范**：各页面样式不一致，缺乏视觉层次
- **信息密度过高**：首页和报告页同时展示过多数据，用户难以聚焦
- **导航不清晰**：底部Tab仅4个，部分功能入口隐蔽（如数据库查看器）
- **无加载状态优化**：loading时仅显示文字，无骨架屏或动画

#### 2. 功能逻辑分散问题
- **Service层不完整**：ReportService和AssistantService仍为占位实现
- **AI能力未接入**：所有智能建议基于本地规则引擎，非真实AI
- **CRUD功能缺失**：资产/负债/流水仅有新增，无编辑/删除功能
- **数据一致性依赖手动维护**：账户余额与资产价值需手动同步

### 📋 待办事项（按优先级）

#### P0 - 立即执行
- [ ] **接入DeepSeek API**：替换本地规则引擎为真实AI对话
- [ ] **完善ReportService**：实现真实的体检报告生成逻辑
- [ ] **添加表单验证**：金额非负/日期格式/必填项校验

#### P1 - 本周内
- [ ] **实现CRUD编辑功能**：资产/负债/目标的编辑和删除
- [ ] **优化UI体验**：添加加载骨架屏/错误边界/空状态提示
- [ ] **按月筛选流水**：AssetsPage支持切换月份查看历史

#### P2 - 本月内
- [ ] **引入图表库**：使用Recharts绘制现金流趋势图/资产配置饼图
- [ ] **实现安全垫计算**：独立的EmergencyFundService
- [ ] **数据导出功能**：支持JSON/CSV格式导出家庭数据

#### P3 - 长期规划
- [ ] **多家庭支持**：允许切换和管理多个家庭
- [ ] **PWA离线支持**：Service Worker缓存关键数据
- [ ] **单元测试**：为核心Service编写测试用例
- [ ] **性能优化**：Web Worker处理复杂计算/懒加载路由

---

## 📚 文档导航

本项目采用规范化文档管理，所有文档位于 `docs/` 目录：

### 🏗️ 核心设计文档
- [family-asset-management-mvp.md](./docs/family-asset-management-mvp.md) - 产品理念与MVP方案
- [family-asset-management-domain-model.md](./docs/family-asset-management-domain-model.md) - 14个核心实体定义
- [h5-mvp-frontend-architecture.md](./docs/h5-mvp-frontend-architecture.md) - 前端信息架构

### 💻 功能实现文档
- [CASHFLOW_PROJECTION_IMPLEMENTATION.md](./docs/CASHFLOW_PROJECTION_IMPLEMENTATION.md) - 现金流预测引擎详解
- [GOAL_PLANNING_IMPLEMENTATION.md](./docs/GOAL_PLANNING_IMPLEMENTATION.md) - 目标规划服务实现
- [ACCOUNT_ASSET_ARCHITECTURE_REFACTOR.md](./docs/ACCOUNT_ASSET_ARCHITECTURE_REFACTOR.md) - 账户资产架构重构

### 🧪 测试指南
- [QUICK_TEST_GUIDE.md](./docs/QUICK_TEST_GUIDE.md) - 快速验证指南
- [ASSET_GOAL_LINKING_TEST_GUIDE.md](./docs/ASSET_GOAL_LINKING_TEST_GUIDE.md) - 资产关联功能测试

### 📖 完整索引
- [HANDOVER.md](./HANDOVER.md) - 项目交接文档（包含所有文档链接和详细说明）
- [docs/README.md](./docs/README.md) - 文档中心导航

---

## 🤝 贡献指南

### 开发流程
1. **阅读文档**：新人请先阅读 `HANDOVER.md` 和核心设计文档
2. **创建分支**：`git checkout -b feature/your-feature-name`
3. **遵循规范**：保持代码风格一致，添加必要的注释
4. **提交前检查**：运行 `npx tsc --noEmit` 确保类型正确
5. **更新文档**：如有新功能，在 `docs/` 添加实现文档

### 文档规范
- **设计文档** → `docs/{主题}-design.md`
- **功能实现** → `docs/{FEATURE}_IMPLEMENTATION.md`
- **测试指南** → `docs/{FEATURE}_TEST_GUIDE.md`
- **临时笔记** → `docs/notes/`

---

## 📄 许可证

本项目为私有项目，仅供内部使用。

---

<div align="center">

**最后更新**: 2026-04-25  
**MVP完成度**: 78.5%  
**下一个里程碑**: 接入DeepSeek API，实现真实AI能力

Made with ❤️ for better family financial management

</div>
