import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Card, EmptyState, PageHeader } from "@/components/ui";
import { getPendingRoutes } from "@/lib/route-data";
import { moderateRoute } from "../actions";
import { AdminGate } from "@/components/admin-gate";
import { requireOwner } from "@/lib/admin";

// Sem título próprio: quem não é o dono recebe 404 e não deve saber que a página existe.
export const metadata: Metadata = { robots: { index: false, follow: false } };

async function Queue() {
  await requireOwner("/rotas/moderacao");
  const pending = await getPendingRoutes();
  if (pending.length === 0) return <EmptyState title="Nada para revisar">Nenhuma rota aguardando revisão.</EmptyState>;
  return (
    <Card title="Aguardando revisão" right={`${pending.length} rota(s)`}>
      <ul className="flex flex-col divide-y divide-line">
        {pending.map((r) => (
          <li key={r.id} className="flex flex-wrap items-center gap-3 py-3">
            <div className="min-w-0 flex-1">
              <Link href={`/rotas/${r.id}`} className="font-semibold hover:text-yellow hover:underline">{r.title}</Link>
              <p className="text-xs text-muted">{r.spot?.name ?? "Spot não informado"}</p>
            </div>
            <Link href={`/rotas/${r.id}`} className="text-xs text-info hover:underline">Ver no mapa</Link>
            {(["published", "rejected"] as const).map((status) => (
              <form key={status} action={moderateRoute}>
                <input type="hidden" name="route_id" value={r.id} />
                <input type="hidden" name="status" value={status} />
                <button
                  type="submit"
                  className={status === "published" ? "rounded-lg bg-yellow px-3 py-1.5 text-xs font-semibold text-ink" : "rounded-lg border border-line-strong px-3 py-1.5 text-xs font-semibold text-muted"}
                >
                  {status === "published" ? "Publicar" : "Recusar"}
                </button>
              </form>
            ))}
          </li>
        ))}
      </ul>
    </Card>
  );
}

export default function ModeracaoPage() {
  return (
    <Suspense fallback={<div className="h-48 animate-pulse rounded-xl bg-surface" />}>
      <AdminGate back="/rotas/moderacao">
        <PageHeader title="Moderação de rotas" subtitle="Revise o trajeto no mapa antes de publicar." />
        <Queue />
      </AdminGate>
    </Suspense>
  );
}
