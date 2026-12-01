// Linha do tempo de experiência: snapshots (level informado) fixam o XP; hunts somam o XP ganho.
import { expForLevel, levelForExp } from "./tibia-exp";

export type SnapshotIn = { taken_at: string; level: number; experience: number | null };
export type HuntIn = { started_at: string | null; duration_seconds: number; xp: number | null; raw_xp: number | null };
export type Point = { t: number; exp: number; level: number };

export type Evolution = {
  points: Point[];
  current: { exp: number; level: number; progress: number } | null;
  levelUps: { level: number; t: number }[];
  xp30d: number;
  avgPerDay: number;
  daysToNext: number | null;
  weekly: { weekStart: number; xp: number }[];
};

const DAY = 86_400_000;

function huntEnd(h: HuntIn): number | null {
  if (!h.started_at) return null;
  return Date.parse(h.started_at) + h.duration_seconds * 1000;
}

export function buildEvolution(snapshots: SnapshotIn[], hunts: HuntIn[], now = Date.now()): Evolution {
  type Ev = { t: number; kind: "snap"; exp: number } | { t: number; kind: "hunt"; xp: number };
  const events: Ev[] = [
    ...snapshots.map((s) => ({ t: Date.parse(s.taken_at), kind: "snap" as const, exp: s.experience ?? expForLevel(s.level) })),
    ...hunts.flatMap((h) => {
      const t = huntEnd(h);
      const xp = h.xp ?? h.raw_xp ?? 0;
      return t != null && xp > 0 ? [{ t, kind: "hunt" as const, xp }] : [];
    }),
  ].sort((a, b) => a.t - b.t);

  const points: Point[] = [];
  const levelUps: Evolution["levelUps"] = [];
  let exp: number | null = null;
  for (const e of events) {
    if (e.kind === "snap") exp = e.exp;
    else if (exp == null) continue; // hunts antes do primeiro snapshot não têm base
    else exp += e.xp;
    const { level, progress } = levelForExp(exp);
    const prev = points.at(-1);
    if (prev && e.kind === "hunt" && level > Math.floor(prev.level)) {
      for (let l = Math.floor(prev.level) + 1; l <= level; l++) levelUps.push({ level: l, t: e.t });
    }
    points.push({ t: e.t, exp, level: level + progress });
  }

  const recentXp = hunts.reduce((s, h) => {
    const t = huntEnd(h);
    return t != null && t >= now - 30 * DAY ? s + (h.xp ?? h.raw_xp ?? 0) : s;
  }, 0);
  const avgPerDay = recentXp / 30;

  let current: Evolution["current"] = null;
  let daysToNext: number | null = null;
  if (exp != null) {
    const { level, progress } = levelForExp(exp);
    current = { exp, level, progress };
    const remaining = expForLevel(level + 1) - exp;
    daysToNext = avgPerDay > 0 ? remaining / avgPerDay : null;
  }

  // XP por semana (8 semanas, começando na segunda-feira UTC)
  const startOfWeek = (t: number) => {
    const d = new Date(t);
    const day = (d.getUTCDay() + 6) % 7;
    return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - day);
  };
  const thisWeek = startOfWeek(now);
  const weekly = Array.from({ length: 8 }, (_, i) => ({ weekStart: thisWeek - (7 - i) * 7 * DAY, xp: 0 }));
  for (const h of hunts) {
    const t = huntEnd(h);
    if (t == null) continue;
    const w = weekly.find((x) => x.weekStart === startOfWeek(t));
    if (w) w.xp += h.xp ?? h.raw_xp ?? 0;
  }

  return { points, current, levelUps: levelUps.slice(-5).reverse(), xp30d: recentXp, avgPerDay, daysToNext, weekly };
}
