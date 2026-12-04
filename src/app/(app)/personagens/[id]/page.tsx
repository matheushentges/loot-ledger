import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { TibiaIcon } from "@/components/tibia-icon";
import { getMyCharacters, VOCATION_LABEL } from "@/lib/auth";
import { resolveSet } from "@/lib/equipment-data";
import { getMySets } from "@/lib/sets";
import { outfitFor } from "@/lib/tibia-icons";
import { CharacterForm } from "./character-form";
import { SetEditor } from "./set-editor";

export const metadata: Metadata = { title: "Personagem e sets" };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

async function Content({ params, searchParams }: Props) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const character = (await getMyCharacters()).find((c) => c.id === id);
  if (!character) notFound();
  const sets = await getMySets([id]);
  return (
    <>
      <div className="mb-6 flex flex-wrap items-center gap-4">
        <span className="ti-host grid size-20 place-items-center rounded-2xl border border-line bg-surface">
          <TibiaIcon name={outfitFor(character.vocation)} size={64} />
        </span>
        <div className="min-w-0 flex-1">
          <Link href="/personagens" className="text-xs text-muted hover:text-yellow">← Meus personagens</Link>
          <h1 className="text-2xl font-bold">{character.name}</h1>
          <p className="text-sm text-muted">
            {character.vocation ? VOCATION_LABEL[character.vocation] : "Vocação não informada"} · Level {character.level ?? "?"}
          </p>
        </div>
        {character.is_public && (
          <Link href={`/personagem/${character.id}`} className="text-sm font-medium text-yellow hover:underline">
            Ver perfil público
          </Link>
        )}
      </div>
      {sp.novo === "1" && (
        <p className="mb-4 rounded-lg border border-yellow/40 bg-blue-soft px-4 py-3 text-sm">
          Personagem criado! Agora monte o set dele: clique em cada espaço do inventário e escolha o item. O set em uso aparece no seu perfil e
          melhora as recomendações de spots.
        </p>
      )}
      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <div>
          <h2 className="mb-3 text-lg font-bold">Sets de equipamento</h2>
          <SetEditor
            key={character.id}
            characterId={character.id}
            vocation={character.vocation}
            level={character.level}
            sets={sets.map((s) => ({ id: s.id, name: s.name, is_active: s.is_active, resolved: resolveSet(s.items) }))}
          />
        </div>
        <aside className="h-fit rounded-xl border border-line bg-surface p-5">
          <h2 className="mb-4 text-lg font-bold">Dados do personagem</h2>
          <CharacterForm
            id={character.id}
            name={character.name}
            vocation={character.vocation}
            level={character.level}
            goal={character.goal}
            isPublic={character.is_public}
            showStats={character.show_stats}
            hideFromRanking={character.hide_from_ranking}
          />
        </aside>
      </div>
    </>
  );
}

export default function CharacterPage({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-surface" />}>
      <Content params={params} searchParams={searchParams} />
    </Suspense>
  );
}
