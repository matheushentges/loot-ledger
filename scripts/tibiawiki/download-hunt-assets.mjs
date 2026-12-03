#!/usr/bin/env node
// Baixa do TibiaWiki (endereços oficiais via API) os ícones de imbuements, elementos e itens de loot,
// converte para webp e grava um índice em data/tibiawiki/assets.json. Arte do Tibia © CipSoft.
// Uso: node scripts/tibiawiki/download-hunt-assets.mjs

import { mkdir, readFile, writeFile } from "node:fs/promises";
import sharp from "sharp";

const API = "https://tibia.fandom.com/api.php";
const USER_AGENT = "LootLedger-importer/0.1 (community project)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

const IMBUEMENTS = [
  "Scorch", "Frost", "Electrify", "Venom", "Reap", "Strike", "Vampirism", "Void",
  "Dragon Hide", "Quara Scale", "Epiphany", "Cloud Fabric", "Snake Skin", "Lich Shroud", "Demon Presence",
];
const ELEMENTS = {
  physical: "Bestiary Physical Icon Big.gif",
  fire: "Burning Icon Big.gif",
  ice: "Freezing Icon Big.gif",
  energy: "Electrified Icon Big.gif",
  earth: "Poisoned Icon Big.gif",
  holy: "Dazzled Icon Big.gif",
  death: "Cursed Icon Big.gif",
  drown: "Drowning Icon Big.gif",
  lifedrain: "Life Drain Icon.gif",
  manadrain: "Mana Drain Icon.gif",
};

async function imageInfo(files) {
  const out = new Map();
  for (let i = 0; i < files.length; i += 50) {
    const titles = files.slice(i, i + 50).map((f) => `File:${f}`).join("|");
    const qs = new URLSearchParams({ action: "query", prop: "imageinfo", iiprop: "url|size", titles, redirects: "1", format: "json", formatversion: "2" });
    const data = await (await fetch(`${API}?${qs}`, { headers: { "User-Agent": USER_AGENT } })).json();
    // títulos normalizados (underscore -> espaço) e redirecionamentos
    const alias = new Map();
    for (const n of data.query.normalized ?? []) alias.set(n.to, n.from);
    for (const r of data.query.redirects ?? []) alias.set(r.to, alias.get(r.from) ?? r.from);
    for (const p of data.query.pages) {
      const ii = p.imageinfo?.[0];
      if (!ii) continue;
      const asked = (alias.get(p.title) ?? p.title).replace(/^File:/, "");
      out.set(asked, ii);
      out.set(p.title.replace(/^File:/, ""), ii);
    }
    await sleep(1500);
  }
  return out;
}

async function download(src, target, { maxWidth } = {}) {
  const res = await fetch(src, { headers: { "User-Agent": USER_AGENT } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  let img = sharp(Buffer.from(await res.arrayBuffer()), { animated: false });
  if (maxWidth) img = img.resize({ width: maxWidth, withoutEnlargement: true });
  const { data, info } = await img.webp({ quality: maxWidth ? 78 : 90, lossless: !maxWidth }).toBuffer({ resolveWithObject: true });
  await writeFile(`public${target}`, data);
  await sleep(250);
  return { width: info.width, height: info.height };
}

async function fetchGroup(label, entries, opts) {
  const info = await imageInfo(entries.map((e) => e.file));
  const out = {};
  let ok = 0;
  for (const e of entries) {
    const ii = info.get(e.file);
    if (!ii) { console.error(`  sem imagem: ${e.file}`); continue; }
    try {
      const size = await download(ii.url, e.target, opts);
      out[e.key] = { path: e.target, ...size, source: ii.descriptionurl ?? null };
      ok++;
    } catch (err) {
      console.error(`  falhou: ${e.file} (${err.message})`);
    }
  }
  console.error(`${label}: ${ok}/${entries.length}`);
  return out;
}

async function main() {
  for (const d of ["imbuements", "elements", "items"]) await mkdir(`public/icons/${d}`, { recursive: true });
  const places = JSON.parse(await readFile("data/tibiawiki/hunting-places.json", "utf8")).items;

  const imbuements = await fetchGroup(
    "Imbuements",
    IMBUEMENTS.map((n) => ({ key: n, file: `${n}.png`, target: `/icons/imbuements/${slug(n)}.webp` })),
  );
  const elements = await fetchGroup(
    "Elementos",
    Object.entries(ELEMENTS).map(([k, file]) => ({ key: k, file, target: `/icons/elements/${k}.webp` })),
  );
  const itemNames = [...new Set(places.flatMap((p) => p.bestLoot ?? []))].sort();
  const items = await fetchGroup(
    "Itens",
    itemNames.map((n) => ({ key: n, file: `${n}.gif`, target: `/icons/items/${slug(n)}.webp` })),
  );
  const manifest = {
    source: "https://tibia.fandom.com",
    license: "Ícones e sprites © CipSoft GmbH",
    fetchedAt: new Date().toISOString(),
    imbuements,
    elements,
    items,
  };
  await writeFile("data/tibiawiki/assets.json", JSON.stringify(manifest, null, 1) + "\n");
  console.error("OK: data/tibiawiki/assets.json");
}

main().catch((e) => { console.error(e); process.exit(1); });
