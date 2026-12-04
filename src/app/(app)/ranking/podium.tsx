"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { TibiaIcon } from "@/components/tibia-icon";
import type { PodiumEntry, RankingMetric } from "@/lib/ranking";
import { coinFor, outfitFor } from "@/lib/tibia-icons";

const DURATION = 1200;

/** Conta de 0 até `value` depois de `delay` ms (direto no valor final com "reduzir movimento"). */
function useCountUp(value: number, delay: number) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const id = requestAnimationFrame(() => setShown(value));
      return () => cancelAnimationFrame(id);
    }
    let frame = 0;
    let start = 0;
    const tick = (t: number) => {
      if (!start) start = t;
      const p = Math.min(1, (t - start) / DURATION);
      setShown(Math.round(value * (1 - Math.pow(1 - p, 3))));
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    const timer = setTimeout(() => (frame = requestAnimationFrame(tick)), delay);
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
    };
  }, [value, delay]);
  return shown;
}

// Ordem visual 2º · 1º · 3º; o degrau do 3º sobe primeiro e o do 1º por último.
const STEP = {
  1: { height: "h-36", tone: "border-yellow/70 bg-yellow/15", number: "text-yellow", delay: 500 },
  2: { height: "h-24", tone: "border-line-strong bg-raised", number: "text-fg", delay: 250 },
  3: { height: "h-16", tone: "border-line bg-raised/60", number: "text-muted", delay: 0 },
} as const;

function Place({ entry, metric }: { entry: PodiumEntry; metric: RankingMetric }) {
  const step = STEP[entry.position];
  const shown = useCountUp(entry.total, step.delay + 450);
  const first = entry.position === 1;
  const name = <span className="block truncate font-semibold">{entry.name}</span>;
  return (
    <li className={`flex min-w-0 flex-1 flex-col items-center ${first ? "order-2" : entry.position === 2 ? "order-1" : "order-3"}`}>
      <div className="podium-pop flex w-full min-w-0 flex-col items-center gap-1 px-1 pb-2 text-center" style={{ animationDelay: `${step.delay + 350}ms` }}>
        {first && <TibiaIcon name="ind.star" size={22} className="podium-crown" />}
        <TibiaIcon name={outfitFor(entry.vocation)} size={first ? 56 : 44} />
        <div className="w-full min-w-0 text-sm">
          {entry.characterId ? (
            <Link href={`/personagem/${entry.characterId}`} className="hover:text-yellow hover:underline">
              {name}
            </Link>
          ) : (
            name
          )}
          {entry.world && <span className="block truncate text-[11px] text-faint">{entry.world}</span>}
        </div>
        <span className={`flex items-center gap-1 text-sm font-bold tabular-nums ${metric === "profit" ? "text-positive" : "text-fg"}`}>
          {metric === "profit" && <TibiaIcon name={coinFor(entry.total)} size={16} />}
          {shown.toLocaleString("pt-BR")}
          {metric === "xp" && <span className="text-[11px] font-semibold text-muted">XP</span>}
        </span>
      </div>
      <div
        className={`podium-step flex w-full items-start justify-center rounded-t-lg border border-b-0 pt-2 ${step.height} ${step.tone} ${first ? "podium-glow" : ""}`}
        style={{ animationDelay: `${step.delay}ms` }}
      >
        <span className={`font-display text-2xl font-bold ${step.number}`}>{entry.position}º</span>
      </div>
    </li>
  );
}

export function Podium({ entries, metric }: { entries: PodiumEntry[]; metric: RankingMetric }) {
  return (
    <ol className="flex items-end gap-2 border-b border-line-strong sm:gap-4" aria-label={metric === "xp" ? "Pódio de XP" : "Pódio de profit"}>
      {entries.map((e) => (
        <Place key={`${e.position}-${e.name}`} entry={e} metric={metric} />
      ))}
    </ol>
  );
}
