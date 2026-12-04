// Ranking mensal: meses no formato "AAAA-MM", sempre no fuso de Brasília.

/** Primeiro mês com ranking (não há "mês anterior" antes dele). */
export const RANKING_START = "2026-12";

const MONTH_RE = /^(\d{4})-(0[1-9]|1[0-2])$/;

/** Mês vigente em Brasília ("2026-12"). */
export function currentMonth(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit" }).formatToParts(now);
  const year = parts.find((p) => p.type === "year")?.value;
  const month = parts.find((p) => p.type === "month")?.value;
  return `${year}-${month}`;
}

/** Mês pedido na URL; formato inválido, futuro ou antes do início do ranking cai no mês vigente. */
export function parseMonth(value: unknown, now: Date = new Date()): string {
  const current = currentMonth(now);
  if (typeof value !== "string" || !MONTH_RE.test(value)) return current;
  if (value > current || value < RANKING_START) return current;
  return value;
}

/** Soma (ou subtrai) meses: shiftMonth("2026-12", 1) → "2027-01". */
export function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split("-").map(Number);
  const index = y * 12 + (m - 1) + delta;
  return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, "0")}`;
}

const MONTH_NAMES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

/** "dezembro de 2026". */
export function monthLabel(month: string): string {
  const [y, m] = month.split("-").map(Number);
  return `${MONTH_NAMES[m - 1]} de ${y}`;
}

/** Último dia do mês em Brasília ("31/12"), para mostrar até quando o mês vigente conta. */
export function monthEndLabel(month: string): string {
  const [y, m] = month.split("-").map(Number);
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return `${String(last).padStart(2, "0")}/${String(m).padStart(2, "0")}`;
}

export type RankingMetric = "xp" | "profit";
export type PodiumEntry = { position: 1 | 2 | 3; characterId: string | null; name: string; vocation: string | null; world: string | null; total: number };
export type MonthlyRanking = Record<RankingMetric, PodiumEntry[]>;

/** Separa as linhas da RPC monthly_ranking em pódio de XP e de profit (ordenados pela posição). */
export function toRanking(rows: Record<string, unknown>[]): MonthlyRanking {
  const out: MonthlyRanking = { xp: [], profit: [] };
  for (const r of rows) {
    const metric = r.metric === "xp" || r.metric === "profit" ? r.metric : null;
    const position = Number(r.position);
    if (!metric || ![1, 2, 3].includes(position)) continue;
    out[metric].push({
      position: position as 1 | 2 | 3,
      characterId: r.character_id == null ? null : String(r.character_id),
      name: String(r.name),
      vocation: (r.vocation as string | null) ?? null,
      world: (r.world as string | null) ?? null,
      total: Number(r.total),
    });
  }
  out.xp.sort((a, b) => a.position - b.position);
  out.profit.sort((a, b) => a.position - b.position);
  return out;
}
