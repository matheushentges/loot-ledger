"use server";

import { refresh } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ACTIVE_CHARACTER_COOKIE } from "@/lib/active-character";
import { cleanSetItems, SET_NAME_MAX } from "@/lib/equipment";
import { itemExists } from "@/lib/equipment-data";
import { createClient } from "@/lib/supabase/server";

const VOCATIONS = ["knight", "paladin", "sorcerer", "druid", "monk"];
const GOALS = ["xp", "lucro", "equilibrio"];

export type ActionResult = { ok?: boolean; error?: string; setId?: string };

async function session() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/?next=/personagens");
  return { supabase, user };
}

export async function updateCharacter(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  const id = String(form.get("id") ?? "");
  const name = String(form.get("name") ?? "").trim();
  const vocation = String(form.get("vocation") ?? "");
  const level = Number(form.get("level"));
  const goal = String(form.get("goal") ?? "");
  const isPublic = form.get("is_public") === "on";
  const showStats = isPublic && form.get("show_stats") === "on";
  const hideFromRanking = form.get("hide_from_ranking") === "on";
  if (name.length < 2 || name.length > 40) return { error: "O nome tem de 2 a 40 caracteres." };
  if (!VOCATIONS.includes(vocation)) return { error: "Escolha a vocação." };
  if (!Number.isInteger(level) || level < 1 || level > 5000) return { error: "Informe um level válido." };
  if (!GOALS.includes(goal)) return { error: "Escolha o objetivo." };

  const { supabase, user } = await session();
  const { data, error } = await supabase
    .from("characters")
    .update({ name, vocation, level, goal, is_public: isPublic, show_stats: showStats, hide_from_ranking: hideFromRanking })
    .eq("id", id)
    .eq("user_id", user.id)
    .select("id");
  if (error?.code === "23505") return { error: "Você já tem um personagem com esse nome." };
  if (error || !data?.length) return { error: "Não foi possível salvar o personagem." };
  refresh();
  return { ok: true };
}

/** Troca o personagem ativo do app (cookie por navegador; só aceita personagem do próprio usuário). */
export async function setActiveCharacter(id: string): Promise<ActionResult> {
  const { supabase, user } = await session();
  const { data: character } = await supabase.from("characters").select("id").eq("id", id).eq("user_id", user.id).maybeSingle();
  if (!character) return { error: "Personagem não encontrado." };
  (await cookies()).set(ACTIVE_CHARACTER_COOKIE, character.id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  refresh();
  return { ok: true };
}

/** Cria ou atualiza um set. `items` chega como JSON ({slot: nome}); só aceita itens do catálogo. */
export async function saveSet(input: { characterId: string; setId: string | null; name: string; items: unknown; activate: boolean }): Promise<ActionResult> {
  const name = input.name.trim();
  if (name.length < 1 || name.length > SET_NAME_MAX) return { error: `O nome do set tem de 1 a ${SET_NAME_MAX} caracteres.` };
  const items = cleanSetItems(input.items, itemExists);
  if (!items) return { error: "Algum item do set não existe no catálogo." };

  const { supabase, user } = await session();
  const { data: character } = await supabase.from("characters").select("id").eq("id", input.characterId).eq("user_id", user.id).maybeSingle();
  if (!character) return { error: "Personagem não encontrado." };

  let setId = input.setId;
  if (setId) {
    const { data, error } = await supabase.from("character_sets").update({ name, items }).eq("id", setId).eq("user_id", user.id).select("id");
    if (error?.code === "23505") return { error: "Já existe um set com esse nome neste personagem." };
    if (error || !data?.length) return { error: "Não foi possível salvar o set." };
  } else {
    const { count } = await supabase.from("character_sets").select("id", { count: "exact", head: true }).eq("character_id", input.characterId);
    const { data, error } = await supabase
      .from("character_sets")
      .insert({ character_id: input.characterId, user_id: user.id, name, items, is_active: count === 0 })
      .select("id")
      .single();
    if (error?.code === "23505") return { error: "Já existe um set com esse nome neste personagem." };
    if (error?.message?.includes("RATE_LIMIT")) return { error: "Cada personagem pode ter até 10 sets." };
    if (error || !data) return { error: "Não foi possível criar o set." };
    setId = data.id as string;
  }
  if (input.activate) {
    const res = await activateSet(setId!);
    if (res.error) return res;
  }
  refresh();
  return { ok: true, setId: setId! };
}

export async function activateSet(setId: string): Promise<ActionResult> {
  const { supabase, user } = await session();
  const { data: set } = await supabase.from("character_sets").select("character_id").eq("id", setId).eq("user_id", user.id).maybeSingle();
  if (!set) return { error: "Set não encontrado." };
  // Um ativo por personagem (índice único): desativa os outros antes.
  await supabase.from("character_sets").update({ is_active: false }).eq("character_id", set.character_id).eq("user_id", user.id).neq("id", setId);
  const { error } = await supabase.from("character_sets").update({ is_active: true }).eq("id", setId).eq("user_id", user.id);
  if (error) return { error: "Não foi possível ativar o set." };
  refresh();
  return { ok: true, setId };
}

export async function deleteSet(setId: string): Promise<ActionResult> {
  const { supabase, user } = await session();
  const { data } = await supabase.from("character_sets").delete().eq("id", setId).eq("user_id", user.id).select("character_id, is_active");
  const removed = data?.[0];
  if (!removed) return { error: "Set não encontrado." };
  if (removed.is_active) {
    // O set mais antigo que sobrou vira o ativo.
    const { data: next } = await supabase
      .from("character_sets")
      .select("id")
      .eq("character_id", removed.character_id)
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle();
    if (next) await supabase.from("character_sets").update({ is_active: true }).eq("id", next.id);
  }
  refresh();
  return { ok: true };
}
