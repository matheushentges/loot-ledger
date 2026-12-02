import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { LogoMark } from "@/components/brand/pixel-art";
import { MobileUserMenu } from "./mobile-user-menu";
import { SidebarLinks, TabBarLinks } from "./nav-links";
import { UserPanel } from "./user-panel";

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
        <Suspense fallback={<div className="h-28 animate-pulse rounded-xl bg-raised" />}>
          <UserPanel />
        </Suspense>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-2.5 px-5 py-4 md:hidden">
          <LogoMark size={26} />
          <span className="flex-1">
            <Wordmark size={14} />
          </span>
          <Suspense fallback={<div className="size-[30px] rounded-full bg-raised" />}>
            <MobileUserMenu />
          </Suspense>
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
