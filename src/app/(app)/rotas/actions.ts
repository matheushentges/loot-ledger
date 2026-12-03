"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { VOCATIONS } from "@/lib/guide";
import { parseRoutePayload } from "@/lib/routes";
import { spotSlug } from "@/lib/spot-match";
import { createClient } from "@/lib/supabase/server";
import { getHuntingPlaces } from "@/lib/tibiawiki";
import { requireOwner } from "@/lib/admin";

export type RouteFormState = { error?: string };

const text = (v: FormDataEntryValue | null, max: number) => {
  const t = String(v ?? "").trim().slice(0, max);
  return t || null;
};
const level = (v: FormDataEntryValue | null) => {
  const n = Number(v);
  return v === null || String(v).trim() === "" ? null : Number.isInteger(n) && n >= 1 && n <= 5000 ? n : NaN;
};

export async function saveRoute(_prev: RouteFormState, form: FormData): Promise<RouteFormState> {
  const id = String(form.get("id") ?? "") || null;
  const intent = form.get("intent") === "pending" ? "pending" : "draft";
  const title = String(form.get("title") ?? "").trim();
  if (title.length < 3 || title.length > 80) return { error: "O título precisa ter de 3 a 80 caracteres." };

  const levelMin = level(form.get("level_min"));
  const levelMax = level(form.get("level_max"));
  if (Number.isNaN(levelMin) || Number.isNaN(levelMax)) return { error: "Level inválido (1 a 5000)." };
  if (levelMin != null && levelMax != null && levelMin > levelMax) return { error: "O level mínimo é maior que o máximo." };

  const vocations = form.getAll("vocations").map(String).filter((v) => (VOCATIONS as string[]).includes(v));
  const payload = parseRoutePayload(String(form.get("points") ?? ""), String(form.get("pois") ?? ""));
  if (!payload.ok) return { error: payload.error };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/?next=/rotas/nova");

  let spotId: number | null = null;
  const spotName = String(form.get("spot") ?? "").trim();
  if (spotName) {
    const place = getHuntingPlaces().find((p) => p.name.toLowerCase() === spotName.toLowerCase());
    if (!place) return { error: `Não encontrei o spot "${spotName}". Escolha um nome da lista ou deixe em branco.` };
    const { data: spot } = await supabase.from("spots").select("id").eq("slug", spotSlug(place.title)).maybeSingle();
    spotId = spot?.id ?? null;
  }

  // Personagem do autor (opcional): o trigger do banco também confere o dono.
  const characterId = String(form.get("character_id") ?? "") || null;
  if (characterId) {
    const { data: own } = await supabase.from("characters").select("id").eq("id", characterId).eq("user_id", user.id).maybeSingle();
    if (!own) return { error: "Personagem inválido." };
  }

  const fields = {
    character_id: characterId,
    kind: form.get("kind") === "acesso" ? "acesso" : "hunt",
    title,
    spot_id: spotId,
    vocations,
    level_min: levelMin,
    level_max: levelMax,
    requirements: text(form.get("requirements"), 1000),
    supplies: text(form.get("supplies"), 500),
    tips: text(form.get("tips"), 2000),
    status: intent,
  };

  let routeId = id;
  if (routeId) {
    const { data, error } = await supabase
      .from("routes")
      .update({ ...fields, updated_at: new Date().toISOString() })
      .eq("id", routeId)
      .select("id")
      .maybeSingle();
    if (error || !data) return { error: "Não foi possível salvar. Rotas publicadas não podem ser editadas." };
    await Promise.all([
      supabase.from("route_points").delete().eq("route_id", routeId),
      supabase.from("route_pois").delete().eq("route_id", routeId),
    ]);
  } else {
    const { data, error } = await supabase.from("routes").insert({ ...fields, author_id: user.id }).select("id").single();
    if (error?.message?.includes("RATE_LIMIT")) return { error: "Você atingiu o limite de 10 rotas por dia. Tente de novo amanhã." };
    if (error || !data) return { error: "Não foi possível criar a rota. Tente de novo." };
    routeId = data.id as string;
  }

  const { error: pErr } = await supabase
    .from("route_points")
    .insert(payload.value.points.map((p, seq) => ({ route_id: routeId, seq, x: p.x, y: p.y, z: p.z, kind: p.kind, note: p.note ?? null })));
  if (pErr) return { error: "A rota foi salva, mas houve um erro ao gravar o trajeto. Tente salvar de novo." };
  if (payload.value.pois.length) {
    await supabase
      .from("route_pois")
      .insert(payload.value.pois.map((p) => ({ route_id: routeId, x: p.x, y: p.y, z: p.z, type: p.type, label: p.label ?? null })));
  }

  redirect(`/rotas/${routeId}`);
}

export async function voteRoute(form: FormData): Promise<void> {
  const routeId = String(form.get("route_id") ?? "");
  const value = Number(form.get("value")) === -1 ? -1 : 1;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/?next=/rotas/${routeId}`);
  const { data: current } = await supabase.from("route_votes").select("value").eq("route_id", routeId).eq("user_id", user.id).maybeSingle();
  if (current?.value === value) {
    await supabase.from("route_votes").delete().eq("route_id", routeId).eq("user_id", user.id);
  } else {
    await supabase.from("route_votes").upsert({ route_id: routeId, user_id: user.id, value });
  }
  refresh();
}

export async function moderateRoute(form: FormData): Promise<void> {
  const routeId = String(form.get("route_id") ?? "");
  const status = form.get("status") === "published" ? "published" : "rejected";
  await requireOwner("/rotas/moderacao");
  const supabase = await createClient();
  // a RLS também só permite essa mudança ao dono (public.is_owner())
  await supabase.from("routes").update({ status, updated_at: new Date().toISOString() }).eq("id", routeId);
  refresh();
}

export async function deleteRoute(form: FormData): Promise<void> {
  const routeId = String(form.get("route_id") ?? "");
  const supabase = await createClient();
  await supabase.from("routes").delete().eq("id", routeId);
  redirect("/rotas");
}
