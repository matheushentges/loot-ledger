import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Card, Chip, PageHeader, Stars } from "@/components/ui";
import { VOCATION_LABEL } from "@/lib/auth";
import { getSpotCommunity } from "@/lib/community";
import { ELEMENT_COLOR, ELEMENT_LABEL, ELEMENTS, recommendedCharm, spotCreatures, spotProfile, type Creature, type Element } from "@/lib/creatures";
import { confidence, VOCATIONS } from "@/lib/guide";
import { formatCompact } from "@/lib/hunt-parser";
import { getPublishedRoutes, getRoute } from "@/lib/route-data";
import { ROUTE_KIND_LABEL } from "@/lib/routes";
import { spotSlug } from "@/lib/spot-match";
import { getHuntingPlaces } from "@/lib/tibiawiki";
import { RouteViewer } from "../../rotas/route-viewer";

type Params = Promise<{ slug: string }>;

function findPlace(slug: string) {
  return getHuntingPlaces().find((p) => spotSlug(p.title) === slug);
}

export function generateStaticParams() {
  return getHuntingPlaces().map((p) => ({ slug: spotSlug(p.title) }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const place = findPlace((await params).slug);
  return {
    title: place ? `${place.name} — hunting place` : "Spot não encontrado",
    description: place ? `${place.name}${place.city ? ` (${place.city})` : ""}: criaturas, fraquezas, charms, level recomendado e rotas.` : undefined,
  };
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
  const best = routes.find((r) => r.kind === "hunt") ?? routes[0];
  const detail = best ? await getRoute(best.id) : null;
  return (
    <div className="flex flex-col gap-3">
      {detail && detail.points.length > 0 && (
        <div>
          <p className="mb-2 text-xs font-semibold text-muted">
            {ROUTE_KIND_LABEL[detail.kind]} mais votada: <Link href={`/rotas/${detail.id}`} className="text-yellow hover:underline">{detail.title}</Link>
          </p>
          <RouteViewer points={detail.points} pois={detail.pois} />
        </div>
      )}
      {routes.length === 0 ? (
        <p className="text-sm text-muted">Nenhuma rota publicada para este spot ainda.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-line">
          {routes.map((r) => (
            <li key={r.id} className="flex items-center gap-3 py-2 text-sm">
              <span className="rounded border border-line-strong px-1.5 py-0.5 text-[10px] text-muted">{ROUTE_KIND_LABEL[r.kind]}</span>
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

function ElementChip({ element, mod }: { element: Element; mod: number | null }) {
  const tone = mod == null ? "text-faint" : mod > 100 ? "text-positive" : mod < 100 ? "text-negative" : "text-muted";
  return (
    <span className="flex items-center gap-1.5 rounded-md border border-line bg-ink px-2 py-1 text-[11px]">
      <span className="size-2 rounded-full" style={{ background: ELEMENT_COLOR[element] }} />
      <span className="text-muted">{ELEMENT_LABEL[element]}</span>
      <span className={`font-mono ${tone}`}>{mod == null ? "—" : `${mod}%`}</span>
    </span>
  );
}

function CreatureCard({ c }: { c: Creature }) {
  const charm = recommendedCharm(c);
  return (
    <div className="rounded-lg border border-line bg-raised p-3">
      <div className="flex items-center gap-3">
        <div className="grid size-12 shrink-0 place-items-center rounded-md bg-ink">
          {c.image && <Image src={c.image} alt={c.name} width={40} height={40} unoptimized className="pixelated size-10 object-contain" />}
        </div>
        <div className="min-w-0 flex-1">
          <a href={c.url} target="_blank" rel="noopener noreferrer" className="font-semibold hover:text-yellow hover:underline">{c.name}</a>
          {c.isBoss && <span className="ml-2 text-[10px] font-semibold text-negative">BOSS</span>}
          <p className="text-xs text-muted">{c.bestiaryClass ?? "—"}</p>
        </div>
        <div className="text-right font-mono text-xs">
          <p><span className="text-faint">HP </span>{c.hp?.toLocaleString("pt-BR") ?? "—"}</p>
          <p><span className="text-faint">XP </span>{c.exp?.toLocaleString("pt-BR") ?? "—"}</p>
        </div>
      </div>
      {charm && charm.mod > 100 && (
        <p className="mt-2 text-xs">
          <span className="text-faint">Charm recomendado: </span>
          <span className="font-semibold" style={{ color: ELEMENT_COLOR[charm.element] }}>{charm.charm}</span>
          <span className="text-muted"> ({ELEMENT_LABEL[charm.element]} {charm.mod}%)</span>
        </p>
      )}
      <div className="mt-2 flex flex-wrap gap-1.5">
        {ELEMENTS.map((e) => <ElementChip key={e} element={e} mod={c.mods[e]} />)}
      </div>
    </div>
  );
}

export default async function SpotPage({ params }: { params: Params }) {
  const { slug } = await params;
  const place = findPlace(slug);
  if (!place) notFound();
  const c = place.coords[0];
  const creatures = spotCreatures(place);
  const profile = spotProfile(creatures);

  return (
    <>
      <Link href="/hunts" className="mb-3 inline-block text-xs text-muted hover:text-yellow">← Hunting places</Link>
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
          <Card title="Criaturas e charms" right={`${creatures.length} criaturas`}>
            {creatures.length === 0 ? (
              <p className="text-sm text-muted">Não informado.</p>
            ) : (
              <div className="grid gap-3 xl:grid-cols-2">
                {creatures.map((cr) => <CreatureCard key={cr.name} c={cr} />)}
              </div>
            )}
          </Card>
        </div>
        <div className="flex flex-col gap-4">
          <Card title="Perfil do spot">
            <dl className="flex flex-col gap-3 text-sm">
              <div>
                <dt className="text-xs text-faint">Melhor elemento de ataque (média)</dt>
                <dd>
                  {profile.bestElement && profile.bestElement.mod > 100 ? (
                    <span style={{ color: ELEMENT_COLOR[profile.bestElement.element] }} className="font-semibold">
                      {ELEMENT_LABEL[profile.bestElement.element]} ({profile.bestElement.mod}%)
                    </span>
                  ) : (
                    <span className="text-muted">Sem fraqueza clara</span>
                  )}
                </dd>
              </div>
              {profile.damageTaken.length > 0 && (
                <div>
                  <dt className="text-xs text-faint">Dano recebido (máximo por elemento)</dt>
                  <dd className="mt-1 flex flex-wrap gap-1.5">
                    {profile.damageTaken.slice(0, 5).map((d) => (
                      <span key={d.element} className="rounded-md border border-line bg-ink px-2 py-1 font-mono text-[11px]">
                        {ELEMENT_LABEL[d.element as Element] ?? d.element} {d.max.toLocaleString("pt-BR")}
                      </span>
                    ))}
                  </dd>
                </div>
              )}
              {profile.maxHit != null && (
                <div><dt className="text-xs text-faint">Maior dano somado de uma criatura</dt><dd className="font-mono">{profile.maxHit.toLocaleString("pt-BR")}</dd></div>
              )}
              {profile.expPerHp != null && (
                <div><dt className="text-xs text-faint">XP por ponto de vida (média)</dt><dd className="font-mono">{profile.expPerHp}</dd></div>
              )}
              {profile.bestiaryClasses.length > 0 && (
                <div><dt className="text-xs text-faint">Classes do bestiário</dt><dd>{profile.bestiaryClasses.join(", ")}</dd></div>
              )}
            </dl>
          </Card>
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
          {place.creatures.length > 0 && (
            <Card title="Áreas">
              <dl className="flex flex-col gap-2 text-sm">
                {place.creatures.map((s) => (
                  <div key={s.section} className="rounded-lg bg-raised p-3">
                    <dt className="text-xs font-semibold text-muted">{s.section}</dt>
                    <dd className="mt-1">{s.creatures.join(", ")}</dd>
                  </div>
                ))}
              </dl>
            </Card>
          )}
          <p className="text-xs text-faint">
            Fonte:{" "}
            <a href={place.url} target="_blank" rel="noopener noreferrer" className="underline">{place.title} no TibiaWiki</a>{" "}
            e páginas das criaturas (CC-BY-SA 3.0), adaptado. Imagens: arte do Tibia © CipSoft.
          </p>
        </div>
      </div>
    </>
  );
}
