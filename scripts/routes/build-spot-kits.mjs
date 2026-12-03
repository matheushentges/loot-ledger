#!/usr/bin/env node
// Monta data/spot-kits.json: para cada spot do TibiaWiki, o "kit" da hunt (requisitos, imbuements com quantidade,
// suprimentos por vocação, trinket e queda valiosa), juntando as variações por vocação de data/tibiaroute/routes.json.
// Também garante um ícone para cada item (data/tibiawiki/kit-icons.json), baixando do TibiaWiki o que faltar.
// Uso: NODE_USE_ENV_PROXY=1 node scripts/routes/build-spot-kits.mjs

import { existsSync } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";
import sharp from "sharp";
import { geoMatch } from "./geo-match.mjs";
import { matchSpot, slug } from "./tibiadozero-to-sql.mjs";

const API = "https://tibia.fandom.com/api.php";
const USER_AGENT = "LootLedger-importer/0.1 (community project)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const VOC_ORDER = ["EK", "RP", "MS", "ED", "EM"];

// Correções conferidas no mapa (as mesmas aplicadas às rotas no banco). null = não há spot equivalente no TibiaWiki.
const OVERRIDES = {
  "Carlin Forest Fury": "Forest Fury Camp",
  "Edron Were Mobs": "Lycanthrope Grounds",
  "Iskupan Occupied Sanctuary": "Iksupan Occupied Sanctuary",
  "Yalahar Sunken Quarter": "Sunken Quarter",
  "POI Dragon Lords": "Pits of Inferno Dragon Lair",
  "Spike -8": "Lower Spike",
  "Zaoan Draken Walls": "Zao Palace",
  "Deeper Ingol": null,
};

/** Nome exato > correção manual > posição (com criatura em comum) > nome parecido/criaturas. */
function placeFor(r, places) {
  const name = r.name.trim();
  const exact = places.find((p) => slug(p.title) === slug(name) || slug(p.name) === slug(name));
  if (exact) return exact;
  if (name in OVERRIDES) return OVERRIDES[name] ? places.find((p) => p.title === OVERRIDES[name]) ?? null : null;
  const pts = r.route?.paths?.flatMap((p) => p.points) ?? r.way?.paths?.at(-1)?.points?.slice(-5) ?? [];
  const c = pts[0];
  return geoMatch(pts, r.creatures, places) ?? matchSpot({ name, creatures: r.creatures, center: c ? { x: c[0], y: c[1] } : null }, places);
}

function merge(kits) {
  const imbues = new Map(), supplies = new Map(), trinkets = new Set(), valuable = new Map(), requirements = new Set();
  for (const k of kits) {
    for (const i of k.imbues) imbues.set(i.name, Math.max(imbues.get(i.name) ?? 0, i.count));
    for (const s of k.supplies) {
      const v = s.voc ?? "Todas";
      if (!supplies.has(v)) supplies.set(v, []);
      if (!supplies.get(v).includes(s.name)) supplies.get(v).push(s.name);
    }
    for (const t of k.trinkets) trinkets.add(t);
    for (const v of k.valuable) if (!valuable.has(v.name) || (v.price ?? 0) > (valuable.get(v.name).price ?? 0)) valuable.set(v.name, v);
    for (const q of k.requirements) requirements.add(q);
  }
  const vocs = [...supplies.keys()].sort((a, b) => (VOC_ORDER.indexOf(a) + 1 || 99) - (VOC_ORDER.indexOf(b) + 1 || 99));
  return {
    requirements: [...requirements],
    imbues: [...imbues].map(([name, count]) => ({ name, count })),
    supplies: vocs.map((voc) => ({ voc, items: supplies.get(voc) })),
    trinkets: [...trinkets],
    valuable: [...valuable.values()].sort((a, b) => (b.price ?? 0) - (a.price ?? 0)).slice(0, 15),
  };
}

