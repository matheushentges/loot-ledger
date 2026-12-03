import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Card, PageHeader } from "@/components/ui";
import { SUPPORT_METHOD_LABEL } from "@/lib/support";
import { getSupporters } from "@/lib/supporters";
import { removeSupporter } from "../actions";
import { SupporterForm } from "./supporter-form";
import { AdminGate } from "@/components/admin-gate";
import { requireOwner } from "@/lib/admin";

// Sem título próprio: quem não é o dono recebe 404 e não deve saber que a página existe.
export const metadata: Metadata = { robots: { index: false, follow: false } };

async function Manager() {
  await requireOwner("/sobre/apoiadores");
  const supporters = await getSupporters();
  return (
    <div className="flex flex-col gap-6">
      <Card title="Adicionar apoiador">
        <p className="mb-3 text-xs text-muted">Adicione só com a permissão do apoiador. Ele pode pedir a remoção a qualquer momento.</p>
        <SupporterForm />
      </Card>
      <Card title="No mural" right={`${supporters.length}`}>
        {supporters.length === 0 ? (
          <p className="text-sm text-muted">Ninguém no mural ainda.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-line">
            {supporters.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">
                    {s.character_name}
                    {s.world && <span className="font-normal text-muted"> · {s.world}</span>}
                  </p>
                  <p className="text-xs text-muted">
                    {SUPPORT_METHOD_LABEL[s.method]} · {new Date(s.created_at).toLocaleDateString("pt-BR")}
                    {s.message && ` · “${s.message}”`}
                  </p>
                </div>
                <form action={removeSupporter}>
                  <input type="hidden" name="id" value={s.id} />
                  <button type="submit" className="rounded-lg border border-line-strong px-3 py-1.5 text-xs font-semibold text-negative hover:border-negative">
                    Remover
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

export default function SupportersAdminPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-surface" />}>
      <AdminGate back="/sobre/apoiadores">
        <PageHeader title="Mural de apoiadores" subtitle="Quem aparece na página Sobre." actions={<Link href="/sobre" className="text-sm text-yellow hover:underline">Ver página Sobre</Link>} />
        <Manager />
      </AdminGate>
    </Suspense>
  );
}
