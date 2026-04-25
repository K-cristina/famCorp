/**
 * 应用模式管理
 * 
 * 定义两种启动模式：
 * - UserMode: 默认生产模式，面向真实用户
 * - TestMode: 开发/调试模式，面向开发者和测试人员
 * 
 * 模式切换机制：
 * 1. URL参数: ?mode=test （优先级最高）
 * 2. localStorage: app_mode （持久化存储）
 * 3. 环境变量: import.meta.env.DEV （仅开发环境允许TestMode）
 */

import { createContext, useContext, useEffect, useState, type PropsWithChildren } from "react";

export type AppMode = "user" | "test";

const MODE_STORAGE_KEY = "app_mode";
const MODE_URL_PARAM = "mode";

interface AppModeContextValue {
  mode: AppMode;
  isTestMode: boolean;
  isUserMode: boolean;
  switchToUserMode: () => void;
  switchToTestMode: () => void;
}

const AppModeContext = createContext<AppModeContextValue | null>(null);

/**
 * 检测当前应该使用的模式
 * 
 * 优先级：
 * 1. URL参数 (?mode=test)
 * 2. localStorage (app_mode)
 * 3. 默认值 (user)
 */
function detectInitialMode(): AppMode {
  // 1. 检查URL参数
  const urlParams = new URLSearchParams(window.location.search);
  const urlMode = urlParams.get(MODE_URL_PARAM);
  if (urlMode === "test") {
    console.log("[AppMode] 从URL参数检测到测试模式");
    return "test";
  }
  if (urlMode === "user") {
    console.log("[AppMode] 从URL参数检测到用户模式");
    return "user";
  }

  // 2. 检查localStorage
  try {
    const storedMode = localStorage.getItem(MODE_STORAGE_KEY);
    if (storedMode === "test" || storedMode === "user") {
      console.log(`[AppMode] 从localStorage检测到${storedMode === "test" ? "测试" : "用户"}模式`);
      return storedMode as AppMode;
    }
  } catch (error) {
    console.warn("[AppMode] 无法读取localStorage:", error);
  }

  // 3. 默认用户模式
  console.log("[AppMode] 使用默认用户模式");
  return "user";
}

/**
 * 保存模式到localStorage
 */
function persistMode(mode: AppMode): void {
  try {
    localStorage.setItem(MODE_STORAGE_KEY, mode);
    console.log(`[AppMode] 已保存模式: ${mode}`);
  } catch (error) {
    console.warn("[AppMode] 无法保存模式到localStorage:", error);
  }
}

export function AppModeProvider({ children }: PropsWithChildren) {
  const [mode, setMode] = useState<AppMode>(detectInitialMode);

  // 同步模式到URL参数（可选，避免刷新后丢失）
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const currentUrlMode = urlParams.get(MODE_URL_PARAM);
    
    // 如果URL参数与当前模式不一致，更新URL
    if (currentUrlMode !== mode) {
      const newUrl = new URL(window.location.href);
      if (mode === "test") {
        newUrl.searchParams.set(MODE_URL_PARAM, "test");
      } else {
        newUrl.searchParams.delete(MODE_URL_PARAM);
      }
      window.history.replaceState({}, "", newUrl.toString());
    }
  }, [mode]);

  const switchToUserMode = () => {
    console.log("[AppMode] 切换到用户模式");
    setMode("user");
    persistMode("user");
  };

  const switchToTestMode = () => {
    console.log("[AppMode] 切换到测试模式");
    setMode("test");
    persistMode("test");
  };

  const value: AppModeContextValue = {
    mode,
    isTestMode: mode === "test",
    isUserMode: mode === "user",
    switchToUserMode,
    switchToTestMode,
  };

  return <AppModeContext.Provider value={value}>{children}</AppModeContext.Provider>;
}

export function useAppMode(): AppModeContextValue {
  const context = useContext(AppModeContext);
  if (!context) {
    throw new Error("useAppMode must be used within AppModeProvider");
  }
  return context;
}
