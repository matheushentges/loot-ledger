import type { Metadata } from "next";
import { Suspense } from "react";
import { ButtonLink, Chip, EmptyState, PageHeader } from "@/components/ui";
import { TibiaIcon } from "@/components/tibia-icon";
import { getMyCharacters, VOCATION_LABEL } from "@/lib/auth";
import Link from "next/link";
import { Inventory } from "@/components/equipment/inventory";
import { ResistSummary } from "@/components/equipment/resist-summary";
import { sumResist } from "@/lib/equipment";
import { resolveSet } from "@/lib/equipment-data";
import { getMySets } from "@/lib/sets";
import { outfitFor } from "@/lib/tibia-icons";

export const metadata: Metadata = { title: "Meus personagens" };

const GOAL_LABEL: Record<string, string> = {
  xp: "Mais XP/h",
  lucro: "Mais lucro",
  equilibrio: "Equilíbrio",
};

async function CharacterList() {
  const characters = await getMyCharacters();
  if (characters.length === 0) {
    return (
      <EmptyState
        title="Nenhum personagem cadastrado"
        action={
          <ButtonLink href="/onboarding" variant="primary">
            Cadastrar personagem
          </ButtonLink>
        }
      >
        Você pode acompanhar vários personagens e alternar entre eles no painel.
      </EmptyState>
    );
  }
  const sets = await getMySets(characters.map((c) => c.id));
  return (
    <div className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
      {characters.map((c) => {
        const active = sets.find((s) => s.character_id === c.id && s.is_active);
        const count = sets.filter((s) => s.character_id === c.id).length;
        const resolved = resolveSet(active?.items);
        return (
          <article
            key={c.id}
            className="ti-host flex flex-col gap-3 rounded-xl border border-line bg-surface p-5"
          >
            <div className="flex items-center gap-3">
              <TibiaIcon name={outfitFor(c.vocation)} size={48} />
              <h2 className="flex-1 text-lg font-bold">{c.name}</h2>
              <Chip tone="yellow">Lv {c.level ?? "?"}</Chip>
            </div>
            <p className="text-sm text-muted">
              {c.vocation
                ? VOCATION_LABEL[c.vocation]
                : "Vocação não informada"}
            </p>
            <p className="text-xs text-faint">
              Objetivo: {c.goal ? GOAL_LABEL[c.goal] : "—"}
              {c.is_public && (c.show_stats ? " · perfil público com estatísticas" : " · perfil público")}
            </p>
            <div className="flex gap-4 rounded-lg border border-line bg-ink p-3">
              <Inventory items={resolved} size={38} />
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <p className="text-[10px] font-semibold tracking-[0.08em] text-faint">
                  SET EM USO
                </p>
                <p className="truncate text-sm font-semibold">
                  {active?.name ?? "Nenhum set"}
                </p>
                <ResistSummary resist={sumResist(resolved)} compact />
                <p className="mt-auto text-[11px] text-faint">
                  {count} {count === 1 ? "set" : "sets"}
                </p>
              </div>
            </div>
            <Link
              href={`/personagens/${c.id}`}
              className="rounded-lg border border-line-strong px-3 py-2 text-center text-sm font-semibold hover:border-yellow hover:text-yellow"
            >
              Editar personagem e sets
            </Link>
            {c.is_public && (
              <Link href={`/personagem/${c.id}`} className="-mt-1 text-center text-xs font-medium text-yellow hover:underline">
                Ver perfil público
              </Link>
            )}
          </article>
        );
      })}
    </div>
  );
}

export default function PersonagensPage() {
  return (
    <>
      <PageHeader
        title="Meus personagens"
        actions={<ButtonLink href="/onboarding">+ Novo personagem</ButtonLink>}
      />
      <Suspense
        fallback={<div className="h-32 animate-pulse rounded-xl bg-surface" />}
      >
        <CharacterList />
      </Suspense>
    </>
  );
}
