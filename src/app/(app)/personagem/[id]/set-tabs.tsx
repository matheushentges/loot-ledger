"use client";

import { useState, type ReactNode } from "react";

/** Abas dos sets do perfil público; os painéis já vêm renderizados do servidor. */
export function SetTabs({ tabs }: { tabs: { id: string; name: string; active: boolean; panel: ReactNode }[] }) {
  const [current, setCurrent] = useState(tabs[0]?.id);
  const tab = tabs.find((t) => t.id === current) ?? tabs[0];
  return (
    <div className="flex flex-col gap-3">
      {tabs.length > 1 && (
        <div role="tablist" aria-label="Sets do personagem" className="flex flex-wrap gap-2">
          {tabs.map((t) => (
            <button
              key={t.id}
              role="tab"
              type="button"
              aria-selected={t.id === tab.id}
              onClick={() => setCurrent(t.id)}
              className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold ${t.id === tab.id ? "border-yellow bg-blue-soft text-yellow" : "border-line-strong text-muted hover:text-fg"}`}
            >
              {t.name}
              {t.active && <span className="rounded bg-yellow px-1 text-[9px] font-bold text-ink">EM USO</span>}
            </button>
          ))}
        </div>
      )}
      <div role="tabpanel">{tab.panel}</div>
    </div>
  );
}
