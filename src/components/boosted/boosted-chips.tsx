"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { TibiaIcon } from "@/components/tibia-icon";
import { gameDay } from "@/lib/boosted-day";
import type { TibiaIconKey } from "@/lib/tibia-icons";

export type BoostedEntry = { kind: "boss" | "creature"; name: string; image: string | null };

const KIND: Record<BoostedEntry["kind"], { label: string; color: string; fallback: TibiaIconKey }> = {
  boss: { label: "BOOSTED BOSS", color: "text-orange-400", fallback: "marker.skull" },
  creature: { label: "BOOSTED CREATURE", color: "text-positive", fallback: "marker.sword" },
};

/** Boss e criatura boostados do dia. Some sozinho quando o dia de jogo vira e ninguém atualizou ainda. */
export function BoostedChips({ day, entries, className = "" }: { day: string; entries: BoostedEntry[]; className?: string }) {
  const [fresh, setFresh] = useState(true);
  useEffect(() => {
    const check = () => setFresh(gameDay(new Date()) === day);
    check();
    const t = setInterval(check, 60_000);
    return () => clearInterval(t);
  }, [day]);
  if (!fresh || entries.length === 0) return null;

  return (
    <ul className={`flex flex-wrap items-center gap-2 ${className}`} aria-label="Boostados de hoje no RubinOT">
      {entries.map((e) => {
        const k = KIND[e.kind];
        return (
          <li key={e.kind} className="ti-host flex min-w-0 items-center gap-2 rounded-lg border border-line bg-surface py-1 pl-1.5 pr-3">
            {e.image ? (
              <Image src={e.image} alt="" width={28} height={28} className="size-7 object-contain [image-rendering:pixelated]" />
            ) : (
              <TibiaIcon name={k.fallback} size={22} />
            )}
            <span className="min-w-0 leading-tight">
              <span className={`block text-[9px] font-bold tracking-[0.08em] ${k.color}`}>{k.label}</span>
              <span className="block truncate text-xs font-semibold capitalize">{e.name}</span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}
