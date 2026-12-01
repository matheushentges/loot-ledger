import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Política de privacidade" };

export default function PrivacidadePage() {
  return (
    <article className="mx-auto max-w-2xl px-5 py-12 text-sm leading-7 text-muted">
      <h1 className="mb-4 text-2xl font-bold text-fg">Política de privacidade</h1>
      <p>Rascunho. A política completa (LGPD) será publicada antes da abertura do beta.</p>
      <p className="mt-4">
        Dados previstos: identificador e nome públicos da sua conta Discord, personagens cadastrados e hunts que você importar.
      </p>
      <Link href="/" className="mt-6 inline-block text-yellow hover:underline">Voltar</Link>
    </article>
  );
}
