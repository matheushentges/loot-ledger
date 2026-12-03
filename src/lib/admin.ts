import "server-only";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { isRecentLogin } from "@/lib/admin-rules";
import { createClient } from "@/lib/supabase/server";

/**
 * Admin = só o dono do site, reconhecido no banco pelo ID do Discord (public.is_owner()).
 * A RLS aplica a mesma regra; isto aqui só decide o que mostrar.
 */
export const getOwnerSession = cache(async (): Promise<{ owner: boolean; lastSignInAt: string | null }> => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { owner: false, lastSignInAt: null };
  const { data } = await supabase.rpc("is_owner");
  return { owner: data === true, lastSignInAt: user.last_sign_in_at ?? null };
});

export async function isOwner(): Promise<boolean> {
  return (await getOwnerSession()).owner;
}

/**
 * Para páginas e ações de admin: quem não é o dono recebe 404; o dono com login antigo (> 24 h)
 * é mandado confirmar a identidade pelo Discord e volta para `back`.
 */
export async function requireOwner(back: string): Promise<void> {
  const { owner, lastSignInAt } = await getOwnerSession();
  if (!owner) notFound();
  if (!isRecentLogin(lastSignInAt)) redirect(`/admin/entrar?next=${encodeURIComponent(back)}`);
}
