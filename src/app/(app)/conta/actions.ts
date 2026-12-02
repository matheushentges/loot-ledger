"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type DeleteState = { error?: string };

export async function deleteAccount(_prev: DeleteState, form: FormData): Promise<DeleteState> {
  if (String(form.get("confirm") ?? "").trim().toUpperCase() !== "EXCLUIR") {
    return { error: 'Digite EXCLUIR para confirmar.' };
  }
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/");
  const { error } = await supabase.rpc("delete_my_account");
  if (error) return { error: "Não foi possível excluir a conta agora. Tente de novo ou abra uma issue no GitHub." };
  await supabase.auth.signOut();
  redirect("/?conta=excluida");
}
