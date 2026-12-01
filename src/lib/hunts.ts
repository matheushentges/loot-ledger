import "server-only";
import { createClient } from "@/lib/supabase/server";

export type HuntRow = {
  id: string;
  started_at: string | null;
  duration_seconds: number;
  raw_xp: number | null;
  xp: number | null;
  balance: number | null;
  loot: number | null;
  supplies: number | null;
  damage: number | null;
  spot: { name: string; slug: string } | null;
};

export type DashboardData = {
  hunts: HuntRow[];
  totals: { seconds: number; xpPerHour: number | null; profitPerHour: number | null; count: number };
  topMonsters: { name: string; count: number }[];
};

/** Hunts dos últimos `days` dias de um personagem, com agregados para o dashboard. */
export async function getDashboard(characterId: string, days = 30): Promise<DashboardData> {
  const supabase = await createClient();
  const since = new Date(Date.now() - days * 86_400_000).toISOString();
  const { data } = await supabase
    .from("hunts")
    .select("id, started_at, duration_seconds, raw_xp, xp, balance, loot, supplies, damage, spot:spots(name, slug)")
    .eq("character_id", characterId)
    .gte("started_at", since)
    .order("started_at", { ascending: false })
    .limit(200);
  const hunts = (data ?? []) as unknown as HuntRow[];

  const seconds = hunts.reduce((s, h) => s + h.duration_seconds, 0);
  const xpSum = hunts.reduce((s, h) => s + (h.raw_xp ?? h.xp ?? 0), 0);
  const balanceSum = hunts.reduce((s, h) => s + (h.balance ?? 0), 0);

  let topMonsters: DashboardData["topMonsters"] = [];
  if (hunts.length) {
    const { data: rows } = await supabase
      .from("hunt_monsters")
      .select("monster, count")
      .in("hunt_id", hunts.map((h) => h.id));
    const agg = new Map<string, number>();
    for (const r of rows ?? []) agg.set(r.monster, (agg.get(r.monster) ?? 0) + r.count);
    topMonsters = [...agg].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count).slice(0, 5);
  }

  return {
    hunts,
    totals: {
      seconds,
      count: hunts.length,
      xpPerHour: seconds ? Math.round((xpSum * 3600) / seconds) : null,
      profitPerHour: seconds ? Math.round((balanceSum * 3600) / seconds) : null,
    },
    topMonsters,
  };
}
