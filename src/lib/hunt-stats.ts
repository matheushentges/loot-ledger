// Estatísticas das hunts do próprio jogador (ranking de spots e comparação de sessões). Funções puras.

/** Hunts curtas distorcem o "por hora": o ranking só usa sessões de 15 min ou mais (mesmo critério da comunidade). */
export const MIN_RANKING_SECONDS = 900;

export type HuntLike = {
  id: string;
  started_at: string | null;
  duration_seconds: number;
  raw_xp: number | null;
  xp: number | null;
  balance: number | null;
  spot: { name: string; slug: string } | null;
};

/** XP ganho de verdade (o "XP Gain" do analyser, com stamina e bônus); cai para o Raw XP em logs antigos. */
export function huntXp(h: Pick<HuntLike, "xp" | "raw_xp">): number | null {
  return h.xp ?? h.raw_xp ?? null;
}

export function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

const perHour = (v: number | null, seconds: number) => (v == null || seconds <= 0 ? null : (v * 3600) / seconds);

export type SpotRank = {
  slug: string;
  name: string;
  hunts: number;
  seconds: number;
  medianXpH: number | null;
  medianProfitH: number | null;
  /** Sessão com maior lucro/h no spot. */
  best: { id: string; profitH: number } | null;
  lastAt: string | null;
};

export type RankSort = "lucro" | "xp" | "horas";

/** Agrupa as hunts por spot (ignora spot não detectado e sessões curtas) e ordena. */
export function spotRanking(hunts: HuntLike[], sort: RankSort = "lucro"): SpotRank[] {
  const groups = new Map<string, { name: string; list: HuntLike[] }>();
  for (const h of hunts) {
    if (!h.spot || h.duration_seconds < MIN_RANKING_SECONDS) continue;
    const g = groups.get(h.spot.slug) ?? { name: h.spot.name, list: [] };
    g.list.push(h);
    groups.set(h.spot.slug, g);
  }
  const ranks: SpotRank[] = [...groups].map(([slug, { name, list }]) => {
    const xpH = list.map((h) => perHour(huntXp(h), h.duration_seconds)).filter((v): v is number => v != null);
    const profit = list.map((h) => ({ id: h.id, v: perHour(h.balance, h.duration_seconds) })).filter((p): p is { id: string; v: number } => p.v != null);
    const best = profit.reduce<{ id: string; profitH: number } | null>((b, p) => (!b || p.v > b.profitH ? { id: p.id, profitH: p.v } : b), null);
    const lastAt = list.map((h) => h.started_at).filter((d): d is string => !!d).sort().at(-1) ?? null;
    return {
      slug,
      name,
      hunts: list.length,
      seconds: list.reduce((s, h) => s + h.duration_seconds, 0),
      medianXpH: median(xpH),
      medianProfitH: median(profit.map((p) => p.v)),
      best,
      lastAt,
    };
  });
  const key: Record<RankSort, (r: SpotRank) => number> = {
    lucro: (r) => r.medianProfitH ?? -Infinity,
    xp: (r) => r.medianXpH ?? -Infinity,
    horas: (r) => r.seconds,
  };
  return ranks.sort((a, b) => key[sort](b) - key[sort](a) || a.name.localeCompare(b.name));
}

/** Variação de `b` em relação a `a`, em %. Null quando não dá para comparar (a ausente ou zero). */
export function diffPct(a: number | null, b: number | null): number | null {
  if (a == null || b == null || a === 0) return null;
  return ((b - a) / Math.abs(a)) * 100;
}
