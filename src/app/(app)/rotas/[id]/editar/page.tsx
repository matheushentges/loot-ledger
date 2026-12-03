import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { EmptyState, PageHeader } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { getRoute } from "@/lib/route-data";
import { getHuntingPlaces } from "@/lib/tibiawiki";
import { RouteEditor } from "../../route-editor";

export const metadata: Metadata = { title: "Editar rota" };

type Params = Promise<{ id: string }>;

async function Editor({ params }: { params: Params }) {
  const { id } = await params;
  const [route, user] = await Promise.all([getRoute(id), getCurrentUser()]);
  if (!route) notFound();
  if (user?.id !== route.author_id || route.status === "published") {
    return <EmptyState title="Esta rota não pode ser editada">Só o autor edita, e apenas antes da publicação.</EmptyState>;
  }
  const spotNames = [...new Set(getHuntingPlaces().map((p) => p.name))].sort();
  return (
    <RouteEditor
      spotNames={spotNames}
      initial={{
        id: route.id,
        kind: route.kind,
        title: route.title,
        spotName: route.spot?.name,
        vocations: route.vocations,
        level_min: route.level_min,
        level_max: route.level_max,
        requirements: route.requirements,
        supplies: route.supplies,
        tips: route.tips,
        points: route.points,
        pois: route.pois,
      }}
    />
  );
}

export default function EditarRotaPage({ params }: { params: Params }) {
  return (
    <>
      <PageHeader title="Editar rota" />
      <Suspense fallback={<div className="h-[600px] animate-pulse rounded-xl bg-surface" />}>
        <Editor params={params} />
      </Suspense>
    </>
  );
}
