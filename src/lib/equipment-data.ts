import "server-only";
// Catálogo completo de equipamentos (TibiaWiki), só no servidor. O cliente baixa public/data/equipment/<slot>.json.
import raw from "../../data/tibiawiki/equipment.json";
import { SLOTS, type EquipItem, type SetItems, type SetItemsResolved, type Slot } from "./equipment";

type RawItem = {
  name: string; slot: string; icon: string; level: number | null; vocations: string[]; armor: number | null;
  resist: Record<string, number>; imbueSlots: number; tier: number | null; twoHanded?: boolean; type: string | null;
};

const bySlot = new Map<string, Map<string, EquipItem>>();
for (const it of (raw as { items: RawItem[] }).items) {
  const item: EquipItem = { n: it.name, i: it.icon };
  if (it.level) item.l = it.level;
  if (it.vocations?.length) item.v = it.vocations;
  if (it.armor) item.a = it.armor;
  if (it.resist && Object.keys(it.resist).length) item.r = it.resist;
  if (it.imbueSlots) item.im = it.imbueSlots;
  if (it.tier) item.t = it.tier;
  if (it.twoHanded) item.h2 = 1;
  if (it.type) item.ty = it.type;
  if (!bySlot.has(it.slot)) bySlot.set(it.slot, new Map());
  bySlot.get(it.slot)!.set(it.name, item);
}

export function equipItem(slot: Slot, name: string): EquipItem | null {
  return bySlot.get(slot)?.get(name) ?? null;
}

export const itemExists = (slot: Slot, name: string) => equipItem(slot, name) != null;

/** Nomes do set -> itens do catálogo (itens que saíram do catálogo são ignorados). */
export function resolveSet(items: SetItems | null | undefined): SetItemsResolved {
  const out: SetItemsResolved = {};
  if (!items) return out;
  for (const slot of SLOTS) {
    const name = items[slot];
    const it = name ? equipItem(slot, name) : null;
    if (it) out[slot] = it;
  }
  return out;
}
