"use client";

import { useMemo, useState } from "react";
import { VOCATION_LABELS } from "@/lib/labels";
import type { RouteSummary } from "@/lib/route-data";
import { ROUTE_KIND_LABEL, type RouteKind } from "@/lib/routes";
import { RouteCard } from "./route-card";

const PAGE = 24;
const control = "rounded-lg border border-line-strong bg-ink px-3 py-2.5 text-sm text-fg focus:border-yellow focus:outline-none";
const chip = (on: boolean) =>
  `rounded-lg border px-3 py-1.5 text-xs font-semibold ${on ? "border-yellow bg-blue-soft text-yellow" : "border-line-strong text-muted hover:text-fg"}`;

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export function RouteBrowser({ routes, favoriteIds = [], loggedIn = false }: { routes: RouteSummary[]; favoriteIds?: string[]; loggedIn?: boolean }) {
  const favorites = new Set(favoriteIds);
  const [q, setQ] = useState("");
  const [kind, setKind] = useState<RouteKind | "">("");
  const [vocation, setVocation] = useState("");
  const [level, setLevel] = useState("");
  const [page, setPage] = useState(1);
  const reset = <T,>(set: (v: T) => void) => (v: T) => {
    set(v);
    setPage(1);
  };

  const filtered = useMemo(() => {
    const terms = norm(q).split(/\s+/).filter(Boolean);
    const lvl = Number(level) || 0;
    return routes.filter((r) => {
      if (kind && r.kind !== kind) return false;
      if (vocation && r.vocations.length > 0 && !r.vocations.includes(vocation)) return false;
      if (lvl && ((r.level_min ?? 0) > lvl || (r.level_max != null && r.level_max < lvl))) return false;
      if (terms.length) {
        const hay = norm(`${r.title} ${r.spot?.name ?? ""}`);
        if (!terms.every((t) => hay.includes(t))) return false;
      }
      return true;
    });
  }, [routes, q, kind, vocation, level]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE));
  const current = Math.min(page, pages);
  const shown = filtered.slice((current - 1) * PAGE, current * PAGE);
  const goTo = (p: number) => {
    setPage(p);
    document.getElementById("rotas-lista")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div id="rotas-lista" className="flex scroll-mt-4 flex-col gap-4">
      <div className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-4">
        <div className="grid grid-cols-[1fr_96px] gap-3 sm:grid-cols-[1fr_140px]">
          <input value={q} onChange={(e) => reset(setQ)(e.target.value)} type="search" placeholder="Buscar rota, hunt ou spot" aria-label="Buscar rota, hunt ou spot" className={control} />
          <input value={level} onChange={(e) => reset(setLevel)(e.target.value)} type="number" min={1} max={5000} inputMode="numeric" placeholder="Seu level" aria-label="Seu level" className={control} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold tracking-[0.06em] text-faint">TIPO</span>
          {(["", "hunt", "acesso"] as const).map((k) => (
            <button key={k || "todas"} type="button" aria-pressed={kind === k} onClick={() => reset(setKind)(k)} className={chip(kind === k)}>
              {k ? ROUTE_KIND_LABEL[k] : "Todas"}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold tracking-[0.06em] text-faint">VOCAÇÃO</span>
          {["", ...Object.keys(VOCATION_LABELS)].map((v) => (
            <button key={v || "todas"} type="button" aria-pressed={vocation === v} onClick={() => reset(setVocation)(v)} className={chip(vocation === v)}>
              {v ? VOCATION_LABELS[v] : "Todas"}
            </button>
          ))}
        </div>
        <p className="text-xs text-muted" aria-live="polite">
          {filtered.length} {filtered.length === 1 ? "rota" : "rotas"} · mais votadas primeiro
        </p>
      </div>

      {shown.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line-strong p-8 text-center text-sm text-muted">
          Nenhuma rota com esses filtros.{" "}
          <button type="button" className="text-yellow underline" onClick={() => { setQ(""); setKind(""); setVocation(""); setLevel(""); setPage(1); }}>
            Limpar filtros
          </button>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {shown.map((r) => <RouteCard key={r.id} r={r} fav={{ on: favorites.has(r.id), loggedIn }} />)}
        </div>
      )}

      {pages > 1 && (
        <div className="flex items-center justify-center gap-2 text-sm">
          <button type="button" aria-label="Página anterior" disabled={current === 1} onClick={() => goTo(current - 1)} className="rounded-lg border border-line-strong px-3 py-1.5 disabled:opacity-40">‹</button>
          <span className="text-muted">Página {current} de {pages}</span>
          <button type="button" aria-label="Próxima página" disabled={current === pages} onClick={() => goTo(current + 1)} className="rounded-lg border border-line-strong px-3 py-1.5 disabled:opacity-40">›</button>
        </div>
      )}
    </div>
  );
}
