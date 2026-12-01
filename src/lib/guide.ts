// Recomendação de hunting places: TibiaWiki (level recomendado, estrelas) + medianas da comunidade.
import { spotSlug } from "./spot-match";
import type { HuntingPlace } from "./tibiawiki";

export type CharVocation = "knight" | "paladin" | "sorcerer" | "druid" | "monk";
export type Goal = "xp" | "lucro" | "equilibrio";
export const VOCATIONS: CharVocation[] = ["knight", "paladin", "sorcerer", "druid", "monk"];
export const GOALS: Goal[] = ["xp", "lucro", "equilibrio"];

export type SpotStat = { hunts: number; players: number; median_xp_h: number; median_profit_h: number };
export type Confidence = "Baixa" | "Média" | "Alta";

export type Recommendation = {
  place: HuntingPlace;
  slug: string;
  recLevel: number | null;
  stats: SpotStat | null;
  confidence: Confidence | null;
};

/** Level recomendado do TibiaWiki para a vocação. Monk usa o menor entre as vocações. */
export function recommendedLevel(place: HuntingPlace, vocation: CharVocation): number | null {
  const { knights, paladins, mages } = place.level;
  switch (vocation) {
    case "knight":
      return knights;
    case "paladin":
      return paladins;
    case "sorcerer":
    case "druid":
      return mages;
    case "monk": {
      const all = [knights, paladins, mages].filter((v): v is number => v != null);
      return all.length ? Math.min(...all) : null;
    }
  }
}

export function confidence(players: number): Confidence | null {
  if (players < 3) return null;
  if (players < 5) return "Baixa";
  if (players < 10) return "Média";
  return "Alta";
}

type RankInput = {
  vocation: CharVocation;
  level: number;
  goal: Goal;
  places: HuntingPlace[];
  statsBySlug: Map<string, SpotStat>;
  limit?: number;
};

export function rankSpots({ vocation, level, goal, places, statsBySlug, limit = 12 }: RankInput): Recommendation[] {
  const minLevel = Math.floor(level * 0.4);
  const recs: Recommendation[] = [];
  for (const place of places) {
    const slug = spotSlug(place.title);
    const stats = statsBySlug.get(slug) ?? null;
    const recLevel = recommendedLevel(place, vocation);
    const fitsLevel = recLevel != null && recLevel <= level && recLevel >= minLevel;
    if (!stats && !fitsLevel) continue;
    recs.push({ place, slug, recLevel, stats, confidence: stats ? confidence(stats.players) : null });
  }

  const withStats = recs.filter((r) => r.stats);
  const maxXp = Math.max(1, ...withStats.map((r) => r.stats!.median_xp_h));
  const maxProfit = Math.max(1, ...withStats.map((r) => Math.abs(r.stats!.median_profit_h)));
  const communityScore = (s: SpotStat) =>
    goal === "xp" ? s.median_xp_h : goal === "lucro" ? s.median_profit_h : s.median_xp_h / maxXp + s.median_profit_h / maxProfit;
  const wikiScore = (p: HuntingPlace) => {
    const exp = p.exp.stars ?? 0;
    const loot = p.loot.stars ?? 0;
    return goal === "xp" ? exp * 10 + loot : goal === "lucro" ? loot * 10 + exp : exp + loot;
  };

  return recs
    .sort((a, b) => {
      if (a.stats && b.stats) return communityScore(b.stats) - communityScore(a.stats);
      if (a.stats) return -1;
      if (b.stats) return 1;
      return wikiScore(b.place) - wikiScore(a.place) || (b.recLevel ?? 0) - (a.recLevel ?? 0);
    })
    .slice(0, limit);
}

export type GuideFilters = { vocation: CharVocation; level: number; goal: Goal };

/** Lê os filtros da URL, com fallback para os valores padrão (personagem do usuário ou genéricos). */
export function parseFilters(params: Record<string, string | string[] | undefined>, defaults: GuideFilters): GuideFilters {
  const one = (k: string) => {
    const v = params[k];
    return Array.isArray(v) ? v[0] : v;
  };
  const vocation = VOCATIONS.find((v) => v === one("vocacao")) ?? defaults.vocation;
  const goal = GOALS.find((g) => g === one("objetivo")) ?? defaults.goal;
  const lvl = Number(one("level"));
  const level = Number.isInteger(lvl) && lvl >= 1 && lvl <= 5000 ? lvl : defaults.level;
  return { vocation, level, goal };
}
