import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { LogoMark } from "@/components/brand/pixel-art";
import { SupportButton } from "@/components/support/support-button";
import { SupportOptions } from "@/components/support/support-options";
import { MobileUserMenu } from "./mobile-user-menu";
import { getActiveCharacter, getCurrentUser } from "@/lib/auth";
import { outfitFor } from "@/lib/tibia-icons";
import { isOwner } from "@/lib/admin";
import { AdminSidebarLink, SidebarLinks, SidebarList, TabBarLinks, TabBarList } from "./nav-links";
import { UserPanel } from "./user-panel";
import { LoginPrompt } from "@/components/auth/login-prompt";
import { BoostedToday } from "@/components/boosted/boosted-today";

export function Wordmark({ size = 15 }: { size?: number }) {
  return (
    <span className="font-display font-bold tracking-[0.06em]" style={{ fontSize: size }}>
      LOOT LEDGER
    </span>
  );
}

/** Menu com o outfit da vocação do personagem ativo (lê a sessão: fica dentro de <Suspense>). */
async function Nav({ variant }: { variant: "sidebar" | "tabbar" }) {
  const active = await getActiveCharacter();
  const outfit = outfitFor(active?.vocation);
  return variant === "sidebar" ? <SidebarLinks outfit={outfit} /> : <TabBarLinks outfit={outfit} />;
}

/** Link do painel admin na sidebar, só para o dono do site (lê a sessão: fica dentro de <Suspense>). */
async function AdminNavLink() {
  return (await isOwner()) ? <AdminSidebarLink /> : null;
}

/** Popup de login só para quem não está logado (lê a sessão: fica dentro de <Suspense>). */
async function LoginPromptGate() {
  const user = await getCurrentUser();
  return user ? null : <LoginPrompt />;
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh">
      <aside className="sticky top-0 hidden h-dvh w-62 shrink-0 flex-col gap-4 border-r border-line bg-surface px-4 py-5 md:flex">
        <Link href="/dashboard" className="flex items-center gap-2.5 px-2 py-1.5">
          <LogoMark size={28} />
          <Wordmark />
        </Link>
        <SupportButton>
          <SupportOptions />
        </SupportButton>
        <Suspense fallback={<SidebarList />}>
          <Nav variant="sidebar" />
        </Suspense>
        <Suspense fallback={null}>
          <AdminNavLink />
        </Suspense>
        <div className="flex-1" />
        <Suspense fallback={<div className="h-28 animate-pulse rounded-xl bg-raised" />}>
          <UserPanel />
        </Suspense>
        <Link href="/sobre" className="px-2 text-xs text-faint hover:text-yellow">Sobre o projeto</Link>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-2.5 px-5 py-4 md:hidden">
          <LogoMark size={26} />
          <span className="flex-1">
            <Wordmark size={14} />
          </span>
          <SupportButton compact>
            <SupportOptions />
          </SupportButton>
          <Suspense fallback={<div className="size-[30px] rounded-full bg-raised" />}>
            <MobileUserMenu />
          </Suspense>
        </header>
        <main className="flex-1 px-5 pb-28 pt-2 md:px-8 md:py-7">
          <Suspense fallback={null}>
            <BoostedToday className="mb-4 md:justify-end" />
          </Suspense>
          {children}
        </main>
      </div>

      <div className="fixed inset-x-0 bottom-0 border-t border-line bg-surface px-2 py-2.5 md:hidden">
        <Suspense fallback={<TabBarList />}>
          <Nav variant="tabbar" />
        </Suspense>
      </div>
      <Suspense fallback={null}>
        <LoginPromptGate />
      </Suspense>
    </div>
  );
}
