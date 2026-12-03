import { getBoosted } from "@/lib/boosted";
import { getCreature } from "@/lib/creatures";
import { BoostedChips, type BoostedEntry } from "./boosted-chips";

/** Busca o boostado (em cache) e mostra as etiquetas. Use dentro de <Suspense fallback={null}>. */
export async function BoostedToday({ className }: { className?: string }) {
  const b = await getBoosted();
  if (!b) return null;
  const entries: BoostedEntry[] = [];
  if (b.boss) entries.push({ kind: "boss", name: b.boss, image: getCreature(b.boss)?.image ?? null });
  if (b.creature) entries.push({ kind: "creature", name: b.creature, image: getCreature(b.creature)?.image ?? null });
  return <BoostedChips day={b.day} entries={entries} className={className} />;
}
