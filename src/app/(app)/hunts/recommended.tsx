// Aba "Recomendadas para mim" de /hunts (antigo /guia): ranking por vocação, level e objetivo,
// com medianas da comunidade na faixa de level quando houver hunts suficientes.
import Link from "next/link";
import { TibiaIcon } from "@/components/tibia-icon";
import { coinFor } from "@/lib/tibia-icons";
import { Card, Chip, Stars } from "@/components/ui";
import { getMyCharacters, VOCATION_LABEL } from "@/lib/auth";
import { getCommunityStats } from "@/lib/community";
import { GOALS, parseFilters, rankSpots, VOCATIONS, type GuideFilters, type Recommendation } from "@/lib/guide";
import { formatCompact } from "@/lib/hunt-parser";
import { getHuntingPlaces } from "@/lib/tibiawiki";
import { spotCreatures, spotProfile } from "@/lib/creatures";
import { protectionNotes, RESIST_LABEL, sumResist, type ResistElement } from "@/lib/equipment";
import { resolveSet } from "@/lib/equipment-data";
import { getActiveSet } from "@/lib/sets";

const GOAL_LABEL = { xp: "Mais XP/h", lucro: "Mais lucro", equilibrio: "Equilíbrio" } as const;
const control = "rounded-lg border border-line-strong bg-ink px-3 py-2.5 text-sm text-fg focus:border-yellow focus:outline-none";
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function Filters({ f }: { f: GuideFilters }) {
  return (
    <form method="get" action="/hunts" className="mb-6 grid grid-cols-2 gap-3 rounded-xl border border-line bg-surface p-4 md:grid-cols-[1fr_140px_1fr_auto] md:items-end">
      <input type="hidden" name="modo" value="recomendadas" />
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

type Resist = Partial<Record<ResistElement, number>> | null;

/** Elementos do spot sem proteção no set em uso (null = sem set montado). */
function unprotected(r: Recommendation, resist: Resist): string[] | null {
  if (!resist) return null;
  const notes = protectionNotes(spotProfile(spotCreatures(r.place)).damageTaken, resist);
  return notes.filter((n) => n.resist <= 0).map((n) => RESIST_LABEL[n.element as ResistElement] ?? n.element);
}

function SpotCard({ r, top, resist }: { r: Recommendation; top: boolean; resist: Resist }) {
  const { place, stats } = r;
  const missing = unprotected(r, resist);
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
      {missing && (
        <p className={`text-xs ${missing.length ? "text-negative" : "text-positive"}`}>
          {missing.length ? `Seu set não protege contra: ${missing.join(", ")}` : "Seu set protege contra o dano elemental daqui"}
        </p>
      )}
      {stats ? (
        <>
          <div className="flex gap-6">
            <div>
              <p className="text-[11px] text-faint">XP/h</p>
              <p className="flex items-center gap-1.5 font-mono text-xl font-medium">
                <TibiaIcon name="ind.xp" size={16} />{formatCompact(stats.median_xp_h)}</p>
            </div>
            <div>
              <p className="text-[11px] text-faint">Lucro/h</p>
              <p className="flex items-center gap-1.5 font-mono text-xl font-medium">
                <TibiaIcon name={coinFor(stats.median_profit_h)} size={20} />{formatCompact(stats.median_profit_h)} gp</p>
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

export async function Recommended({ searchParams }: { searchParams: SearchParams }) {
  const [params, characters] = await Promise.all([searchParams, getMyCharacters()]);
  const c = characters[0];
  const defaults: GuideFilters = {
    vocation: (c?.vocation as GuideFilters["vocation"]) ?? "knight",
    level: c?.level ?? 100,
    goal: (c?.goal as GuideFilters["goal"]) ?? "xp",
  };
  const f = parseFilters(params, defaults);
  const [statsBySlug, activeSet] = await Promise.all([getCommunityStats(f.vocation, f.level), c ? getActiveSet(c.id) : null]);
  const setItems = resolveSet(activeSet?.items);
  // Só compara com o set quando os filtros são os do personagem principal.
  const resist = c && f.vocation === c.vocation && Object.keys(setItems).length ? sumResist(setItems) : null;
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
            {recs.map((r, i) => <SpotCard key={r.slug} r={r} top={i === 0} resist={resist} />)}
          </div>
        )}
      </Card>
    </>
  );
}
