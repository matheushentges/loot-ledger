#!/usr/bin/env node
// Converte data/tibiadozero/hunts.json em supabase/seed/tibiadozero-routes.sql (rotas publicadas com crédito).
// Liga cada hunt ao hunting place do TibiaWiki pelo nome ou, se não bater, pelas criaturas e pela distância.
// Rotas automáticas dos spots que recebem rota do TibiaDoZero são removidas.
// Uso: node scripts/routes/tibiadozero-to-sql.mjs

import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";

const SOURCE = "TibiaDoZero";
export const VOCATION = { EK: "knight", RP: "paladin", MS: "sorcerer", ED: "druid", EM: "monk" };
export const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
export const q = (v) => (v == null ? "null" : `'${String(v).replace(/'/g, "''")}'`);
export const clip = (s, n) => (s && s.length > n ? `${s.slice(0, n - 1)}…` : s);

/** UUID v5 determinístico (mesmo id a cada geração, para os links não mudarem). */
export function uuid5(name) {
  const ns = Buffer.from("8f0b7c52a1d94e3fb6a07e2d4c9a1b33", "hex");
  const h = createHash("sha1").update(Buffer.concat([ns, Buffer.from(name)])).digest();
  h[6] = (h[6] & 0x0f) | 0x50;
  h[8] = (h[8] & 0x3f) | 0x80;
  const x = h.subarray(0, 16).toString("hex");
  return `${x.slice(0, 8)}-${x.slice(8, 12)}-${x.slice(12, 16)}-${x.slice(16, 20)}-${x.slice(20)}`;
}

export function matchSpot(hunt, places) {
  const name = slug(hunt.name);
  const exact = places.find((p) => slug(p.title) === name || slug(p.name) === name);
  if (exact) return exact;
  const mine = new Set(hunt.creatures.map((c) => c.toLowerCase()));
  if (mine.size === 0) return null;
  let best = null;
  for (const p of places) {
    const theirs = new Set(p.creatures.flatMap((s) => s.creatures.map((c) => c.toLowerCase())));
    if (theirs.size === 0) continue;
    const common = [...mine].filter((c) => theirs.has(c)).length;
    const score = common / mine.size;
    if (common < 2 || score < 0.6) continue;
    if (hunt.center && p.coords.length) {
      const near = p.coords.some((c) => Math.hypot(c.x - hunt.center.x, c.y - hunt.center.y) < 250);
      if (!near) continue;
    }
    if (!best || score > best.score || (score === best.score && theirs.size < best.size)) best = { place: p, score, size: theirs.size };
  }
  return best?.place ?? null;
}

/**
 * Waypoints -> pontos da rota. No TibiaDoZero as paradas numeradas ("marker") vêm primeiro e o trajeto ("path")
 * depois: a linha usa só o trajeto e cada parada vira a nota do ponto mais próximo dele, em ordem.
 * Troca de andar vira escada (z maior = descer). Sem trajeto, as paradas formam a linha.
 */
export function toPoints(waypoints) {
  const valid = waypoints.filter((w) => Number.isInteger(w.x) && Number.isInteger(w.y) && w.z >= 0 && w.z <= 15);
  const markers = valid.filter((w) => w.type === "marker");
  const path = valid.filter((w) => w.type !== "marker");
  const line = path.length >= 2 ? path : valid;
  const notes = new Map();
  if (line === path) {
    let from = 0;
    for (const m of markers) {
      const dist = (i) => (line[i].z === m.z ? Math.hypot(line[i].x - m.x, line[i].y - m.y) : Infinity);
      let best = -1;
      for (let i = from; i < line.length; i++) if (!notes.has(i) && (best < 0 || dist(i) < dist(best))) best = i;
      // parada fora de ordem: procura no trajeto inteiro
      if (best < 0 || dist(best) > 6) {
        for (let i = 0; i < line.length; i++) if (!notes.has(i) && (best < 0 || dist(i) < dist(best))) best = i;
      }
      if (best < 0 || dist(best) === Infinity) continue;
      notes.set(best, m);
      from = Math.max(from, best);
    }
  }
  return line.map((w, i) => {
    const next = line[i + 1];
    const kind = next && next.z !== w.z ? (next.z > w.z ? "stairs_down" : "stairs_up") : "walk";
    const m = line === path ? notes.get(i) : w.type === "marker" ? w : null;
    const label = m ? (m.label === "Start" ? "Início" : m.label ?? "Parada") : null;
    return { x: w.x, y: w.y, z: w.z, kind, note: label ? clip(label, 120) : null };
  });
}

