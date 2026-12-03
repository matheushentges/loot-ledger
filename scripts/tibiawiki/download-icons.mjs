#!/usr/bin/env node
// Baixa ícones de charms e runas (endereços oficiais via API do TibiaWiki) para public/icons/.
// Arte do Tibia © CipSoft. Uso: node scripts/tibiawiki/download-icons.mjs

import { mkdir, writeFile } from "node:fs/promises";

const API = "https://tibia.fandom.com/api.php";
const USER_AGENT = "LootLedger-importer/0.1 (community project)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** arquivo no TibiaWiki -> caminho em public/ */
const FILES = {
  "Major Charm Points Icon.png": "icons/charms/major.webp",
  "Minor Charm Points Icon.png": "icons/charms/minor.webp",
  "Wound.png": "icons/charms/wound.webp",
  "Enflame.png": "icons/charms/enflame.webp",
  "Freeze.png": "icons/charms/freeze.webp",
  "Zap.png": "icons/charms/zap.webp",
  "Poison.png": "icons/charms/poison.webp",
  "Curse (Charm).png": "icons/charms/curse.webp",
  "Divine Wrath.png": "icons/charms/divine-wrath.webp",
  "Low Blow.png": "icons/charms/low-blow.webp",
  "Numb.png": "icons/charms/numb.webp",
  "Void Inversion.png": "icons/charms/void-inversion.webp",
  "Vampiric Embrace.png": "icons/charms/vampiric-embrace.webp",
  "Avalanche Rune.gif": "icons/runes/avalanche.webp",
  "Great Fireball Rune.gif": "icons/runes/great-fireball.webp",
  "Thunderstorm Rune.gif": "icons/runes/thunderstorm.webp",
  "Stone Shower Rune.gif": "icons/runes/stone-shower.webp",
  "Sudden Death Rune.gif": "icons/runes/sudden-death.webp",
};

async function main() {
  await mkdir("public/icons/charms", { recursive: true });
  await mkdir("public/icons/runes", { recursive: true });
  const titles = Object.keys(FILES).map((f) => `File:${f}`).join("|");
  const url = `${API}?${new URLSearchParams({ action: "query", prop: "imageinfo", iiprop: "url", titles, format: "json", formatversion: "2" })}`;
  const data = await (await fetch(url, { headers: { "User-Agent": USER_AGENT } })).json();
  let ok = 0;
  for (const page of data.query.pages) {
    const src = page.imageinfo?.[0]?.url;
    const name = page.title.replace(/^File:/, "");
    const target = FILES[name];
    if (!src || !target) { console.error(`sem imagem: ${page.title}`); continue; }
    await sleep(250);
    const res = await fetch(src, { headers: { "User-Agent": USER_AGENT } });
    if (!res.ok) { console.error(`falhou: ${name} (${res.status})`); continue; }
    await writeFile(`public/${target}`, Buffer.from(await res.arrayBuffer()));
    ok++;
  }
  console.error(`OK: ${ok}/${Object.keys(FILES).length} ícones em public/icons.`);
}

main().catch((e) => { console.error(e); process.exit(1); });
