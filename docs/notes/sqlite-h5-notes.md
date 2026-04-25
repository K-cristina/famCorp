# 手机 H5 + 本地 SQLite 方案说明

## 1. 为什么当前 MVP 更适合 SQLite

对于现在这个家庭资产管理 MVP，首要目标不是多人协作和高并发，而是：

- 低门槛试用
- 可快速转发测试
- 本地可演示
- 数据结构清晰，后续能迁移

因此，本地优先比先上 PostgreSQL 更适合。

## 2. SQLite 在手机 H5 里的真实含义

浏览器端手机 H5 一般不能直接像原生 App 那样访问系统 SQLite 文件。

所以这里的“SQLite 版 schema”有两种落地方式：

### 方式 A：sql.js / SQLite WASM

优点：

- 真正按 SQLite 语义执行 SQL
- 和当前 schema 最贴近
- 后续迁移 PostgreSQL 更容易

缺点：

- 数据通常要借助 IndexedDB 或文件接口持久化
- 包体和初始化稍重

### 方式 B：IndexedDB + 本地仓储层

优点：

- H5 原生支持最好
- 手机浏览器兼容更稳

缺点：

- 不是直接执行 SQLite
- 需要在应用层模拟表关系和查询逻辑

## 3. 当前最推荐的组合

如果是手机 H5 首版 MVP，我建议：

- 前端：React + Vite
- 本地存储：IndexedDB
- 数据模型：严格按 [schema-sqlite.sql](C:\Users\K_tin\Documents\Codex\2026-04-23-agent-skill-ai-mvp\schema-sqlite.sql) 的表结构来设计
- 数据访问层：封装 repository，屏蔽底层是 IndexedDB 还是 SQLite WASM
- AI：远端 API

也就是说：

- 建模按 SQLite 来
- H5 存储先落在 IndexedDB
- 后面如果要做 PWA 强离线或壳化 App，再切到 SQLite WASM 或原生 SQLite

## 4. 为什么不建议手机 H5 直接只存 JSON

因为你的 MVP 已经不是简单表单工具，而是有明显关系型特征：

- 家庭成员和目标是多对多关系
- 资产要挂目标
- 负债要挂资产
- 现金流要做聚合
- 分析结果和问答要可追溯

纯 JSON 在原型阶段看起来快，但很快会遇到：

- 更新难
- 查询难
- 口径不统一
- AI 输出难以沉淀

## 5. 当前 schema 的取舍

相对 PostgreSQL 版，这个 SQLite 版做了这些调整：

- `UUID` 改为 `TEXT`
- `ENUM` 改为 `TEXT + CHECK`
- `JSONB` 改为 `TEXT`
- `TIMESTAMPTZ` 改为 ISO8601 `TEXT`
- 一部分跨表一致性从数据库触发器转移到应用层

所以这份 schema 的定位是：

- 保持业务结构稳定
- 降低本地端实现复杂度
- 为后续云端 PostgreSQL 迁移保留兼容路径

## 6. H5 端开发建议

建议前端本地数据层拆成 4 层：

### 1. `storage`

负责 IndexedDB 或 SQLite WASM 的原始读写。

### 2. `repositories`

负责表级访问，如：

- `familyRepository`
- `memberRepository`
- `goalRepository`
- `assetRepository`
- `cashflowRepository`

### 3. `services`

负责业务计算，如：

- 家庭总览计算
- 目标缺口计算
- 风险评分触发
- AI 分析结果落库

### 4. `sync/ai`

负责把本地数据打包发给远端 AI 服务，再把结构化结果写回本地。

## 7. MVP 阶段最小可行闭环

手机 H5 首版建议只做：

1. 家庭初始化建档
2. 家庭资产负债录入
3. 现金流录入与分类
4. 目标录入
5. 一键生成风险与配置报告
6. 家庭 CFO 问答

## 8. 下一步最适合继续做的事情

在这个基础上，下一步最值得做的是下面两项之一：

1. 产出一版适配 SQLite 的测试种子数据
2. 直接设计手机 H5 的页面信息架构和前端数据层接口

如果目标是尽快进入开发，我建议先做第 2 个。