async function main() {
  const { hunts } = JSON.parse(await readFile("data/tibiadozero/hunts.json", "utf8"));
  const places = JSON.parse(await readFile("data/tibiawiki/hunting-places.json", "utf8")).items;
  const lines = [
    "-- Gerado por scripts/routes/tibiadozero-to-sql.mjs. Não edite à mão. Rode numa transação.",
    `delete from public.routes where source_name = ${q(SOURCE)};`,
  ];
  const matched = new Set();
  let routes = 0, points = 0, unmatched = 0, empty = 0;
  for (const h of hunts) {
    const pts = toPoints(h.waypoints);
    if (pts.length < 2) { empty++; continue; }
    const place = matchSpot(h, places);
    if (place) matched.add(slug(place.title)); else unmatched++;
    const id = uuid5(`${SOURCE}:${h.slug}`);
    const vocs = [...new Set(h.vocations.map((v) => VOCATION[v]).filter(Boolean))];
    const title = clip(`${h.name}${h.vocations.length ? ` (${h.vocations.join("/")})` : ""}`, 80);
    const supplies = clip([...h.supplies, h.trinket && `Trinket: ${h.trinket}`].filter(Boolean).join("\n"), 500);
    const tips = clip(
      [
        h.teamSize && `Formato: ${h.teamSize}.`,
        (h.rawExp || h.profit) && `Segundo o ${SOURCE}: ${h.rawExp ?? "?"} de XP/h e ${h.profit ?? "?"} de lucro/h.`,
        h.imbues.length && `Imbuements: ${h.imbues.join(", ")}.`,
        h.creatures.length && `Criaturas: ${h.creatures.join(", ")}.`,
      ].filter(Boolean).join("\n"),
      2000,
    );
    lines.push(
      "insert into public.routes (id, author_id, spot_id, title, kind, vocations, level_min, requirements, supplies, tips, status, source_name, source_url) select " +
        `'${id}', (select id from public.profiles where is_admin order by created_at limit 1), ` +
        `${place ? `(select id from public.spots where slug = ${q(slug(place.title))})` : "null"}, ${q(title)}, 'hunt', ` +
        `${vocs.length ? q(`{${vocs.join(",")}}`) : "'{}'"}, ${h.level && h.level <= 5000 ? h.level : "null"}, ` +
        `${q(clip(h.requirements.join("\n"), 1000) || null)}, ${q(supplies || null)}, ${q(tips || null)}, 'published', ${q(SOURCE)}, ${q(h.url)};`,
    );
    lines.push(
      "insert into public.route_points (route_id, seq, x, y, z, kind, note) values " +
        pts.map((p, i) => `('${id}',${i},${p.x},${p.y},${p.z},'${p.kind}',${q(p.note)})`).join(",") + ";",
    );
    routes++;
    points += pts.length;
  }
  if (matched.size) {
    lines.push(
      `delete from public.routes where is_auto and spot_id in (select id from public.spots where slug in (${[...matched].map(q).join(",")}));`,
    );
  }
  await writeFile("supabase/seed/tibiadozero-routes.sql", lines.join("\n") + "\n");
  console.error(`${routes} rotas, ${points} pontos; ${matched.size} spots ligados, ${unmatched} sem spot, ${empty} sem rota.`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((e) => { console.error(e); process.exit(1); });
}
