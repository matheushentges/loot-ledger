import type { TibiaIconKey } from "@/lib/tibia-icons";

// Ferramentas de admin (só o dono). Fonte única para o hub /admin, a sidebar e o menu mobile.

export type AdminLink = { href: string; label: string; description: string; icon: TibiaIconKey };

export const ADMIN_HOME = "/admin";

export const ADMIN_LINKS: AdminLink[] = [
  { href: "/admin/usuarios", label: "Usuários", description: "Quem se cadastrou, último acesso e bloqueios.", icon: "ui.account" },
  { href: "/rotas/moderacao", label: "Moderação de rotas", description: "Revise o trajeto no mapa e publique as rotas enviadas.", icon: "nav.routes" },
  { href: "/streamers/admin", label: "Streamers parceiros", description: "Quem aparece na aba Streamers.", icon: "nav.streamers" },
  { href: "/sobre/apoiadores", label: "Mural de apoiadores", description: "Quem aparece na página Sobre.", icon: "ind.crystal" },
  { href: "/admin/boosted", label: "Boostados do dia", description: "Boss e criatura boostados mostrados no cabeçalho.", icon: "marker.skull" },
  { href: "/admin/registro", label: "Registro de ações", description: "Histórico de moderação, cadastros e bloqueios.", icon: "ui.moderation" },
];

const matches = (path: string, href: string) => path === href || path.startsWith(`${href}/`);

/** Está no hub ou em alguma ferramenta de admin (para destacar "Painel admin" na navegação). */
export function isAdminPath(path: string): boolean {
  return matches(path, ADMIN_HOME) || ADMIN_LINKS.some((l) => matches(path, l.href));
}
