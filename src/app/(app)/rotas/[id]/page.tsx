import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Inventory } from "@/components/equipment/inventory";
import { ResistSummary } from "@/components/equipment/resist-summary";
import { TibiaIcon } from "@/components/tibia-icon";
import { ButtonLink, Card, Chip, PageHeader } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { getSpotCommunity } from "@/lib/community";
import { VOCATIONS } from "@/lib/guide";
import { sumResist } from "@/lib/equipment";
import { resolveSet } from "@/lib/equipment-data";
import { formatCompact } from "@/lib/hunt-parser";
import { VOCATION_LABELS } from "@/lib/labels";
import { getMyVote, getRoute, isAdmin } from "@/lib/route-data";
import { ROUTE_KIND_LABEL, STATUS_LABEL } from "@/lib/routes";
import { getActiveSet, getPublicCharacter } from "@/lib/sets";
import { outfitFor } from "@/lib/tibia-icons";
import { deleteRoute, moderateRoute, voteRoute } from "../actions";
import { RouteViewer } from "../route-viewer";

export const metadata: Metadata = { title: "Rota de hunt" };

type Params = Promise<{ id: string }>;

async function SpotNumbers({ slug }: { slug: string }) {
  const rows = await getSpotCommunity(slug, VOCATIONS);
  if (rows.length === 0) return <p className="text-xs text-faint">Ainda sem hunts suficientes da comunidade neste spot.</p>;
  return (
    <ul className="flex flex-col gap-1 text-sm">
      {rows.map((r) => (
        <li key={r.vocation} className="flex gap-2">
          <span className="flex-1 text-muted">{VOCATION_LABELS[r.vocation]}</span>
          <span className="font-mono">{formatCompact(r.stats.median_xp_h)} XP/h</span>
          <span className="font-mono text-muted">{formatCompact(r.stats.median_profit_h)} gp/h</span>
        </li>
      ))}
    </ul>
  );
}

/** Personagem que fez a rota, se o dono deixou o perfil público. */
async function AuthorCharacter({ characterId }: { characterId: string }) {
  const character = await getPublicCharacter(characterId);
  if (!character) return null;
  const set = await getActiveSet(character.id);
  const items = resolveSet(set?.items);
  return (
    <Card title="Personagem do autor" right={<Link href={`/personagem/${character.id}`} className="text-info hover:underline">ver perfil</Link>}>
      <div className="ti-host mb-3 flex items-center gap-3">
        <TibiaIcon name={outfitFor(character.vocation)} size={40} />
        <div className="min-w-0">
          <p className="truncate font-semibold">{character.name}</p>
          <p className="text-xs text-muted">
            {character.vocation ? VOCATION_LABELS[character.vocation] : "Vocação ?"} · Level {character.level ?? "?"}
            {set ? ` · ${set.name}` : ""}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap items-start gap-4">
        <Inventory items={items} size={40} />
        <div className="min-w-0 flex-1">
          <ResistSummary resist={sumResist(items)} compact />
        </div>
      </div>
    </Card>
  );
}

