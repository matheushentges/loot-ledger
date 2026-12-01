import type { Metadata } from "next";
import { ButtonLink, EmptyState, PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Meus personagens" };

export default function PersonagensPage() {
  return (
    <>
      <PageHeader title="Meus personagens" />
      <EmptyState title="Nenhum personagem cadastrado" action={<ButtonLink href="/onboarding" variant="primary">Cadastrar personagem</ButtonLink>}>
        Você pode acompanhar vários personagens e alternar entre eles no painel.
      </EmptyState>
    </>
  );
}
