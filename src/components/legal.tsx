import Link from "next/link";
import type { ReactNode } from "react";
import { LogoMark } from "@/components/brand/pixel-art";

export const CONTACT_URL = "https://github.com/matheushentges/loot-ledger/issues";
export const LAST_UPDATED = "2 de dezembro de 2026";

export function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mx-auto max-w-3xl px-5 py-10">
      <Link href="/" className="mb-8 flex items-center gap-2.5">
        <LogoMark size={26} />
        <span className="font-display text-sm font-bold tracking-[0.06em]">LOOT LEDGER</span>
      </Link>
      <h1 className="text-3xl font-bold">{title}</h1>
      <p className="mt-2 text-sm text-faint">Última atualização: {LAST_UPDATED}</p>
      <div className="mt-8 flex flex-col gap-8 text-[15px] leading-7 text-muted [&_a]:text-info [&_a]:underline [&_h2]:mb-2 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-fg [&_li]:ml-5 [&_li]:list-disc [&_strong]:text-fg">
        {children}
      </div>
      <p className="mt-12 text-sm">
        <Link href="/" className="text-yellow hover:underline">Voltar ao início</Link>
      </p>
    </div>
  );
}
