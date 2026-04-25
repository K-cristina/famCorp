# ========================================
# Git 初始化并提交到远程仓库
# ========================================

Write-Host "🚀 开始 Git 初始化..." -ForegroundColor Cyan

# 1. 初始化 Git 仓库
git init
if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ Git 初始化失败" -ForegroundColor Red
    exit 1
}
Write-Host "✅ Git 仓库初始化成功" -ForegroundColor Green

# 2. 配置用户信息（请根据实际情况修改）
git config user.name "K-cristina"
git config user.email "your-email@example.com"
Write-Host "✅ Git 用户配置完成" -ForegroundColor Green

# 3. 添加所有文件到暂存区
git add .
Write-Host "✅ 文件已添加到暂存区" -ForegroundColor Green

# 4. 创建初始提交
git commit -m "release: v0.2.0 - GoalPlanningService 与资产管理增强

- 实现 GoalPlanningService (目标进度计算 + 资产关联)
- 资产管理增强 P0+P1 (关联显示/进度提示/编辑/智能推荐)
- 测试数据全面优化 (覆盖率提升 300%)
- 文档体系重构 (新建 docs/ 目录 + 9 份功能文档)
- 修复 IndexedDB 自动升级机制

详见 CHANGELOG.md"

if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ 提交失败" -ForegroundColor Red
    exit 1
}
Write-Host "✅ 初始提交完成" -ForegroundColor Green

# 5. 添加远程仓库
git remote add origin https://github.com/K-cristina/famCorp.git
Write-Host "✅ 远程仓库已添加" -ForegroundColor Green

# 6. 重命名分支为 main
git branch -M main
Write-Host "✅ 分支已重命名为 main" -ForegroundColor Green

# 7. 推送到远程仓库
Write-Host "⏳ 正在推送到远程仓库..." -ForegroundColor Yellow
git push -u origin main

if ($LASTEXITCODE -ne 0) {
    Write-Host "⚠️  推送失败，可能需要认证或远程仓库已有内容" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "如果远程仓库已有内容，请执行:" -ForegroundColor Cyan
    Write-Host "  git pull origin main --allow-unrelated-histories" -ForegroundColor White
    Write-Host "  git push -u origin main" -ForegroundColor White
    Write-Host ""
    Write-Host "如果需要 GitHub Personal Access Token，请访问:" -ForegroundColor Cyan
    Write-Host "  https://github.com/settings/tokens" -ForegroundColor White
    exit 1
}

Write-Host "✅ 代码已成功推送到远程仓库" -ForegroundColor Green

# 8. 创建版本标签
git tag -a v0.2.0 -m "Release v0.2.0

核心功能:
- GoalPlanningService 完整实现
- 资产管理四大增强功能
- 测试数据优化（53个验证点）
- 文档体系重构

已知限制:
- AI 后端待接入
- 部分 CRUD 功能不完整"

git push origin v0.2.0
Write-Host "✅ 版本标签 v0.2.0 已创建并推送" -ForegroundColor Green

Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "🎉 部署完成！" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host "📦 查看仓库: https://github.com/K-cristina/famCorp" -ForegroundColor Cyan
Write-Host "🏷️  版本标签: v0.2.0" -ForegroundColor Cyan
Write-Host ""