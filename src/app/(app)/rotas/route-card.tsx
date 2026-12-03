import Link from "next/link";
import { Chip } from "@/components/ui";
import { FavoriteButton } from "@/components/favorite-button";
import { VOCATION_LABELS } from "@/lib/labels";
import type { RouteSummary } from "@/lib/route-data";
import { formatLevelRange, ROUTE_KIND_LABEL, STATUS_LABEL } from "@/lib/routes";

/** `fav` mostra a estrela de favorito (fora do link, no canto de baixo). */
export function RouteCard({ r, showStatus, fav }: { r: RouteSummary; showStatus?: boolean; fav?: { on: boolean; loggedIn: boolean } }) {
  const levels = formatLevelRange(r.level_min, r.level_max);
  const card = (
    <Link href={`/rotas/${r.id}`} className="flex h-full flex-col gap-2 rounded-xl border border-line bg-surface p-4 transition hover:border-line-strong hover:bg-raised">
      <div className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.04em]">
        <span className={r.kind === "hunt" ? "text-yellow" : "text-info"}>{ROUTE_KIND_LABEL[r.kind].toUpperCase()}</span>
        <span className="flex-1" />
        {r.is_auto && <Chip tone="muted">Automática</Chip>}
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
      {fav && <span className="h-7" aria-hidden />}
    </Link>
  );
  if (!fav || r.status !== "published") return card;
  return (
    <div className="relative">
      {card}
      <FavoriteButton kind="route" id={r.id} on={fav.on} loggedIn={fav.loggedIn} className="absolute bottom-3 right-3" />
    </div>
  );
}
