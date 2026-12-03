import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { RouteKind } from "@/lib/routes";

export type FavoriteKind = "spot" | "route";

/** Favoritos do usuário logado: slugs dos spots e ids das rotas. A RLS já devolve só os do próprio usuário. */
export const getFavoriteIds = cache(async (): Promise<{ loggedIn: boolean; spots: string[]; routes: string[] }> => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { loggedIn: false, spots: [], routes: [] };
  const [spots, routes] = await Promise.all([
    supabase.from("spot_favorites").select("spot:spots(slug)"),
    supabase.from("route_favorites").select("route_id"),
  ]);
  return {
    loggedIn: true,
    spots: (spots.data ?? []).map((r) => (r.spot as unknown as { slug: string } | null)?.slug).filter((s): s is string => !!s),
    routes: (routes.data ?? []).map((r) => r.route_id as string),
  };
});

export type FavoriteSpot = { slug: string; name: string; city: string | null };
export type FavoriteRoute = { id: string; title: string; kind: RouteKind; score: number; spot: string | null };

/** Lista para o dashboard (mais recentes primeiro). Rotas despublicadas somem sozinhas pela RLS de routes. */
export async function getMyFavorites(): Promise<{ spots: FavoriteSpot[]; routes: FavoriteRoute[] }> {
  const supabase = await createClient();
  const [spots, routes] = await Promise.all([
    supabase.from("spot_favorites").select("spot:spots(slug, name, city)").order("created_at", { ascending: false }),
    supabase
      .from("route_favorites")
      .select("route:routes(id, title, kind, score, status, spot:spots(name))")
      .order("created_at", { ascending: false }),
  ]);
  type SpotRow = { spot: FavoriteSpot | null };
  type RouteRow = { route: { id: string; title: string; kind: RouteKind; score: number; status: string; spot: { name: string } | null } | null };
  return {
    spots: ((spots.data ?? []) as unknown as SpotRow[]).map((r) => r.spot).filter((s): s is FavoriteSpot => !!s),
    routes: ((routes.data ?? []) as unknown as RouteRow[])
      .map((r) => r.route)
      .filter((r): r is NonNullable<RouteRow["route"]> => !!r && r.status === "published")
      .map((r) => ({ id: r.id, title: r.title, kind: r.kind, score: r.score, spot: r.spot?.name ?? null })),
  };
}
