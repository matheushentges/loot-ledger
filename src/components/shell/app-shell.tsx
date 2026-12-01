import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { LogoMark } from "@/components/brand/pixel-art";
import { SidebarLinks, TabBarLinks } from "./nav-links";

export function Wordmark({ size = 15 }: { size?: number }) {
  return (
    <span className="font-display font-bold tracking-[0.06em]" style={{ fontSize: size }}>
      LOOT LEDGER
    </span>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh">
      <aside className="sticky top-0 hidden h-dvh w-62 shrink-0 flex-col gap-4 border-r border-line bg-surface px-4 py-5 md:flex">
        <Link href="/dashboard" className="flex items-center gap-2.5 px-2 py-1.5">
          <LogoMark size={28} />
          <Wordmark />
        </Link>
        <Suspense fallback={<div className="h-64" />}>
          <SidebarLinks />
        </Suspense>
        <div className="flex-1" />
        <div className="rounded-xl border border-line bg-raised p-3.5">
          <p className="text-[10px] font-semibold tracking-[0.08em] text-faint">PERSONAGEM ATIVO</p>
          <p className="mt-1.5 text-sm font-semibold">Nenhum personagem</p>
          <Link href="/onboarding" className="text-xs text-muted underline-offset-2 hover:text-yellow hover:underline">
            Cadastrar personagem
          </Link>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-2.5 px-5 py-4 md:hidden">
          <LogoMark size={26} />
          <Wordmark size={14} />
        </header>
        <main className="flex-1 px-5 pb-28 pt-2 md:px-8 md:py-7">{children}</main>
      </div>

      <div className="fixed inset-x-0 bottom-0 border-t border-line bg-surface px-2 py-2.5 md:hidden">
        <Suspense fallback={<div className="h-10" />}>
          <TabBarLinks />
        </Suspense>
      </div>
    </div>
  );
}
