"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { expForLevel } from "@/lib/tibia-exp";

export type OnboardingState = { error?: string };

const VOCATIONS = ["knight", "paladin", "sorcerer", "druid", "monk"];
const GOALS = ["xp", "lucro", "equilibrio"];

export async function createCharacter(_prev: OnboardingState, form: FormData): Promise<OnboardingState> {
  const name = String(form.get("name") ?? "").trim();
  const vocation = String(form.get("vocation") ?? "");
  const level = Number(form.get("level"));
  const equipmentSet = String(form.get("equipment_set") ?? "").trim().slice(0, 80) || null;
  const goal = String(form.get("goal") ?? "");

  if (name.length < 2 || name.length > 40) return { error: "Informe o nome do personagem (2 a 40 caracteres)." };
  if (!VOCATIONS.includes(vocation)) return { error: "Escolha a vocação." };
  if (!Number.isInteger(level) || level < 1 || level > 5000) return { error: "Informe um level válido." };
  if (!GOALS.includes(goal)) return { error: "Escolha o objetivo." };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/?next=/onboarding");

  const { data: character, error } = await supabase
    .from("characters")
    .insert({ user_id: user.id, name, vocation, level, equipment_set: equipmentSet, goal })
    .select("id")
    .single();

  if (error) {
    if (error.code === "23505") return { error: "Você já cadastrou um personagem com esse nome." };
    return { error: "Não foi possível salvar. Tente de novo." };
  }

  await supabase.from("character_snapshots").insert({ character_id: character.id, level, experience: expForLevel(level) });
  redirect("/dashboard");
}
