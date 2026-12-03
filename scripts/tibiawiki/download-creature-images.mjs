#!/usr/bin/env node
// Baixa as imagens das criaturas (endereços oficiais vindos da API do TibiaWiki) para public/creatures/,
// porque o Fandom não permite exibir as imagens diretamente em outros sites (hotlink).
// Arte do Tibia © CipSoft. Rode depois do import-creatures.mjs.
//
// Uso: node scripts/tibiawiki/download-creature-images.mjs

import { mkdir, readFile, stat, writeFile } from "node:fs/promises";

const FILE = "data/tibiawiki/creatures.json";
const DIR = "public/creatures";
const USER_AGENT = "LootLedger-importer/0.1 (community project)";
const DELAY_MS = 250;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** @param {string} name */
export const imageSlug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

async function exists(p) {
  try { await stat(p); return true; } catch { return false; }
}

async function main() {
  const data = JSON.parse(await readFile(FILE, "utf8"));
  await mkdir(DIR, { recursive: true });
  let done = 0, failed = 0, skipped = 0;
  const entries = Object.values(data.creatures);
  for (const c of entries) {
    const src = c.sourceImage ?? c.image;
    if (!src || !src.startsWith("http")) { if (c.image?.startsWith("/creatures/")) skipped++; continue; }
    const slug = imageSlug(c.name);
    const target = `${DIR}/${slug}.webp`;
    if (!(await exists(target))) {
      await sleep(DELAY_MS);
      const res = await fetch(src, { headers: { "User-Agent": USER_AGENT, Accept: "image/webp,image/*" } });
      if (!res.ok || !(res.headers.get("content-type") ?? "").startsWith("image/")) { failed++; continue; }
      await writeFile(target, Buffer.from(await res.arrayBuffer()));
    }
    c.sourceImage = src;
    c.image = `/creatures/${slug}.webp`;
    done++;
    if (done % 100 === 0) console.error(`  ${done}/${entries.length}`);
  }
  await writeFile(FILE, JSON.stringify(data) + "\n");
  console.error(`OK: ${done} imagens em ${DIR} (${failed} falharam, ${skipped} já locais).`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((e) => { console.error(e); process.exit(1); });
}
