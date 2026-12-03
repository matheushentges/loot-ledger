#!/usr/bin/env node
// Baixa do TibiaWiki as imagens de bosses e criaturas que não estão em creatures.json (o boostado do dia pode ser
// qualquer um). Salva em public/creatures/ e grava o índice data/tibiawiki/extra-images.json { "nome": "/creatures/x.webp" }.
// Arte do Tibia © CipSoft. Uso: node scripts/tibiawiki/download-extra-images.mjs
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { imageSlug } from "./download-creature-images.mjs";

const API = "https://tibia.fandom.com/api.php";
const USER_AGENT = "LootLedger-importer/0.1 (community project)";
const OUT = "data/tibiawiki/extra-images.json";
const DIR = "public/creatures";
const CATEGORIES = ["Category:Bosses", "Category:Creatures"];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const exists = (p) => stat(p).then(() => true, () => false);

async function api(params) {
  await sleep(250);
  const res = await fetch(`${API}?${new URLSearchParams({ format: "json", ...params })}`, { headers: { "User-Agent": USER_AGENT } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

async function members(cat) {
  const out = [];
  let cont = {};
  do {
    const j = await api({ action: "query", list: "categorymembers", cmtitle: cat, cmlimit: "500", cmnamespace: "0", ...cont });
    out.push(...j.query.categorymembers.map((m) => m.title));
    cont = j.continue ?? null;
  } while (cont);
  return out;
}

async function main() {
  const known = JSON.parse(await readFile("data/tibiawiki/creatures.json", "utf8")).creatures;
  const index = (await exists(OUT)) ? JSON.parse(await readFile(OUT, "utf8")) : {};
  const titles = new Set();
  for (const c of CATEGORIES) for (const t of await members(c)) titles.add(t);
  const todo = [...titles].filter((t) => !known[t.toLowerCase()]?.image && !index[t.toLowerCase()]);
  console.error(`${titles.size} páginas, ${todo.length} sem imagem local`);
  let ok = 0;
  for (let i = 0; i < todo.length; i += 50) {
    const batch = todo.slice(i, i + 50);
    const j = await api({ action: "query", titles: batch.map((t) => `File:${t}.gif`).join("|"), prop: "imageinfo", iiprop: "url" });
    const norm = new Map((j.query.normalized ?? []).map((n) => [n.to, n.from]));
    for (const p of Object.values(j.query.pages)) {
      const url = p.imageinfo?.[0]?.url;
      if (!url) continue;
      const name = (norm.get(p.title) ?? p.title).replace(/^File:/, "").replace(/\.gif$/, "").replace(/_/g, " ");
      const slug = imageSlug(name);
      const target = `${DIR}/${slug}.webp`;
      if (!(await exists(target))) {
        await sleep(250);
        const res = await fetch(url, { headers: { "User-Agent": USER_AGENT, Accept: "image/webp,image/*" } });
        if (!res.ok || !(res.headers.get("content-type") ?? "").startsWith("image/")) continue;
        await writeFile(target, Buffer.from(await res.arrayBuffer()));
      }
      index[name.toLowerCase()] = `/creatures/${slug}.webp`;
      ok++;
    }
    console.error(`  ${Math.min(i + 50, todo.length)}/${todo.length}`);
  }
  await mkdir("data/tibiawiki", { recursive: true });
  const sorted = Object.fromEntries(Object.entries(index).sort(([a], [b]) => a.localeCompare(b)));
  await writeFile(OUT, JSON.stringify(sorted, null, 0) + "\n");
  console.error(`OK: ${ok} imagens novas no índice (${Object.keys(sorted).length} no total).`);
}
main().catch((e) => { console.error(e); process.exit(1); });
