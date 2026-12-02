import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Card, Chip, PageHeader, Stars } from "@/components/ui";
import { VOCATION_LABEL } from "@/lib/auth";
import { getSpotCommunity } from "@/lib/community";
import { getPublishedRoutes } from "@/lib/route-data";
import { confidence, VOCATIONS } from "@/lib/guide";
import { formatCompact } from "@/lib/hunt-parser";
import { spotSlug } from "@/lib/spot-match";
import { getHuntingPlaces } from "@/lib/tibiawiki";

type Params = Promise<{ slug: string }>;

function findPlace(slug: string) {
  return getHuntingPlaces().find((p) => spotSlug(p.title) === slug);
}

export function generateStaticParams() {
  return getHuntingPlaces().map((p) => ({ slug: spotSlug(p.title) }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const place = findPlace((await params).slug);
  return { title: place ? `${place.name} — Guia` : "Spot não encontrado" };
}

async function Community({ slug }: { slug: string }) {
  const rows = await getSpotCommunity(slug, VOCATIONS);
  if (rows.length === 0) {
    return (
      <p className="text-sm text-muted">
        Ainda não há hunts suficientes neste spot (mínimo de 3 jogadores e 5 hunts por vocação). Importe as suas para ajudar a comunidade.
      </p>
    );
  }
  return (
    <div className="flex flex-col gap-4">
      {rows.map((r) => (
        <div key={r.vocation} className="rounded-lg border border-line bg-raised p-4">
          <div className="mb-3 flex items-center gap-2">
            <h3 className="flex-1 font-semibold">{VOCATION_LABEL[r.vocation]}</h3>
            <Chip tone="info">Confiança {confidence(r.stats.players)}</Chip>
          </div>
          <div className="mb-3 flex flex-wrap gap-6">
            <div><p className="text-[11px] text-faint">XP/h (mediana)</p><p className="font-mono text-lg">{formatCompact(r.stats.median_xp_h)}</p></div>
            <div><p className="text-[11px] text-faint">Lucro/h (mediana)</p><p className="font-mono text-lg">{formatCompact(r.stats.median_profit_h)} gp</p></div>
            <div><p className="text-[11px] text-faint">Amostra</p><p className="font-mono text-lg">{r.stats.players} jog. · {r.stats.hunts} hunts</p></div>
          </div>
          <p className="mb-1 text-xs font-semibold text-muted">Sets mais usados por quem vai bem aqui</p>
          {r.sets.length === 0 ? (
            <p className="text-xs text-faint">Ainda sem set com 3 ou mais jogadores acima da mediana.</p>
          ) : (
            <ul className="flex flex-wrap gap-2">
              {r.sets.map((s) => <li key={s.name}><Chip>{s.name} · {s.players}</Chip></li>)}
            </ul>
          )}
        </div>
      ))}
    </div>
  );
}

async function SpotRoutes({ slug }: { slug: string }) {
  const routes = await getPublishedRoutes({ spotSlug: slug, limit: 10 });
  return (
    <div className="flex flex-col gap-2">
      {routes.length === 0 ? (
        <p className="text-sm text-muted">Nenhuma rota publicada para este spot ainda.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-line">
          {routes.map((r) => (
            <li key={r.id} className="flex items-center gap-3 py-2 text-sm">
              <Link href={`/rotas/${r.id}`} className="flex-1 font-medium hover:text-yellow hover:underline">{r.title}</Link>
              <span className="font-mono text-xs text-muted">{r.score > 0 ? `+${r.score}` : r.score}</span>
            </li>
          ))}
        </ul>
      )}
      <Link href={`/rotas/nova?spot=${slug}`} className="text-xs font-semibold text-yellow hover:underline">+ Desenhar uma rota para este spot</Link>
    </div>
  );
}

export default async function SpotPage({ params }: { params: Params }) {
  const { slug } = await params;
  const place = findPlace(slug);
  if (!place) notFound();
  const c = place.coords[0];

  return (
    <>
      <Link href="/guia" className="mb-3 inline-block text-xs text-muted hover:text-yellow">← Voltar ao guia</Link>
      <PageHeader title={place.name} subtitle={[place.city, place.vocation].filter(Boolean).join(" · ") || undefined} />
      <div className="grid gap-4 lg:grid-cols-[1fr_380px]">
        <div className="flex flex-col gap-4">
          <Card title="Dados da comunidade" right="medianas por vocação">
            <Suspense fallback={<div className="h-24 animate-pulse rounded-lg bg-raised" />}>
              <Community slug={slug} />
            </Suspense>
          </Card>
          <Card title="Rotas da comunidade">
            <Suspense fallback={<div className="h-16 animate-pulse rounded-lg bg-raised" />}>
              <SpotRoutes slug={slug} />
            </Suspense>
          </Card>
          <Card title="Criaturas por andar">
            {place.creatures.length === 0 ? (
              <p className="text-sm text-muted">Não informado.</p>
            ) : (
              <dl className="grid gap-2 text-sm sm:grid-cols-2">
                {place.creatures.map((s) => (
                  <div key={s.section} className="rounded-lg bg-raised p-3">
                    <dt className="text-xs font-semibold text-muted">{s.section}</dt>
                    <dd className="mt-1">{s.creatures.join(", ")}</dd>
                  </div>
                ))}
              </dl>
            )}
          </Card>
        </div>
        <div className="flex flex-col gap-4">
          <Card title="Recomendado pelo TibiaWiki">
            <table className="w-full text-left text-sm">
              <thead className="text-[11px] tracking-[0.06em] text-faint">
                <tr><th className="pb-2 font-semibold"></th><th className="font-semibold">LEVEL</th><th className="font-semibold">SKILL</th><th className="font-semibold">DEF</th></tr>
              </thead>
              <tbody>
                {(["knights", "paladins", "mages"] as const).map((v) => (
                  <tr key={v} className="border-t border-line">
                    <td className="py-2 capitalize text-muted">{v}</td>
                    <td className="font-mono">{place.level[v] ?? "—"}</td>
                    <td className="font-mono">{place.skill[v] ?? "—"}</td>
                    <td className="font-mono">{place.defense[v] ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <dl className="mt-4 grid grid-cols-[60px_1fr] gap-1 text-sm">
              <dt className="text-faint">XP</dt><dd><Stars value={place.exp.stars} /></dd>
              <dt className="text-faint">Loot</dt><dd><Stars value={place.loot.stars} /></dd>
            </dl>
            {place.bestLoot.length > 0 && <p className="mt-3 text-sm text-muted">Melhor loot: {place.bestLoot.join(", ")}</p>}
            {c && <p className="mt-3 font-mono text-xs text-faint">Coordenadas: {c.x}, {c.y}, andar {c.z}</p>}
            {place.location && <p className="mt-2 text-xs text-muted">{place.location}</p>}
          </Card>
          <p className="text-xs text-faint">
            Fonte:{" "}
            <a href={place.url} target="_blank" rel="noopener noreferrer" className="underline">{place.title} no TibiaWiki</a>{" "}
            (CC-BY-SA 3.0), adaptado.
          </p>
        </div>
      </div>
    </>
  );
}
