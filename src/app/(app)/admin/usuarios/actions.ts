"use server";

import { refresh } from "next/cache";
import { requireOwner } from "@/lib/admin";
import { createClient } from "@/lib/supabase/server";

/** Bloqueia ou desbloqueia um usuário (só o dono, com login recente). Fica no registro de ações. */
export async function setBlocked(form: FormData): Promise<void> {
  await requireOwner("/admin/usuarios");
  const userId = String(form.get("user_id") ?? "");
  const blocked = form.get("blocked") === "1";
  if (!userId) return;

  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_set_blocked", { target: userId, blocked });
  if (error) throw new Error(`Não foi possível atualizar o usuário: ${error.message}`);
  refresh();
}
