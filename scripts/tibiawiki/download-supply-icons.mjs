#!/usr/bin/env node
// Baixa do TibiaWiki os ícones dos suprimentos (poções, runas, trinkets) que aparecem em "Suprimentos recomendados",
// converte para webp e grava o índice em data/tibiawiki/supplies.json. Arte do Tibia © CipSoft.
// Uso: NODE_USE_ENV_PROXY=1 node scripts/tibiawiki/download-supply-icons.mjs

import { writeFile } from "node:fs/promises";
import sharp from "sharp";

const API = "https://tibia.fandom.com/api.php";
const USER_AGENT = "LootLedger-importer/0.1 (community project)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

const POTIONS = ["Mana", "Strong Mana", "Great Mana", "Ultimate Mana", "Health", "Strong Health", "Great Health", "Ultimate Health",
  "Supreme Health", "Great Spirit", "Ultimate Spirit", "Bullseye", "Berserk", "Mastermind"].map((p) => `${p} Potion`);
const RUNES = ["Avalanche", "Great Fireball", "Thunderstorm", "Stone Shower", "Sudden Death", "Energy Bomb", "Fire Bomb", "Poison Bomb",
  "Wild Growth", "Magic Wall", "Icicle", "Fireball", "Explosion", "Heavy Magic Missile", "Holy Missile", "Paralyse", "Ultimate Healing",
  "Intense Healing", "Soulfire", "Energy Wall", "Fire Wall"].map((r) => `${r} Rune`);
const OTHER = ["Scarab Ocarina", "Sun Catcher", "Moon Mirror", "Bone Fiddle", "Conch Shell Horn", "Starlight Vial", "Lit Torch",
  "Spirit Container", "Diamond Arrow", "Spectral Bolt", "Crystalline Arrow", "Prismatic Bolt", "Assassin Star", "Royal Star"];
const NAMES = [...POTIONS, ...RUNES, ...OTHER];

async function main() {
  const index = {};
  for (let i = 0; i < NAMES.length; i += 50) {
    const batch = NAMES.slice(i, i + 50);
    const qs = new URLSearchParams({ action: "query", prop: "imageinfo", iiprop: "url", titles: batch.map((n) => `File:${n}.gif`).join("|"),
      redirects: "1", format: "json", formatversion: "2" });
    const data = await (await fetch(`${API}?${qs}`, { headers: { "User-Agent": USER_AGENT } })).json();
    const alias = new Map();
    for (const n of data.query.normalized ?? []) alias.set(n.to, n.from);
    for (const r of data.query.redirects ?? []) alias.set(r.to, alias.get(r.from) ?? r.from);
    for (const p of data.query.pages) {
      const url = p.imageinfo?.[0]?.url;
      const name = (alias.get(p.title) ?? p.title).replace(/^File:/, "").replace(/\.gif$/, "");
      if (!url) { console.error(`sem imagem: ${name}`); continue; }
      const res = await fetch(url, { headers: { "User-Agent": USER_AGENT } });
      if (!res.ok) { console.error(`HTTP ${res.status}: ${name}`); continue; }
      const out = await sharp(Buffer.from(await res.arrayBuffer()), { animated: false }).webp({ lossless: true }).toBuffer();
      const path = `/icons/supplies/${slug(name)}.webp`;
      await writeFile(`public${path}`, out);
      index[name] = path;
      await sleep(250);
    }
    await sleep(1500);
  }
  const sorted = Object.fromEntries(Object.entries(index).sort(([a], [b]) => a.localeCompare(b)));
  await writeFile("data/tibiawiki/supplies.json", JSON.stringify(sorted, null, 1) + "\n");
  console.error(`${Object.keys(sorted).length} de ${NAMES.length} ícones.`);
}

main().catch((e) => { console.error(e); process.exit(1); });
