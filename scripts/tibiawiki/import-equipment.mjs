#!/usr/bin/env node
// Importa do TibiaWiki os equipamentos que vão no inventário (10 slots), com level, vocação, armor, resistências
// e imbuement slots, e baixa os ícones oficiais para public/icons/equipment/*.webp.
// Grava data/tibiawiki/equipment.json. Arte © CipSoft; dados do TibiaWiki (CC-BY-SA).
// Uso: NODE_USE_ENV_PROXY=1 node scripts/tibiawiki/import-equipment.mjs [--no-images]

import { existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import sharp from "sharp";

const API = "https://tibia.fandom.com/api.php";
const USER_AGENT = "LootLedger-importer/0.1 (community project)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

/** Slot do Loot Ledger -> categorias do TibiaWiki. */
const SLOT_CATEGORIES = {
  head: ["Head Slot Items"],
  neck: ["Neck Slot Items"],
  backpack: ["Backpacks"],
  armor: ["Body Slot Items"],
  weapon: ["Weapon Hand Slot Items", "Both Hands Slot Items"],
  shield: ["Shield Hand Slot Items", "Quivers"],
  legs: ["Legs Slot Items"],
  feet: ["Feet Slot Items"],
  ring: ["Finger Slot Items"],
  ammo: ["Ammunition", "Extra Slot Items"],
};

const ELEMENTS = ["physical", "fire", "ice", "energy", "earth", "holy", "death", "drown", "lifedrain", "manadrain"];
const VOCS = ["knight", "paladin", "sorcerer", "druid", "monk"];

async function api(params) {
  const qs = new URLSearchParams({ format: "json", formatversion: "2", ...params });
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(`${API}?${qs}`, { headers: { "User-Agent": USER_AGENT } });
    if (res.ok) return res.json();
    if (attempt >= 3) throw new Error(`HTTP ${res.status}`);
    await sleep(3000 * (attempt + 1));
  }
}

async function categoryMembers(cat) {
  const out = [];
  let cont = {};
  do {
    const d = await api({ action: "query", list: "categorymembers", cmtitle: `Category:${cat}`, cmlimit: "500", cmnamespace: "0", ...cont });
    out.push(...d.query.categorymembers.map((m) => m.title));
    cont = d.continue ?? null;
    await sleep(1200);
  } while (cont);
  return out;
}

/** Campos `| chave = valor` do infobox. */
export function infobox(text) {
  const fields = {};
  for (const m of text.matchAll(/^\|\s*([a-z_]+)\s*=\s*(.*)$/gm)) fields[m[1]] = m[2].trim();
  return fields;
}

const clean = (v) => (v ?? "").replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, "$1").replace(/<[^>]+>/g, " ").replace(/\{\{[^}]*\}\}/g, "").trim();

/** "physical +3%, fire +10%" -> { physical: 3, fire: 10 } (negativos também). */
export function parseResist(v) {
  const out = {};
  for (const m of clean(v).matchAll(/([a-z ]+?)\s*([+-]\d+(?:\.\d+)?)%/gi)) {
    const key = m[1].trim().toLowerCase().replace(/\s+/g, "");
    const el = key === "lifedrain" || key === "lifeleech" ? "lifedrain" : key === "manadrain" ? "manadrain" : key;
    if (ELEMENTS.includes(el)) out[el] = (out[el] ?? 0) + Number(m[2]);
  }
  return out;
}

/** "knights and paladins" -> ["knight","paladin"]; vazio/"none" -> todas. */
export function parseVocations(v) {
  const s = clean(v).toLowerCase();
  const found = VOCS.filter((voc) => s.includes(voc));
  return found.length ? found : [];
}

const int = (v) => {
  const m = clean(v).match(/-?\d+/);
  return m ? Number(m[0]) : null;
};

export function toItem(title, slot, f) {
  return {
    name: f.name ? clean(f.name) : title,
    slot,
    type: clean(f.primarytype) || null,
    level: int(f.levelrequired),
    vocations: parseVocations(f.vocrequired),
    armor: int(f.armor),
    attack: int(f.attack),
    defense: int(f.defense),
    imbueSlots: int(f.imbueslots) ?? 0,
    tier: int(f.upgradeclass),
    resist: parseResist(f.resist),
    attrib: clean(f.attrib) || null,
    twoHanded: /two-handed/i.test(f.hands ?? "") || undefined,
  };
}

