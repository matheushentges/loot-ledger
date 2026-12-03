import Image from "next/image";
import { RESIST_ELEMENTS, RESIST_LABEL, resistIcon, type ResistElement } from "@/lib/equipment";

/** Proteções do set por elemento (só os que têm valor, ou todos com `all`). */
export function ResistSummary({ resist, all = false, compact = false }: { resist: Partial<Record<ResistElement, number>>; all?: boolean; compact?: boolean }) {
  const list = RESIST_ELEMENTS.filter((e) => all || resist[e]);
  if (list.length === 0) return <p className="text-xs text-faint">Sem proteção elemental.</p>;
  return (
    <ul className={`flex h-fit flex-wrap content-start items-center ${compact ? "gap-1" : "gap-1.5"}`}>
      {list.map((e) => {
        const v = resist[e] ?? 0;
        return (
          <li
            key={e}
            title={`${RESIST_LABEL[e]}: ${v > 0 ? "+" : ""}${v}%`}
            className={`flex items-center gap-1 rounded-md border border-line bg-ink ${compact ? "px-1.5 py-0.5" : "px-2 py-1"} text-[11px]`}
          >
            <Image src={resistIcon(e)} alt={RESIST_LABEL[e]} width={14} height={14} unoptimized className="pixelated size-3.5" />
            {!compact && <span className="text-muted">{RESIST_LABEL[e]}</span>}
            <span className={`font-mono ${v > 0 ? "text-positive" : v < 0 ? "text-negative" : "text-faint"}`}>
              {v > 0 ? "+" : ""}
              {v}%
            </span>
          </li>
        );
      })}
    </ul>
  );
}
