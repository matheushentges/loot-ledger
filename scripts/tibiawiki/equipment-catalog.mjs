#!/usr/bin/env node
// Gera o catálogo compacto de equipamentos por slot (public/data/equipment/<slot>.json) a partir de
// data/tibiawiki/equipment.json. O editor de sets baixa só o slot que o usuário abre.
// Uso: node scripts/tibiawiki/equipment-catalog.mjs

import { mkdir, readFile, writeFile } from "node:fs/promises";

export function compact(it) {
  const o = { n: it.name, i: it.icon };
  if (it.level) o.l = it.level;
  if (it.vocations?.length) o.v = it.vocations;
  if (it.armor) o.a = it.armor;
  if (it.resist && Object.keys(it.resist).length) o.r = it.resist;
  if (it.imbueSlots) o.im = it.imbueSlots;
  if (it.tier) o.t = it.tier;
  if (it.twoHanded) o.h2 = 1;
  if (it.type) o.ty = it.type;
  return o;
}

async function main() {
  const { items, fetchedAt } = JSON.parse(await readFile("data/tibiawiki/equipment.json", "utf8"));
  await mkdir("public/data/equipment", { recursive: true });
  const bySlot = {};
  for (const it of items) (bySlot[it.slot] ??= []).push(compact(it));
  for (const [slot, list] of Object.entries(bySlot)) {
    list.sort((a, b) => (b.l ?? 0) - (a.l ?? 0) || a.n.localeCompare(b.n));
    await writeFile(`public/data/equipment/${slot}.json`, JSON.stringify({ fetchedAt, items: list }));
    console.error(`${slot}: ${list.length}`);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((e) => { console.error(e); process.exit(1); });
}
