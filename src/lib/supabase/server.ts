import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { connection } from "next/server";

/** Cliente Supabase para Server Components, Server Actions e Route Handlers. */
export async function createClient() {
  const cookieStore = await cookies();
  // O Supabase compara Date.now() com a expiração do token: isso não pode rodar no App Shell (prefetch) do Next,
  // então tudo que usa a sessão fica para a requisição real (os componentes já têm <Suspense> em volta).
  await connection();
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) cookieStore.set(name, value, options);
        } catch {
          // Chamado de um Server Component: o proxy (Etapa 3) cuida de renovar a sessão.
        }
      },
    },
  });
}
