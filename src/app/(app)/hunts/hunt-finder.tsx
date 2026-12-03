"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Stars } from "@/components/ui";
import { TibiaIcon } from "@/components/tibia-icon";
import { coinFor } from "@/lib/tibia-icons";
import { ELEMENT_COLOR, ELEMENT_ICON, ELEMENT_LABEL, ELEMENTS, type Element } from "@/lib/elements";
import type { HuntCard } from "@/lib/hunt-cards";
import { minLevel } from "@/lib/hunt-level";
import { VOCATIONS, type CharVocation } from "@/lib/vocations";
import { formatCompact } from "@/lib/hunt-parser";
import { VOCATION_LABELS } from "@/lib/labels";
import { FavoriteButton } from "@/components/favorite-button";

export type CommunityByVocation = Record<string, Partial<Record<CharVocation, { xp: number; profit: number; players: number }>>>;

type Props = {
  cards: HuntCard[];
  community: CommunityByVocation;
  routeCounts: Record<string, number>;
  favoriteSlugs: string[];
  loggedIn: boolean;
};
type Sort = "nome" | "level-asc" | "level-desc" | "exp" | "loot" | "comunidade";

const PAGE = 24;
const control = "rounded-lg border border-line-strong bg-ink px-3 py-2.5 text-sm text-fg focus:border-yellow focus:outline-none";


