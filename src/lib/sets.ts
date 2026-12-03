import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { SetItems } from "./equipment";

export type CharacterSet = { id: string; character_id: string; name: string; is_active: boolean; items: SetItems };

/** Sets dos personagens do usuário logado (ativo primeiro). Lê cookies: use dentro de <Suspense>. */
export async function getMySets(characterIds: string[]): Promise<CharacterSet[]> {
  if (characterIds.length === 0) return [];
  const supabase = await createClient();
  const { data } = await supabase
    .from("character_sets")
    .select("id, character_id, name, is_active, items")
    .in("character_id", characterIds)
    .order("is_active", { ascending: false })
    .order("created_at", { ascending: true });
  return (data ?? []) as CharacterSet[];
}

/** Set ativo de um personagem (do dono, ou de personagem público). */
export async function getActiveSet(characterId: string): Promise<CharacterSet | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("character_sets")
    .select("id, character_id, name, is_active, items")
    .eq("character_id", characterId)
    .eq("is_active", true)
    .maybeSingle();
  return (data as CharacterSet | null) ?? null;
}

export type PublicCharacter = { id: string; name: string; vocation: string | null; level: number | null; world: string | null };

/** Personagem público (qualquer visitante). */
export async function getPublicCharacter(id: string): Promise<PublicCharacter | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("characters").select("id, name, vocation, level, world").eq("id", id).eq("is_public", true).maybeSingle();
  return (data as PublicCharacter | null) ?? null;
}
