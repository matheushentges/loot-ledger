import "server-only";
import type { PointKind, PoiType, RouteKind, RoutePoi, RoutePoint, RouteStatus } from "@/lib/routes";
import { createClient } from "@/lib/supabase/server";

export type RouteSummary = {
  id: string;
  title: string;
  score: number;
  status: RouteStatus;
  kind: RouteKind;
  /** Gerada automaticamente pelo Loot Ledger (scripts/routes/generate-auto-routes.py). */
  is_auto: boolean;
  /** Site de origem de rotas importadas com autorização (crédito). */
  source_name: string | null;
  source_url: string | null;
  vocations: string[];
  level_min: number | null;
  level_max: number | null;
  spot: { name: string; slug: string } | null;
};

export type RouteDetail = RouteSummary & {
  author_id: string;
  character_id: string | null;
  requirements: string | null;
  supplies: string | null;
  tips: string | null;
  points: RoutePoint[];
  pois: RoutePoi[];
};

const SUMMARY = "id, title, score, status, kind, is_auto, source_name, source_url, vocations, level_min, level_max, spot:spots(name, slug)";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function getPublishedRoutes(opts: { spotSlug?: string; limit?: number } = {}): Promise<RouteSummary[]> {
  const supabase = await createClient();
  let q = supabase.from("routes").select(SUMMARY).eq("status", "published").order("is_auto").order("score", { ascending: false }).limit(opts.limit ?? 50);
  if (opts.spotSlug) {
    const { data: spot } = await supabase.from("spots").select("id").eq("slug", opts.spotSlug).maybeSingle();
    if (!spot) return [];
    q = q.eq("spot_id", spot.id);
  }
  const { data } = await q;
  return (data ?? []) as unknown as RouteSummary[];
}

/** Rotas publicadas que citam este personagem. */
export async function getCharacterRoutes(characterId: string): Promise<RouteSummary[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("routes").select(SUMMARY).eq("status", "published").eq("character_id", characterId).order("score", { ascending: false }).limit(12);
  return (data ?? []) as unknown as RouteSummary[];
}

export async function getMyRoutes(userId: string): Promise<RouteSummary[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("routes").select(SUMMARY).eq("author_id", userId).eq("is_auto", false).order("updated_at", { ascending: false });
  return (data ?? []) as unknown as RouteSummary[];
}

export async function getPendingRoutes(): Promise<RouteSummary[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("routes").select(SUMMARY).eq("status", "pending").order("updated_at");
  return (data ?? []) as unknown as RouteSummary[];
}

export async function isAdmin(userId: string | undefined): Promise<boolean> {
  if (!userId) return false;
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("is_admin").eq("id", userId).maybeSingle();
  return Boolean(data?.is_admin);
}

export async function getRoute(id: string): Promise<RouteDetail | null> {
  if (!UUID.test(id)) return null;
  const supabase = await createClient();
  const { data: route } = await supabase
    .from("routes")
    .select(`${SUMMARY}, author_id, character_id, requirements, supplies, tips`)
    .eq("id", id)
    .maybeSingle();
  if (!route) return null;
  const [{ data: points }, { data: pois }] = await Promise.all([
    supabase.from("route_points").select("x, y, z, kind, note").eq("route_id", id).order("seq"),
    supabase.from("route_pois").select("x, y, z, type, label").eq("route_id", id).order("id"),
  ]);
  return {
    ...(route as unknown as Omit<RouteDetail, "points" | "pois">),
    points: (points ?? []).map((p) => ({ x: p.x, y: p.y, z: p.z, kind: p.kind as PointKind, note: p.note ?? undefined })),
    pois: (pois ?? []).map((p) => ({ x: p.x, y: p.y, z: p.z, type: p.type as PoiType, label: p.label ?? undefined })),
  };
}

export async function getMyVote(routeId: string, userId: string | undefined): Promise<number> {
  if (!userId) return 0;
  const supabase = await createClient();
  const { data } = await supabase.from("route_votes").select("value").eq("route_id", routeId).eq("user_id", userId).maybeSingle();
  return data?.value ?? 0;
}
