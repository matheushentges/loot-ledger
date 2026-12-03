import type { Metadata } from "next";
import { Suspense } from "react";
import { ButtonLink, Card, EmptyState, PageHeader } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { getMyRoutes, getPendingRoutes, getPublishedRoutes } from "@/lib/route-data";
import { RouteBrowser } from "./route-browser";
import { RouteCard } from "./route-card";
import { isOwner } from "@/lib/admin";
import { getFavoriteIds } from "@/lib/favorites";

export const metadata: Metadata = { title: "Rotas de hunt" };

async function RoutesContent() {
  const [published, user, favs] = await Promise.all([getPublishedRoutes({ limit: 2000 }), getCurrentUser(), getFavoriteIds()]);
  const [mine, admin] = user ? await Promise.all([getMyRoutes(user.id), isOwner()]) : [[], false];
  const pendingCount = admin ? (await getPendingRoutes()).length : 0;

  return (
    <div className="flex flex-col gap-6">
      {admin && (
        <div className="flex items-center gap-3 rounded-xl border border-yellow bg-blue-soft p-4">
          <p className="flex-1 text-sm">
            Moderação: <strong>{pendingCount}</strong> {pendingCount === 1 ? "rota aguardando" : "rotas aguardando"} revisão.
          </p>
          <ButtonLink href="/rotas/moderacao" variant="primary">Revisar</ButtonLink>
        </div>
      )}
      {user && mine.length > 0 && (
        <Card title="Minhas rotas">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {mine.map((r) => <RouteCard key={r.id} r={r} showStatus />)}
          </div>
        </Card>
      )}
      {published.length === 0 ? (
        <EmptyState title="Nenhuma rota publicada ainda" action={<ButtonLink href="/rotas/nova" variant="primary">Criar a primeira rota</ButtonLink>}>
          Desenhe o trajeto de uma hunt no mapa, marque respawns e pontos de interesse e envie para revisão.
        </EmptyState>
      ) : (
        <RouteBrowser routes={published} favoriteIds={favs.routes} loggedIn={favs.loggedIn} />
      )}
    </div>
  );
}

export default function RotasPage() {
  return (
    <>
      <PageHeader
        title="Rotas de hunt"
        subtitle="Trajetos desenhados pela comunidade no mapa, com requisitos, dicas e pontos de interesse."
        actions={<ButtonLink href="/rotas/nova" variant="primary">+ Nova rota</ButtonLink>}
      />
      <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-surface" />}>
        <RoutesContent />
      </Suspense>
      <p className="mt-6 text-xs text-faint">
        Mapa: <a href="https://tibiamaps.io" target="_blank" rel="noopener noreferrer" className="underline">tibiamaps.io</a> (tibia-map-data) ·
        imagens do mapa © CipSoft. Dados do Tibia global; áreas exclusivas do RubinOT podem não aparecer.
      </p>
    </>
  );
}
