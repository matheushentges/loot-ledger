import Link from "next/link";
import { Chip } from "@/components/ui";
import { VOCATION_LABELS } from "@/lib/labels";
import type { RouteSummary } from "@/lib/route-data";
import { ROUTE_KIND_LABEL, STATUS_LABEL } from "@/lib/routes";

export function RouteCard({ r, showStatus }: { r: RouteSummary; showStatus?: boolean }) {
  const levels = r.level_min || r.level_max ? `level ${r.level_min ?? "?"}–${r.level_max ?? "+"}` : null;
  return (
    <Link href={`/rotas/${r.id}`} className="flex flex-col gap-2 rounded-xl border border-line bg-surface p-4 transition hover:bg-raised">
      <div className="flex items-start gap-2">
        <h3 className="flex-1 font-semibold">{r.title}</h3>
        {r.is_auto && <Chip tone="muted">Automática</Chip>}
        {r.source_name && <Chip tone="info">{r.source_name}</Chip>}
        {showStatus ? (
          <Chip tone={r.status === "published" ? "positive" : r.status === "pending" ? "info" : r.status === "rejected" ? "muted" : "yellow"}>
            {STATUS_LABEL[r.status]}
          </Chip>
        ) : (
          <span className={`font-mono text-sm ${r.score > 0 ? "text-positive" : r.score < 0 ? "text-negative" : "text-faint"}`}>
            {r.score > 0 ? `+${r.score}` : r.score}
          </span>
        )}
      </div>
      <p className="text-xs text-muted">{[ROUTE_KIND_LABEL[r.kind], r.spot?.name, levels].filter(Boolean).join(" · ")}</p>
      {r.vocations.length > 0 && <p className="text-xs text-faint">{r.vocations.map((v) => VOCATION_LABELS[v] ?? v).join(", ")}</p>}
    </Link>
  );
}
