import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Exporta, em JSON, todos os dados do usuário logado (direito de acesso/portabilidade da LGPD).
// Filtra pelo dono mesmo onde a RLS já filtra (personagens públicos também são visíveis a outros).
export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "não autenticado" }, { status: 401 });

  const [profile, characters, sets, snapshots, hunts, monsters, items, routes, votes] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
    supabase.from("characters").select("*").eq("user_id", user.id),
    supabase.from("character_sets").select("*").eq("user_id", user.id),
    supabase.from("character_snapshots").select("*"),
    supabase.from("hunts").select("*").eq("user_id", user.id),
    supabase.from("hunt_monsters").select("*"),
    supabase.from("hunt_items").select("*"),
    supabase.from("routes").select("*").eq("author_id", user.id),
    supabase.from("route_votes").select("*").eq("user_id", user.id),
  ]);
  const routeIds = (routes.data ?? []).map((r) => r.id as string);
  const [points, pois] = routeIds.length
    ? await Promise.all([
        supabase.from("route_points").select("*").in("route_id", routeIds),
        supabase.from("route_pois").select("*").in("route_id", routeIds),
      ])
    : [{ data: [] }, { data: [] }];

  const body = {
    exportedAt: new Date().toISOString(),
    account: { id: user.id, provider: user.app_metadata?.provider ?? "discord", created_at: user.created_at },
    profile: profile.data,
    characters: characters.data ?? [],
    character_sets: sets.data ?? [],
    character_snapshots: snapshots.data ?? [],
    hunts: hunts.data ?? [],
    hunt_monsters: monsters.data ?? [],
    hunt_items: items.data ?? [],
    routes: routes.data ?? [],
    route_points: points.data ?? [],
    route_pois: pois.data ?? [],
    route_votes: votes.data ?? [],
  };

  return new NextResponse(JSON.stringify(body, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="loot-ledger-meus-dados.json"`,
      "Cache-Control": "no-store",
    },
  });
}
