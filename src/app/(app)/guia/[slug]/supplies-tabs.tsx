"use client";

import { useState } from "react";
import { IconTile, TileGrid } from "./kit-tiles";

const VOC_LABEL: Record<string, string> = { EK: "Knight", RP: "Paladin", MS: "Sorcerer", ED: "Druid", EM: "Monk", Todas: "Todas" };

export type SupplyGroup = { voc: string; items: { name: string; icon: string | null }[] };

/** Suprimentos com uma aba por vocação. */
export function SuppliesTabs({ groups }: { groups: SupplyGroup[] }) {
  const [active, setActive] = useState(0);
  const group = groups[Math.min(active, groups.length - 1)];
  if (!group) return null;
  return (
    <div className="flex flex-col gap-3">
      {groups.length > 1 || group.voc !== "Todas" ? (
        <div className="flex flex-wrap gap-1.5">
          {groups.map((g, i) => (
            <button
              key={g.voc}
              type="button"
              onClick={() => setActive(i)}
              title={VOC_LABEL[g.voc] ?? g.voc}
              className={`min-w-12 flex-1 rounded-lg px-3 py-2 text-sm font-bold ${i === active ? "bg-yellow/20 text-yellow ring-1 ring-yellow/50" : "bg-raised text-muted hover:text-fg"}`}
            >
              {g.voc}
            </button>
          ))}
        </div>
      ) : null}
      <TileGrid>
        {group.items.map((it) => <IconTile key={it.name} src={it.icon} name={it.name} />)}
      </TileGrid>
    </div>
  );
}
