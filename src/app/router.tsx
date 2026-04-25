import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppProviders } from "@/app/providers";
import { LaunchPage } from "@/pages/launch";
import { OnboardingPage } from "@/pages/onboarding";
import { HomePage } from "@/pages/home";
import { AssetsPage } from "@/pages/assets";
import { GoalsPage } from "@/pages/goals";
import { ReportsPage } from "@/pages/reports";
import { AssistantPage } from "@/pages/assistant";
import { MePage } from "@/pages/me";

// ==================== 开发/测试工具 (仅开发环境可用) ====================
// @ts-ignore - Vite 环境变量
const isDev = import.meta.env.DEV;
let TestingPage: React.ComponentType | null = null;
let DatabaseViewerPage: React.ComponentType | null = null;

if (isDev) {
  // 仅在开发环境下动态导入，减少生产包体积
  import("@/pages/testing").then(m => { TestingPage = m.TestingPage; });
  import("@/pages/database-viewer").then(m => { DatabaseViewerPage = m.DatabaseViewerPage; });
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <AppProviders>
        <Routes>
          <Route path="/" element={<LaunchPage />} />
          <Route path="/onboarding" element={<OnboardingPage />} />
          <Route path="/home" element={<HomePage />} />
          <Route path="/assets" element={<AssetsPage />} />
          <Route path="/goals" element={<GoalsPage />} />
          <Route path="/reports" element={<ReportsPage />} />
          <Route path="/assistant" element={<AssistantPage />} />
          <Route path="/me" element={<MePage />} />
          
          {/* ==================== 开发/测试路由 (仅开发环境) ==================== */}
          {isDev && TestingPage && (
            <Route path="/testing" element={<TestingPage />} />
          )}
          {isDev && DatabaseViewerPage && (
            <Route path="/db-viewer" element={<DatabaseViewerPage />} />
          )}
          
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AppProviders>
    </BrowserRouter>
  );
}
