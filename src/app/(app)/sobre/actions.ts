"use server";

import { refresh } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { isAdmin } from "@/lib/route-data";
import { createClient } from "@/lib/supabase/server";

export type SupporterFormState = { error?: string; ok?: boolean };

const clean = (v: FormDataEntryValue | null) => String(v ?? "").trim();

async function requireAdmin() {
  const user = await getCurrentUser();
  return (await isAdmin(user?.id)) ? createClient() : null;
}

export async function addSupporter(_prev: SupporterFormState, form: FormData): Promise<SupporterFormState> {
  const name = clean(form.get("character_name"));
  const world = clean(form.get("world"));
  const message = clean(form.get("message"));
  const method = clean(form.get("method"));
  if (name.length < 2 || name.length > 40) return { error: "O nome do personagem tem de 2 a 40 caracteres." };
  if (world.length > 30) return { error: "Mundo com até 30 caracteres." };
  if (message.length > 140) return { error: "Mensagem com até 140 caracteres." };
  if (method !== "coins" && method !== "pix") return { error: "Escolha a forma de apoio." };
  const supabase = await requireAdmin();
  if (!supabase) return { error: "Só administradores podem editar o mural." };
  const { error } = await supabase.from("supporters").insert({ character_name: name, world: world || null, message: message || null, method });
  if (error) return { error: "Não foi possível adicionar." };
  refresh();
  return { ok: true };
}

export async function removeSupporter(form: FormData): Promise<void> {
  const id = Number(form.get("id"));
  if (!Number.isInteger(id)) return;
  const supabase = await requireAdmin();
  if (!supabase) return;
  await supabase.from("supporters").delete().eq("id", id);
  refresh();
}
