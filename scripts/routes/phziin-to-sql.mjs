#!/usr/bin/env node
// Converte data/phziin/routes.json em supabase/seed/phziin-routes.sql (rotas publicadas com crédito ao phziin).
// - "Como chegar" (wayPath) para todas as hunts: nenhuma outra fonte tem esse caminho.
// - Rota da hunt (mapPath) só para as hunts que o TibiaDoZero não tem (evita rota duplicada no mesmo spot).
// Uso: node scripts/routes/phziin-to-sql.mjs

import { readFile, writeFile } from "node:fs/promises";
import { clip, matchSpot, q, slug, uuid5, VOCATION } from "./tibiadozero-to-sql.mjs";

const SOURCE = "phziin";
const PAGE = "https://www.phziin.com.br/ferramentas/hunting-places";
const NOTE = { star: "Início", crossmark: "Parada", cross: "Referência" };

/**
 * Trajeto do phziin (um trecho por andar, na ordem do caminho) -> pontos da rota.
 * Entre trechos: mudança de andar vira escada; salto no mesmo andar vira teleporte (o mapa não liga esses pontos).
 * Marcadores de início, parada e referência viram a nota do ponto mais próximo, em ordem.
 */
export function toPoints(path) {
  const pts = [];
  for (const seg of path.paths) {
    if (!Number.isInteger(seg.floor) || seg.floor < 0 || seg.floor > 15) continue;
    seg.points.forEach(([x, y], i) => {
      const prev = pts[pts.length - 1];
      if (prev && prev.x === x && prev.y === y && prev.z === seg.floor) return;
      if (prev && i === 0) {
        if (prev.z !== seg.floor) prev.kind = seg.floor > prev.z ? "stairs_down" : "stairs_up";
        else if (Math.hypot(prev.x - x, prev.y - y) > 3) prev.kind = "teleport";
      }
      pts.push({ x, y, z: seg.floor, kind: "walk", note: null });
    });
  }
  let from = 0;
  const used = new Set();
  for (const m of path.markers) {
    const label = m.description || NOTE[m.icon];
    if (!label) continue;
    const dist = (i) => (pts[i].z === m.z ? Math.hypot(pts[i].x - m.x, pts[i].y - m.y) : Infinity);
    let best = -1;
    for (let i = from; i < pts.length; i++) if (!used.has(i) && (best < 0 || dist(i) < dist(best))) best = i;
    if (best < 0 || dist(best) > 6) for (let i = 0; i < pts.length; i++) if (!used.has(i) && (best < 0 || dist(i) < dist(best))) best = i;
    if (best < 0 || dist(best) > 15) continue;
    used.add(best);
    pts[best].note = clip(label, 120);
    from = Math.max(from, best);
  }
  return pts;
}

function insertRoute(lines, r, kind, path, place) {
  const pts = toPoints(path);
  if (pts.length < 2) return 0;
  const id = uuid5(`${SOURCE}:${kind}:${r.slug}`);
  const vocs = [...new Set(r.vocations.map((v) => VOCATION[v]).filter(Boolean))];
  const title = clip(`${r.name}${r.vocations.length ? ` (${r.vocations.join("/")})` : ""}`, 80);
  const tips =
    kind === "hunt"
      ? clip(
          [
            (r.rawExp || r.profit) && `Segundo o phziin: ${r.rawExp ?? "?"} de XP/h e ${r.profit ?? "?"} de lucro/h.`,
            r.creatures.length && `Criaturas: ${r.creatures.join(", ")}.`,
          ].filter(Boolean).join("\n"),
          2000,
        )
      : "Caminho do depot/cidade até o início da hunt.";
  lines.push(
    "insert into public.routes (id, author_id, spot_id, title, kind, vocations, level_min, tips, status, source_name, source_url) select " +
      `'${id}', (select id from public.profiles where is_admin order by created_at limit 1), ` +
      `${place ? `(select id from public.spots where slug = ${q(slug(place.title))})` : "null"}, ${q(title)}, '${kind}', ` +
      `${vocs.length ? q(`{${vocs.join(",")}}`) : "'{}'"}, ${r.level && r.level <= 5000 ? r.level : "null"}, ` +
      `${q(tips || null)}, 'published', ${q(SOURCE)}, ${q(PAGE)};`,
  );
  lines.push(
    "insert into public.route_points (route_id, seq, x, y, z, kind, note) values " +
      pts.map((p, i) => `('${id}',${i},${p.x},${p.y},${p.z},'${p.kind}',${q(p.note)})`).join(",") + ";",
  );
  return pts.length;
}

async function main() {
  const { routes } = JSON.parse(await readFile("data/phziin/routes.json", "utf8"));
  const tdz = new Set(
    JSON.parse(await readFile("data/tibiadozero/hunts.json", "utf8")).hunts
      .filter((h) => h.waypoints.filter((w) => w.type !== "marker").length >= 2)
      .map((h) => h.slug.toLowerCase()),
  );
  const places = JSON.parse(await readFile("data/tibiawiki/hunting-places.json", "utf8")).items;
  const lines = [
    "-- Gerado por scripts/routes/phziin-to-sql.mjs. Não edite à mão. Rode numa transação.",
    `delete from public.routes where source_name = ${q(SOURCE)};`,
  ];
  const huntSpots = new Set();
  const n = { hunt: 0, acesso: 0, points: 0, semSpot: 0 };
  for (const r of routes) {
    const center = r.route?.paths?.[0]?.points?.[0];
    const place = matchSpot({ name: r.name, creatures: r.creatures, center: center ? { x: center[0], y: center[1] } : null }, places);
    if (!place) n.semSpot++;
    if (r.way) {
      const c = insertRoute(lines, r, "acesso", r.way, place);
      if (c) { n.acesso++; n.points += c; }
    }
    if (r.route && !tdz.has(r.slug.toLowerCase())) {
      const c = insertRoute(lines, r, "hunt", r.route, place);
      if (c) { n.hunt++; n.points += c; if (place) huntSpots.add(slug(place.title)); }
    }
  }
  if (huntSpots.size) {
    lines.push(`delete from public.routes where is_auto and spot_id in (select id from public.spots where slug in (${[...huntSpots].map(q).join(",")}));`);
  }
  await writeFile("supabase/seed/phziin-routes.sql", lines.join("\n") + "\n");
  console.error(`${n.hunt} rotas de hunt novas, ${n.acesso} caminhos "Como chegar", ${n.points} pontos; ${n.semSpot} hunts sem spot.`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((e) => { console.error(e); process.exit(1); });
}
