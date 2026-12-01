import { NextResponse, type NextRequest } from "next/server";
import { safeNext } from "@/lib/safe-next";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const next = safeNext(searchParams.get("next"));

  if (!code) return NextResponse.redirect(`${origin}/?erro=login`);

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) return NextResponse.redirect(`${origin}/?erro=login`);

  // Primeiro acesso sem personagem: manda para o cadastro.
  const { count } = await supabase.from("characters").select("id", { count: "exact", head: true });
  const target = count === 0 ? "/onboarding" : next;
  return NextResponse.redirect(`${origin}${target}`);
}
