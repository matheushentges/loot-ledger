#!/usr/bin/env node
// Importa os "Hunting Places" do TibiaWiki (tibia.fandom.com) via API oficial do MediaWiki.
// Conteúdo do TibiaWiki: licença CC-BY-SA. O JSON gerado herda a mesma licença (ver data/tibiawiki/README.md).
//
// Uso: node scripts/tibiawiki/import-hunting-places.mjs [--out data/tibiawiki/hunting-places.json]

import { writeFile, mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';

const API = 'https://tibia.fandom.com/api.php';
const WIKI = 'https://tibia.fandom.com/wiki/';
const CATEGORY = 'Category:Hunting_Places';
const USER_AGENT = 'LootLedger-importer/0.1 (community project)';
const DELAY_MS = 1500; // ritmo educado entre requisições
const BATCH = 50; // limite do MediaWiki para títulos por consulta

const outArg = process.argv.indexOf('--out');
const OUT = outArg > -1 ? process.argv[outArg + 1] : 'data/tibiawiki/hunting-places.json';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function api(params) {
  const url = `${API}?${new URLSearchParams({ format: 'json', formatversion: '2', ...params })}`;
  for (let attempt = 1; attempt <= 3; attempt++) {
    const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
    if (res.ok) return res.json();
    if (attempt === 3) throw new Error(`HTTP ${res.status} em ${url}`);
    await sleep(DELAY_MS * attempt * 2);
  }
}

async function listCategory() {
  const titles = [];
  let cont = {};
  do {
    const data = await api({ action: 'query', list: 'categorymembers', cmtitle: CATEGORY, cmlimit: '500', cmnamespace: '0', ...cont });
    for (const m of data.query.categorymembers) if (m.title !== 'Hunting Places') titles.push(m.title);
    cont = data.continue ?? null;
    if (cont) await sleep(DELAY_MS);
  } while (cont);
  return titles;
}

// ---------- parsing ----------
/** @param {string} text @returns {{ fields: Record<string, string>, end: number } | null} */
export function parseInfobox(text) {
  const start = text.indexOf('{{Infobox Hunt');
  if (start === -1) return null;
  // acha o fechamento balanceado do template
  let depth = 0, i = start, end = -1;
  for (; i < text.length - 1; i++) {
    if (text[i] === '{' && text[i + 1] === '{') { depth++; i++; }
    else if (text[i] === '}' && text[i + 1] === '}') { depth--; i++; if (depth === 0) { end = i + 1; break; } }
  }
  const body = text.slice(start + 2, end - 2);
  const fields = {};
  // divide em "| chave = valor" apenas no nível superior
  let buf = '', d = 0;
  const parts = [];
  for (let j = 0; j < body.length; j++) {
    const two = body.slice(j, j + 2);
    if (two === '{{' || two === '[[') { d++; buf += two; j++; continue; }
    if (two === '}}' || two === ']]') { d--; buf += two; j++; continue; }
    if (body[j] === '|' && d === 0) { parts.push(buf); buf = ''; continue; }
    buf += body[j];
  }
  parts.push(buf);
  for (const p of parts.slice(1)) {
    const eq = p.indexOf('=');
    if (eq === -1) continue;
    fields[p.slice(0, eq).trim()] = p.slice(eq + 1).trim();
  }
  return { fields, end };
}

export function parseCoords(s) {
  const out = [];
  const re = /\{\{Mapper Coords\|([\d.]+)\|([\d.]+)\|(\d+)/g;
  let m;
  while ((m = re.exec(s ?? ''))) {
    const [xa, xb = '0'] = m[1].split('.');
    const [ya, yb = '0'] = m[2].split('.');
    out.push({ x: Number(xa) * 256 + Number(xb), y: Number(ya) * 256 + Number(yb), z: Number(m[3]) });
  }
  return out;
}

export function cleanWiki(s) {
  if (!s) return null;
  let t = s
    .replace(/\{\{Mapper Coords\|[^}]*?text=([^}|]*)[^}]*\}\}/g, '$1')
    .replace(/\{\{Mapper Coords\|[^}]*\}\}/g, '')
    .replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1')
    .replace(/\{\{[^{}]*\}\}/g, '')
    .replace(/'''?/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return t || null;
}

const num = (v) => (v && /^\d+$/.test(v.trim()) ? Number(v.trim()) : null);

export function parseCreatures(text, from) {
  const rest = text.slice(from);
  const sections = [];
  let current = 'Geral';
  const lines = rest.split('\n');
  let inList = false, names = [];
  for (const line of lines) {
    const h = line.match(/^={2,4}\s*(.*?)\s*={2,4}\s*$/);
    if (h) { current = cleanWiki(h[1]) ?? current; continue; }
    if (line.includes('{{CreatureList')) { inList = true; names = []; continue; }
    if (inList) {
      if (line.trim().startsWith('}}')) {
        if (names.length) sections.push({ section: current, creatures: names });
        inList = false; continue;
      }
      const m = line.match(/^\s*\|\s*([^=|]+?)\s*$/);
      if (m) names.push(cleanWiki(m[1]));
    }
  }
  return sections;
}

export function toRecord(title, page) {
  const rev = page.revisions?.[0];
  const text = rev?.slots?.main?.content ?? '';
  const ib = parseInfobox(text);
  if (!ib) return null;
  const f = ib.fields;
  return {
    title,
    url: WIKI + encodeURIComponent(title.replace(/ /g, '_')),
    revisionId: rev?.revid ?? null,
    name: cleanWiki(f.name) ?? title,
    city: cleanWiki(f.city),
    location: cleanWiki(f.location),
    coords: parseCoords(f.location).concat(parseCoords(f.map)),
    vocation: cleanWiki(f.vocation),
    level: { knights: num(f.lvlknights), paladins: num(f.lvlpaladins), mages: num(f.lvlmages) },
    skill: { knights: num(f.skknights), paladins: num(f.skpaladins), mages: num(f.skmages) },
    defense: { knights: num(f.defknights), paladins: num(f.defpaladins), mages: num(f.defmages) },
    exp: { label: cleanWiki(f.exp), stars: num(f.expstar) },
    loot: { label: cleanWiki(f.loot), stars: num(f.lootstar) },
    bestLoot: ['bestloot', 'bestloot2', 'bestloot3', 'bestloot4', 'bestloot5'].map((k) => cleanWiki(f[k])).filter(Boolean),
    creatures: parseCreatures(text, ib.end),
    maps: ['map', 'map2', 'map3', 'map4'].map((k) => cleanWiki(f[k])).filter(Boolean),
  };
}

async function main() {
  console.error('Listando categoria…');
  const titles = await listCategory();
  console.error(`${titles.length} páginas encontradas.`);
  const items = [];
  const skipped = [];
  for (let i = 0; i < titles.length; i += BATCH) {
    await sleep(DELAY_MS);
    const chunk = titles.slice(i, i + BATCH);
    const data = await api({ action: 'query', prop: 'revisions', rvprop: 'content|ids', rvslots: 'main', titles: chunk.join('|') });
    for (const page of data.query.pages) {
      const rec = page.missing ? null : toRecord(page.title, page);
      if (rec) items.push(rec); else skipped.push(page.title);
    }
    console.error(`  ${Math.min(i + BATCH, titles.length)}/${titles.length}`);
  }
  items.sort((a, b) => a.name.localeCompare(b.name));
  const out = {
    source: 'TibiaWiki (https://tibia.fandom.com) — categoria Hunting Places',
    license: 'CC-BY-SA 3.0 (https://www.fandom.com/licensing). Conteúdo adaptado; créditos aos editores do TibiaWiki.',
    fetchedAt: new Date().toISOString(),
    count: items.length,
    skipped,
    items,
  };
  await mkdir(dirname(OUT), { recursive: true });
  await writeFile(OUT, JSON.stringify(out, null, 2) + '\n');
  console.error(`OK: ${items.length} registros em ${OUT} (${skipped.length} sem Infobox Hunt).`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((e) => { console.error(e); process.exit(1); });
}
