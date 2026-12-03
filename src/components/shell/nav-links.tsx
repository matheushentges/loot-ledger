"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Sprite } from "@/components/brand/pixel-art";
import { NAV_ITEMS } from "./nav-items";

function isActive(pathname: string, href: string) {
  // As páginas dos spots ficam em /guia/[slug] e pertencem a "Hunting places".
  if (href === "/hunts" && pathname.startsWith("/guia/")) return true;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SidebarLinks() {
  const pathname = usePathname();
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
            <Sprite name={item.sprite} size={22} />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function TabBarLinks() {
  const pathname = usePathname();
  return (
    <nav className="flex justify-between" aria-label="Navegação principal">
      {NAV_ITEMS.filter((i) => i.mobile).map((item) => {
        const active = isActive(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`flex w-20 flex-col items-center gap-1 text-[11px] ${active ? "font-semibold text-yellow" : "font-medium text-muted"}`}
          >
            <Sprite name={item.sprite} size={22} />
            {item.short}
          </Link>
        );
      })}
    </nav>
  );
}
