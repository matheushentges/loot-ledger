import type { TibiaIconKey } from "@/lib/tibia-icons";

/** `icon: "outfit"` usa o outfit da vocação do personagem principal. */
export type NavItem = { href: string; label: string; short: string; icon: TibiaIconKey | "outfit"; mobile: boolean };

export const NAV_ITEMS: NavItem[] = [
  { href: "/ranking", label: "Ranking mensal", short: "Ranking", icon: "ind.star", mobile: true },
  { href: "/dashboard", label: "Dashboard", short: "Início", icon: "nav.dashboard", mobile: true },
  { href: "/importar", label: "Importar hunt", short: "Importar", icon: "nav.import", mobile: true },
  { href: "/evolucao", label: "Evolução", short: "Evolução", icon: "nav.evolution", mobile: true },
  { href: "/sessoes", label: "Minhas hunts", short: "Sessões", icon: "ind.gold", mobile: false },
  { href: "/hunts", label: "Hunting places", short: "Hunts", icon: "nav.hunts", mobile: true },
  { href: "/rotas", label: "Rotas de hunt", short: "Rotas", icon: "nav.routes", mobile: false },
  { href: "/comunidade", label: "Comunidade", short: "Comunidade", icon: "nav.community", mobile: false },
  { href: "/streamers", label: "Streamers", short: "Streamers", icon: "nav.streamers", mobile: false },
  { href: "/personagens", label: "Meus personagens", short: "Chars", icon: "outfit", mobile: false },
];
