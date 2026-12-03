"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { TibiaIcon } from "@/components/tibia-icon";
import { filterCommunity, worldsOf, type CommunityCharacter, type CommunitySort } from "@/lib/community-filter";
import { formatCompact } from "@/lib/hunt-parser";
import { VOCATION_LABELS } from "@/lib/labels";
import { coinFor, outfitFor } from "@/lib/tibia-icons";

const PAGE = 24;
const control = "rounded-lg border border-line-strong bg-ink px-3 py-2.5 text-sm text-fg focus:border-yellow focus:outline-none";
const chip = (on: boolean) =>
  `rounded-lg border px-3 py-1.5 text-xs font-semibold ${on ? "border-yellow bg-blue-soft text-yellow" : "border-line-strong text-muted hover:text-fg"}`;
const SORTS: [CommunitySort, string][] = [["xp", "XP/h"], ["lucro", "Lucro/h"], ["level", "Level"]];

export function CommunityBrowser({ characters }: { characters: CommunityCharacter[] }) {
  const [q, setQ] = useState("");
  const [vocation, setVocation] = useState("");
  const [world, setWorld] = useState("");
  const [levelMin, setLevelMin] = useState("");
  const [levelMax, setLevelMax] = useState("");
  const [sort, setSort] = useState<CommunitySort>("xp");
  const [page, setPage] = useState(1);
  const reset = <T,>(set: (v: T) => void) => (v: T) => {
    set(v);
    setPage(1);
  };

  const worlds = useMemo(() => worldsOf(characters), [characters]);
  const filtered = useMemo(
    () => filterCommunity(characters, { q, vocation, world, sort, levelMin: Number(levelMin) || null, levelMax: Number(levelMax) || null }),
    [characters, q, vocation, world, sort, levelMin, levelMax],
  );
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE));
  const current = Math.min(page, pages);
  const shown = filtered.slice((current - 1) * PAGE, current * PAGE);
  const rankOf = (c: CommunityCharacter) => (sort === "level" || (sort === "xp" ? c.median_xp_h : c.median_profit_h) != null ? filtered.indexOf(c) + 1 : null);
  const goTo = (p: number) => {
    setPage(p);
    document.getElementById("comunidade-lista")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div id="comunidade-lista" className="flex scroll-mt-4 flex-col gap-4">
      <div className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-4">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-[1fr_110px_110px_180px]">
          <input value={q} onChange={(e) => reset(setQ)(e.target.value)} type="search" placeholder="Buscar personagem" aria-label="Buscar personagem" className={`${control} col-span-2 md:col-span-1`} />
          <input value={levelMin} onChange={(e) => reset(setLevelMin)(e.target.value)} type="number" min={1} max={5000} inputMode="numeric" placeholder="Level mín." aria-label="Level mínimo" className={control} />
          <input value={levelMax} onChange={(e) => reset(setLevelMax)(e.target.value)} type="number" min={1} max={5000} inputMode="numeric" placeholder="Level máx." aria-label="Level máximo" className={control} />
          <select value={world} onChange={(e) => reset(setWorld)(e.target.value)} aria-label="Mundo" className={`${control} col-span-2 md:col-span-1`}>
            <option value="">Todos os mundos</option>
            {worlds.map((w) => <option key={w} value={w}>{w}</option>)}
          </select>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold tracking-[0.06em] text-faint">VOCAÇÃO</span>
          {["", ...Object.keys(VOCATION_LABELS)].map((v) => (
            <button key={v || "todas"} type="button" aria-pressed={vocation === v} onClick={() => reset(setVocation)(v)} className={chip(vocation === v)}>
              {v ? VOCATION_LABELS[v] : "Todas"}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold tracking-[0.06em] text-faint">ORDENAR</span>
          {SORTS.map(([k, label]) => (
            <button key={k} type="button" aria-pressed={sort === k} onClick={() => reset(setSort)(k)} className={chip(sort === k)}>
              {label}
            </button>
          ))}
        </div>
        <p className="text-xs text-muted" aria-live="polite">
          {filtered.length} {filtered.length === 1 ? "personagem" : "personagens"} · XP/h e lucro/h são medianas das hunts de 15+ min
        </p>
      </div>

      {shown.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line-strong p-8 text-center text-sm text-muted">
          Nenhum personagem com esses filtros.{" "}
          <button type="button" className="text-yellow underline" onClick={() => { setQ(""); setVocation(""); setWorld(""); setLevelMin(""); setLevelMax(""); setPage(1); }}>
            Limpar filtros
          </button>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {shown.map((c) => {
            const rank = rankOf(c);
            const hasStats = c.median_xp_h != null;
            return (
              <Link key={c.id} href={`/personagem/${c.id}`} className="ti-host flex flex-col gap-3 rounded-xl border border-line bg-surface p-4 transition hover:border-line-strong hover:bg-raised">
                <div className="flex items-center gap-3">
                  <span className="grid size-14 shrink-0 place-items-center rounded-xl border border-line bg-ink">
                    <TibiaIcon name={outfitFor(c.vocation)} size={44} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate font-semibold">{c.name}</h3>
                    <p className="truncate text-xs text-muted">
                      {[c.vocation ? VOCATION_LABELS[c.vocation] : null, c.level ? `Level ${c.level}` : null, c.world].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                  {rank != null && rank <= 3 && hasStats ? (
                    <span className="font-mono text-sm font-bold text-yellow" title={`${rank}º no ranking atual`}>#{rank}</span>
                  ) : null}
                </div>
                {hasStats ? (
                  <div className="grid grid-cols-3 gap-2 border-t border-line pt-3 text-center">
                    <div>
                      <p className="text-[10px] text-faint">XP/H</p>
                      <p className="flex items-center justify-center gap-1 font-mono text-sm"><TibiaIcon name="ind.xp" size={12} />{formatCompact(c.median_xp_h)}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-faint">LUCRO/H</p>
                      <p className={`flex items-center justify-center gap-1 font-mono text-sm ${(c.median_profit_h ?? 0) < 0 ? "text-negative" : ""}`}>
                        <TibiaIcon name={coinFor(c.median_profit_h ?? 0)} size={14} />{formatCompact(c.median_profit_h)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-faint">HUNTS</p>
                      <p className="font-mono text-sm">{c.hunts}</p>
                    </div>
                  </div>
                ) : (
                  <p className="border-t border-line pt-3 text-xs text-faint">Estatísticas de hunt não compartilhadas (ou menos de 3 hunts).</p>
                )}
              </Link>
            );
          })}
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
