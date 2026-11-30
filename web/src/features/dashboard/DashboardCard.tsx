import type { ReactNode } from "react";

export function Card({
  title,
  meta,
  children,
  empty,
  emptyText,
}: {
  title: string;
  meta?: string;
  children: ReactNode;
  empty?: boolean;
  emptyText?: string;
}) {
  return (
    <section className="card">
      <div className="card__head">
        <h2 className="card__title">{title}</h2>
        {meta && <span className="card__meta">{meta}</span>}
      </div>
      {empty ? <p className="card__empty">{emptyText}</p> : children}
    </section>
  );
}

export function RowSkeleton({ n }: { n: number }) {
  return (
    <>
      {Array.from({ length: n }).map((_, i) => (
        <div key={i} className="acct acct--skel" aria-hidden="true" />
      ))}
    </>
  );
}
