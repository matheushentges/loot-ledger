#!/usr/bin/env node
// Importa as rotas de hunt do TibiaRoute (tibiaroute.com/hunting-places), com autorização do dono do site.
// Lista as hunts pelo sitemap (só páginas públicas; o robots.txt bloqueia /api/ e não usamos), lê o payload RSC de
// cada página, decodifica os trajetos e grava data/tibiaroute/routes.json no mesmo formato do phziin:
// `route` (circuito dentro da hunt, mapPath) e `way` (caminho até ela, wayPath). Espera 1,5 s entre requisições.
// Uso: node scripts/routes/import-tibiaroute.mjs   (com proxy: NODE_USE_ENV_PROXY=1)

import { mkdir, writeFile } from "node:fs/promises";

const BASE = "https://tibiaroute.com";
const USER_AGENT = "LootLedger-importer/0.1 (community project)";
const DELAY_MS = 1500;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Coordenadas: 1 byte de versão + varints zigzag, com os bytes embaralhados por um XOR de 6 bytes.
const KEY = [90, 60, 145, 126, 195, 45];

/** "_pos"/"_routes"/"cords" -> lista de inteiros. */
export function decodeInts(b64) {
  const bytes = Buffer.from(b64, "base64");
  if (bytes[0] !== 1) throw new Error(`versão de coordenadas desconhecida: ${bytes[0]}`);
  const out = [];
  let cur = 0, shift = 0;
  for (let i = 1; i < bytes.length; i++) {
    const b = bytes[i] ^ KEY[(i - 1) % KEY.length];
    cur += (b & 0x7f) * 2 ** shift;
    shift += 7;
    if (!(b & 0x80)) {
      out.push(cur % 2 === 1 ? -(cur + 1) / 2 : cur / 2);
      cur = 0;
      shift = 0;
    }
  }
  return out;
}

/** Trecho: primeiro ponto absoluto, depois deslocamentos (dx, dy). */
export function decodeRoute(b64) {
  const v = decodeInts(b64);
  if (v.length < 2) return [];
  const pts = [[v[0], v[1]]];
  for (let i = 2; i + 1 < v.length; i += 2) {
    const [x, y] = pts[pts.length - 1];
    pts.push([x + v[i], y + v[i + 1]]);
  }
  return pts;
}

/** Trajeto do TibiaRoute -> formato do phziin ({ paths: [{floor, points}], markers: [{x,y,z,icon,description?}] }). */
export function slimPath(p) {
  if (!p?.paths?.length) return null;
  const paths = p.paths
    .map((s) => ({ floor: s.floor, points: s._routes ? decodeRoute(s._routes) : [] }))
    .filter((s) => s.points.length);
  if (!paths.length) return null;
  const markers = (p.markers ?? [])
    .filter((m) => !m.isDeleted && m._pos)
    .map((m) => {
      const [x, y, z] = decodeInts(m._pos);
      return { x, y, z, icon: m.icon, ...(m.description ? { description: m.description } : {}) };
    });
  return { paths, markers };
}

