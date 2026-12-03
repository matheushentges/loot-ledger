import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { SetItems } from "./equipment";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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

/** Set ativo de um personagem do próprio usuário (a RLS só devolve os sets dele). */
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

/** Personagem público (qualquer visitante). Pela função public_character, que não expõe o dono. */
export async function getPublicCharacter(id: string): Promise<PublicCharacter | null> {
  if (!UUID.test(id)) return null;
  const supabase = await createClient();
  const { data } = await supabase.rpc("public_character", { p_id: id }).maybeSingle();
  return (data as PublicCharacter | null) ?? null;
}

/** Sets de um personagem público (em uso primeiro), sem expor o dono. */
export async function getPublicSets(characterId: string): Promise<CharacterSet[]> {
  if (!UUID.test(characterId)) return [];
  const supabase = await createClient();
  const { data } = await supabase.rpc("public_character_sets", { p_id: characterId });
  return (data ?? []) as CharacterSet[];
}

/** Set em uso de um personagem público. */
export async function getPublicActiveSet(characterId: string): Promise<CharacterSet | null> {
  return (await getPublicSets(characterId)).find((s) => s.is_active) ?? null;
}
