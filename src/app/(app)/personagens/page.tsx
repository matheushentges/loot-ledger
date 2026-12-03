import type { Metadata } from "next";
import { Suspense } from "react";
import { ButtonLink, Chip, EmptyState, PageHeader } from "@/components/ui";
import { TibiaIcon } from "@/components/tibia-icon";
import { getMyCharacters, VOCATION_LABEL } from "@/lib/auth";
import { outfitFor } from "@/lib/tibia-icons";

export const metadata: Metadata = { title: "Meus personagens" };

const GOAL_LABEL: Record<string, string> = { xp: "Mais XP/h", lucro: "Mais lucro", equilibrio: "Equilíbrio" };

async function CharacterList() {
  const characters = await getMyCharacters();
  if (characters.length === 0) {
    return (
      <EmptyState title="Nenhum personagem cadastrado" action={<ButtonLink href="/onboarding" variant="primary">Cadastrar personagem</ButtonLink>}>
        Você pode acompanhar vários personagens e alternar entre eles no painel.
      </EmptyState>
    );
  }
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {characters.map((c) => (
        <article key={c.id} className="ti-host flex flex-col gap-2 rounded-xl border border-line bg-surface p-5">
          <div className="flex items-center gap-3">
            <TibiaIcon name={outfitFor(c.vocation)} size={48} />
            <h2 className="flex-1 text-lg font-bold">{c.name}</h2>
            <Chip tone="yellow">Lv {c.level ?? "?"}</Chip>
          </div>
          <p className="text-sm text-muted">{c.vocation ? VOCATION_LABEL[c.vocation] : "Vocação não informada"}</p>
          <p className="text-xs text-faint">
            Set: {c.equipment_set ?? "não informado"} · Objetivo: {c.goal ? GOAL_LABEL[c.goal] : "—"}
          </p>
        </article>
      ))}
    </div>
  );
}

export default function PersonagensPage() {
  return (
    <>
      <PageHeader title="Meus personagens" actions={<ButtonLink href="/onboarding">+ Novo personagem</ButtonLink>} />
      <Suspense fallback={<div className="h-32 animate-pulse rounded-xl bg-surface" />}>
        <CharacterList />
      </Suspense>
    </>
  );
}
