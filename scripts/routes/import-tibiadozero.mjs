#!/usr/bin/env node
// Importa as rotas de hunt do TibiaDoZero (tibiadozero.com.br), com autorização do autor do site.
// Lista as hunts pelo sitemap, lê os dados de cada página (payload RSC do Next.js) e grava
// data/tibiadozero/hunts.json só com os campos usados pelo Loot Ledger. Espera 1,5 s entre requisições.
// Uso: node scripts/routes/import-tibiadozero.mjs   (com proxy: NODE_USE_ENV_PROXY=1)

import { mkdir, writeFile } from "node:fs/promises";

const BASE = "https://tibiadozero.com.br";
const USER_AGENT = "LootLedger-importer/0.1 (community project)";
const DELAY_MS = 1500;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Extrai o objeto JSON que começa em `start` (o texto pode vir escapado dentro do payload). */
function readObject(text, start) {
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

export function extractHunt(payload, slug) {
  const key = `"slug":"${slug}"`;
  let at = payload.indexOf(key);
  while (at !== -1) {
    const start = payload.lastIndexOf('{"name"', at);
    if (start !== -1) {
      try {
        const obj = readObject(payload, start);
        if (obj?.slug === slug && obj.route) return obj;
      } catch {
        // objeto parcial; tenta a próxima ocorrência
      }
    }
    at = payload.indexOf(key, at + key.length);
  }
  return null;
}

const names = (list) => (Array.isArray(list) ? list.map((x) => x?.name).filter(Boolean) : []);

export function toRecord(h) {
  return {
    slug: h.slug,
    name: h.name,
    url: `${BASE}/hunts/${h.slug}`,
    vocations: h.vocations ?? [],
    teamSize: h.teamSize ?? null,
    level: typeof h.level === "number" ? h.level : null,
    rawExp: h.rawExp ?? null,
    profit: h.profit ?? null,
    creatures: names(h.creatures),
    imbues: names(h.imbues),
    supplies: names(h.supplies),
    trinket: h.trinket?.name ?? null,
    requirements: (h.requirements ?? []).map((r) => r?.text).filter(Boolean),
    center: h.centerX ? { x: h.centerX, y: h.centerY, z: h.floor } : null,
    waypoints: (h.route?.waypoints ?? []).map((w) => ({ x: w.x, y: w.y, z: w.floor, type: w.type, ...(w.label ? { label: w.label } : {}) })),
  };
}

async function get(url, headers = {}) {
  const res = await fetch(url, { headers: { "User-Agent": USER_AGENT, ...headers } });
  if (!res.ok) throw new Error(`HTTP ${res.status} em ${url}`);
  return res.text();
}

async function main() {
  const sitemap = await get(`${BASE}/sitemap.xml`);
  const slugs = [...new Set([...sitemap.matchAll(/<loc>https:\/\/tibiadozero\.com\.br\/hunts\/([^<]+)<\/loc>/g)].map((m) => m[1]))];
  console.error(`${slugs.length} hunts no sitemap.`);
  const hunts = [];
  const failed = [];
  for (const [i, slug] of slugs.entries()) {
    await sleep(DELAY_MS);
    try {
      const payload = await get(`${BASE}/hunts/${slug}`, { RSC: "1" });
      const h = extractHunt(payload, slug);
      if (!h) throw new Error("dados da hunt não encontrados");
      hunts.push(toRecord(h));
    } catch (e) {
      failed.push({ slug, error: e.message });
    }
    if ((i + 1) % 25 === 0) console.error(`  ${i + 1}/${slugs.length}`);
  }
  await mkdir("data/tibiadozero", { recursive: true });
  await writeFile(
    "data/tibiadozero/hunts.json",
    JSON.stringify(
      {
        source: BASE,
        license: "Usado com autorização do autor do TibiaDoZero. Mapa e marcas do Tibia © CipSoft.",
        fetchedAt: new Date().toISOString(),
        count: hunts.length,
        failed,
        hunts,
      },
      null,
      1,
    ) + "\n",
  );
  console.error(`OK: ${hunts.length} hunts, ${failed.length} falhas.`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((e) => { console.error(e); process.exit(1); });
}
