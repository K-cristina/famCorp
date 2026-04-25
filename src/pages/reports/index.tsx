import { useEffect, useState } from "react";
import { useAppServices } from "@/app/providers";
import { InfoCard } from "@/components/ui/info-card";
import { PageShell } from "@/components/ui/page-shell";
import type { FullReportViewModel, CashflowProjectionViewModel } from "@/types/view-models";
import { cashflowProjectionService } from "@/services/cashflow-projection-service";
import type { CashflowProjectionResult } from "@/types/entities";

export function ReportsPage() {
  const { ready, familyRepository, reportService } = useAppServices();
  const [report, setReport] = useState<FullReportViewModel | null>(null);
  const [projection, setProjection] = useState<CashflowProjectionResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [projecting, setProjecting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // 当 DB 尚未就绪时，重置 loading 状态
  useEffect(() => {
    if (!ready) {
      setLoading(false);
      return;
    }
    setLoading(true);
  }, [ready]);

  useEffect(() => {
    if (!ready) return;

    let cancelled = false;

    async function load() {
      try {
        setLoading(true);
        setError(null);
        const family = await familyRepository.getCurrentFamily();
        if (!family) {
          if (!cancelled) setReport(null);
          return;
        }
        // 先尝试读取已有报告，没有则自动生成
        let latest = await reportService.getLatestReport(family.id);
        if (!latest && !cancelled) {
          await reportService.generateInitialReport(family.id);
          latest = await reportService.getLatestReport(family.id);
        }
        if (!cancelled) setReport(latest);
        
        // 加载现金流预测
        if (!cancelled) {
          try {
            const result = await cashflowProjectionService.project(family.id);
            setProjection(result);
          } catch (projError) {
            console.error("现金流预测失败:", projError);
            // 不阻断报告展示，只记录错误
          }
        }
      } catch (caughtError) {
        if (!cancelled) {
          setError(
            caughtError instanceof Error
              ? caughtError.message
              : "报告读取失败，请刷新后重试。",
          );
          setReport(null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => { cancelled = true; };
  }, [ready, familyRepository, reportService]);

  async function handleRegenerate() {
    setGenerating(true);
    setError(null);
    try {
      const family = await familyRepository.getCurrentFamily();
      if (!family) return;
      await reportService.regenerateReport(family.id);
      const latest = await reportService.getLatestReport(family.id);
      setReport(latest);
    } catch (caughtError) {
      setError(
        caughtError instanceof Error ? caughtError.message : "重新生成报告失败。",
      );
    } finally {
      setGenerating(false);
    }
  }

  async function handleRegenerateProjection() {
    setProjecting(true);
    setError(null);
    try {
      const family = await familyRepository.getCurrentFamily();
      if (!family) return;
      const result = await cashflowProjectionService.project(family.id);
      setProjection(result);
    } catch (caughtError) {
      setError(
        caughtError instanceof Error ? caughtError.message : "重新生成预测失败。",
      );
    } finally {
      setProjecting(false);
    }
  }

  if (!ready) {
    return (
      <PageShell title="家庭体检报告" subtitle="正在初始化本地数据库。">
        <InfoCard title="初始化中">
          <p>请稍候...</p>
        </InfoCard>
      </PageShell>
    );
  }

  if (loading) {
    return (
      <PageShell title="家庭体检报告" subtitle="正在读取本地报告数据。">
        <InfoCard title="加载中">
          <p>正在读取报告...</p>
        </InfoCard>
      </PageShell>
    );
  }

  if (!report) {
    return (
      <PageShell title="家庭体检报告" subtitle="还没有报告数据。">
        <InfoCard title="开始建档">
          <p>{error ?? "先完成家庭建档，报告将自动生成。"}</p>
        </InfoCard>
      </PageShell>
    );
  }

  return (
    <PageShell
      title="家庭体检报告"
      subtitle="基于本地家庭数据生成的财务健康概览。"
      action={
        <button
          className="action-link"
          disabled={generating}
          onClick={handleRegenerate}
        >
          {generating ? "生成中..." : "重新生成"}
        </button>
      }
    >
      {error && (
        <InfoCard title="提示">
          <p>{error}</p>
        </InfoCard>
      )}

      <div className="card-grid">
        <InfoCard title="风险诊断" hint="risk_report">
          <pre className="report-content">{report.riskSummary}</pre>
        </InfoCard>

        <InfoCard title="资产负债表" hint="balance_sheet">
          <pre className="report-content">{report.financialSummary}</pre>
        </InfoCard>
      </div>

      <div className="card-grid">
        <InfoCard title="现金流报告" hint="cashflow_report">
          <pre className="report-content">{report.cashflowSummary}</pre>
        </InfoCard>

        <InfoCard title="行动计划" hint="action_plan">
          <pre className="report-content">{report.actionSummary}</pre>
        </InfoCard>
      </div>

      <InfoCard title="资产配置" hint="allocation">
        <p>{report.allocationSummary}</p>
      </InfoCard>

      {/* 生命周期现金流预测 */}
      <InfoCard 
        title="生命周期现金流预测" 
        hint="cashflow_projection"
        action={
          <button
            className="action-link"
            disabled={projecting}
            onClick={handleRegenerateProjection}
          >
            {projecting ? "计算中..." : "重新计算"}
          </button>
        }
      >
        {projection ? (
          <div>
            {/* ✅ 新增：初始现金余额组成明细 */}
            <div style={{ 
              padding: "16px", 
              marginBottom: "16px",
              backgroundColor: "#f0f9ff", 
              borderLeft: "4px solid #0ea5e9",
              borderRadius: "4px"
            }}>
              <p style={{ margin: "0 0 8px 0", color: "#0369a1", fontWeight: "bold", fontSize: "16px" }}>
                📊 初始现金余额组成
              </p>
              <div style={{ fontSize: "14px", color: "#0c4a6e" }}>
                {(() => {
                  // 计算初始现金余额 = 第一年年末余额 - 第一年净现金流
                  const firstYear = projection.yearlyData[0];
                  const initialCashBalance = firstYear ? firstYear.cashBalance - firstYear.netCashflow : 0;
                  const monthlyExpense = firstYear ? firstYear.totalExpense / 12 : 0;
                  const safetyMonths = monthlyExpense > 0 ? initialCashBalance / monthlyExpense : 0;
                  
                  return (
                    <>
                      <p style={{ margin: "4px 0" }}>
                        • 高流动性资产总额: ¥{initialCashBalance.toLocaleString("zh-CN", { maximumFractionDigits: 2 })}
                      </p>
                      <p style={{ margin: "4px 0" }}>
                        • 月均支出: ¥{monthlyExpense.toLocaleString("zh-CN", { maximumFractionDigits: 0 })}
                      </p>
                      <p style={{ margin: "4px 0" }}>
                        • 安全垫月数: {safetyMonths.toFixed(1)} 个月
                      </p>
                      
                      {/* ✅ 新增：安全垫警告 */}
                      {safetyMonths < 3 && (
                        <div style={{ 
                          marginTop: "12px",
                          padding: "12px",
                          backgroundColor: "#fef2f2",
                          border: "1px solid #fecaca",
                          borderRadius: "4px"
                        }}>
                          <p style={{ margin: 0, color: "#991b1b", fontWeight: "bold", fontSize: "14px" }}>
                            ⚠️ 警告: 您的应急储备不足3个月!
                          </p>
                          <p style={{ margin: "8px 0 0 0", color: "#991b1b", fontSize: "13px" }}>
                            建议至少保留3-6个月的支出作为应急金（当前: {safetyMonths.toFixed(1)}个月）
                          </p>
                        </div>
                      )}
                      
                      {safetyMonths >= 3 && safetyMonths < 6 && (
                        <div style={{ 
                          marginTop: "12px",
                          padding: "12px",
                          backgroundColor: "#fffbeb",
                          border: "1px solid #fde68a",
                          borderRadius: "4px"
                        }}>
                          <p style={{ margin: 0, color: "#92400e", fontWeight: "bold", fontSize: "14px" }}>
                            💡 提示: 您的应急储备处于警戒线
                          </p>
                          <p style={{ margin: "8px 0 0 0", color: "#92400e", fontSize: "13px" }}>
                            建议增加到6个月以上以增强抗风险能力（当前: {safetyMonths.toFixed(1)}个月）
                          </p>
                        </div>
                      )}
                    </>
                  );
                })()}
              </div>
            </div>

            {/* 破产警告 */}
            {projection.bankruptcyYear && (
              <div style={{ 
                padding: "16px", 
                marginBottom: "16px",
                backgroundColor: "#fee2e2", 
                borderLeft: "4px solid #ef4444",
                borderRadius: "4px"
              }}>
                <p style={{ margin: 0, color: "#991b1b", fontWeight: "bold", fontSize: "18px" }}>
                  ⚠️ 警告: 您将在 {projection.bankruptcyYear} 年出现资金断裂!
                </p>
                <p style={{ margin: "8px 0 0 0", color: "#991b1b", fontSize: "14px" }}>
                  最低现金余额: ¥{projection.minCashBalance.toLocaleString("zh-CN", { maximumFractionDigits: 2 })}
                </p>
              </div>
            )}

            {/* 安全提示 */}
            {!projection.bankruptcyYear && (
              <div style={{ 
                padding: "16px", 
                marginBottom: "16px",
                backgroundColor: "#d1fae5", 
                borderLeft: "4px solid #10b981",
                borderRadius: "4px"
              }}>
                <p style={{ margin: 0, color: "#065f46", fontWeight: "bold", fontSize: "16px" }}>
                  ✅ 恭喜! 您的财务规划可持续到90岁
                </p>
                <p style={{ margin: "8px 0 0 0", color: "#065f46", fontSize: "14px" }}>
                  最低现金余额: ¥{projection.minCashBalance.toLocaleString("zh-CN", { maximumFractionDigits: 2 })}
                </p>
              </div>
            )}

            {/* 年度数据表格 */}
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "14px" }}>
                <thead>
                  <tr style={{ backgroundColor: "#f3f4f6" }}>
                    <th style={{ padding: "8px", textAlign: "left", borderBottom: "2px solid #e5e7eb" }}>年份</th>
                    <th style={{ padding: "8px", textAlign: "right", borderBottom: "2px solid #e5e7eb" }}>年龄</th>
                    <th style={{ padding: "8px", textAlign: "right", borderBottom: "2px solid #e5e7eb" }}>收入</th>
                    <th style={{ padding: "8px", textAlign: "right", borderBottom: "2px solid #e5e7eb" }}>支出</th>
                    <th style={{ padding: "8px", textAlign: "right", borderBottom: "2px solid #e5e7eb" }}>负债还款</th>
                    <th style={{ padding: "8px", textAlign: "right", borderBottom: "2px solid #e5e7eb" }}>现金余额</th>
                  </tr>
                </thead>
                <tbody>
                  {projection.yearlyData.slice(0, 20).map((year) => (
                    <tr key={year.year} style={{ 
                      backgroundColor: year.cashBalance < 0 ? "#fef2f2" : "transparent",
                      borderBottom: "1px solid #e5e7eb"
                    }}>
                      <td style={{ padding: "8px" }}>{year.year}</td>
                      <td style={{ padding: "8px", textAlign: "right" }}>{Math.round(year.averageAge)}</td>
                      <td style={{ padding: "8px", textAlign: "right", color: "#059669" }}>
                        ¥{year.totalIncome.toLocaleString("zh-CN", { maximumFractionDigits: 0 })}
                      </td>
                      <td style={{ padding: "8px", textAlign: "right", color: "#dc2626" }}>
                        ¥{year.totalExpense.toLocaleString("zh-CN", { maximumFractionDigits: 0 })}
                      </td>
                      <td style={{ padding: "8px", textAlign: "right" }}>
                        ¥{year.debtPayment.toLocaleString("zh-CN", { maximumFractionDigits: 0 })}
                      </td>
                      <td style={{ 
                        padding: "8px", 
                        textAlign: "right", 
                        fontWeight: "bold",
                        color: year.cashBalance < 0 ? "#dc2626" : "#059669"
                      }}>
                        {year.isBankruptcy ? "⚠️ " : ""}
                        ¥{year.cashBalance.toLocaleString("zh-CN", { maximumFractionDigits: 0 })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {projection.yearlyData.length > 20 && (
                <p style={{ marginTop: "8px", fontSize: "12px", color: "#6b7280", textAlign: "center" }}>
                  ... 共 {projection.yearlyData.length} 年数据，仅显示前20年
                </p>
              )}
            </div>

            {/* 预测参数说明 */}
            <div style={{ marginTop: "16px", padding: "12px", backgroundColor: "#f9fafb", borderRadius: "4px", fontSize: "12px", color: "#6b7280" }}>
              <p style={{ margin: "0 0 4px 0", fontWeight: "bold" }}>预测假设:</p>
              <ul style={{ margin: 0, paddingLeft: "20px" }}>
                <li>年收入增长率: {(projection.params.incomeGrowthRate * 100).toFixed(1)}%</li>
                <li>年通胀率: {(projection.params.inflationRate * 100).toFixed(1)}%</li>
                <li>投资收益率: {(projection.params.investmentReturnRate * 100).toFixed(1)}%</li>
                <li>退休年龄: 60岁 (退休后收入减少70%)</li>
              </ul>
            </div>
          </div>
        ) : (
          <p>正在计算现金流预测...</p>
        )}
      </InfoCard>
    </PageShell>
  );
}
