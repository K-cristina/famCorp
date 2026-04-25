import { useEffect, useState } from "react";
import { useAppServices } from "@/app/providers";
import { InfoCard } from "@/components/ui/info-card";
import { PageShell } from "@/components/ui/page-shell";
import type { FullReportViewModel } from "@/types/view-models";

export function ReportsPage() {
  const { ready, familyRepository, reportService } = useAppServices();
  const [report, setReport] = useState<FullReportViewModel | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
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
    </PageShell>
  );
}
