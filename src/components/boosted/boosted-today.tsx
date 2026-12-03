import { getBoosted } from "@/lib/boosted";
import { creatureImage } from "@/lib/creature-image";
import { BoostedChips, type BoostedEntry } from "./boosted-chips";

/** Busca o boostado (em cache) e mostra as etiquetas. Use dentro de <Suspense fallback={null}>. */
export async function BoostedToday({ className }: { className?: string }) {
  const b = await getBoosted();
  if (!b) return null;
  const entries: BoostedEntry[] = [];
  if (b.boss) entries.push({ kind: "boss", name: b.boss, image: creatureImage(b.boss) });
  if (b.creature) entries.push({ kind: "creature", name: b.creature, image: creatureImage(b.creature) });
  return <BoostedChips day={b.day} entries={entries} className={className} />;
}