async function main() {
  const withImages = !process.argv.includes("--no-images");
  const bySlot = new Map(); // título -> slot (o primeiro slot encontrado vence)
  for (const [slot, cats] of Object.entries(SLOT_CATEGORIES)) {
    for (const c of cats) for (const t of await categoryMembers(c)) if (!bySlot.has(t)) bySlot.set(t, slot);
    console.error(`${slot}: ${[...bySlot.values()].filter((s) => s === slot).length}`);
  }
  const titles = [...bySlot.keys()];
  const items = [];
  for (let i = 0; i < titles.length; i += 50) {
    const d = await api({
      action: "query", prop: "revisions", rvprop: "content", rvslots: "main", redirects: "1",
      titles: titles.slice(i, i + 50).join("|"),
    });
    for (const p of d.query.pages) {
      const text = p.revisions?.[0]?.slots?.main?.content;
      if (!text || !/\{\{Infobox Object/i.test(text)) continue;
      const f = infobox(text);
      if (/deprecated|discontinued/i.test(f.status ?? "")) continue;
      items.push(toItem(p.title, bySlot.get(p.title) ?? bySlot.get(f.name) ?? "ammo", f));
    }
    await sleep(1200);
  }
  // Os itens de duas mãos ocupam a arma e bloqueiam o escudo.
  const both = new Set(await categoryMembers("Both Hands Slot Items"));
  for (const it of items) if (both.has(it.name)) it.twoHanded = true;

  items.sort((a, b) => a.slot.localeCompare(b.slot) || a.name.localeCompare(b.name));
  if (withImages) await downloadIcons(items);
  const ok = items.filter((it) => it.icon);
  await writeFile(
    "data/tibiawiki/equipment.json",
    JSON.stringify(
      {
        source: "https://tibia.fandom.com",
        license: "Dados do TibiaWiki (CC-BY-SA). Ícones e sprites © CipSoft GmbH.",
        fetchedAt: new Date().toISOString(),
        count: ok.length,
        items: ok,
      },
      null,
      0,
    ) + "\n",
  );
  console.error(`OK: ${ok.length} itens (${items.length - ok.length} sem ícone).`);
}

async function downloadIcons(items) {
  await mkdir("public/icons/equipment", { recursive: true });
  const files = items.flatMap((it) => [`${it.name}.gif`, `${it.name}.png`]);
  const info = new Map();
  for (let i = 0; i < files.length; i += 50) {
    const d = await api({ action: "query", prop: "imageinfo", iiprop: "url", redirects: "1", titles: files.slice(i, i + 50).map((f) => `File:${f}`).join("|") });
    const alias = new Map();
    for (const n of d.query.normalized ?? []) alias.set(n.to, n.from);
    for (const r of d.query.redirects ?? []) alias.set(r.to, alias.get(r.from) ?? r.from);
    for (const p of d.query.pages) {
      const url = p.imageinfo?.[0]?.url;
      if (url) info.set((alias.get(p.title) ?? p.title).replace(/^File:/, ""), url);
    }
    await sleep(1200);
  }
  let n = 0;
  for (const it of items) {
    const url = info.get(`${it.name}.gif`) ?? info.get(`${it.name}.png`);
    if (!url) continue;
    const target = `/icons/equipment/${slug(it.name)}.webp`;
    if (!existsSync(`public${target}`)) {
      try {
        const res = await fetch(url, { headers: { "User-Agent": USER_AGENT } });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        // primeiro quadro, recortado na área útil (o desenho ocupa só parte do quadro de 32 px)
        const buf = await sharp(Buffer.from(await res.arrayBuffer()), { animated: false }).trim({ threshold: 0 }).webp({ lossless: true }).toBuffer();
        await writeFile(`public${target}`, buf);
        await sleep(200);
      } catch (e) {
        console.error(`  falhou: ${it.name} (${e.message})`);
        continue;
      }
    }
    it.icon = target;
    if (++n % 200 === 0) console.error(`  ${n} ícones`);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((e) => { console.error(e); process.exit(1); });
}
