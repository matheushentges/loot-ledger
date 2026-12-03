import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Inventory } from "@/components/equipment/inventory";
import { ResistSummary } from "@/components/equipment/resist-summary";
import { TibiaIcon } from "@/components/tibia-icon";
import { SLOT_LABEL, SLOTS, sumResist, totalArmor, type SetItems } from "@/lib/equipment";
import { resolveSet } from "@/lib/equipment-data";
import { formatCompact } from "@/lib/hunt-parser";
import { VOCATION_LABELS } from "@/lib/labels";
import { getCharacterPublicStats } from "@/lib/public-characters";
import { getCharacterRoutes } from "@/lib/route-data";
import { getPublicCharacter, getPublicSets } from "@/lib/sets";
import { coinFor, outfitFor, type TibiaIconKey } from "@/lib/tibia-icons";
import { RouteCard } from "../../rotas/route-card";
import { SetTabs } from "./set-tabs";

export const metadata: Metadata = { title: "Perfil do personagem", robots: { index: false } };

function SetPanel({ name, items: raw }: { name: string; items: SetItems }) {
  const items = resolveSet(raw);
  return (
    <div className="flex flex-col gap-4 sm:flex-row">
      <Inventory items={items} size={56} />
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div>
          <p className="text-lg font-semibold">{name}</p>
          <p className="text-xs text-faint">Armor {totalArmor(items)}</p>
        </div>
        <ResistSummary resist={sumResist(items)} />
        <ul className="flex flex-col divide-y divide-line text-sm">
          {SLOTS.filter((s) => items[s]).map((s) => (
            <li key={s} className="flex gap-2 py-1.5">
              <span className="w-32 shrink-0 text-xs text-faint">{SLOT_LABEL[s]}</span>
              <span className="truncate">{items[s]!.n}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function Metric({ label, value, icon, negative }: { label: string; value: string; icon?: TibiaIconKey; negative?: boolean }) {
  return (
    <div className="rounded-xl border border-line bg-surface p-4">
      <p className="text-[10px] font-semibold tracking-[0.08em] text-faint">{label}</p>
      <p className={`mt-1 flex items-center gap-1.5 font-mono text-xl ${negative ? "text-negative" : ""}`}>
        {icon && <TibiaIcon name={icon} size={16} />}
        {value}
      </p>
    </div>
  );
}

async function Profile({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const character = await getPublicCharacter(id);
  if (!character) notFound();
  const [stats, sets, routes] = await Promise.all([getCharacterPublicStats(id), getPublicSets(id), getCharacterRoutes(id)]);
  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      <div className="ti-host flex flex-wrap items-center gap-4">
        <span className="grid size-20 place-items-center rounded-2xl border border-line bg-surface">
          <TibiaIcon name={outfitFor(character.vocation)} size={64} />
        </span>
        <div className="min-w-0 flex-1">
          <Link href="/comunidade" className="text-xs text-muted hover:text-yellow">← Comunidade</Link>
          <h1 className="text-2xl font-bold">{character.name}</h1>
          <p className="text-sm text-muted">
            {[character.vocation ? VOCATION_LABELS[character.vocation] : "Vocação ?", `Level ${character.level ?? "?"}`, character.world].filter(Boolean).join(" · ")}
          </p>
        </div>
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-bold">Desempenho nas hunts</h2>
        {stats ? (
          <>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <Metric label="XP/H (MEDIANA)" value={formatCompact(stats.overall.median_xp_h)} icon="ind.xp" />
              <Metric label="LUCRO/H (MEDIANA)" value={formatCompact(stats.overall.median_profit_h)} icon={coinFor(stats.overall.median_profit_h)} negative={stats.overall.median_profit_h < 0} />
              <Metric label="HUNTS" value={String(stats.overall.hunts)} />
              <Metric label="HORAS CAÇADAS" value={stats.overall.hours.toLocaleString("pt-BR")} />
            </div>
            <p className="text-xs text-faint">Medianas das hunts de 15 minutos ou mais importadas no Loot Ledger, desde o início.</p>
            {stats.spots.length > 0 && (
              <div className="overflow-x-auto rounded-xl border border-line bg-surface">
                <table className="w-full min-w-[520px] text-sm">
                  <caption className="px-4 pt-4 text-left text-sm font-semibold">Onde caça</caption>
                  <thead>
                    <tr className="text-left text-[10px] tracking-[0.06em] text-faint">
                      <th className="px-4 py-2 font-semibold">HUNTING PLACE</th>
                      <th className="px-2 py-2 text-right font-semibold">HUNTS</th>
                      <th className="px-2 py-2 text-right font-semibold">HORAS</th>
                      <th className="px-2 py-2 text-right font-semibold">XP/H</th>
                      <th className="px-4 py-2 text-right font-semibold">LUCRO/H</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {stats.spots.map((s) => (
                      <tr key={s.spot_id}>
                        <td className="px-4 py-2"><Link href={`/guia/${s.spot_slug}`} className="text-info hover:underline">{s.spot_name}</Link></td>
                        <td className="px-2 py-2 text-right font-mono">{s.hunts}</td>
                        <td className="px-2 py-2 text-right font-mono">{s.hours.toLocaleString("pt-BR")}</td>
                        <td className="px-2 py-2 text-right font-mono">{formatCompact(s.median_xp_h)}</td>
                        <td className={`px-4 py-2 text-right font-mono ${s.median_profit_h < 0 ? "text-negative" : ""}`}>{formatCompact(s.median_profit_h)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        ) : (
          <p className="rounded-xl border border-dashed border-line-strong p-5 text-sm text-muted">
            O dono deste personagem não compartilha estatísticas de hunt (ou ainda tem menos de 3 hunts de 15+ minutos).
          </p>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-bold">Sets de equipamento</h2>
        <div className="rounded-xl border border-line bg-surface p-5">
          {sets.length > 0 ? (
            <SetTabs tabs={sets.map((s) => ({ id: s.id, name: s.name, active: s.is_active, panel: <SetPanel name={s.name} items={s.items} /> }))} />
          ) : (
            <SetPanel name="Nenhum set cadastrado" items={{}} />
          )}
        </div>
      </section>

      {routes.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-bold">Rotas publicadas</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {routes.map((r) => <RouteCard key={r.id} r={r} />)}
          </div>
        </section>
      )}
    </div>
  );
}

export default function PublicCharacterPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<div className="h-80 animate-pulse rounded-xl bg-surface" />}>
      <Profile params={params} />
    </Suspense>
  );
}
