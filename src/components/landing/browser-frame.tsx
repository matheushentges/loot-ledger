import type { ReactNode } from "react";

// Moldura de navegador simples para os prints da página inicial.
export function BrowserFrame({ path, badge, children }: { path: string; badge?: string; children: ReactNode }) {
  return (
    <figure className="overflow-hidden rounded-xl border border-line-strong bg-surface shadow-2xl shadow-black/50">
      <div className="flex items-center gap-3 border-b border-line px-4 py-2.5">
        <span className="flex gap-1.5" aria-hidden>
          <span className="size-2.5 rounded-full bg-line-strong" />
          <span className="size-2.5 rounded-full bg-line-strong" />
          <span className="size-2.5 rounded-full bg-line-strong" />
        </span>
        <span className="min-w-0 flex-1 truncate rounded-md bg-raised px-3 py-1 text-center text-[11px] text-faint">
          loot-ledger-mu.vercel.app{path}
        </span>
        {badge && <span className="shrink-0 rounded-full bg-yellow/15 px-2.5 py-0.5 text-[11px] font-semibold text-yellow">{badge}</span>}
      </div>
      {children}
    </figure>
  );
}
