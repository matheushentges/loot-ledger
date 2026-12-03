import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Card, PageHeader } from "@/components/ui";
import { formatHuntDate } from "@/lib/format";
import { formatCompact, formatDuration, perHour } from "@/lib/hunt-parser";
import { diffPct, huntXp } from "@/lib/hunt-stats";
import { getHunt, type HuntDetail } from "@/lib/hunts";

export const metadata: Metadata = { title: "Comparar sessões", robots: { index: false, follow: false } };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

type Metric = { label: string; get: (h: HuntDetail) => number | null; format: (v: number | null) => string; /** maior é pior (ex.: supplies, dano) */ lowerIsBetter?: boolean };

const gp = (v: number | null) => (v == null ? "—" : `${formatCompact(v)} gp`);

const METRICS: Metric[] = [
  { label: "XP/h", get: (h) => perHour(huntXp(h), h.duration_seconds), format: formatCompact },
  { label: "Lucro/h", get: (h) => perHour(h.balance, h.duration_seconds), format: gp },
  { label: "Loot/h", get: (h) => perHour(h.loot, h.duration_seconds), format: gp },
  { label: "Supplies/h", get: (h) => perHour(h.supplies, h.duration_seconds), format: gp, lowerIsBetter: true },
  { label: "Dano recebido/h", get: (h) => perHour(h.damage, h.duration_seconds), format: formatCompact, lowerIsBetter: true },
  { label: "XP total", get: (h) => huntXp(h), format: formatCompact },
  { label: "Lucro total", get: (h) => h.balance, format: gp },
  { label: "Duração", get: (h) => h.duration_seconds, format: (v) => (v == null ? "—" : formatDuration(v)) },
];

/** "butcher's axe" -> "Butcher's Axe" (só a primeira letra de cada palavra). */
function capitalize(s: string) {
  return s.replace(/(^|\s)(\S)/g, (_, sp: string, c: string) => sp + c.toUpperCase());
}

function Diff({ a, b, lowerIsBetter }: { a: number | null; b: number | null; lowerIsBetter?: boolean }) {
  const d = diffPct(a, b);
  if (d == null || Math.abs(d) < 0.5) return <span className="text-faint">—</span>;
  const good = lowerIsBetter ? d < 0 : d > 0;
  return <span className={good ? "text-positive" : "text-negative"}>{d > 0 ? "+" : ""}{d.toFixed(0)}%</span>;
}

function Head({ h, tag }: { h: HuntDetail; tag: string }) {
  return (
    <Link href={`/sessoes/${h.id}`} className="block rounded-lg p-2 hover:bg-raised">
      <span className="text-[10px] font-semibold tracking-[0.06em] text-faint">{tag}</span>
      <span className="block font-semibold">{h.spot?.name ?? "Spot não detectado"}</span>
      <span className="block text-xs font-normal text-muted">{formatHuntDate(h.started_at, true)}</span>
    </Link>
  );
}

async function Content({ searchParams }: { searchParams: SearchParams }) {
  const p = await searchParams;
  const [a, b] = await Promise.all([getHunt(String(p.a ?? "")), getHunt(String(p.b ?? ""))]);
  if (!a || !b) notFound();

  const killsA = new Map(a.monsters.map((m) => [m.name, m.count]));
  const shared = b.monsters.filter((m) => killsA.has(m.name)).map((m) => ({ name: m.name, a: killsA.get(m.name)!, b: m.count }));

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-[13px]">
            <thead>
              <tr className="align-bottom">
                <th className="w-40" />
                <th className="font-normal"><Head h={a} tag="SESSÃO A" /></th>
                <th className="font-normal"><Head h={b} tag="SESSÃO B" /></th>
                <th className="w-24 pb-2 text-right text-[11px] font-semibold tracking-[0.06em] text-faint">B vs A</th>
              </tr>
            </thead>
            <tbody>
              {METRICS.map((m) => {
                const va = m.get(a);
                const vb = m.get(b);
                return (
                  <tr key={m.label} className="border-t border-line">
                    <td className="py-3 text-muted">{m.label}</td>
                    <td className="px-2 font-mono">{m.format(va)}</td>
                    <td className="px-2 font-mono">{m.format(vb)}</td>
                    <td className="text-right font-mono"><Diff a={va} b={vb} lowerIsBetter={m.lowerIsBetter} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-faint">Verde: a sessão B foi melhor naquela métrica (para supplies e dano, gastar menos é melhor).</p>
      </Card>

      {shared.length > 0 && (
        <Card title="Monstros em comum" right="abates por hora">
          <ul className="flex flex-col gap-2">
            {shared.slice(0, 12).map((m) => {
              const ah = perHour(m.a, a.duration_seconds);
              const bh = perHour(m.b, b.duration_seconds);
              return (
                <li key={m.name} className="grid grid-cols-[1fr_80px_80px_56px] items-center gap-3 text-sm">
                  <span className="truncate font-medium">{capitalize(m.name)}</span>
                  <span className="font-mono text-xs text-muted">A: {formatCompact(ah)}</span>
                  <span className="font-mono text-xs text-muted">B: {formatCompact(bh)}</span>
                  <span className="text-right font-mono text-xs"><Diff a={ah} b={bh} /></span>
                </li>
              );
            })}
          </ul>
        </Card>
      )}
    </div>
  );
}

export default function ComparePage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <>
      <Link href="/sessoes" className="mb-3 inline-block text-xs text-muted hover:text-yellow">← Minhas hunts</Link>
      <PageHeader title="Comparar sessões" subtitle="Duas hunts lado a lado, com a diferença por hora em cada métrica." />
      <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-surface" />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </>
  );
}
