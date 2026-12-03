#!/usr/bin/env node
// Liga ao spot certo as rotas importadas (TibiaDoZero e phziin) que ficaram sem spot por diferença de nome,
// usando a posição dos pontos (geo-match.mjs). Gera supabase/seed/link-orphans.sql com updates idempotentes
// (só mexe em rota que ainda está sem spot). Uso: node scripts/routes/link-orphans.mjs

import { readFile, writeFile } from "node:fs/promises";
import { geoMatch } from "./geo-match.mjs";
import { matchSpot, q, slug, uuid5 } from "./tibiadozero-to-sql.mjs";

const places = JSON.parse(await readFile("data/tibiawiki/hunting-places.json", "utf8")).items;
const tdz = JSON.parse(await readFile("data/tibiadozero/hunts.json", "utf8")).hunts;
const phz = JSON.parse(await readFile("data/phziin/routes.json", "utf8")).routes;
const lines = ["-- Gerado por scripts/routes/link-orphans.mjs. Não edite à mão."];
const out = [];

function link(id, name, place) {
  lines.push(`update public.routes set spot_id = (select id from public.spots where slug = ${q(slug(place.title))}) where id = '${id}' and spot_id is null;`);
  out.push(`${name} -> ${place.title}`);
}

for (const h of tdz) {
  if (matchSpot(h, places)) continue;
  const pts = h.waypoints.filter((w) => w.type !== "marker");
  if (pts.length < 2) continue;
  const place = geoMatch(pts, h.creatures, places);
  if (place) link(uuid5(`TibiaDoZero:${h.slug}`), `TDZ ${h.name}`, place);
}
for (const r of phz) {
  const huntPts = r.route?.paths?.flatMap((p) => p.points) ?? [];
  const center = huntPts[0];
  if (matchSpot({ name: r.name, creatures: r.creatures, center: center ? { x: center[0], y: center[1] } : null }, places)) continue;
  const endOfWay = r.way?.paths?.at(-1)?.points?.slice(-5) ?? [];
  const place = geoMatch(huntPts.length ? huntPts : endOfWay, r.creatures, places);
  if (!place) continue;
  if (r.route) link(uuid5(`phziin:hunt:${r.slug}`), `phziin ${r.name} (hunt)`, place);
  if (r.way) link(uuid5(`phziin:acesso:${r.slug}`), `phziin ${r.name} (acesso)`, place);
}
await writeFile("supabase/seed/link-orphans.sql", lines.join("\n") + "\n");
console.error(out.join("\n") + `\n${out.length} rotas ligadas.`);
