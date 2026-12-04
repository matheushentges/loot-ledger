"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { TibiaIcon } from "@/components/tibia-icon";
import { ADMIN_HOME, isAdminPath } from "@/lib/admin-links";
import type { TibiaIconKey } from "@/lib/tibia-icons";
import { NAV_ITEMS, type NavItem } from "./nav-items";

function isActive(pathname: string, href: string) {
  // As páginas dos spots ficam em /guia/[slug] e pertencem a "Hunting places".
  if (href === "/hunts" && pathname.startsWith("/guia/")) return true;
  return pathname === href || pathname.startsWith(`${href}/`);
}

function NavIcon({ item, outfit, size }: { item: NavItem; outfit: TibiaIconKey; size: number }) {
  return <TibiaIcon name={item.icon === "outfit" ? outfit : item.icon} size={size} />;
}

type Props = { outfit?: TibiaIconKey };

export function SidebarLinks({ outfit = "outfit.none" }: Props) {
  return <SidebarList pathname={usePathname()} outfit={outfit} />;
}

export function TabBarLinks({ outfit = "outfit.none" }: Props) {
  return <TabBarList pathname={usePathname()} outfit={outfit} />;
}

/** Entrada do painel admin na sidebar (só renderizada para o dono). Fica ativa em qualquer ferramenta de admin. */
export function AdminSidebarLink() {
  const active = isAdminPath(usePathname());
  return (
    <div className="mt-1 border-t border-line pt-2">
      <Link
        href={ADMIN_HOME}
        aria-current={active ? "page" : undefined}
        className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors ${
          active ? "bg-blue-soft font-semibold text-yellow" : "font-medium text-muted hover:bg-raised hover:text-fg"
        }`}
      >
        <TibiaIcon name="ui.moderation" size={26} />
        Painel admin
      </Link>
    </div>
  );
}

/** Versões sem `usePathname` (sem item ativo), para o fallback do <Suspense>. */
export function SidebarList({ pathname = "", outfit = "outfit.none" }: Props & { pathname?: string }) {
  return (
    <nav className="flex flex-col gap-1" aria-label="Navegação principal">
      {NAV_ITEMS.map((item) => {
        const active = isActive(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors ${
              active ? "bg-blue-soft font-semibold text-yellow" : "font-medium text-muted hover:bg-raised hover:text-fg"
            }`}
          >
            <NavIcon item={item} outfit={outfit} size={26} />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function TabBarList({ pathname = "", outfit = "outfit.none" }: Props & { pathname?: string }) {
  return (
    <nav className="flex justify-between" aria-label="Navegação principal">
      {NAV_ITEMS.filter((i) => i.mobile).map((item) => {
        const active = isActive(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`flex min-w-0 flex-1 flex-col items-center gap-1 text-[11px] ${active ? "font-semibold text-yellow" : "font-medium text-muted"}`}
          >
            <NavIcon item={item} outfit={outfit} size={24} />
            {item.short}
          </Link>
        );
      })}
    </nav>
  );
}
