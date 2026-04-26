import type { PropsWithChildren, ReactNode } from "react";

type InfoCardProps = PropsWithChildren<{
  title: string;
  hint?: string;
  action?: ReactNode;
}>;

export function InfoCard({ title, hint, action, children }: InfoCardProps) {
  return (
    <section className="info-card">
      <div className="info-card__header">
        <h2>{title}</h2>
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          {hint ? <span>{hint}</span> : null}
          {action}
        </div>
      </div>
      <div className="info-card__body">{children}</div>
    </section>
  );
}
