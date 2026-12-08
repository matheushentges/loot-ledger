import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ButtonLink, Card, EmptyState, PageHeader } from "@/components/ui";
import { TibiaIcon } from "@/components/tibia-icon";
import { getActiveCharacter, getMyCharacters, VOCATION_LABEL } from "@/lib/auth";
import { formatHuntDate } from "@/lib/format";
import { formatCompact, formatDuration, perHour } from "@/lib/hunt-parser";
import { huntXp, MIN_RANKING_SECONDS, spotRanking, type RankSort } from "@/lib/hunt-stats";
import { getCharacterHunts } from "@/lib/hunts";
import { coinFor } from "@/lib/tibia-icons";
import { SessionList, type SessionItem } from "./session-list";

export const metadata: Metadata = { title: "Minhas hunts", robots: { index: false, follow: false } };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const SORTS: { key: RankSort; label: string }[] = [
  { key: "lucro", label: "Lucro/h" },
  { key: "xp", label: "XP/h" },
  { key: "horas", label: "Horas" },
];

async function Content({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const [characters, active] = await Promise.all([getMyCharacters(), getActiveCharacter()]);
  if (characters.length === 0) {
    return (
      <EmptyState title="Cadastre seu personagem" action={<ButtonLink href="/onboarding" variant="primary">Cadastrar personagem</ButtonLink>}>
        As hunts ficam guardadas por personagem.
      </EmptyState>
    );
  }
  const character = characters.find((c) => c.id === params.personagem) ?? active ?? characters[0];
  const sort = (SORTS.find((s) => s.key === params.ordem)?.key ?? "lucro") as RankSort;
  const hunts = await getCharacterHunts(character.id);
  const ranking = spotRanking(hunts, sort);
  const qs = (extra: Record<string, string>) => {
    const p = new URLSearchParams({ ...(characters.length > 1 ? { personagem: character.id } : {}), ...extra });
    return `/sessoes?${p}`;
  };

  const items: SessionItem[] = hunts.map((h) => ({
    id: h.id,
    date: formatHuntDate(h.started_at),
    spot: h.spot,
    duration: formatDuration(h.duration_seconds),
    xpH: formatCompact(perHour(huntXp(h), h.duration_seconds)),
    profitH: formatCompact(perHour(h.balance, h.duration_seconds)),
    negative: (h.balance ?? 0) < 0,
  }));

  return (
    <div className="flex flex-col gap-4">
      {characters.length > 1 && (
        <nav className="flex flex-wrap gap-2" aria-label="Personagem">
          {characters.map((c) => (
            <Link
              key={c.id}
              href={`/sessoes?personagem=${c.id}`}
              aria-current={c.id === character.id ? "page" : undefined}
              className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${c.id === character.id ? "bg-yellow text-ink" : "border border-line-strong text-muted hover:text-fg"}`}
            >
              {c.name}
            </Link>
          ))}
        </nav>
      )}
      <p className="-mt-2 text-sm text-muted">
        {character.name}
        {character.vocation ? ` (${VOCATION_LABEL[character.vocation]})` : ""} · {hunts.length} hunts registradas
      </p>

      {hunts.length === 0 ? (
        <EmptyState title="Nenhuma hunt ainda" action={<ButtonLink href="/importar" variant="primary">Importar hunt</ButtonLink>}>
          Importe suas hunts para ver o ranking dos seus spots e comparar sessões.
        </EmptyState>
      ) : (
        <>
          <Card
            title="Ranking dos meus spots"
            right={
              <span className="flex gap-1">
                {SORTS.map((s) => (
                  <Link
                    key={s.key}
                    href={qs({ ordem: s.key })}
                    aria-current={s.key === sort ? "true" : undefined}
                    className={`rounded px-2 py-1 font-semibold ${s.key === sort ? "bg-blue-soft text-yellow" : "text-muted hover:text-fg"}`}
                  >
                    {s.label}
                  </Link>
                ))}
              </span>
            }
          >
            {ranking.length === 0 ? (
              <p className="text-sm text-muted">Nenhuma hunt com spot detectado e pelo menos {MIN_RANKING_SECONDS / 60} minutos ainda.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-[13px]">
                  <thead className="text-[11px] tracking-[0.06em] text-faint">
                    <tr>
                      <th className="w-8 py-2">#</th>
                      <th className="font-semibold">SPOT</th>
                      <th className="font-semibold">HUNTS</th>
                      <th className="font-semibold">HORAS</th>
                      <th className="font-semibold">XP/H</th>
                      <th className="font-semibold">LUCRO/H</th>
                      <th className="font-semibold">MELHOR SESSÃO</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ranking.map((r, i) => (
                      <tr key={r.slug} className="border-t border-line">
                        <td className="py-3 font-mono text-xs text-faint">{i + 1}</td>
                        <td className="font-medium">
                          <Link href={`/guia/${r.slug}`} className="hover:text-yellow hover:underline">{r.name}</Link>
                        </td>
                        <td className="font-mono">{r.hunts}</td>
                        <td className="font-mono">{formatDuration(r.seconds)}</td>
                        <td className="font-mono">
                          <span className="inline-flex items-center gap-1"><TibiaIcon name="ind.xp" size={12} />{formatCompact(r.medianXpH)}</span>
                        </td>
                        <td className={`font-mono ${(r.medianProfitH ?? 0) < 0 ? "text-negative" : ""}`}>
                          <span className="inline-flex items-center gap-1"><TibiaIcon name={coinFor(r.medianProfitH ?? 0)} size={14} />{formatCompact(r.medianProfitH)}</span>
                        </td>
                        <td>
                          {r.best ? (
                            <Link href={`/sessoes/${r.best.id}`} className="font-mono text-yellow hover:underline">{formatCompact(r.best.profitH)}/h</Link>
                          ) : (
                            "—"
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <p className="mt-3 text-xs text-faint">
              Medianas por hora das suas hunts de pelo menos {MIN_RANKING_SECONDS / 60} minutos em cada spot. Hunts sem spot detectado ficam de fora.
            </p>
          </Card>

          <Card title="Sessões" right={`${hunts.length}`}>
            <SessionList items={items} />
          </Card>
        </>
      )}
    </div>
  );
}

export default function SessionsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <>
      <PageHeader
        title="Minhas hunts"
        subtitle="Seus melhores spots por lucro e XP por hora, e todas as sessões para abrir ou comparar."
        actions={<ButtonLink href="/importar" variant="primary">+ Importar hunt</ButtonLink>}
      />
      <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-surface" />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </>
  );
}
