import type { Metadata } from "next";
import { Suspense } from "react";
import { ButtonLink, EmptyState, PageHeader } from "@/components/ui";
import { getCommunityCharacters } from "@/lib/public-characters";
import { CommunityBrowser } from "./community-browser";

export const metadata: Metadata = {
  title: "Comunidade",
  description: "Personagens públicos da comunidade: level, sets e XP/h e lucro/h medianos das hunts.",
};

async function CommunityContent() {
  const characters = await getCommunityCharacters();
  if (characters.length === 0) {
    return (
      <EmptyState title="Nenhum personagem público ainda" action={<ButtonLink href="/personagens" variant="primary">Tornar meu personagem público</ButtonLink>}>
        Marque &quot;Perfil público&quot; no cadastro do personagem para aparecer aqui. As estatísticas das hunts são uma opção à parte.
      </EmptyState>
    );
  }
  return <CommunityBrowser characters={characters} />;
}

export default function ComunidadePage() {
  return (
    <>
      <PageHeader
        title="Comunidade"
        subtitle="Personagens públicos: level, sets e o desempenho típico nas hunts de quem escolheu compartilhar."
        actions={<ButtonLink href="/personagens">Meu perfil público</ButtonLink>}
      />
      <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-surface" />}>
        <CommunityContent />
      </Suspense>
    </>
  );
}
