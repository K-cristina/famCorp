# 项目文档中心

**最后更新**: 2026-04-25  
**维护者**: 开发团队

---

## 📚 文档分类导航

### 🏗️ 核心设计文档

这些文档定义了项目的整体架构和设计理念,是理解项目的基础。

| 文档 | 说明 | 适用人群 |
|------|------|---------|
| [family-asset-management-domain-model.md](./family-asset-management-domain-model.md) | 14个核心实体、字段说明、索引约束、计算口径 | 后端开发、DBA |
| [family-asset-management-mvp.md](./family-asset-management-mvp.md) | 产品理念、6层架构、5个引擎、Agent设计 | 产品经理、架构师 |
| [h5-mvp-frontend-architecture.md](./h5-mvp-frontend-architecture.md) | 页面信息架构、Repository/Service接口定义、ViewModel设计 | 前端开发 |

**阅读建议**: 
1. 新人先读 `family-asset-management-mvp.md` 了解产品定位
2. 再读 `family-asset-management-domain-model.md` 理解数据模型
3. 前端开发重点看 `h5-mvp-frontend-architecture.md`

---

### 💻 功能实现文档

记录各个功能模块的实现细节、技术方案和测试指南。

#### 已实现功能

| 功能 | 实现文档 | 测试指南 | 状态 |
|------|---------|---------|------|
| **GoalPlanningService** | [GOAL_PLANNING_IMPLEMENTATION.md](./GOAL_PLANNING_IMPLEMENTATION.md) | - | ✅ 已完成 |
| **测试数据优化** | [SEED_OPTIMIZATION_SUMMARY.md](./SEED_OPTIMIZATION_SUMMARY.md) | [QUICK_TEST_GUIDE.md](./QUICK_TEST_GUIDE.md) | ✅ 已完成 |
| **资产关联目标** | [ASSET_GOAL_LINKING_FEATURE.md](./ASSET_GOAL_LINKING_FEATURE.md) | [ASSET_GOAL_LINKING_TEST_GUIDE.md](./ASSET_GOAL_LINKING_TEST_GUIDE.md) | ✅ 已完成 |
| **资产管理增强(P0+P1)** | [ASSET_ENHANCEMENT_P0_P1.md](./ASSET_ENHANCEMENT_P0_P1.md) | [ASSET_ENHANCEMENT_TEST_GUIDE.md](./ASSET_ENHANCEMENT_TEST_GUIDE.md) | ✅ 已完成 |

#### 详细报告

- [TEST_DATA_OPTIMIZATION_REPORT.md](./TEST_DATA_OPTIMIZATION_REPORT.md) - 测试数据优化完整报告(341行)
- [DOCUMENT_ORGANIZATION_REPORT.md](./DOCUMENT_ORGANIZATION_REPORT.md) - 文档整理总结报告(261行)
- [MVP_GAP_ANALYSIS.md](./MVP_GAP_ANALYSIS.md) - MVP目标差距分析(702行)
- [MVP_GAP_EXECUTIVE_SUMMARY.md](./MVP_GAP_EXECUTIVE_SUMMARY.md) - 执行摘要(428行)

**使用场景**:
- 开发新功能时参考类似功能的实现方式
- Code Review 时检查实现是否符合规范
- 测试人员编写测试用例

---

### 🗄️ 数据库脚本

位于 [`../db/scripts/`](../db/scripts/) 目录

| 脚本 | 用途 | 执行顺序 |
|------|------|---------|
| `schema-postgres.sql` | PostgreSQL Schema 定义 | 1️⃣ 初始化数据库 |
| `schema-sqlite.sql` | SQLite Schema 定义(参考) | 仅参考 |
| `seed.sql` | SQL 种子数据 | 2️⃣ 填充测试数据 |
| `reset-and-load.sql` | 重置并加载数据 | 🔧 调试时使用 |

**注意**: 当前项目使用 IndexedDB,SQL 脚本仅供参考或未来后端迁移使用。

---

### 📝 临时笔记

位于 [`notes/`](./notes/) 目录

| 笔记 | 内容 | 状态 |
|------|------|------|
| [sqlite-h5-notes.md](./notes/sqlite-h5-notes.md) | IndexedDB 选型说明、数据层4层架构建议 | 📌 历史参考 |

**管理原则**:
- 定期清理过时笔记
- 有价值的内容升级为正式文档
- 新笔记添加到此目录

---

## 🔍 快速查找

### 我想了解...

**🎯 产品定位和理念**
→ 阅读 [family-asset-management-mvp.md](./family-asset-management-mvp.md)

