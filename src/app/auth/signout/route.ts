import { NextResponse, type NextRequest } from "next/server";
import { ACTIVE_CHARACTER_COOKIE } from "@/lib/active-character";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  await supabase.auth.signOut();
  const response = NextResponse.redirect(new URL("/", request.url), { status: 303 });
  response.cookies.delete(ACTIVE_CHARACTER_COOKIE);
  return response;
}
