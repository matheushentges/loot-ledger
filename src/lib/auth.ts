import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import { ACTIVE_CHARACTER_COOKIE, pickActiveCharacter } from "@/lib/active-character";
import { createClient } from "@/lib/supabase/server";

export type CurrentUser = { id: string; username: string; avatarUrl: string | null };

/** Usuário logado (ou null). Lê cookies: use dentro de <Suspense>. */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile } = await supabase.from("profiles").select("username, avatar_url").eq("id", user.id).maybeSingle();
  return {
    id: user.id,
    username: profile?.username ?? (user.user_metadata?.full_name as string | undefined) ?? "Jogador",
    avatarUrl: profile?.avatar_url ?? null,
  };
}

export type Character = {
  id: string;
  name: string;
  vocation: string | null;
  level: number | null;
  equipment_set: string | null;
  goal: string | null;
  is_public: boolean;
  show_stats: boolean;
  hide_from_ranking: boolean;
};

/** Personagens do usuário logado, do mais antigo ao mais novo. Memorizado por request. */
export const getMyCharacters = cache(async (): Promise<Character[]> => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];
  // Filtra pelo dono: personagens públicos de outros também passam pela RLS.
  const { data } = await supabase
    .from("characters")
    .select("id, name, vocation, level, equipment_set, goal, is_public, show_stats, hide_from_ranking")
    .eq("user_id", user.id)
    .order("created_at", { ascending: true });
  return data ?? [];
});

/** Personagem ativo (escolhido no seletor da sidebar); o primeiro cadastrado quando não há escolha válida. */
export async function getActiveCharacter(): Promise<Character | null> {
  const [characters, store] = await Promise.all([getMyCharacters(), cookies()]);
  return pickActiveCharacter(characters, store.get(ACTIVE_CHARACTER_COOKIE)?.value);
}

export { VOCATION_LABELS as VOCATION_LABEL } from "./labels";
