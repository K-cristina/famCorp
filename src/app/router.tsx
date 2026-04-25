import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppProviders } from "@/app/providers";
import { useAppMode } from "@/app/mode-context";
import { LaunchPage } from "@/pages/launch";
import { OnboardingPage } from "@/pages/onboarding";
import { HomePage } from "@/pages/home";
import { AssetsPage } from "@/pages/assets";
import { GoalsPage } from "@/pages/goals";
import { ReportsPage } from "@/pages/reports";
import { AssistantPage } from "@/pages/assistant";
import { MePage } from "@/pages/me";

// ==================== 开发/测试工具 (仅测试模式可用) ====================
let TestingPage: React.ComponentType | null = null;
let DatabaseViewerPage: React.ComponentType | null = null;

// 动态导入测试页面（减少初始包体积）
import("@/pages/testing").then(m => { TestingPage = m.TestingPage; });
import("@/pages/database-viewer").then(m => { DatabaseViewerPage = m.DatabaseViewerPage; });

export function AppRouter() {
  return (
    <BrowserRouter>
      <AppProviders>
        <ProtectedRoutes />
      </AppProviders>
    </BrowserRouter>
  );
}

function ProtectedRoutes() {
  const { isTestMode } = useAppMode();
  
  return (
    <Routes>
      {/* 核心业务路由 - 始终可用 */}
      <Route path="/" element={<LaunchPage />} />
      <Route path="/onboarding" element={<OnboardingPage />} />
      <Route path="/home" element={<HomePage />} />
      <Route path="/assets" element={<AssetsPage />} />
      <Route path="/goals" element={<GoalsPage />} />
      <Route path="/reports" element={<ReportsPage />} />
      <Route path="/assistant" element={<AssistantPage />} />
      <Route path="/me" element={<MePage />} />
      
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
