import type { Metadata } from "next";
import { TibiaIcon } from "@/components/tibia-icon";
import { coinFor, type TibiaIconKey } from "@/lib/tibia-icons";
import Link from "next/link";
import { Suspense } from "react";
import { ButtonLink, Card, EmptyState, PageHeader } from "@/components/ui";
import { getMyCharacters, VOCATION_LABEL } from "@/lib/auth";
import { formatCompact, formatDuration, perHour } from "@/lib/hunt-parser";
import { getDashboard } from "@/lib/hunts";
import { getMyFavorites } from "@/lib/favorites";
import { ROUTE_KIND_LABEL } from "@/lib/routes";

export const metadata: Metadata = { title: "Dashboard" };

function Kpi({ label, value, icon }: { label: string; value: string; icon?: TibiaIconKey }) {
  return (
    <div className="rounded-xl border border-line bg-surface p-4 md:p-5">
      <p className="flex items-center gap-1.5 text-[13px] text-muted">
        {icon && <TibiaIcon name={icon} size={16} />}
        {label}
      </p>
      <p className="mt-2 font-mono text-2xl font-medium md:text-[28px]">{value}</p>
    </div>
  );
}

function capitalize(s: string) {
  return s.replace(/\b\w/g, (c) => c.toUpperCase());
}

async function DashboardContent() {
  const [character] = await getMyCharacters();
  if (!character) {
    return (
      <EmptyState title="Cadastre seu personagem" action={<ButtonLink href="/onboarding" variant="primary">Cadastrar personagem</ButtonLink>}>
        O painel mostra as métricas por personagem.
      </EmptyState>
    );
  }

  const { hunts, totals, topMonsters } = await getDashboard(character.id);
  const subtitle = `Últimos 30 dias · ${character.name}${character.vocation ? ` (${VOCATION_LABEL[character.vocation]})` : ""}`;

  if (hunts.length === 0) {
    return (
      <>
        <p className="-mt-4 mb-6 text-sm text-muted">{subtitle}</p>
        <EmptyState title="Nenhuma hunt ainda" action={<ButtonLink href="/importar" variant="primary">Importar minha primeira hunt</ButtonLink>}>
          Cole o texto do Hunt Analyser do jogo e o painel mostra XP/h, lucro/h, top monstros e a comparação entre sessões.
        </EmptyState>
      </>
    );
  }

  const recent = hunts.slice(0, 14).reverse();
  const bars = recent.map((h) => perHour(h.raw_xp ?? h.xp, h.duration_seconds) ?? 0);
  const maxBar = Math.max(...bars, 1);
  const maxMonster = topMonsters[0]?.count ?? 1;

  return (
    <>
      <p className="-mt-4 mb-6 text-sm text-muted">{subtitle}</p>
      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
        <Kpi label="XP/h médio" icon="ind.xp" value={formatCompact(totals.xpPerHour)} />
        <Kpi label="Lucro/h médio" icon={coinFor(totals.profitPerHour ?? 0)} value={`${formatCompact(totals.profitPerHour)} gp`} />
        <Kpi label="Hunts registradas" value={String(totals.count)} />
        <Kpi label="Tempo ativo" value={formatDuration(totals.seconds)} />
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

      <Card title="Últimas hunts" right={`${hunts.length} no período`}>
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
                    {h.started_at
                      ? new Date(h.started_at).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" })
                      : "—"}
                  </td>
                  <td className="font-medium">{h.spot ? <Link href={`/guia/${h.spot.slug}`} className="hover:text-yellow hover:underline">{h.spot.name}</Link> : <span className="text-faint">não detectado</span>}</td>
                  <td className="font-mono">{formatDuration(h.duration_seconds)}</td>
                  <td className="font-mono">{formatCompact(perHour(h.raw_xp ?? h.xp, h.duration_seconds))}</td>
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

async function Favorites() {
  const { spots, routes } = await getMyFavorites();
  const empty = spots.length === 0 && routes.length === 0;
  return (
    <Card title="Favoritos" right={empty ? undefined : `${spots.length + routes.length}`} className="mt-4">
      {empty ? (
        <p className="text-sm text-muted">
          Toque na estrela de um <Link href="/hunts" className="text-yellow hover:underline">hunting place</Link> ou de uma{" "}
          <Link href="/rotas" className="text-yellow hover:underline">rota</Link> para guardar aqui e abrir rápido.
        </p>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          <div>
            <p className="mb-2 text-[11px] font-semibold tracking-[0.06em] text-faint">HUNTING PLACES</p>
            {spots.length === 0 ? (
              <p className="text-sm text-faint">Nenhum ainda.</p>
            ) : (
              <ul className="flex flex-col gap-1">
                {spots.map((s) => (
                  <li key={s.slug}>
                    <Link href={`/guia/${s.slug}`} className="flex items-baseline gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-raised">
                      <span className="font-medium">{s.name}</span>
                      {s.city && <span className="text-xs text-faint">{s.city}</span>}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div>
            <p className="mb-2 text-[11px] font-semibold tracking-[0.06em] text-faint">ROTAS</p>
            {routes.length === 0 ? (
              <p className="text-sm text-faint">Nenhuma ainda.</p>
            ) : (
              <ul className="flex flex-col gap-1">
                {routes.map((r) => (
                  <li key={r.id}>
                    <Link href={`/rotas/${r.id}`} className="flex items-baseline gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-raised">
                      <span className={`text-[10px] font-semibold ${r.kind === "hunt" ? "text-yellow" : "text-info"}`}>{ROUTE_KIND_LABEL[r.kind].toUpperCase()}</span>
                      <span className="min-w-0 flex-1 truncate font-medium">{r.title}</span>
                      {r.spot && <span className="hidden text-xs text-faint sm:inline">{r.spot}</span>}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </Card>
  );
}

export default function DashboardPage() {
  return (
    <>
      <PageHeader title="Dashboard de hunts" actions={<ButtonLink href="/importar" variant="primary">+ Importar hunt</ButtonLink>} />
      <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-surface" />}>
        <DashboardContent />
      </Suspense>
      <Suspense fallback={<div className="mt-4 h-32 animate-pulse rounded-xl bg-surface" />}>
        <Favorites />
      </Suspense>
    </>
  );
}