async function ensureIcons(names) {
  const known = {};
  const assets = JSON.parse(await readFile("data/tibiawiki/assets.json", "utf8"));
  for (const [n, a] of Object.entries(assets.items)) known[n.toLowerCase()] = a.path;
  for (const [n, p] of Object.entries(JSON.parse(await readFile("data/tibiawiki/supplies.json", "utf8")))) known[n.toLowerCase()] = p;
  const prev = existsSync("data/tibiawiki/kit-icons.json") ? JSON.parse(await readFile("data/tibiawiki/kit-icons.json", "utf8")) : {};
  const out = {};
  const missing = [];
  for (const n of names) {
    const k = n.toLowerCase();
    const eq = `/icons/equipment/${slug(n)}.webp`;
    const path = known[k] ?? prev[n] ?? (existsSync(`public${eq}`) ? eq : null);
    if (path) out[n] = path; else missing.push(n);
  }
  for (let i = 0; i < missing.length; i += 50) {
    const batch = missing.slice(i, i + 50);
    const qs = new URLSearchParams({ action: "query", prop: "imageinfo", iiprop: "url", titles: batch.map((n) => `File:${n}.gif`).join("|"),
      redirects: "1", format: "json", formatversion: "2" });
    const data = await (await fetch(`${API}?${qs}`, { headers: { "User-Agent": USER_AGENT } })).json();
    const alias = new Map();
    for (const x of data.query.normalized ?? []) alias.set(x.to, x.from);
    for (const x of data.query.redirects ?? []) alias.set(x.to, alias.get(x.from) ?? x.from);
    const byLower = new Map(batch.map((n) => [n.toLowerCase(), n]));
    for (const p of data.query.pages) {
      const url = p.imageinfo?.[0]?.url;
      const asked = (alias.get(p.title) ?? p.title).replace(/^File:/, "").replace(/\.gif$/, "");
      const name = byLower.get(asked.toLowerCase()) ?? asked;
      if (!url) { console.error(`sem ícone no TibiaWiki: ${name}`); continue; }
      const res = await fetch(url, { headers: { "User-Agent": USER_AGENT } });
      if (!res.ok) continue;
      const file = `/icons/items/${slug(name)}.webp`;
      await writeFile(`public${file}`, await sharp(Buffer.from(await res.arrayBuffer()), { animated: false }).webp({ lossless: true }).toBuffer());
      out[name] = file;
      await sleep(250);
    }
    await sleep(1500);
  }
  return out;
}

async function main() {
  const { routes } = JSON.parse(await readFile("data/tibiaroute/routes.json", "utf8"));
  const places = JSON.parse(await readFile("data/tibiawiki/hunting-places.json", "utf8")).items;
  const bySpot = new Map();
  const unmatched = [];
  for (const r of routes) {
    if (!r.kit) continue;
    const place = placeFor(r, places);
    if (!place) { unmatched.push(r.name); continue; }
    const key = slug(place.title);
    if (!bySpot.has(key)) bySpot.set(key, []);
    bySpot.get(key).push(r.kit);
  }
  const kits = Object.fromEntries([...bySpot].sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => [k, merge(v)]));
  const names = new Set();
  for (const k of Object.values(kits)) {
    for (const s of k.supplies) s.items.forEach((n) => names.add(n));
    k.trinkets.forEach((n) => names.add(n));
    k.valuable.forEach((v) => names.add(v.name));
  }
  const icons = await ensureIcons([...names].sort());
  await writeFile("data/tibiawiki/kit-icons.json", JSON.stringify(Object.fromEntries(Object.entries(icons).sort()), null, 1) + "\n");
  await writeFile("data/spot-kits.json", JSON.stringify(kits, null, 1) + "\n");
  console.error(`${Object.keys(kits).length} spots com kit; ${unmatched.length} hunts sem spot: ${unmatched.join(", ")}; ${Object.keys(icons).length}/${names.size} ícones.`);
}

main().catch((e) => { console.error(e); process.exit(1); });
