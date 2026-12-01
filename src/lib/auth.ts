import "server-only";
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
};

export async function getMyCharacters(): Promise<Character[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("characters")
    .select("id, name, vocation, level, equipment_set, goal")
    .order("created_at", { ascending: true });
  return data ?? [];
}

export const VOCATION_LABEL: Record<string, string> = {
  knight: "Knight",
  paladin: "Paladin",
  sorcerer: "Sorcerer",
  druid: "Druid",
  monk: "Monk",
};
