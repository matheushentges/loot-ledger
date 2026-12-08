import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/ui";
import { getActiveCharacter, getMyCharacters } from "@/lib/auth";
import { spotSlug } from "@/lib/spot-match";
import { getHuntingPlaces } from "@/lib/tibiawiki";
import { RouteEditor } from "../route-editor";

export const metadata: Metadata = { title: "Nova rota" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

async function Editor({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const slug = typeof sp.spot === "string" ? sp.spot : undefined;
  const places = getHuntingPlaces();
  const place = slug ? places.find((p) => spotSlug(p.title) === slug) : undefined;
  const spotNames = [...new Set(places.map((p) => p.name))].sort();
  const kind = sp.tipo === "acesso" ? "acesso" : "hunt";
  const [mine, active] = await Promise.all([getMyCharacters(), getActiveCharacter()]);
  const characters = mine.map((c) => ({ id: c.id, name: c.name }));
  return (
    <RouteEditor
      initial={{ kind, spotName: place?.name, center: place?.coords[0] ?? null, characterId: active?.id ?? null }}
      spotNames={spotNames}
      characters={characters}
    />
  );
}

export default function NovaRotaPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <>
      <PageHeader title="Nova rota" subtitle="Clique no mapa para marcar o trajeto e os pontos de interesse." />
      <Suspense fallback={<div className="h-[600px] animate-pulse rounded-xl bg-surface" />}>
        <Editor searchParams={searchParams} />
      </Suspense>
    </>
  );
}