async function RouteContent({ params }: { params: Params }) {
  const { id } = await params;
  const [route, user] = await Promise.all([getRoute(id), getCurrentUser()]);
  if (!route) notFound();
  const [admin, myVote] = await Promise.all([isAdmin(user?.id), getMyVote(route.id, user?.id)]);
  const isAuthor = user?.id === route.author_id;
  const levels = route.level_min || route.level_max ? `${route.level_min ?? "?"}–${route.level_max ?? "+"}` : "não informado";

  return (
    <>
      <PageHeader
        title={route.title}
        subtitle={[ROUTE_KIND_LABEL[route.kind], route.spot?.name, route.vocations.map((v) => VOCATION_LABELS[v] ?? v).join(", ")].filter(Boolean).join(" · ") || undefined}
        actions={route.status !== "published" ? <Chip tone="info">{STATUS_LABEL[route.status]}</Chip> : route.is_auto ? <Chip tone="muted">Rota automática</Chip> : undefined}
      />
      <div className="grid gap-4 xl:grid-cols-[1fr_360px]">
        <Card>
          <RouteViewer points={route.points} pois={route.pois} />
        </Card>
        <div className="flex flex-col gap-4">
          {route.status === "published" && (
            <Card title="Avaliação">
              <div className="flex items-center gap-3">
                <span className={`flex-1 font-mono text-2xl ${route.score > 0 ? "text-positive" : route.score < 0 ? "text-negative" : ""}`}>
                  {route.score > 0 ? `+${route.score}` : route.score}
                </span>
                {user ? (
                  [1, -1].map((v) => (
                    <form key={v} action={voteRoute}>
                      <input type="hidden" name="route_id" value={route.id} />
                      <input type="hidden" name="value" value={v} />
                      <button
                        type="submit"
                        aria-label={v === 1 ? "Rota boa" : "Rota ruim"}
                        className={`rounded-lg border px-3 py-2 text-sm ${myVote === v ? "border-yellow bg-blue-soft text-yellow" : "border-line-strong text-muted hover:text-fg"}`}
                      >
                        {v === 1 ? "👍" : "👎"}
                      </button>
                    </form>
                  ))
                ) : (
                  <Link href={`/?next=/rotas/${route.id}`} className="text-xs text-yellow hover:underline">Entre para votar</Link>
                )}
              </div>
            </Card>
          )}
          <Card title="Detalhes">
            <dl className="flex flex-col gap-3 text-sm">
              <div><dt className="text-xs text-faint">Level</dt><dd>{levels}</dd></div>
              {route.requirements && <div><dt className="text-xs text-faint">Requisitos e acessos</dt><dd className="whitespace-pre-line">{route.requirements}</dd></div>}
              {route.supplies && <div><dt className="text-xs text-faint">Supplies</dt><dd className="whitespace-pre-line">{route.supplies}</dd></div>}
              {route.tips && <div><dt className="text-xs text-faint">Dicas</dt><dd className="whitespace-pre-line">{route.tips}</dd></div>}
              {route.source_name && (
                <div>
                  <dt className="text-xs text-faint">Fonte</dt>
                  <dd>
                    Rota de{" "}
                    {route.source_url ? (
                      <a href={route.source_url} target="_blank" rel="noopener noreferrer" className="text-info hover:underline">{route.source_name}</a>
                    ) : route.source_name}
                    , usada com autorização.
                  </dd>
                </div>
              )}
            </dl>
          </Card>
          {route.character_id && (
            <Suspense fallback={<div className="h-40 animate-pulse rounded-xl bg-surface" />}>
              <AuthorCharacter characterId={route.character_id} />
            </Suspense>
          )}
          {route.spot && (
            <Card title={`Comunidade em ${route.spot.name}`} right={<Link href={`/guia/${route.spot.slug}`} className="text-info hover:underline">ver spot</Link>}>
              <Suspense fallback={<div className="h-12 animate-pulse rounded bg-raised" />}>
                <SpotNumbers slug={route.spot.slug} />
              </Suspense>
            </Card>
          )}
          {(isAuthor || admin) && (
            <Card title="Gerenciar">
              <div className="flex flex-wrap gap-2">
                {isAuthor && route.status !== "published" && <ButtonLink href={`/rotas/${route.id}/editar`}>Editar</ButtonLink>}
                {admin && route.status !== "published" && (
                  <form action={moderateRoute}>
                    <input type="hidden" name="route_id" value={route.id} />
                    <input type="hidden" name="status" value="published" />
                    <button type="submit" className="rounded-lg bg-yellow px-3.5 py-2 text-[13px] font-semibold text-ink">Publicar</button>
                  </form>
                )}
                {admin && route.status !== "rejected" && (
                  <form action={moderateRoute}>
                    <input type="hidden" name="route_id" value={route.id} />
                    <input type="hidden" name="status" value="rejected" />
                    <button type="submit" className="rounded-lg border border-line-strong px-3.5 py-2 text-[13px] font-semibold text-muted">
                      {route.status === "published" ? "Despublicar" : "Recusar"}
                    </button>
                  </form>
                )}
                <form action={deleteRoute}>
                  <input type="hidden" name="route_id" value={route.id} />
                  <button type="submit" className="rounded-lg border border-line-strong px-3.5 py-2 text-[13px] font-semibold text-negative">Excluir</button>
                </form>
              </div>
              {isAuthor && route.status === "published" && (
                <p className="mt-2 text-xs text-faint">Rotas publicadas não podem ser editadas. Peça ao admin para despublicar se precisar corrigir.</p>
              )}
            </Card>
          )}
        </div>
      </div>
    </>
  );
}

export default function RotaPage({ params }: { params: Params }) {
  return (
    <>
      <Link href="/rotas" className="mb-3 inline-block text-xs text-muted hover:text-yellow">← Voltar às rotas</Link>
      <Suspense fallback={<div className="h-[600px] animate-pulse rounded-xl bg-surface" />}>
        <RouteContent params={params} />
      </Suspense>
    </>
  );
}
