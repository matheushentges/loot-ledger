import type { Metadata } from "next";
import { Suspense } from "react";
import { ButtonLink, EmptyState, PageHeader } from "@/components/ui";
import { getActiveCharacter, getMyCharacters } from "@/lib/auth";
import { getHuntingPlaces } from "@/lib/tibiawiki";
import { ImportForm } from "./import-form";

export const metadata: Metadata = { title: "Importar hunt" };

async function ImportSection() {
  const [characters, active] = await Promise.all([getMyCharacters(), getActiveCharacter()]);
  if (characters.length === 0) {
    return (
      <EmptyState title="Cadastre um personagem primeiro" action={<ButtonLink href="/onboarding" variant="primary">Cadastrar personagem</ButtonLink>}>
        Cada hunt fica ligada a um personagem para calcular a evolução e as médias.
      </EmptyState>
    );
  }
  const spotNames = [...new Set(getHuntingPlaces().map((p) => p.name))].sort();
  return <ImportForm characters={characters.map(({ id, name }) => ({ id, name }))} spotNames={spotNames} defaultCharacterId={active?.id} />;
}

export default function ImportarPage() {
  return (
    <>
      <PageHeader title="Importar hunt" subtitle="Cole o texto do Hunt Analyser do jogo. Conferimos antes de salvar." />
      <Suspense fallback={<div className="h-80 animate-pulse rounded-xl bg-surface" />}>
        <ImportSection />
      </Suspense>
    </>
  );
}