**📊 数据模型和实体关系**
→ 阅读 [family-asset-management-domain-model.md](./family-asset-management-domain-model.md)

**💻 前端架构和页面设计**
→ 阅读 [h5-mvp-frontend-architecture.md](./h5-mvp-frontend-architecture.md)

**🔧 如何实现某个功能**
→ 查看"功能实现文档"表格,找到对应功能的实现文档

**🧪 如何测试某个功能**
→ 查看"功能实现文档"表格,找到对应功能的测试指南

**🗄️ 数据库结构**
→ 查看 [`../db/scripts/schema-postgres.sql`](../db/scripts/schema-postgres.sql)

**🌱 如何填充测试数据**
→ 阅读 [QUICK_TEST_GUIDE.md](./QUICK_TEST_GUIDE.md)

---

## 📖 文档阅读路径推荐

### 新人入职路径 (预计2小时)

```mermaid
graph LR
    A[HANDOVER.md<br/>项目总览] --> B[family-asset-management-mvp.md<br/>产品理念]
    B --> C[family-asset-management-domain-model.md<br/>数据模型]
    C --> D[h5-mvp-frontend-architecture.md<br/>前端架构]
    D --> E[QUICK_TEST_GUIDE.md<br/>动手测试]
    E --> F[开始开发]
```

**步骤说明**:
1. **HANDOVER.md** (根目录): 了解项目概况、技术栈、目录结构
2. **MVP 文档**: 理解产品定位、核心理念、成功标准
3. **领域模型**: 掌握14个核心实体及其关系
4. **前端架构**: 熟悉页面结构、Repository/Service 分层
5. **测试指南**: 实际运行项目,验证理解

### 功能开发路径

```mermaid
graph TD
    A[确定要开发的功能] --> B{是否有类似功能?}
    B -->|是| C[查阅功能实现文档]
    B -->|否| D[设计技术方案]
    C --> E[参考实现方式]
    D --> F[创建新文档]
    E --> G[开始编码]
    F --> H[写入 docs/ 目录]
    H --> G
    G --> I[编写测试指南]
    I --> J[提交代码+文档]
```

---

## 📝 文档贡献指南

### 新增文档流程

1. **判断类型**
   - 设计文档 → `docs/`
   - 功能实现 → `docs/`
   - 数据库脚本 → `db/scripts/`
   - 临时笔记 → `docs/notes/`

2. **遵循命名规范**
   - 设计文档: `{主题}-design.md`
   - 功能实现: `{FEATURE}_IMPLEMENTATION.md`
   - 测试指南: `{FEATURE}_TEST_GUIDE.md`
   - 数据库: `schema-{db}.sql` / `seed.sql`

3. **添加元数据**
   ```markdown
   # 文档标题
   
   **创建日期**: YYYY-MM-DD  
   **作者**: 姓名  
   **状态**: 草稿 / 已完成 / 已废弃  
   **相关文档**: [链接]
   ```

4. **更新索引**
   - 在本文档中添加链接
   - 在 `../HANDOVER.md` "设计文档索引"章节添加条目

5. **Code Review**
   - 提交 PR 时包含文档变更
   - 团队成员审查文档质量

---

## 🔄 文档维护计划

### 每月任务
- [ ] 审查 `notes/` 目录,清理过时笔记
- [ ] 检查所有文档链接是否有效
- [ ] 更新本文档的"功能实现文档"表格

### 每季度任务
- [ ] 归档旧版本设计文档到 `archive/`(如需)
- [ ] 审查文档分类是否合理
- [ ] 更新数据库脚本版本

### 每年任务
- [ ] 全面审查文档完整性
- [ ] 删除冗余或重复文档
- [ ] 更新文档规范和模板

---

## ⚠️ 注意事项

1. **不要修改根目录**: 所有新文档必须放入 `docs/` 或 `db/scripts/`
2. **保持同步**: 新增文档后立即更新本文档和 `../HANDOVER.md`
3. **避免重复**: 同一主题只保留一份最新文档
4. **版本控制**: 重大变更时复制旧版本为 `{name}-v1.md`
5. **中文优先**: 团队内部文档使用中文

---

## 📞 问题反馈

如发现以下问题,请联系文档维护者:
- 文档链接失效
- 内容过时或不准确
- 缺少重要文档
- 文档分类不合理

**联系方式**: [待填写]

---

**文档版本**: v1.0  
**最后审查**: 2026-04-25  
**下次审查**: 2026-05-25
