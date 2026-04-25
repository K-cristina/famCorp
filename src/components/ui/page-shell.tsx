import type { PropsWithChildren, ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";

type PageShellProps = PropsWithChildren<{
  title: string;
  subtitle?: string;
  action?: ReactNode;
}>;

const tabs = [
  { to: "/home", label: "首页" },
  { to: "/assets", label: "资产" },
  { to: "/goals", label: "目标" },
  { to: "/me", label: "我的" },
];

export function PageShell({ title, subtitle, action, children }: PageShellProps) {
  const location = useLocation();

  return (
    <div className="page-shell">
      <header className="page-header">
        <div>
          <p className="page-eyebrow">家庭资产管理 MVP</p>
          <h1>{title}</h1>
          {subtitle ? <p className="page-subtitle">{subtitle}</p> : null}
        </div>
        {action ? <div>{action}</div> : null}
      </header>

      <main className="page-content">{children}</main>

      <nav className="bottom-nav">
        {tabs.map((tab) => (
          <Link
            key={tab.to}
            className={location.pathname === tab.to ? "active" : undefined}
            to={tab.to}
          >
            {tab.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
