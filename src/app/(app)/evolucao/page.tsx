import type { Metadata } from "next";
import { EmptyState, PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Evolução" };

export default function EvolucaoPage() {
  return (
    <>
      <PageHeader title="Evolução do personagem" subtitle="Level e XP ao longo do tempo" />
      <EmptyState title="Sem dados de evolução ainda">
        Depois que você cadastrar um personagem, registramos um snapshot por dia e a cada hunt importada.
      </EmptyState>
    </>
  );
}
