import Link from "next/link";
import { Card, StatTile } from "@/components/ui";
import { formatHuntDate } from "@/lib/format";
import { formatCompact, formatDuration, perHour } from "@/lib/hunt-parser";
import { huntXp } from "@/lib/hunt-stats";
import type { DashboardData } from "@/lib/hunts";
import { coinFor } from "@/lib/tibia-icons";

function capitalize(s: string) {
  return s.replace(/(^|\s)(\S)/g, (_, sp: string, c: string) => sp + c.toUpperCase());
}

/** Parte visual do dashboard (KPIs, gráfico, top monstros e últimas hunts). Recebe os dados prontos. */
export function DashboardView({ subtitle, data }: { subtitle: string; data: DashboardData }) {
  const { hunts, totals, topMonsters } = data;
  const recent = hunts.slice(0, 14).reverse();
  const bars = recent.map((h) => perHour(huntXp(h), h.duration_seconds) ?? 0);
  const maxBar = Math.max(...bars, 1);
  const maxMonster = topMonsters[0]?.count ?? 1;

  return (
    <>
      <p className="-mt-4 mb-6 text-sm text-muted">{subtitle}</p>
      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
        <StatTile label="XP/h médio" icon="ind.xp" value={formatCompact(totals.xpPerHour)} />
        <StatTile label="Lucro/h médio" icon={coinFor(totals.profitPerHour ?? 0)} value={`${formatCompact(totals.profitPerHour)} gp`} />
        <StatTile label="Hunts registradas" value={String(totals.count)} />
        <StatTile label="Tempo ativo" value={formatDuration(totals.seconds)} />
      </div>

      <div className="mb-4 grid gap-4 lg:grid-cols-[1fr_360px]">
        <Card title="XP/h por sessão" right={`últimas ${recent.length} hunts`}>
          <div className="flex h-48 items-end gap-2" role="img" aria-label="Gráfico de XP por hora das últimas hunts">
            {bars.map((v, i) => (
              <div key={recent[i].id} className="flex h-full flex-1 flex-col justify-end gap-1">
                <div
                  className={`rounded-t ${i === bars.length - 1 ? "bg-yellow" : "bg-blue"}`}
                  style={{ height: `${Math.max(2, (v / maxBar) * 100)}%` }}
                  title={`${formatCompact(v)} XP/h`}
                />
                <span className="text-center font-mono text-[10px] text-faint">{formatCompact(v)}</span>
              </div>
            ))}
          </div>
        </Card>
        <Card title="Top monstros" right="abates">
          <ol className="flex flex-col gap-3">
            {topMonsters.map((m, i) => (
              <li key={m.name} className="grid grid-cols-[16px_1fr_80px_48px] items-center gap-3 text-sm">
                <span className="font-mono text-xs text-faint">{i + 1}</span>
                <span className="truncate font-medium">{capitalize(m.name)}</span>
                <span className="h-1.5 overflow-hidden rounded bg-raised">
                  <span className="block h-full rounded bg-yellow" style={{ width: `${(m.count / maxMonster) * 100}%` }} />
                </span>
                <span className="text-right font-mono text-xs text-muted">{m.count.toLocaleString("pt-BR")}</span>
              </li>
            ))}
          </ol>
        </Card>
      </div>

      <Card title="Últimas hunts" right={<Link href="/sessoes" className="text-yellow hover:underline">ver todas ({hunts.length} no período) →</Link>}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-[13px]">
            <thead className="text-[11px] tracking-[0.06em] text-faint">
              <tr>
                <th className="py-2 font-semibold">DATA</th>
                <th className="font-semibold">SPOT</th>
                <th className="font-semibold">DURAÇÃO</th>
                <th className="font-semibold">XP/H</th>
                <th className="font-semibold">LUCRO/H</th>
              </tr>
            </thead>
            <tbody>
              {hunts.slice(0, 10).map((h) => (
                <tr key={h.id} className="border-t border-line">
                  <td className="py-3">
                    <Link href={`/sessoes/${h.id}`} className="hover:text-yellow hover:underline">{formatHuntDate(h.started_at)}</Link>
                  </td>
                  <td className="font-medium">{h.spot ? <Link href={`/guia/${h.spot.slug}`} className="hover:text-yellow hover:underline">{h.spot.name}</Link> : <span className="text-faint">não detectado</span>}</td>
                  <td className="font-mono">{formatDuration(h.duration_seconds)}</td>
                  <td className="font-mono">{formatCompact(perHour(huntXp(h), h.duration_seconds))}</td>
                  <td className={`font-mono ${(h.balance ?? 0) < 0 ? "text-negative" : ""}`}>{formatCompact(perHour(h.balance, h.duration_seconds))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}
