import "server-only";
import type { CommunityCharacter } from "@/lib/community-filter";
import type { CharacterSet } from "@/lib/sets";
import { createClient } from "@/lib/supabase/server";

const num = (v: unknown) => (v == null ? null : Number(v));

/** Todos os personagens públicos; números só de quem compartilha estatísticas (RPC community_characters). */
export async function getCommunityCharacters(): Promise<CommunityCharacter[]> {
  const supabase = await createClient();
  const { data } = await supabase.rpc("community_characters");
  return ((data ?? []) as Record<string, unknown>[]).map((r) => ({
    id: String(r.id),
    name: String(r.name),
    vocation: (r.vocation as string | null) ?? null,
    level: num(r.level),
    world: (r.world as string | null) ?? null,
    hunts: num(r.hunts),
    hours: num(r.hours),
    median_xp_h: num(r.median_xp_h),
    median_profit_h: num(r.median_profit_h),
  }));
}

export type HuntStats = { hunts: number; hours: number; median_xp_h: number; median_profit_h: number };
export type SpotHuntStats = HuntStats & { spot_id: number; spot_name: string; spot_slug: string };

/** Estatísticas públicas de um personagem: geral + por spot (null se privadas ou poucas hunts). */
export async function getCharacterPublicStats(id: string): Promise<{ overall: HuntStats; spots: SpotHuntStats[] } | null> {
  const supabase = await createClient();
  const { data } = await supabase.rpc("character_public_stats", { p_id: id });
  const rows = (data ?? []) as Record<string, unknown>[];
  const toStats = (r: Record<string, unknown>): HuntStats => ({
    hunts: Number(r.hunts),
    hours: Number(r.hours),
    median_xp_h: Number(r.median_xp_h),
    median_profit_h: Number(r.median_profit_h),
  });
  const overall = rows.find((r) => r.spot_id == null);
  if (!overall) return null;
  const spots = rows
    .filter((r) => r.spot_id != null)
    .map((r) => ({ ...toStats(r), spot_id: Number(r.spot_id), spot_name: String(r.spot_name), spot_slug: String(r.spot_slug) }))
    .sort((a, b) => b.hours - a.hours || b.hunts - a.hunts);
  return { overall: toStats(overall), spots };
}

/** Todos os sets de um personagem público (em uso primeiro). */
export async function getPublicSets(characterId: string): Promise<CharacterSet[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("character_sets")
    .select("id, character_id, name, is_active, items")
    .eq("character_id", characterId)
    .order("is_active", { ascending: false })
    .order("name");
  return (data ?? []) as CharacterSet[];
}
