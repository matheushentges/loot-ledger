import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Card, Chip, PageHeader, Stars } from "@/components/ui";
import { getMyCharacters, VOCATION_LABEL } from "@/lib/auth";
import { getCommunityStats } from "@/lib/community";
import { GOALS, parseFilters, rankSpots, VOCATIONS, type GuideFilters, type Recommendation } from "@/lib/guide";
import { formatCompact } from "@/lib/hunt-parser";
import { getHuntingPlaces, TIBIAWIKI_FETCHED_AT } from "@/lib/tibiawiki";

export const metadata: Metadata = { title: "Guia de hunts e builds" };

const GOAL_LABEL = { xp: "Mais XP/h", lucro: "Mais lucro", equilibrio: "Equilíbrio" } as const;
const control = "rounded-lg border border-line-strong bg-ink px-3 py-2.5 text-sm text-fg focus:border-yellow focus:outline-none";
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function Filters({ f }: { f: GuideFilters }) {
  return (
    <form method="get" className="mb-6 grid grid-cols-2 gap-3 rounded-xl border border-line bg-surface p-4 md:grid-cols-[1fr_140px_1fr_auto] md:items-end">
      <label className="flex flex-col gap-1.5 text-[11px] font-semibold tracking-[0.06em] text-faint">
        VOCAÇÃO
        <select name="vocacao" defaultValue={f.vocation} className={control}>
          {VOCATIONS.map((v) => <option key={v} value={v}>{VOCATION_LABEL[v]}</option>)}
        </select>
      </label>
      <label className="flex flex-col gap-1.5 text-[11px] font-semibold tracking-[0.06em] text-faint">
        LEVEL
        <input name="level" type="number" min={1} max={5000} defaultValue={f.level} className={control} />
      </label>
      <label className="flex flex-col gap-1.5 text-[11px] font-semibold tracking-[0.06em] text-faint">
        OBJETIVO
        <select name="objetivo" defaultValue={f.goal} className={control}>
          {GOALS.map((g) => <option key={g} value={g}>{GOAL_LABEL[g]}</option>)}
        </select>
      </label>
      <button type="submit" className="rounded-lg bg-yellow px-5 py-2.5 text-sm font-semibold text-ink hover:brightness-110">
        Atualizar
      </button>
    </form>
  );
}

function SpotCard({ r, top }: { r: Recommendation; top: boolean }) {
  const { place, stats } = r;
  return (
    <Link
      href={`/guia/${r.slug}`}
      className={`flex flex-col gap-3 rounded-xl border bg-surface p-5 transition hover:bg-raised ${top ? "border-2 border-yellow" : "border-line"}`}
    >
      <div className="flex items-start gap-2">
        <h3 className="flex-1 text-lg font-bold">{place.name}</h3>
        {top && <Chip tone="yellow">Melhor para você</Chip>}
      </div>
      <p className="text-xs text-muted">
        {place.city ?? "Local não informado"} · {r.recLevel != null ? `level ${r.recLevel}+` : "level não informado"}
      </p>
      {stats ? (
        <>
          <div className="flex gap-6">
            <div>
              <p className="text-[11px] text-faint">XP/h</p>
              <p className="font-mono text-xl font-medium">{formatCompact(stats.median_xp_h)}</p>
            </div>
            <div>
              <p className="text-[11px] text-faint">Lucro/h</p>
              <p className="font-mono text-xl font-medium">{formatCompact(stats.median_profit_h)} gp</p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs text-muted">
            <span className="flex-1">{stats.players} jogadores · {stats.hunts} hunts</span>
            <Chip tone={r.confidence === "Alta" ? "positive" : r.confidence === "Média" ? "info" : "muted"}>Confiança {r.confidence}</Chip>
          </div>
        </>
      ) : (
        <>
          <dl className="grid grid-cols-[48px_1fr] gap-1 text-xs">
            <dt className="text-faint">XP</dt>
            <dd><Stars value={place.exp.stars} /></dd>
            <dt className="text-faint">Loot</dt>
            <dd><Stars value={place.loot.stars} /></dd>
          </dl>
          <p className="text-xs text-faint">Sem dados suficientes da comunidade ainda (mín. 3 jogadores).</p>
        </>
      )}
    </Link>
  );
}

async function GuideContent({ searchParams }: { searchParams: SearchParams }) {
  const [params, characters] = await Promise.all([searchParams, getMyCharacters()]);
  const c = characters[0];
  const defaults: GuideFilters = {
    vocation: (c?.vocation as GuideFilters["vocation"]) ?? "knight",
    level: c?.level ?? 100,
    goal: (c?.goal as GuideFilters["goal"]) ?? "xp",
  };
  const f = parseFilters(params, defaults);
  const statsBySlug = await getCommunityStats(f.vocation, f.level);
  const recs = rankSpots({ ...f, places: getHuntingPlaces(), statsBySlug });
  const withData = recs.filter((r) => r.stats).length;

  return (
    <>
      <Filters f={f} />
      <Card
        title={`Recomendadas para ${VOCATION_LABEL[f.vocation]} level ${f.level} · ${GOAL_LABEL[f.goal]}`}
        right={withData ? `${withData} com dados da comunidade` : "ordenado pelo TibiaWiki"}
      >
        {recs.length === 0 ? (
          <p className="text-sm text-muted">Nenhum spot encontrado para esse level. Tente outro filtro.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {recs.map((r, i) => <SpotCard key={r.slug} r={r} top={i === 0} />)}
          </div>
        )}
      </Card>
    </>
  );
}

export default function GuiaPage({ searchParams }: { searchParams: SearchParams }) {
  const fetched = new Date(TIBIAWIKI_FETCHED_AT).toLocaleDateString("pt-BR");
  return (
    <>
      <PageHeader
        title="Guia de hunts e builds"
        subtitle="Recomendações pelo seu level, vocação e objetivo. Números reais da comunidade quando houver hunts suficientes."
      />
      <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-surface" />}>
        <GuideContent searchParams={searchParams} />
      </Suspense>
      <p className="mt-6 text-xs text-faint">
        Dados de hunting places:{" "}
        <a className="underline" href="https://tibia.fandom.com/wiki/Category:Hunting_Places" target="_blank" rel="noopener noreferrer">TibiaWiki</a>, sob licença{" "}
        <a className="underline" href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noopener noreferrer">CC-BY-SA 3.0</a>, adaptados (coleta em {fetched}).
        Dados do Tibia global; áreas exclusivas do RubinOT podem não aparecer. Números da comunidade são medianas de
        hunts de pelo menos 3 jogadores.
      </p>
    </>
  );
}