/** Junta os pedaços do payload RSC (self.__next_f.push) num texto só. */
export function rscPayload(html) {
  let out = "";
  for (const m of html.matchAll(/self\.__next_f\.push\(\[1,("(?:[^"\\]|\\.)*")\]\)/g)) out += JSON.parse(m[1]);
  return out;
}

function objectAt(text, start) {
  let depth = 0, inStr = false, esc = false;
  for (let i = start; i < text.length; i++) {
    const ch = text[i];
    if (inStr) {
      if (esc) esc = false;
      else if (ch === "\\") esc = true;
      else if (ch === '"') inStr = false;
      continue;
    }
    if (ch === '"') inStr = true;
    else if (ch === "{") depth++;
    else if (ch === "}" && --depth === 0) return JSON.parse(text.slice(start, i + 1));
  }
  return null;
}

const VOC_WORD = { Knight: "EK", Paladin: "RP", Sorcerer: "MS", Druid: "ED", Monk: "EM" };

/** Trecho do payload de uma seção da coluna lateral ("Recommended Imbues", "Trinket"...), até a próxima seção. */
function section(p, label) {
  const at = p.indexOf(`"children":"${label}"`);
  if (at < 0) return "";
  const ends = ['["$","section"', '{"items":[', '{"supplies":['].map((k) => p.indexOf(k, at + 1)).filter((i) => i > 0);
  return p.slice(at, ends.length ? Math.min(...ends) : at + 4000);
}

/** Kit da hunt: requisitos, imbuements (com quantidade), suprimentos por vocação, trinket e queda valiosa. */
export function parseKit(p) {
  const req = section(p, "Route Requirements");
  const requirements = [
    ...[...req.matchAll(/"name":"([^"]+)"/g)].map((m) => m[1]),
    ...[...req.matchAll(/\["\$","li","([^"]+)"/g)].map((m) => m[1].replace(/-/g, " ")),
  ];
  const imbues = [...section(p, "Recommended Imbues").matchAll(/"name":"([^"]+)","count":"(\d+)x"/g)].map((m) => ({ name: m[1], count: Number(m[2]) }));
  const trinkets = [...new Set([...section(p, "Trinket").matchAll(/"name":"([^"]+)"/g)].map((m) => m[1]))];
  const supAt = p.indexOf('{"supplies":[');
  const supplies = supAt >= 0 ? (objectAt(p, supAt)?.supplies ?? []).map((s) => ({ name: s.name, voc: s.vocationShort ?? null })) : [];
  const itemsAt = p.indexOf('{"items":[{"slug"');
  const valuable = itemsAt >= 0
    ? (objectAt(p, itemsAt)?.items ?? []).map((i) => ({ name: i.name, rate: i.rate ?? null, price: i.price ?? null, chance: i.chance ?? null }))
    : [];
  return { requirements, imbues, supplies, trinkets, valuable };
}

export function parsePage(html, slug) {
  const p = rscPayload(html);
  const at = p.indexOf('"wayPath":');
  const props = at >= 0 ? objectAt(p, p.lastIndexOf('{"className"', at)) : null;
  const ldAt = p.indexOf('"@type": "CreativeWork"');
  const ld = ldAt >= 0 ? objectAt(p, p.lastIndexOf("{", ldAt)) : null;
  const name = ld?.name ?? html.match(/<h1[^>]*>([^<]+)<\/h1>/)?.[1] ?? slug;
  const desc = ld?.description ?? "";
  const level = Number(desc.match(/from level (\d+)/)?.[1]) || null;
  const creatures = (ld?.mainEntity?.itemListElement ?? []).map((e) => e?.item?.name).filter(Boolean);
  const vocations = [...new Set((ld?.keywords ?? []).map((k) => VOC_WORD[k]).filter(Boolean))];
  return {
    slug,
    name,
    url: `${BASE}/hunting-places/${slug}`,
    vocations,
    level,
    rawExp: desc.match(/Raw exp: ([^,/]+)/)?.[1]?.trim() ?? null,
    profit: desc.match(/profit: ([^,/]+)/)?.[1]?.trim() ?? null,
    creatures,
    route: slimPath(props?.mapPath),
    way: slimPath(props?.wayPath),
    kit: parseKit(p),
  };
}

async function getText(url) {
  const res = await fetch(url, { headers: { "User-Agent": USER_AGENT } });
  if (!res.ok) throw new Error(`HTTP ${res.status} em ${url}`);
  return res.text();
}

async function main() {
  const sitemap = await getText(`${BASE}/sitemap.xml`);
  const slugs = [...new Set([...sitemap.matchAll(/<loc>https:\/\/tibiaroute\.com\/hunting-places\/([^<\/]+)<\/loc>/g)].map((m) => m[1]))];
  console.error(`${slugs.length} hunts no sitemap.`);
  const list = [];
  for (const slug of slugs) {
    await sleep(DELAY_MS);
    try {
      const r = parsePage(await getText(`${BASE}/hunting-places/${slug}`), slug);
      list.push(r);
      console.error(`${slug}: rota ${r.route ? "sim" : "não"}, caminho ${r.way ? "sim" : "não"}`);
    } catch (e) {
      console.error(`${slug}: erro ${e.message}`);
    }
  }
  list.sort((a, b) => a.slug.localeCompare(b.slug));
  await mkdir("data/tibiaroute", { recursive: true });
  await writeFile(
    "data/tibiaroute/routes.json",
    JSON.stringify({ source: `${BASE}/hunting-places`, fetchedAt: new Date().toISOString(), routes: list }, null, 1) + "\n",
  );
  console.error(`${list.length} hunts, ${list.filter((r) => r.route).length} com rota, ${list.filter((r) => r.way).length} com caminho.`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((e) => { console.error(e); process.exit(1); });
}
