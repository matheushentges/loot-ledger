import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Inventory } from "@/components/equipment/inventory";
import { ResistSummary } from "@/components/equipment/resist-summary";
import { TibiaIcon } from "@/components/tibia-icon";
import { VOCATION_LABELS } from "@/lib/labels";
import { SLOT_LABEL, SLOTS, sumResist, totalArmor } from "@/lib/equipment";
import { resolveSet } from "@/lib/equipment-data";
import { getActiveSet, getPublicCharacter } from "@/lib/sets";
import { outfitFor } from "@/lib/tibia-icons";

export const metadata: Metadata = { title: "Perfil do personagem", robots: { index: false } };

async function Profile({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const character = await getPublicCharacter(id);
  if (!character) notFound();
  const set = await getActiveSet(id);
  const items = resolveSet(set?.items);
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <div className="ti-host flex items-center gap-4">
        <span className="grid size-20 place-items-center rounded-2xl border border-line bg-surface">
          <TibiaIcon name={outfitFor(character.vocation)} size={64} />
        </span>
        <div>
          <p className="text-[10px] font-semibold tracking-[0.08em] text-faint">PERFIL PÚBLICO</p>
          <h1 className="text-2xl font-bold">{character.name}</h1>
          <p className="text-sm text-muted">
            {character.vocation ? VOCATION_LABELS[character.vocation] : "Vocação ?"} · Level {character.level ?? "?"}
          </p>
        </div>
      </div>
      <section className="flex flex-col gap-4 rounded-xl border border-line bg-surface p-5 sm:flex-row">
        <Inventory items={items} size={56} />
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <div>
            <p className="text-[10px] font-semibold tracking-[0.08em] text-faint">SET EM USO</p>
            <p className="text-lg font-semibold">{set?.name ?? "Nenhum set"}</p>
            <p className="text-xs text-faint">Armor {totalArmor(items)}</p>
          </div>
          <ResistSummary resist={sumResist(items)} />
          <ul className="flex flex-col divide-y divide-line text-sm">
            {SLOTS.filter((s) => items[s]).map((s) => (
              <li key={s} className="flex gap-2 py-1.5">
                <span className="w-32 shrink-0 text-xs text-faint">{SLOT_LABEL[s]}</span>
                <span className="truncate">{items[s]!.n}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}

export default function PublicCharacterPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<div className="h-80 animate-pulse rounded-xl bg-surface" />}>
      <Profile params={params} />
    </Suspense>
  );
}
