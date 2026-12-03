import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// Rotas que exigem login. O Guia e as páginas legais continuam públicos.
// As áreas de admin ficam de fora de propósito: quem não é o dono recebe 404 (sem revelar que existem).
const PROTECTED = ["/dashboard", "/importar", "/evolucao", "/personagens", "/onboarding", "/conta", "/sessoes"];
// Áreas de admin: só o dono do site (public.is_owner(), pelo ID do Discord). Os outros recebem 404 aqui mesmo.
const ADMIN = ["/admin", "/rotas/moderacao", "/streamers/admin", "/sobre/apoiadores"];

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) response.cookies.set(name, value, options);
      },
    },
  });

  // Renova a sessão (não remover: mantém os cookies de auth atualizados).
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const path = request.nextUrl.pathname;
  // A landing (/) é estática e sempre mostra "Entrar com Discord": quem já está logado vai direto para o app.
  if (user && path === "/") {
    const next = request.nextUrl.searchParams.get("next");
    const target = next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : "/dashboard";
    const redirect = NextResponse.redirect(new URL(target, request.url));
    for (const c of response.cookies.getAll()) redirect.cookies.set(c);
    return redirect;
  }
  const needsLogin =
    PROTECTED.some((p) => path === p || path.startsWith(`${p}/`)) ||
    path === "/rotas/nova" ||
    /^\/rotas\/[^/]+\/editar$/.test(path);
  if (ADMIN.some((p) => path === p || path.startsWith(`${p}/`))) {
    const owner = user ? (await supabase.rpc("is_owner")).data === true : false;
    if (!owner) {
      const notFound = NextResponse.rewrite(new URL("/_nao-encontrado", request.url), { status: 404 });
      for (const c of response.cookies.getAll()) notFound.cookies.set(c);
      return notFound;
    }
  }
  if (!user && needsLogin) {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    url.search = `?next=${encodeURIComponent(path)}`;
    return NextResponse.redirect(url);
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|icon.svg|brand/|pwa/|manifest.webmanifest|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
