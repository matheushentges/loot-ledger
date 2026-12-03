import type { SpriteName } from "@/components/brand/pixel-art";

export type NavItem = { href: string; label: string; short: string; sprite: SpriteName; mobile: boolean };

export const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", short: "Início", sprite: "chest", mobile: true },
  { href: "/importar", label: "Importar hunt", short: "Importar", sprite: "scroll", mobile: true },
  { href: "/evolucao", label: "Evolução", short: "Evolução", sprite: "sword", mobile: true },
  { href: "/hunts", label: "Hunting places", short: "Hunts", sprite: "skull", mobile: false },
  { href: "/guia", label: "Guia de hunts e builds", short: "Guia", sprite: "book", mobile: true },
  { href: "/rotas", label: "Rotas de hunt", short: "Rotas", sprite: "map", mobile: false },
  { href: "/personagens", label: "Meus personagens", short: "Chars", sprite: "helmet", mobile: false },
];
