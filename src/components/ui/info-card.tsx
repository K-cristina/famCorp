import type { PropsWithChildren } from "react";

type InfoCardProps = PropsWithChildren<{
  title: string;
  hint?: string;
}>;

export function InfoCard({ title, hint, children }: InfoCardProps) {
  return (
    <section className="info-card">
      <div className="info-card__header">
        <h2>{title}</h2>
        {hint ? <span>{hint}</span> : null}
      </div>
      <div className="info-card__body">{children}</div>
    </section>
  );
}
