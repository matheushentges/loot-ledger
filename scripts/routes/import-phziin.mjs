#!/usr/bin/env node
// Importa as rotas de hunt do phziin (phziin.com.br/ferramentas/hunting-places), com autorização do autor do site.
// Lê a lista de hunts, baixa os arquivos de rota indicados nela (1,5 s entre requisições) e grava
// data/phziin/routes.json com a rota dentro da hunt (mapPath) e o caminho até ela (wayPath).
// Uso: node scripts/routes/import-phziin.mjs   (com proxy: NODE_USE_ENV_PROXY=1)

import { mkdir, writeFile } from "node:fs/promises";

const BASE = "https://www.phziin.com.br/assets/hunting-places-data/v1";
const PAGE = "https://www.phziin.com.br/ferramentas/hunting-places";
const USER_AGENT = "LootLedger-importer/0.1 (community project)";
const DELAY_MS = 1500;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getJson(url) {
  const res = await fetch(url, { headers: { "User-Agent": USER_AGENT } });
  if (!res.ok) throw new Error(`HTTP ${res.status} em ${url}`);
  return res.json();
}

/** Só o que o Loot Ledger usa de um trajeto: andares, pontos e marcadores. */
function slimPath(p) {
  if (!p?.paths?.length) return null;
  return {
    paths: p.paths.map((s) => ({ floor: s.floor, points: (s.routes ?? []).map((r) => [r.x, r.y]) })),
    markers: (p.markers ?? [])
      .filter((m) => !m.isDeleted)
      .map((m) => ({ x: m.x, y: m.y, z: m.floor, icon: m.icon, ...(m.description ? { description: m.description } : {}) })),
  };
}

export function toRecord(r) {
  return {
    slug: r.slug,
    name: r.name,
    vocations: r.vocations ?? [],
    level: typeof r.level === "number" ? r.level : null,
    rawExp: r.rawExp ?? null,
    profit: r.profit ?? null,
    creatures: r.creatures ?? [],
    route: slimPath(r.mapPath),
    way: slimPath(r.wayPath),
  };
}

async function main() {
  const { hunts } = await getJson(`${BASE}/hunts.json`);
  const files = [...new Set(hunts.map((h) => h.route_file).filter(Boolean))];
  console.error(`${hunts.length} hunts, ${files.length} arquivos de rota.`);
  const routes = new Map();
  for (const f of files) {
    await sleep(DELAY_MS);
    const data = await getJson(`${BASE}/${encodeURIComponent(f)}`);
    for (const r of data.routes ? Object.values(data.routes) : [data]) routes.set(r.slug, toRecord(r));
  }
  const list = [...routes.values()].sort((a, b) => a.slug.localeCompare(b.slug));
  await mkdir("data/phziin", { recursive: true });
  await writeFile(
    "data/phziin/routes.json",
    JSON.stringify(
      {
        source: PAGE,
        license: "Usado com autorização do autor do phziin. Mapa e marcas do Tibia © CipSoft.",
        fetchedAt: new Date().toISOString(),
        count: list.length,
        routes: list,
      },
      null,
      1,
    ) + "\n",
  );
  console.error(`OK: ${list.length} rotas em data/phziin/routes.json.`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((e) => { console.error(e); process.exit(1); });
}
