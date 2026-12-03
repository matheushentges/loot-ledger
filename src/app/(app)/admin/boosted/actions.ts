"use server";

import { refresh, updateTag } from "next/cache";
import { requireOwner } from "@/lib/admin";
import { BOOSTED_TAG } from "@/lib/boosted";
import { gameDay } from "@/lib/boosted-day";
import { syncBoosted } from "@/lib/boosted-sync";
import { createClient } from "@/lib/supabase/server";

export type BoostedFormState = { error?: string; ok?: boolean };

const clean = (v: FormDataEntryValue | null) => String(v ?? "").trim().replace(/\s+/g, " ");

/** Grava o boostado do dia de jogo atual (só o dono, com login recente). */
export async function saveBoosted(_prev: BoostedFormState, form: FormData): Promise<BoostedFormState> {
  const creature = clean(form.get("creature"));
  const boss = clean(form.get("boss"));
  if (!creature && !boss) return { error: "Informe a criatura, o boss ou os dois." };
  for (const v of [creature, boss]) if (v && (v.length < 2 || v.length > 60)) return { error: "Cada nome tem de 2 a 60 caracteres." };
  await requireOwner("/admin/boosted");
  const supabase = await createClient();
  const { error } = await supabase
    .from("boosted_daily")
    .upsert({ day: gameDay(new Date()), creature: creature || null, boss: boss || null, source: "manual", updated_at: new Date().toISOString() });
  if (error) return { error: "Não foi possível salvar." };
  updateTag(BOOSTED_TAG);
  refresh();
  return { ok: true };
}

/** Busca agora na API do RubinOT e substitui o dia atual (só o dono). */
export async function fetchBoostedNow(): Promise<BoostedFormState> {
  await requireOwner("/admin/boosted");
  const r = await syncBoosted({ force: true });
  if (!r.ok) return { error: r.error };
  updateTag(BOOSTED_TAG);
  refresh();
  return { ok: true };
}
