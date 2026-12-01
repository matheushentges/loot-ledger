"use server";

import { refresh } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { expFromLevelPercent } from "@/lib/tibia-exp";

export type LevelState = { error?: string; ok?: boolean };

export async function updateLevel(_prev: LevelState, form: FormData): Promise<LevelState> {
  const characterId = String(form.get("character_id") ?? "");
  const level = Number(form.get("level"));
  const percentRaw = String(form.get("percent") ?? "").replace(",", ".");
  const percent = percentRaw === "" ? 0 : Number(percentRaw);

  if (!Number.isInteger(level) || level < 1 || level > 5000) return { error: "Informe um level válido." };
  if (!Number.isFinite(percent) || percent < 0 || percent >= 100) return { error: "O percentual vai de 0 a 99." };

  const supabase = await createClient();
  const { error: snapError } = await supabase
    .from("character_snapshots")
    .insert({ character_id: characterId, level, experience: expFromLevelPercent(level, percent) });
  if (snapError) return { error: "Não foi possível salvar. Confira se o personagem é seu." };

  await supabase.from("characters").update({ level }).eq("id", characterId);
  refresh();
  return { ok: true };
}
