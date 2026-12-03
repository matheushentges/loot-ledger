import "server-only";
import type { CharVocation, SpotStat } from "@/lib/guide";
import { createClient } from "@/lib/supabase/server";

type StatRow = SpotStat & { spot_id: number };

/** Medianas da comunidade por slug de spot (só spots com >= 3 jogadores e >= 5 hunts). */
export async function getCommunityStats(vocation: CharVocation, level: number, band = 50): Promise<Map<string, SpotStat>> {
  const supabase = await createClient();
  const { data } = await supabase.rpc("community_spot_stats", { p_vocation: vocation, p_level: level, p_band: band });
  const rows = (data ?? []) as StatRow[];
  if (rows.length === 0) return new Map();
  const { data: spots } = await supabase.from("spots").select("id, slug").in("id", rows.map((r) => r.spot_id));
  const slugById = new Map((spots ?? []).map((s) => [s.id as number, s.slug as string]));
  const out = new Map<string, SpotStat>();
  for (const r of rows) {
    const slug = slugById.get(r.spot_id);
    if (slug) out.set(slug, { hunts: Number(r.hunts), players: Number(r.players), median_xp_h: Number(r.median_xp_h), median_profit_h: Number(r.median_profit_h) });
  }
  return out;
}

/** Estatísticas de um spot para cada vocação (todas as faixas de level) e o item mais usado em cada slot. */
export async function getSpotCommunity(slug: string, vocations: CharVocation[]) {
  const supabase = await createClient();
  const { data: spot } = await supabase.from("spots").select("id").eq("slug", slug).maybeSingle();
  if (!spot) return [];
  const results = await Promise.all(
    vocations.map(async (vocation) => {
      const { data } = await supabase.rpc("community_spot_stats", { p_vocation: vocation, p_level: 2500, p_band: 5000 });
      const row = ((data ?? []) as StatRow[]).find((r) => r.spot_id === spot.id);
      if (!row) return null;
      const { data: items } = await supabase.rpc("community_spot_items", { p_spot_id: spot.id, p_vocation: vocation });
      return {
        vocation,
        stats: { hunts: Number(row.hunts), players: Number(row.players), median_xp_h: Number(row.median_xp_h), median_profit_h: Number(row.median_profit_h) },
        items: ((items ?? []) as { slot: string; item: string; players: number }[]).map((i) => ({ slot: i.slot, item: i.item, players: Number(i.players) })),
      };
    }),
  );
  return results.filter((r) => r != null);
}
