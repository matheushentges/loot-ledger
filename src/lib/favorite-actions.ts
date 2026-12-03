"use server";

import { refresh } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { FavoriteKind } from "@/lib/favorites";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SLUG = /^[a-z0-9-]{1,120}$/;

/** Marca ou desmarca um favorito (idempotente). `id` é o slug do spot ou o uuid da rota. */
export async function setFavorite(kind: FavoriteKind, id: string, on: boolean): Promise<{ ok: boolean; error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "login" };

  if (kind === "spot") {
    if (!SLUG.test(id)) return { ok: false };
    const { data: spot } = await supabase.from("spots").select("id").eq("slug", id).maybeSingle();
    if (!spot) return { ok: false };
    const { error } = on
      ? await supabase.from("spot_favorites").upsert({ user_id: user.id, spot_id: spot.id }, { ignoreDuplicates: true })
      : await supabase.from("spot_favorites").delete().eq("user_id", user.id).eq("spot_id", spot.id);
    if (error) return { ok: false, error: error.message.includes("RATE_LIMIT") ? "Limite de 100 favoritos." : undefined };
  } else {
    if (!UUID.test(id)) return { ok: false };
    const { error } = on
      ? await supabase.from("route_favorites").upsert({ user_id: user.id, route_id: id }, { ignoreDuplicates: true })
      : await supabase.from("route_favorites").delete().eq("user_id", user.id).eq("route_id", id);
    if (error) return { ok: false, error: error.message.includes("RATE_LIMIT") ? "Limite de 100 favoritos." : undefined };
  }
  refresh();
  return { ok: true };
}
