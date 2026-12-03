import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminGate } from "@/components/admin-gate";
import { Card, PageHeader } from "@/components/ui";
import { requireOwner } from "@/lib/admin";
import { gameDay } from "@/lib/boosted-day";
import { creatureNames } from "@/lib/creatures";
import { createClient } from "@/lib/supabase/server";
import { BoostedForm } from "./boosted-form";

// Sem título próprio: quem não é o dono recebe 404 e não deve saber que a página existe.
export const metadata: Metadata = { robots: { index: false, follow: false } };

async function Manager() {
  await requireOwner("/admin/boosted");
  const day = gameDay(new Date());
  const supabase = await createClient();
  const { data } = await supabase.from("boosted_daily").select("day, creature, boss").order("day", { ascending: false }).limit(7);
  const rows = (data ?? []) as { day: string; creature: string | null; boss: string | null }[];
  const today = rows.find((r) => r.day === day);
  const fmt = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit" });
  return (
    <div className="flex flex-col gap-6">
      <Card title={`Hoje (${fmt(day)})`}>
        <p className="mb-3 text-xs text-muted">
          O boost troca no server save, às 10:00 de Brasília. Antes disso, &ldquo;hoje&rdquo; ainda é o dia anterior.
        </p>
        <BoostedForm key={day} creature={today?.creature ?? ""} boss={today?.boss ?? ""} names={creatureNames()} />
      </Card>
      <Card title="Últimos dias">
        {rows.length === 0 ? (
          <p className="text-sm text-muted">Nada cadastrado ainda.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-line text-sm">
            {rows.map((r) => (
              <li key={r.day} className="flex flex-wrap gap-x-4 gap-y-1 py-2">
                <span className="w-24 text-muted">{fmt(r.day)}</span>
                <span>Boss: <strong>{r.boss ?? "—"}</strong></span>
                <span>Criatura: <strong className="capitalize">{r.creature ?? "—"}</strong></span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

export default function BoostedAdminPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-surface" />}>
      <AdminGate back="/admin/boosted">
        <PageHeader title="Boostados do dia" subtitle="Boss e criatura boostados do RubinOT, mostrados no cabeçalho do site." />
        <Manager />
      </AdminGate>
    </Suspense>
  );
}
