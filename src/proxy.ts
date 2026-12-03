import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { requiresLogin } from "@/lib/protected-paths";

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
  const needsLogin = requiresLogin(path);
  if (ADMIN.some((p) => path === p || path.startsWith(`${p}/`))) {
    const owner = user ? (await supabase.rpc("is_owner")).data === true : false;
    if (!owner) {
      const notFound = NextResponse.rewrite(new URL("/_nao-encontrado", request.url), { status: 404 });
      for (const c of response.cookies.getAll()) notFound.cookies.set(c);
      return notFound;
    }
  }
  // Usuário bloqueado pelo dono: encerra a sessão e volta para a home com aviso.
  if (user && needsLogin && (await supabase.rpc("is_blocked")).data === true) {
    await supabase.auth.signOut();
    const url = request.nextUrl.clone();
    url.pathname = "/";
    url.search = "?bloqueado=1";
    const redirect = NextResponse.redirect(url);
    for (const c of response.cookies.getAll()) redirect.cookies.set(c);
    return redirect;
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
