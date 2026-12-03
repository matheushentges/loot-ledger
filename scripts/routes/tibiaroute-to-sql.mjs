#!/usr/bin/env node
// Converte data/tibiaroute/routes.json em supabase/seed/tibiaroute-routes.sql (rotas publicadas com crédito ao
// TibiaRoute, com autorização do dono do site). Só preenche lacunas:
// - rota da hunt só nos spots sem rota de hunt de outra fonte (a rota automática do spot é trocada por esta);
// - "Como chegar" só nos spots sem esse caminho.
// As condições são checadas no banco na hora de rodar, então o arquivo pode ser aplicado de novo sem duplicar.
// Uso: node scripts/routes/tibiaroute-to-sql.mjs

import { readFile, writeFile } from "node:fs/promises";
import { geoMatch } from "./geo-match.mjs";
import { toPoints } from "./phziin-to-sql.mjs";
import { clip, matchSpot, q, slug, uuid5, VOCATION } from "./tibiadozero-to-sql.mjs";

const SOURCE = "TibiaRoute";

function insertRoute(lines, r, kind, path, place) {
  const pts = toPoints(path);
  if (pts.length < 2) return 0;
  const id = uuid5(`${SOURCE}:${kind}:${r.slug}`);
  const spot = `(select id from public.spots where slug = ${q(slug(place.title))})`;
  const vocs = [...new Set(r.vocations.map((v) => VOCATION[v]).filter(Boolean))];
  const title = clip(`${r.name}${r.vocations.length ? ` (${r.vocations.join("/")})` : ""}`, 80);
  const tips =
    kind === "hunt"
      ? clip(
          [
            (r.rawExp || r.profit) && `Segundo o ${SOURCE}: ${r.rawExp ?? "?"} de XP/h e ${r.profit ?? "?"} de lucro/h.`,
            r.creatures.length && `Criaturas: ${r.creatures.join(", ")}.`,
          ].filter(Boolean).join("\n"),
          2000,
        )
      : "Caminho do depot/cidade até o início da hunt.";
  // Só entra se o spot ainda não tiver uma rota desse tipo vinda de uma fonte real (usuário ou site parceiro).
  const gap =
    `not exists (select 1 from public.routes x where x.spot_id = ${spot} and x.kind = '${kind}' ` +
    `and x.status = 'published' and not x.is_auto and x.id <> '${id}')`;
  lines.push(
    "insert into public.routes (id, author_id, spot_id, title, kind, vocations, level_min, tips, status, source_name, source_url) select " +
      `'${id}', (select id from public.profiles where is_admin order by created_at limit 1), ${spot}, ${q(title)}, '${kind}', ` +
      `${vocs.length ? q(`{${vocs.join(",")}}`) : "'{}'"}, ${r.level && r.level <= 5000 ? r.level : "null"}, ` +
      `${q(tips || null)}, 'published', ${q(SOURCE)}, ${q(r.url)} where ${gap};`,
  );
  lines.push(
    "insert into public.route_points (route_id, seq, x, y, z, kind, note) select * from (values " +
      pts.map((p, i) => `('${id}'::uuid,${i},${p.x},${p.y},${p.z}::smallint,'${p.kind}',${q(p.note)})`).join(",") +
      `) v where exists (select 1 from public.routes where id = '${id}');`,
  );
  if (kind === "hunt") {
    lines.push(`delete from public.routes where is_auto and spot_id = ${spot} and exists (select 1 from public.routes where id = '${id}');`);
  }
  return pts.length;
}

async function main() {
  const { routes } = JSON.parse(await readFile("data/tibiaroute/routes.json", "utf8"));
  const places = JSON.parse(await readFile("data/tibiawiki/hunting-places.json", "utf8")).items;
  const lines = [
    "-- Gerado por scripts/routes/tibiaroute-to-sql.mjs. Não edite à mão. Rode numa transação.",
    `delete from public.routes where source_name = ${q(SOURCE)};`,
  ];
  const n = { hunt: 0, acesso: 0, semSpot: [] };
  for (const r of routes) {
    const center = r.route?.paths?.[0]?.points?.[0] ?? r.way?.paths?.at(-1)?.points?.at(-1);
    const huntPts = r.route?.paths?.flatMap((p) => p.points) ?? r.way?.paths?.at(-1)?.points?.slice(-5) ?? [];
    const place =
      matchSpot({ name: r.name, creatures: r.creatures, center: center ? { x: center[0], y: center[1] } : null }, places) ??
      geoMatch(huntPts, r.creatures, places);
    if (!place) { n.semSpot.push(r.name); continue; }
    if (r.route && insertRoute(lines, r, "hunt", r.route, place)) n.hunt++;
    if (r.way && insertRoute(lines, r, "acesso", r.way, place)) n.acesso++;
  }
  await writeFile("supabase/seed/tibiaroute-routes.sql", lines.join("\n") + "\n");
  console.error(`${n.hunt} rotas de hunt e ${n.acesso} caminhos candidatos; ${n.semSpot.length} hunts sem spot: ${n.semSpot.join(", ")}`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((e) => { console.error(e); process.exit(1); });
}
