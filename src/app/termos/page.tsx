import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Termos de uso" };

export default function TermosPage() {
  return (
    <article className="mx-auto max-w-2xl px-5 py-12 text-sm leading-7 text-muted">
      <h1 className="mb-4 text-2xl font-bold text-fg">Termos de uso</h1>
      <p>Rascunho. Os termos completos serão publicados antes da abertura do beta.</p>
      <p className="mt-4">
        O Loot Ledger é um projeto da comunidade, gratuito e sem fins lucrativos, não afiliado à CipSoft ou ao RubinOT.
      </p>
      <Link href="/" className="mt-6 inline-block text-yellow hover:underline">Voltar</Link>
    </article>
  );
}
