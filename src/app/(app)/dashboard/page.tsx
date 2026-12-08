import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ButtonLink, Card, EmptyState, PageHeader } from "@/components/ui";
import { getActiveCharacter, VOCATION_LABEL } from "@/lib/auth";
import { getDashboard } from "@/lib/hunts";
import { getMyFavorites } from "@/lib/favorites";
import { ROUTE_KIND_LABEL } from "@/lib/routes";
import { DashboardView } from "./dashboard-view";

export const metadata: Metadata = { title: "Dashboard" };

async function DashboardContent() {
  const character = await getActiveCharacter();
  if (!character) {
    return (
      <EmptyState title="Cadastre seu personagem" action={<ButtonLink href="/onboarding" variant="primary">Cadastrar personagem</ButtonLink>}>
        O painel mostra as métricas por personagem.
      </EmptyState>
    );
  }

  const data = await getDashboard(character.id);
  const subtitle = `Últimos 30 dias · ${character.name}${character.vocation ? ` (${VOCATION_LABEL[character.vocation]})` : ""}`;

  if (data.hunts.length === 0) {
    return (
      <>
        <p className="-mt-4 mb-6 text-sm text-muted">{subtitle}</p>
        <EmptyState title="Nenhuma hunt ainda" action={<ButtonLink href="/importar" variant="primary">Importar minha primeira hunt</ButtonLink>}>
          Cole o texto do Hunt Analyser do jogo e o painel mostra XP/h, lucro/h, top monstros e a comparação entre sessões.
        </EmptyState>
      </>
    );
  }

  return <DashboardView subtitle={subtitle} data={data} />;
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
