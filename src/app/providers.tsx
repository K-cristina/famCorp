import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from "react";
import { indexedDbAdapter } from "@/db/adapter/indexeddb-adapter";
import { accountRepository } from "@/db/repositories/account-repository";
import { assetRepository } from "@/db/repositories/asset-repository";
import { cashflowRepository } from "@/db/repositories/cashflow-repository";
import { familyRepository } from "@/db/repositories/family-repository";
import { goalRepository } from "@/db/repositories/goal-repository";
import { liabilityRepository } from "@/db/repositories/liability-repository";
import { memberRepository } from "@/db/repositories/member-repository";
import { dashboardService } from "@/services/dashboard-service";
import { onboardingService } from "@/services/onboarding-service";
import { reportService } from "@/services/report-service";
import { assistantService } from "@/services/assistant-service";
import { goalPlanningService } from "@/services/goal-planning-service";
import { AppModeProvider } from "@/app/mode-context";

type AppServices = {
  ready: boolean;
  db: typeof indexedDbAdapter;
  accountRepository: typeof accountRepository;
  assetRepository: typeof assetRepository;
  cashflowRepository: typeof cashflowRepository;
  familyRepository: typeof familyRepository;
  memberRepository: typeof memberRepository;
  goalRepository: typeof goalRepository;
  liabilityRepository: typeof liabilityRepository;
  onboardingService: typeof onboardingService;
  dashboardService: typeof dashboardService;
  reportService: typeof reportService;
  assistantService: typeof assistantService;
  goalPlanningService: typeof goalPlanningService;
};

const AppServicesContext = createContext<AppServices | null>(null);

export function AppProviders({ children }: PropsWithChildren) {
  const [ready, setReady] = useState(false);
  const [initError, setInitError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    indexedDbAdapter
      .init()
      .then(() => {
        if (!cancelled) {
          setReady(true);
          setInitError(null);
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setInitError(
            error instanceof Error ? error.message : "本地数据库初始化失败，请刷新后重试。",
          );
          setReady(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const value = useMemo<AppServices>(
    () => ({
      ready,
      db: indexedDbAdapter,
      accountRepository,
      assetRepository,
      cashflowRepository,
      familyRepository,
      memberRepository,
      goalRepository,
      liabilityRepository,
      onboardingService,
      dashboardService,
      reportService,
      assistantService,
      goalPlanningService,
    }),
    // initError 也加入依赖：确保 error 状态变化时 context value 同步刷新
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ready, initError],
  );

  if (initError) {
    return (
      <div className="launch-screen">
        <div style={{ textAlign: "center", maxWidth: 320 }}>
          <p style={{ marginBottom: 12 }}>{initError}</p>
          <button
            className="action-link"
            onClick={() => {
              indexedDB.deleteDatabase("family-asset-mvp");
              window.location.reload();
            }}
          >
            清空本地数据库并刷新
          </button>
        </div>
      </div>
    );
  }

  return (
    <AppModeProvider>
      <AppServicesContext.Provider value={value}>{children}</AppServicesContext.Provider>
    </AppModeProvider>
  );
}

export function useAppServices(): AppServices {
  const context = useContext(AppServicesContext);
  if (!context) {
    throw new Error("useAppServices must be used within AppProviders");
  }
  return context;
}
