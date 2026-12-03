import Link from "next/link";
import { Chip } from "@/components/ui";
import { VOCATION_LABELS } from "@/lib/labels";
import type { RouteSummary } from "@/lib/route-data";
import { formatLevelRange, ROUTE_KIND_LABEL, STATUS_LABEL } from "@/lib/routes";

export function RouteCard({ r, showStatus }: { r: RouteSummary; showStatus?: boolean }) {
  const levels = formatLevelRange(r.level_min, r.level_max);
  return (
    <Link href={`/rotas/${r.id}`} className="flex flex-col gap-2 rounded-xl border border-line bg-surface p-4 transition hover:border-line-strong hover:bg-raised">
      <div className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.04em]">
        <span className={r.kind === "hunt" ? "text-yellow" : "text-info"}>{ROUTE_KIND_LABEL[r.kind].toUpperCase()}</span>
        <span className="flex-1" />
        {r.is_auto && <Chip tone="muted">Automática</Chip>}
        {r.source_name && <Chip tone="info">{r.source_name}</Chip>}
        {showStatus ? (
          <Chip tone={r.status === "published" ? "positive" : r.status === "pending" ? "info" : r.status === "rejected" ? "muted" : "yellow"}>
            {STATUS_LABEL[r.status]}
          </Chip>
        ) : (
          <span
            title="Saldo de votos"
            className={`font-mono text-xs ${r.score > 0 ? "text-positive" : r.score < 0 ? "text-negative" : "text-faint"}`}
          >
            {r.score > 0 ? `▲ ${r.score}` : r.score < 0 ? `▼ ${-r.score}` : "▲ 0"}
          </span>
        )}
      </div>
      <h3 className="font-semibold leading-tight">{r.title}</h3>
      <p className="text-xs text-muted">{[r.spot?.name, levels && `level ${levels}`].filter(Boolean).join(" · ")}</p>
      {r.vocations.length > 0 && (
        <div className="mt-auto flex flex-wrap gap-1 pt-1">
          {r.vocations.map((v) => (
            <span key={v} className="rounded border border-line-strong px-1.5 py-0.5 text-[10px] font-semibold text-muted">{VOCATION_LABELS[v] ?? v}</span>
          ))}
        </div>
      )}
    </Link>
  );
}
