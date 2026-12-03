#!/usr/bin/env node
// Importa do TibiaWiki (API oficial do MediaWiki) os dados das criaturas citadas nos hunting places:
// HP, XP, efetividade por elemento, dano máximo, classe do bestiário e o endereço da imagem.
// Conteúdo do TibiaWiki: CC-BY-SA 3.0. Imagens: arte do Tibia © CipSoft, hospedadas pelo TibiaWiki.
//
// Uso: node scripts/tibiawiki/import-creatures.mjs   (rode antes o import-hunting-places.mjs)

import { readFile, writeFile } from "node:fs/promises";

const API = "https://tibia.fandom.com/api.php";
const WIKI = "https://tibia.fandom.com/wiki/";
const USER_AGENT = "LootLedger-importer/0.1 (community project)";
const DELAY_MS = 1500;
const BATCH = 50;
const PLACES = "data/tibiawiki/hunting-places.json";
const OUT = "data/tibiawiki/creatures.json";

export const ELEMENTS = ["physical", "earth", "fire", "energy", "ice", "holy", "death"];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function api(params) {
  const url = `${API}?${new URLSearchParams({ format: "json", formatversion: "2", ...params })}`;
  for (let attempt = 1; attempt <= 3; attempt++) {
    const res = await fetch(url, { headers: { "User-Agent": USER_AGENT } });
    if (res.ok) return res.json();
    if (attempt === 3) throw new Error(`HTTP ${res.status} em ${url}`);
    await sleep(DELAY_MS * attempt * 2);
  }
}

/** Campos de primeiro nível de um template ({{Infobox Creature ...}}).
 * @param {string} text @param {string} name @returns {Record<string, string> | null} */
export function templateFields(text, name) {
  const start = text.indexOf(`{{${name}`);
  if (start === -1) return null;
  let depth = 0, end = -1;
  for (let i = start; i < text.length - 1; i++) {
    if (text[i] === "{" && text[i + 1] === "{") { depth++; i++; }
    else if (text[i] === "}" && text[i + 1] === "}") { depth--; i++; if (depth === 0) { end = i + 1; break; } }
  }
  const body = text.slice(start + 2, end - 2);
  const parts = [];
  let buf = "", d = 0;
  for (let j = 0; j < body.length; j++) {
    const two = body.slice(j, j + 2);
    if (two === "{{" || two === "[[") { d++; buf += two; j++; continue; }
    if (two === "}}" || two === "]]") { d--; buf += two; j++; continue; }
    if (body[j] === "|" && d === 0) { parts.push(buf); buf = ""; continue; }
    buf += body[j];
  }
  parts.push(buf);
  /** @type {Record<string, string>} */
  const fields = {};
  for (const p of parts.slice(1)) {
    const eq = p.indexOf("=");
    if (eq > -1) fields[p.slice(0, eq).trim()] = p.slice(eq + 1).trim();
  }
  return fields;
}

const int = (v) => {
  const m = String(v ?? "").replace(/[,.](?=\d{3}\b)/g, "").match(/-?\d+/);
  return m ? Number(m[0]) : null;
};
const pct = (v) => (v == null || v === "" ? null : int(v));

/** {{Max Damage|physical=230|fire=440}} -> { physical: 230, fire: 440 } */
/** @param {string} v @returns {Record<string, number>} */
export function parseMaxDamage(v) {
  /** @type {Record<string, number>} */
  const out = {};
  for (const m of String(v ?? "").matchAll(/\|\s*(\w+)\s*=\s*([\d,.]+)/g)) {
    const n = int(m[2]);
    if (n != null) out[m[1].toLowerCase()] = n;
  }
  return out;
}

/** @param {string} title @param {string} text
 * @returns {{ name: string, url: string, hp: number|null, exp: number|null, armor: number|null, mods: Record<string, number|null>, maxDamage: Record<string, number>, bestiaryClass: string|null, isBoss: boolean, image: string|null } | null} */
export function toCreature(title, text) {
  const f = templateFields(text, "Infobox Creature");
  if (!f) return null;
  /** @type {Record<string, number|null>} */
  const mods = {};
  for (const e of ELEMENTS) mods[e] = pct(f[`${e}DmgMod`]);
  return {
    name: (f.name || title).trim(),
    url: WIKI + encodeURIComponent(title.replace(/ /g, "_")),
    hp: int(f.hp),
    exp: int(f.exp),
    armor: int(f.armor),
    mods,
    maxDamage: parseMaxDamage(f.maxdmg),
    bestiaryClass: f.bestiaryclass || null,
    isBoss: /^yes/i.test(f.isboss || ""),
    image: null,
  };
}

async function main() {
  const places = JSON.parse(await readFile(PLACES, "utf8"));
  const names = [...new Set(places.items.flatMap((p) => p.creatures.flatMap((s) => s.creatures)).filter(Boolean))].sort();
  console.error(`${names.length} criaturas citadas nos hunting places.`);

  const creatures = {};
  const missing = [];
  for (let i = 0; i < names.length; i += BATCH) {
    await sleep(DELAY_MS);
    const chunk = names.slice(i, i + BATCH);
    const data = await api({ action: "query", prop: "revisions", rvprop: "content", rvslots: "main", redirects: "1", titles: chunk.join("|") });
    // nome pedido -> título final (normalizações e redirecionamentos)
    const alias = new Map();
    for (const n of data.query.normalized ?? []) alias.set(n.to, n.from);
    for (const r of data.query.redirects ?? []) alias.set(r.to, alias.get(r.from) ?? r.from);
    for (const page of data.query.pages) {
      const asked = alias.get(page.title) ?? page.title;
      const text = page.revisions?.[0]?.slots?.main?.content;
      const c = text ? toCreature(page.title, text) : null;
      if (c) creatures[asked.toLowerCase()] = c;
      else missing.push(asked);
    }
    console.error(`  dados ${Math.min(i + BATCH, names.length)}/${names.length}`);
  }

  // imagens: arquivo "<Nome>.gif" pela API (imageinfo)
  const keys = Object.keys(creatures);
  for (let i = 0; i < keys.length; i += BATCH) {
    await sleep(DELAY_MS);
    const chunk = keys.slice(i, i + BATCH);
    const files = chunk.map((k) => `File:${creatures[k].name}.gif`);
    const data = await api({ action: "query", prop: "imageinfo", iiprop: "url", titles: files.join("|") });
    const byTitle = new Map();
    for (const n of data.query.normalized ?? []) byTitle.set(n.to, n.from);
    for (const page of data.query.pages) {
      const url = page.imageinfo?.[0]?.url;
      const file = byTitle.get(page.title) ?? page.title;
      const key = chunk[files.indexOf(file)];
      if (url && key) creatures[key].image = url;
    }
    console.error(`  imagens ${Math.min(i + BATCH, keys.length)}/${keys.length}`);
  }

  const out = {
    source: "TibiaWiki (https://tibia.fandom.com) — páginas de criaturas",
    license: "CC-BY-SA 3.0 (https://www.fandom.com/licensing). Imagens: arte do Tibia © CipSoft, hospedadas pelo TibiaWiki.",
    fetchedAt: new Date().toISOString(),
    count: keys.length,
    missing,
    creatures,
  };
  await writeFile(OUT, JSON.stringify(out) + "\n");
  console.error(`OK: ${keys.length} criaturas em ${OUT} (${missing.length} sem Infobox Creature).`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((e) => { console.error(e); process.exit(1); });
}
