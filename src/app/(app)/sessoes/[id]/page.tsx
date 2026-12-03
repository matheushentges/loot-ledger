import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ButtonLink, Card, PageHeader, StatTile } from "@/components/ui";
import { getCreature } from "@/lib/creatures";
import { formatHuntDate } from "@/lib/format";
import { itemIcon } from "@/lib/hunt-assets";
import { formatCompact, formatDuration, perHour } from "@/lib/hunt-parser";
import { huntXp } from "@/lib/hunt-stats";
import { getCharacterHunts, getHunt } from "@/lib/hunts";
import { VOCATION_LABELS } from "@/lib/labels";
import { coinFor } from "@/lib/tibia-icons";

type Params = Promise<{ id: string }>;

export const metadata: Metadata = { title: "Sessão de hunt", robots: { index: false, follow: false } };

/** "butcher's axe" -> "Butcher's Axe" (só a primeira letra de cada palavra). */
function capitalize(s: string) {
  return s.replace(/(^|\s)(\S)/g, (_, sp: string, c: string) => sp + c.toUpperCase());
}

async function Content({ params }: { params: Params }) {
  const { id } = await params;
  const hunt = await getHunt(id);
  if (!hunt) notFound();
  const others = hunt.character ? (await getCharacterHunts(hunt.character.id, 100)).filter((h) => h.id !== hunt.id) : [];

  const xp = huntXp(hunt);
  const xpH = perHour(xp, hunt.duration_seconds);
  const profitH = perHour(hunt.balance, hunt.duration_seconds);
  const vocation = hunt.char_vocation ?? hunt.character?.vocation ?? null;
  const who = hunt.character
    ? [hunt.character.name, vocation && VOCATION_LABELS[vocation], hunt.char_level && `level ${hunt.char_level}`].filter(Boolean).join(" · ")
    : null;
  const maxMonster = hunt.monsters[0]?.count ?? 1;

  return (
    <>
      <Link href="/sessoes" className="mb-3 inline-block text-xs text-muted hover:text-yellow">← Minhas hunts</Link>
      <PageHeader
        title={hunt.spot?.name ?? "Spot não detectado"}
        subtitle={[formatHuntDate(hunt.started_at, true), who].filter(Boolean).join(" · ")}
        actions={
          <div className="flex flex-wrap gap-2">
            {hunt.spot && <ButtonLink href={`/guia/${hunt.spot.slug}`}>Ver o spot</ButtonLink>}
            <a
              href={`/sessoes/${hunt.id}/card`}
              download
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-yellow px-3.5 py-2 text-[13px] font-semibold text-ink hover:brightness-110"
            >
              Baixar card
            </a>
          </div>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
        <StatTile label="XP/h" icon="ind.xp" value={formatCompact(xpH)} hint={`${formatCompact(xp)} no total`} />
        <StatTile
          label="Lucro/h"
          icon={coinFor(profitH ?? 0)}
          value={`${formatCompact(profitH)} gp`}
          tone={(hunt.balance ?? 0) < 0 ? "negative" : undefined}
          hint={`${formatCompact(hunt.balance)} gp no total`}
        />
        <StatTile label="Duração" value={formatDuration(hunt.duration_seconds)} />
        <StatTile label="Loot / supplies" value={`${formatCompact(hunt.loot)} / ${formatCompact(hunt.supplies)}`} hint="gp" />
      </div>

      <div className="mb-4 grid gap-4 lg:grid-cols-2">
        <Card title="Monstros" right={`${hunt.monsters.reduce((s, m) => s + m.count, 0).toLocaleString("pt-BR")} abates`}>
          {hunt.monsters.length === 0 ? (
            <p className="text-sm text-muted">Sem monstros no log.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {hunt.monsters.map((m) => {
                const img = getCreature(m.name)?.image;
                return (
                  <li key={m.name} className="grid grid-cols-[32px_1fr_90px_56px] items-center gap-3 text-sm">
                    {img ? <Image src={img} alt="" width={32} height={32} unoptimized className="pixelated size-8 object-contain" /> : <span className="size-8" />}
                    <span className="truncate font-medium">{capitalize(m.name)}</span>
                    <span className="h-1.5 overflow-hidden rounded bg-raised">
                      <span className="block h-full rounded bg-yellow" style={{ width: `${(m.count / maxMonster) * 100}%` }} />
                    </span>
                    <span className="text-right font-mono text-xs text-muted">{m.count.toLocaleString("pt-BR")}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
        <Card title="Itens do loot" right={hunt.items.length ? `${hunt.items.length} tipos` : undefined}>
          {hunt.items.length === 0 ? (
            <p className="text-sm text-muted">Sem itens no log.</p>
          ) : (
            <ul className="grid grid-cols-1 gap-x-4 gap-y-1.5 sm:grid-cols-2">
              {hunt.items.map((it) => {
                const icon = itemIcon(it.name);
                return (
                  <li key={it.name} className="flex items-center gap-2 text-sm">
                    {icon ? <Image src={icon} alt="" width={24} height={24} unoptimized className="pixelated size-6 object-contain" /> : <span className="size-6" />}
                    <span className="min-w-0 flex-1 truncate">{capitalize(it.name)}</span>
                    <span className="font-mono text-xs text-muted">{it.count.toLocaleString("pt-BR")}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>

      {others.length > 0 && (
        <Card title="Comparar com outra sessão">
          <form action="/sessoes/comparar" className="flex flex-wrap items-center gap-3">
            <input type="hidden" name="a" value={hunt.id} />
            <select name="b" aria-label="Outra sessão" className="min-w-0 flex-1 rounded-lg border border-line-strong bg-ink px-3 py-2.5 text-sm">
              {others.map((o) => (
                <option key={o.id} value={o.id}>
                  {formatHuntDate(o.started_at)} · {o.spot?.name ?? "spot não detectado"} · {formatDuration(o.duration_seconds)}
                </option>
              ))}
            </select>
            <button type="submit" className="rounded-lg bg-yellow px-3.5 py-2 text-[13px] font-semibold text-ink hover:brightness-110">Comparar</button>
          </form>
        </Card>
      )}
    </>
  );
}

export default function SessionPage({ params }: { params: Params }) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-surface" />}>
      <Content params={params} />
    </Suspense>
  );
}
