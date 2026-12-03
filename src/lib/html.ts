const ENTITIES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

/**
 * Escapa texto para uso como HTML. Obrigatório em tudo que vai para APIs que montam innerHTML
 * (ex.: `bindTooltip` e `divIcon` do Leaflet) quando o texto vem do usuário.
 */
export function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (c) => ENTITIES[c]);
}
