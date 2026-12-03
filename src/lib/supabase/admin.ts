import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Cliente com a chave secreta (ignora RLS). Só para tarefas do servidor que nenhum usuário pode fazer,
 * como salvar o último frame das lives. Sem SUPABASE_SECRET_KEY, retorna null e a tarefa é pulada.
 */
export function createAdminClient(): SupabaseClient | null {
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!key) return null;
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
