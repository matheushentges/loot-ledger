import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { ButtonLink, Card, EmptyState, PageHeader } from "@/components/ui";
import { TibiaIcon } from "@/components/tibia-icon";
import { currentMonth, monthEndLabel, monthLabel, parseMonth, RANKING_START, shiftMonth, type PodiumEntry, type RankingMetric } from "@/lib/ranking";
import { getMonthlyRanking } from "@/lib/ranking-data";
import { Podium } from "./podium";

export const metadata: Metadata = {
  title: "Ranking mensal",
  description: "Quem mais fez XP e mais lucrou no mês, somando todas as hunts. O ranking zera todo dia 1.",
};

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function MonthNav({ month }: { month: string }) {
  const current = currentMonth();
  const prev = shiftMonth(month, -1);
  const next = shiftMonth(month, 1);
  const link = "inline-flex items-center rounded-lg border border-line-strong bg-surface px-3 py-1.5 text-[13px] font-semibold hover:bg-raised";
  const off = "inline-flex items-center rounded-lg border border-line px-3 py-1.5 text-[13px] font-semibold text-faint";
  const href = (m: string) => (m === current ? "/ranking" : `/ranking?mes=${m}`);
  return (
    <nav className="mb-5 flex items-center gap-3" aria-label="Mês do ranking">
      {prev >= RANKING_START ? (
        <Link href={href(prev)} className={link} aria-label={`Ver ${monthLabel(prev)}`}>‹ Anterior</Link>
      ) : (
        <span className={off} aria-disabled="true">‹ Anterior</span>
      )}
      <p className="flex-1 text-center text-sm">
        <span className="font-semibold">{capitalize(monthLabel(month))}</span>
        <span className="block text-xs text-muted">
          {month === current ? `Conta até ${monthEndLabel(month)} · zera todo dia 1` : "Resultado final do mês"}
        </span>
      </p>
      {month < current ? (
        <Link href={href(next)} className={link} aria-label={`Ver ${monthLabel(next)}`}>Próximo ›</Link>
      ) : (
        <span className={off} aria-disabled="true">Próximo ›</span>
      )}
    </nav>
  );
}

function Section({ title, metric, entries, month }: { title: string; metric: RankingMetric; entries: PodiumEntry[]; month: string }) {
  return (
    <Card title={title} right={<TibiaIcon name={metric === "xp" ? "ind.xp" : "ind.platinum"} size={20} />}>
      {entries.length === 0 ? (
        <p className="py-10 text-center text-sm text-muted">Ninguém pontuou neste mês ainda.</p>
      ) : (
        <Podium key={`${metric}-${month}`} entries={entries} metric={metric} />
      )}
    </Card>
  );
}

async function RankingContent({ searchParams }: { searchParams: Promise<{ mes?: string | string[] }> }) {
  const { mes } = await searchParams;
  await connection(); // o mês vigente depende da data de hoje: renderiza na hora do pedido
  const month = parseMonth(mes);
  const ranking = await getMonthlyRanking(month);
  const empty = ranking.xp.length === 0 && ranking.profit.length === 0;
  return (
    <>
      <MonthNav month={month} />
      {empty ? (
        <EmptyState title="Ninguém pontuou neste mês ainda" action={<ButtonLink href="/importar" variant="primary">Importar hunt</ButtonLink>}>
          Importe suas hunts do mês para disputar o pódio de XP e de profit.
        </EmptyState>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          <Section title="XP do mês" metric="xp" entries={ranking.xp} month={month} />
          <Section title="Profit do mês" metric="profit" entries={ranking.profit} month={month} />
        </div>
      )}
      <p className="mt-4 text-xs text-faint">
        Soma de todas as hunts importadas no mês (horário de Brasília). Hunts individuais não são mostradas. Para sair do ranking, marque
        &quot;Ocultar do ranking mensal&quot; em <Link href="/personagens" className="text-yellow hover:underline">Meus personagens</Link>.
      </p>
    </>
  );
}

export default function RankingPage({ searchParams }: PageProps<"/ranking">) {
  return (
    <>
      <PageHeader title="Ranking mensal" subtitle="Quem mais fez XP e mais lucrou no mês, somando todas as hunts." actions={<ButtonLink href="/importar" variant="primary">+ Importar hunt</ButtonLink>} />
      <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-surface" />}>
        <RankingContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}
