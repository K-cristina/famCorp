import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAppServices } from "@/app/providers";
import { InfoCard } from "@/components/ui/info-card";
import { PageShell } from "@/components/ui/page-shell";
import type { DashboardViewModel } from "@/types/view-models";

export function HomePage() {
  const { ready, familyRepository, dashboardService } = useAppServices();
  const [dashboard, setDashboard] = useState<DashboardViewModel | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // 当 DB 尚未就绪时，重置 loading 状态，避免停留在"加载中"界面
  useEffect(() => {
    if (!ready) {
      setLoading(false);
      return;
    }
    setLoading(true);
  }, [ready]);

  useEffect(() => {
    if (!ready) {
      return;
    }

    let cancelled = false;

    async function load() {
      try {
        setLoading(true);
        setError(null);
        const family = await familyRepository.getCurrentFamily();
        if (!family) {
          if (!cancelled) {
            setDashboard(null);
          }
          return;
        }

        const nextDashboard = await dashboardService.getDashboard(family.id);
        if (!cancelled) {
          setDashboard(nextDashboard);
        }
      } catch (caughtError) {
        if (!cancelled) {
          setError(
            caughtError instanceof Error
              ? caughtError.message
              : "首页数据读取失败，请刷新或清空本地数据后重试。",
          );
          setDashboard(null);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [dashboardService, familyRepository, ready]);

  if (!ready) {
    return (
      <PageShell title="家庭驾驶舱" subtitle="正在初始化本地数据库，请稍候。">
        <InfoCard title="初始化中">
          <p>本地数据库正在启动，通常不超过 1 秒...</p>
        </InfoCard>
      </PageShell>
    );
  }

  if (loading) {
    return (
      <PageShell title="家庭驾驶舱" subtitle="正在读取本地家庭数据。">
        <InfoCard title="加载中">
          <p>正在读取首页概览...</p>
        </InfoCard>
      </PageShell>
    );
  }

  if (!dashboard) {
    return (
      <PageShell
        title="家庭驾驶舱"
        subtitle={
          error
            ? "首页读取本地数据失败，请先处理本地数据问题。"
            : "还没有本地家庭数据，先完成初始化建档。"
        }
      >
        <InfoCard title="开始建档">
          <p>
            {error
              ? error
              : "先建立家庭、成员和目标，首页就会自动生成第一版家庭概览。"}
          </p>
          <div className="action-row">
            <Link className="action-link" to="/onboarding">
              去建档
            </Link>
            <Link className="action-link" to="/me">
              打开本地数据页
            </Link>
          </div>
        </InfoCard>
      </PageShell>
    );
  }

  return (
    <PageShell
      title="家庭驾驶舱"
      subtitle="基于本地家庭、目标、资产和负债生成当前家庭经营概览。"
      action={
        <div className="action-row">
          <Link className="action-link" to="/testing">
            测试入口
          </Link>
          <Link className="action-link" to="/reports">
            查看报告
          </Link>
        </div>
      }
    >
      <div className="card-grid">
        <InfoCard title="家庭净资产" hint="实时汇总">
          <p className="metric">¥{dashboard.netWorth.toLocaleString("zh-CN")}</p>
          <p>总资产 ¥{dashboard.totalAssets.toLocaleString("zh-CN")}</p>
        </InfoCard>

        <InfoCard title="总负债" hint="实时汇总">
          <p className="metric">¥{dashboard.totalLiabilities.toLocaleString("zh-CN")}</p>
          <p>家庭阶段：{dashboard.familyStage}</p>
        </InfoCard>

        <InfoCard title="总资金缺口" hint="按目标汇总">
          <p className="metric">¥{dashboard.totalFundingGap.toLocaleString("zh-CN")}</p>
          <p>当前最紧急目标：{dashboard.urgentGoalName ?? "暂无"}</p>
        </InfoCard>

        <InfoCard title="本月现金流" hint="实时汇总">
          <p className="metric">¥{dashboard.monthlySurplus.toLocaleString("zh-CN")}</p>
          <p>收入 ¥{dashboard.monthlyIncome.toLocaleString("zh-CN")} / 支出 ¥{dashboard.monthlyExpense.toLocaleString("zh-CN")}</p>
        </InfoCard>
      </div>

      <InfoCard title="推荐动作">
        <ul className="plain-list">
          {dashboard.recommendedActions.length ? (
            dashboard.recommendedActions.map((action) => (
              <li key={action.id}>
                {action.title} · {action.priority}
              </li>
            ))
          ) : (
            <li>先完成家庭建档。</li>
          )}
        </ul>
      </InfoCard>

      <InfoCard title="快捷入口">
        <div className="action-row">
          <Link className="action-link" to="/assets">
            录入资产
          </Link>
          <Link className="action-link" to="/goals">
            查看目标
          </Link>
          <Link className="action-link" to="/assistant">
            问 CFO
          </Link>
        </div>
      </InfoCard>

      <InfoCard title="当前家庭">
        <p>{dashboard.familyName}</p>
        <p>目标数量：{dashboard.goalCount}</p>
      </InfoCard>
    </PageShell>
  );
}
