import "server-only";
import { revalidateTag } from "next/cache";
import { BOOSTED_TAG } from "@/lib/boosted";
import { gameDay } from "@/lib/boosted-day";
import { fetchBoosted } from "@/lib/rubinot-boosted";
import { createAdminClient } from "@/lib/supabase/admin";

export type SyncResult =
  | { ok: true; day: string; status: "saved" | "already" | "manual"; boss?: string | null; creature?: string | null }
  | { ok: false; day: string; error: string };

/**
 * Grava o boostado do dia de jogo atual a partir da API do RubinOT.
 * Idempotente: se o dia já tem dado (automático ou manual), o agendamento não mexe nele.
 * `force` (o botão "Buscar agora" do admin) busca de novo e substitui o que houver.
 */
export async function syncBoosted({ force = false } = {}): Promise<SyncResult> {
  const day = gameDay(new Date());
  const admin = createAdminClient();
  if (!admin) return { ok: false, day, error: "SUPABASE_SECRET_KEY não configurada no servidor." };
  const { data: existing } = await admin.from("boosted_daily").select("source").eq("day", day).maybeSingle();
  if (existing && !force) return { ok: true, day, status: existing.source === "manual" ? "manual" : "already" };
  const r = await fetchBoosted();
  if (!r.ok) return { ok: false, day, error: r.error };
  const { error } = await admin
    .from("boosted_daily")
    .upsert({ day, boss: r.pick.boss, creature: r.pick.creature, source: "api", updated_at: new Date().toISOString() });
  if (error) return { ok: false, day, error: "Falha ao gravar no banco." };
  revalidateTag(BOOSTED_TAG, "max");
  return { ok: true, day, status: "saved", ...r.pick };
}
