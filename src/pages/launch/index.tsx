import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { useAppServices } from "@/app/providers";

export function LaunchPage() {
  const { ready, onboardingService } = useAppServices();
  const [hasLocalFamily, setHasLocalFamily] = useState<boolean | null>(null);

  useEffect(() => {
    if (!ready) {
      return;
    }
    onboardingService.hasCompletedOnboarding().then(setHasLocalFamily);
  }, [onboardingService, ready]);

  if (!ready || hasLocalFamily === null) {
    return <div className="launch-screen">正在加载本地家庭数据...</div>;
  }

  return <Navigate replace to={hasLocalFamily ? "/home" : "/onboarding"} />;
}
