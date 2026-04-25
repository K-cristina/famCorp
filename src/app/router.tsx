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
import { TestingPage } from "@/pages/testing";
import { DatabaseViewerPage } from "@/pages/database-viewer";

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
          <Route path="/testing" element={<TestingPage />} />
          <Route path="/db-viewer" element={<DatabaseViewerPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AppProviders>
    </BrowserRouter>
  );
}
