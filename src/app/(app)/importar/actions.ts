"use server";

import { createHash } from "node:crypto";
import { redirect } from "next/navigation";
import { normalizeForHash, parseHuntLog } from "@/lib/hunt-parser";
import { guessSpot, spotSlug } from "@/lib/spot-match";
import { createClient } from "@/lib/supabase/server";
import { getHuntingPlaces } from "@/lib/tibiawiki";

export type ImportState = { error?: string };

/** "2025-11-28T21:04:12" + offset do navegador (minutos, como getTimezoneOffset) -> ISO UTC. */
function localToIso(local: string, tzOffsetMinutes: number): string {
  return new Date(Date.parse(`${local}Z`) + tzOffsetMinutes * 60_000).toISOString();
}

export async function saveHunt(_prev: ImportState, form: FormData): Promise<ImportState> {
  const log = String(form.get("log") ?? "");
  const characterId = String(form.get("character_id") ?? "");
  const spotName = String(form.get("spot") ?? "").trim();
  const tz = Number(form.get("tz_offset"));
  const tzOffset = Number.isFinite(tz) && Math.abs(tz) <= 14 * 60 ? tz : 180; // padrão: horário de Brasília

  const parsed = parseHuntLog(log);
  if (!parsed.ok) return { error: parsed.error };
  const h = parsed.hunt;
  if (!characterId) return { error: "Escolha o personagem." };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/?next=/importar");

  // Spot: escolhido pelo usuário (nome do TibiaWiki) ou detectado pelos monstros.
  let slug: string | null = null;
  if (spotName) {
    const place = getHuntingPlaces().find((p) => p.name.toLowerCase() === spotName.toLowerCase());
    if (!place) return { error: `Não encontrei o spot "${spotName}". Escolha um nome da lista ou deixe em branco.` };
    slug = spotSlug(place.title);
  } else {
    slug = guessSpot(h.monsters)?.slug ?? null;
  }
  let spotId: number | null = null;
  if (slug) {
    const { data: spot } = await supabase.from("spots").select("id").eq("slug", slug).maybeSingle();
    spotId = spot?.id ?? null;
  }

  const { data: character } = await supabase.from("characters").select("vocation, level").eq("id", characterId).eq("user_id", user.id).maybeSingle();
  if (!character) return { error: "Personagem não encontrado." };

  // Foto do set em uso no momento da importação (alimenta "itens mais usados" da comunidade).
  const { data: activeSet } = await supabase
    .from("character_sets")
    .select("items")
    .eq("character_id", characterId)
    .eq("user_id", user.id)
    .eq("is_active", true)
    .maybeSingle();
  const setItems = activeSet?.items && Object.keys(activeSet.items).length ? activeSet.items : null;

  const logHash = createHash("sha256").update(normalizeForHash(log)).digest("hex");
  const { data: hunt, error } = await supabase
    .from("hunts")
    .insert({
      user_id: user.id,
      character_id: characterId,
      spot_id: spotId,
      char_vocation: character.vocation,
      char_level: character.level,
      set_items: setItems,
      started_at: h.startLocal ? localToIso(h.startLocal, tzOffset) : new Date().toISOString(),
      duration_seconds: h.durationSeconds,
      raw_xp: h.rawXp,
      xp: h.xp,
      loot: h.loot,
      supplies: h.supplies,
      balance: h.balance,
      damage: h.damage,
      healing: h.healing,
      log_hash: logHash,
      raw_log: log.slice(0, 50_000),
    })
    .select("id")
    .single();

  if (error) {
    if (error.code === "23505") return { error: "Essa hunt já foi importada." };
    if (error.message?.includes("RATE_LIMIT")) return { error: "Você atingiu o limite de 60 hunts por hora. Tente de novo mais tarde." };
    return { error: "Não foi possível salvar a hunt. Confira se o personagem é seu e tente de novo." };
  }

  const clamp = (n: number) => Math.min(Math.max(Math.round(n), 1), 2_147_483_647);
  if (h.monsters.length) {
    await supabase.from("hunt_monsters").insert(h.monsters.map((m) => ({ hunt_id: hunt.id, monster: m.name, count: clamp(m.count) })));
  }
  if (h.items.length) {
    await supabase.from("hunt_items").insert(h.items.map((i) => ({ hunt_id: hunt.id, item: i.name, count: clamp(i.count) })));
  }

  redirect("/dashboard?importada=1");
}
