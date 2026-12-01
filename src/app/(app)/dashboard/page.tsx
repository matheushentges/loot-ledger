import type { Metadata } from "next";
import { ButtonLink, EmptyState, PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Dashboard" };

const KPIS = ["XP/h médio", "Lucro/h médio", "Hunts registradas", "Tempo ativo"];

export default function DashboardPage() {
  return (
    <>
      <PageHeader
        title="Dashboard de hunts"
        subtitle="Últimos 30 dias"
        actions={<ButtonLink href="/importar" variant="primary">+ Importar hunt</ButtonLink>}
      />
      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
        {KPIS.map((k) => (
          <div key={k} className="rounded-xl border border-line bg-surface p-4 md:p-5">
            <p className="text-[13px] text-muted">{k}</p>
            <p className="mt-2 font-mono text-2xl font-medium text-faint md:text-[28px]">—</p>
          </div>
        ))}
      </div>
      <EmptyState
        title="Nenhuma hunt ainda"
        action={<ButtonLink href="/importar" variant="primary">Importar minha primeira hunt</ButtonLink>}
      >
        Cole o texto do Hunt Analyser do jogo e o painel mostra XP/h, lucro/h, top monstros e a comparação entre sessões.
      </EmptyState>
    </>
  );
}
