"use server";

import { refresh } from "next/cache";
import { normalizeChannel } from "@/lib/streamers";
import { createClient } from "@/lib/supabase/server";
import { requireOwner } from "@/lib/admin";

export type StreamerFormState = { error?: string; ok?: boolean };

const clean = (v: FormDataEntryValue | null) => String(v ?? "").trim();

/** Só o dono, com login recente (senão 404 ou confirmação pelo Discord). */
async function requireAdmin() {
  await requireOwner("/streamers/admin");
  return createClient();
}

export async function addStreamer(_prev: StreamerFormState, form: FormData): Promise<StreamerFormState> {
  const name = clean(form.get("name"));
  const twitchRaw = clean(form.get("twitch"));
  const kickRaw = clean(form.get("kick"));
  const featured = form.get("featured") === "on";
  const order = Number(clean(form.get("sort_order")) || 0);
  if (name.length < 2 || name.length > 40) return { error: "O nome tem de 2 a 40 caracteres." };
  const twitch = twitchRaw ? normalizeChannel("twitch", twitchRaw) : null;
  const kick = kickRaw ? normalizeChannel("kick", kickRaw) : null;
  if (twitchRaw && !twitch) return { error: "Login da Twitch inválido (3 a 25 letras, números ou _)." };
  if (kickRaw && !kick) return { error: "Canal do Kick inválido (3 a 25 letras, números, _ ou -)." };
  if (!twitch && !kick) return { error: "Informe pelo menos um canal (Twitch ou Kick)." };
  if (!Number.isInteger(order) || Math.abs(order) > 9999) return { error: "Ordem deve ser um número inteiro." };
  const supabase = await requireAdmin();
  if (!supabase) return { error: "Só administradores podem cadastrar streamers." };
  const { error } = await supabase.from("streamers").insert({ name, twitch_login: twitch, kick_slug: kick, featured, sort_order: order });
  if (error) return { error: error.code === "23505" ? "Esse canal já está cadastrado." : "Não foi possível cadastrar." };
  refresh();
  return { ok: true };
}

export async function toggleFeatured(form: FormData): Promise<void> {
  const id = Number(form.get("id"));
  if (!Number.isInteger(id)) return;
  const supabase = await requireAdmin();
  if (!supabase) return;
  await supabase.from("streamers").update({ featured: form.get("featured") !== "true" }).eq("id", id);
  refresh();
}

export async function removeStreamer(form: FormData): Promise<void> {
  const id = Number(form.get("id"));
  if (!Number.isInteger(id)) return;
  const supabase = await requireAdmin();
  if (!supabase) return;
  await supabase.from("streamers").delete().eq("id", id);
  refresh();
}