export function HuntFinder({ cards, community, routeCounts, favoriteSlugs, loggedIn }: Props) {
  const [q, setQ] = useState("");
  const [level, setLevel] = useState("");
  const [city, setCity] = useState("");
  const [vocation, setVocation] = useState<CharVocation | "">("");
  const [element, setElement] = useState<Element | "">("");
  const [onlyRoutes, setOnlyRoutes] = useState(false);
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const favorites = useMemo(() => new Set(favoriteSlugs), [favoriteSlugs]);
  const [sort, setSort] = useState<Sort>("nome");
  const [page, setPage] = useState(1);

  const cities = useMemo(() => [...new Set(cards.map((c) => c.city).filter((c): c is string => !!c))].sort((a, b) => a.localeCompare(b)), [cards]);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    const lvl = Number(level);
    const levelOf = (c: HuntCard) => (vocation ? c.levels[vocation] : minLevel(c));
    const comm = (c: HuntCard) => {
      const byVoc = community[c.slug] ?? {};
      const vals = vocation ? [byVoc[vocation]] : Object.values(byVoc);
      return Math.max(0, ...vals.map((v) => v?.xp ?? 0));
    };
    const list = cards.filter((c) => {
      if (term && !c.search.includes(term)) return false;
      if (city && c.city !== city) return false;
      if (vocation && c.levels[vocation] == null) return false;
      if (Number.isFinite(lvl) && lvl > 0) {
        const l = levelOf(c);
        if (l == null || l > lvl) return false;
      }
      if (element && c.bestElement !== element) return false;
      if (onlyRoutes && !routeCounts[c.slug]) return false;
      if (onlyFavorites && !favorites.has(c.slug)) return false;
      return true;
    });
    const by: Record<Sort, (a: HuntCard, b: HuntCard) => number> = {
      nome: (a, b) => a.name.localeCompare(b.name),
      "level-asc": (a, b) => (levelOf(a) ?? 9999) - (levelOf(b) ?? 9999),
      "level-desc": (a, b) => (levelOf(b) ?? 0) - (levelOf(a) ?? 0),
      exp: (a, b) => (b.expStars ?? 0) - (a.expStars ?? 0) || (b.lootStars ?? 0) - (a.lootStars ?? 0),
      loot: (a, b) => (b.lootStars ?? 0) - (a.lootStars ?? 0) || (b.expStars ?? 0) - (a.expStars ?? 0),
      comunidade: (a, b) => comm(b) - comm(a),
    };
    return [...list].sort(by[sort]);
  }, [cards, community, routeCounts, q, level, city, vocation, element, onlyRoutes, onlyFavorites, favorites, sort]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE));
  const current = Math.min(page, pages);
  const shown = filtered.slice((current - 1) * PAGE, current * PAGE);
  const reset = <T,>(fn: (v: T) => void) => (v: T) => {
    fn(v);
    setPage(1);
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-4">
        <div className="grid gap-3 md:grid-cols-[1fr_130px_180px_170px]">
          <input value={q} onChange={(e) => reset(setQ)(e.target.value)} placeholder="Buscar hunt ou criatura" aria-label="Buscar hunt ou criatura" className={control} />
          <input value={level} onChange={(e) => reset(setLevel)(e.target.value)} type="number" min={1} max={5000} placeholder="Seu level" aria-label="Seu level" className={control} />
          <select value={city} onChange={(e) => reset(setCity)(e.target.value)} aria-label="Cidade" className={control}>
            <option value="">Todas as cidades</option>
            {cities.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <select value={sort} onChange={(e) => reset(setSort)(e.target.value as Sort)} aria-label="Ordenar" className={control}>
            <option value="nome">Ordenar: nome</option>
            <option value="level-asc">Level: menor primeiro</option>
            <option value="level-desc">Level: maior primeiro</option>
            <option value="exp">Mais XP (TibiaWiki)</option>
            <option value="loot">Mais loot (TibiaWiki)</option>
            <option value="comunidade">XP/h da comunidade</option>
          </select>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold tracking-[0.06em] text-faint">VOCAÇÃO</span>
          {(["", ...VOCATIONS] as const).map((v) => (
            <button key={v || "todas"} type="button" onClick={() => reset(setVocation)(v)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${vocation === v ? "border-yellow bg-blue-soft text-yellow" : "border-line-strong text-muted hover:text-fg"}`}>
              {v ? VOCATION_LABELS[v] : "Todas"}
            </button>
          ))}
          <span className="flex-1" />
          <select value={element} onChange={(e) => reset(setElement)(e.target.value as Element | "")} aria-label="Melhor elemento de ataque" className="rounded-lg border border-line-strong bg-ink px-2 py-1.5 text-xs">
            <option value="">Qualquer elemento</option>
            {ELEMENTS.map((e) => <option key={e} value={e}>Fraco a {ELEMENT_LABEL[e]}</option>)}
          </select>
          <label className="flex items-center gap-2 rounded-lg border border-line-strong px-3 py-1.5 text-xs">
            <input type="checkbox" checked={onlyRoutes} onChange={(e) => reset(setOnlyRoutes)(e.target.checked)} />
            Só com rota
          </label>
          {loggedIn && (
            <label className="flex items-center gap-2 rounded-lg border border-line-strong px-3 py-1.5 text-xs">
              <input type="checkbox" checked={onlyFavorites} onChange={(e) => reset(setOnlyFavorites)(e.target.checked)} />
              Só favoritos
            </label>
          )}
        </div>
        <p className="text-xs text-muted">{filtered.length} hunting places</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
        {shown.map((c) => {
          const lvl = vocation ? c.levels[vocation] : minLevel(c);
          const byVoc = community[c.slug] ?? {};
          const stat = vocation ? byVoc[vocation] : Object.values(byVoc).sort((a, b) => (b?.xp ?? 0) - (a?.xp ?? 0))[0];
          const vocs = VOCATIONS.filter((v) => c.levels[v] != null);
          return (
            <div key={c.slug} className="relative">
            <Link href={`/guia/${c.slug}`} className="flex h-full flex-col gap-3 rounded-xl border border-line bg-surface p-4 transition hover:border-line-strong hover:bg-raised">
              <div className="flex flex-wrap gap-1 pr-9">
                {vocs.map((v) => <span key={v} className="rounded border border-line-strong px-1.5 py-0.5 text-[10px] font-semibold text-muted">{VOCATION_LABELS[v]}</span>)}
              </div>
              <div>
                <h3 className="font-semibold leading-tight">{c.name}</h3>
                <p className="mt-1 text-[11px] font-semibold tracking-[0.04em] text-faint">
                  {(c.city ?? "").toUpperCase()}
                  {routeCounts[c.slug] ? <span className="text-positive">{c.city ? " · " : ""}COM ROTA</span> : null}
                </p>
              </div>
              <div className="flex gap-2">
                {c.creatures.map((cr) => (
                  <div key={cr.name} className="flex w-14 flex-col items-center gap-1 rounded-lg border border-line bg-ink p-1.5" title={cr.name}>
                    {cr.image ? <Image src={cr.image} alt={cr.name} width={40} height={40} unoptimized className="pixelated size-10 object-contain" /> : <span className="size-10" />}
                    <span className="w-full truncate text-center text-[9px] text-muted">{cr.name}</span>
                  </div>
                ))}
              </div>
              <div className="mt-auto grid grid-cols-3 gap-2 border-t border-line pt-3 text-center">
                <div><p className="text-[10px] text-faint">LEVEL</p><p className="font-mono text-sm">{lvl != null ? `${lvl}+` : "—"}</p></div>
                {stat ? (
                  <>
                    <div><p className="text-[10px] text-faint">XP/H</p><p className="flex items-center gap-1 font-mono text-sm"><TibiaIcon name="ind.xp" size={12} />{formatCompact(stat.xp)}</p></div>
                    <div><p className="text-[10px] text-faint">LUCRO/H</p><p className="flex items-center gap-1 font-mono text-sm"><TibiaIcon name={coinFor(stat.profit)} size={14} />{formatCompact(stat.profit)}</p></div>
                  </>
                ) : (
                  <>
                    <div><p className="text-[10px] text-faint">XP</p><p className="text-xs"><Stars value={c.expStars} /></p></div>
                    <div><p className="text-[10px] text-faint">LOOT</p><p className="text-xs"><Stars value={c.lootStars} /></p></div>
                  </>
                )}
              </div>
              {c.bestElement && (
                <p className="flex items-center gap-1 text-[11px] text-muted">
                  <Image src={ELEMENT_ICON[c.bestElement]} alt="" width={14} height={14} unoptimized className="pixelated size-3.5" />
                  Fraco a <span style={{ color: ELEMENT_COLOR[c.bestElement] }} className="font-semibold">{ELEMENT_LABEL[c.bestElement]}</span>
                </p>
              )}
            </Link>
            <FavoriteButton kind="spot" id={c.slug} on={favorites.has(c.slug)} loggedIn={loggedIn} className="absolute right-3 top-3" />
            </div>
          );
        })}
      </div>

      {pages > 1 && (
        <div className="flex items-center justify-center gap-2 text-sm">
          <button type="button" disabled={current === 1} onClick={() => setPage(current - 1)} className="rounded-lg border border-line-strong px-3 py-1.5 disabled:opacity-40">‹</button>
          <span className="text-muted">Página {current} de {pages}</span>
          <button type="button" disabled={current === pages} onClick={() => setPage(current + 1)} className="rounded-lg border border-line-strong px-3 py-1.5 disabled:opacity-40">›</button>
        </div>
      )}
    </div>
  );
}
