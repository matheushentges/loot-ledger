// Rotas de hunt: tipos, limites do mapa (tibia-map-data) e validação do que o editor envia.

export const MAP_BOUNDS = { xMin: 31744, yMin: 30976, width: 2560, height: 2048, zMin: 0, zMax: 15 } as const;
export const GROUND_FLOOR = 7;

/** PNG do andar no tibia-map-data (uso liberado no README do projeto; créditos a tibiamaps.io). */
export function floorUrl(z: number): string {
  return `https://tibiamaps.github.io/tibia-map-data/floor-${String(z).padStart(2, "0")}-map.png`;
}

/** Coordenada do jogo -> [lat, lng] no Leaflet CRS.Simple (1 px = 1 sqm, eixo y invertido). */
export function toLatLng(x: number, y: number): [number, number] {
  return [-(y - MAP_BOUNDS.yMin), x - MAP_BOUNDS.xMin];
}

export function fromLatLng(lat: number, lng: number): { x: number; y: number } {
  return { x: Math.floor(lng) + MAP_BOUNDS.xMin, y: Math.floor(-lat) + MAP_BOUNDS.yMin };
}

export function inBounds(x: number, y: number, z: number): boolean {
  return (
    Number.isInteger(x) && Number.isInteger(y) && Number.isInteger(z) &&
    x >= MAP_BOUNDS.xMin && x < MAP_BOUNDS.xMin + MAP_BOUNDS.width &&
    y >= MAP_BOUNDS.yMin && y < MAP_BOUNDS.yMin + MAP_BOUNDS.height &&
    z >= MAP_BOUNDS.zMin && z <= MAP_BOUNDS.zMax
  );
}

export const POINT_KINDS = ["walk", "stairs_up", "stairs_down", "rope", "hole", "ladder", "teleport"] as const;
export type PointKind = (typeof POINT_KINDS)[number];
export const POINT_KIND_LABEL: Record<PointKind, string> = {
  walk: "Caminho",
  stairs_up: "Subir escada",
  stairs_down: "Descer escada",
  rope: "Corda",
  hole: "Buraco",
  ladder: "Escada de mão",
  teleport: "Teleporte",
};

export const POI_TYPES = ["respawn", "npc", "depot", "safe", "lure", "danger"] as const;
export type PoiType = (typeof POI_TYPES)[number];
export const POI_TYPE_LABEL: Record<PoiType, string> = {
  respawn: "Respawn",
  npc: "NPC",
  depot: "Depot",
  safe: "Safe spot",
  lure: "Lure",
  danger: "Perigo",
};
export const POI_COLOR: Record<PoiType, string> = {
  respawn: "#F87171",
  npc: "#60A5FA",
  depot: "#4ADE80",
  safe: "#A78BFA",
  lure: "#FACC15",
  danger: "#FB923C",
};

export type RoutePoint = { x: number; y: number; z: number; kind: PointKind; note?: string };
export type RoutePoi = { x: number; y: number; z: number; type: PoiType; label?: string };

export type RoutePayload = { points: RoutePoint[]; pois: RoutePoi[] };
export type PayloadResult = { ok: true; value: RoutePayload } | { ok: false; error: string };

const MAX_POINTS = 500;
const MAX_POIS = 100;

function str(v: unknown, max: number): string | undefined {
  if (typeof v !== "string") return undefined;
  const t = v.trim().slice(0, max);
  return t || undefined;
}

/** Valida o JSON de pontos/POIs vindo do editor (nunca confiar no cliente). */
export function parseRoutePayload(pointsJson: string, poisJson: string): PayloadResult {
  let rawPoints: unknown, rawPois: unknown;
  try {
    rawPoints = JSON.parse(pointsJson || "[]");
    rawPois = JSON.parse(poisJson || "[]");
  } catch {
    return { ok: false, error: "Dados do mapa inválidos. Recarregue a página e tente de novo." };
  }
  if (!Array.isArray(rawPoints) || !Array.isArray(rawPois)) return { ok: false, error: "Dados do mapa inválidos." };
  if (rawPoints.length < 2) return { ok: false, error: "Marque pelo menos 2 pontos no trajeto." };
  if (rawPoints.length > MAX_POINTS) return { ok: false, error: `O trajeto aceita até ${MAX_POINTS} pontos.` };
  if (rawPois.length > MAX_POIS) return { ok: false, error: `A rota aceita até ${MAX_POIS} pontos de interesse.` };

  const points: RoutePoint[] = [];
  for (const p of rawPoints as Record<string, unknown>[]) {
    const x = Number(p?.x), y = Number(p?.y), z = Number(p?.z);
    if (!inBounds(x, y, z)) return { ok: false, error: "Há um ponto fora do mapa." };
    const kind = POINT_KINDS.find((k) => k === p?.kind);
    if (!kind) return { ok: false, error: "Tipo de ponto inválido." };
    points.push({ x, y, z, kind, note: str(p?.note, 120) });
  }
  const pois: RoutePoi[] = [];
  for (const p of rawPois as Record<string, unknown>[]) {
    const x = Number(p?.x), y = Number(p?.y), z = Number(p?.z);
    if (!inBounds(x, y, z)) return { ok: false, error: "Há um ponto de interesse fora do mapa." };
    const type = POI_TYPES.find((t) => t === p?.type);
    if (!type) return { ok: false, error: "Tipo de ponto de interesse inválido." };
    pois.push({ x, y, z, type, label: str(p?.label, 60) });
  }
  return { ok: true, value: { points, pois } };
}

/** Andares usados na rota, em ordem de aparição (para o seletor de andar). */
/** Andares usados pela rota; o andar principal (onde fica a hunt) vem primeiro. */
export function floorsUsed(points: { x: number; y: number; z: number }[], pois: { z: number }[] = []): number[] {
  const out: number[] = [];
  for (const p of [...points, ...pois]) if (!out.includes(p.z)) out.push(p.z);
  const main = mainFloor(points);
  return main == null ? out : [main, ...out.filter((z) => z !== main)];
}

/**
 * Andar onde a rota passa mais tempo: maior comprimento de trajeto no mesmo andar (o circuito da hunt),
 * não o andar da entrada. Empate ou rota sem trechos: andar com mais pontos.
 */
export function mainFloor(points: { x: number; y: number; z: number }[]): number | null {
  if (points.length === 0) return null;
  const length = new Map<number, number>();
  const count = new Map<number, number>();
  points.forEach((p, i) => {
    count.set(p.z, (count.get(p.z) ?? 0) + 1);
    const prev = points[i - 1];
    if (prev && prev.z === p.z) length.set(p.z, (length.get(p.z) ?? 0) + Math.hypot(p.x - prev.x, p.y - prev.y));
  });
  return [...count.keys()].sort((a, b) => (length.get(b) ?? 0) - (length.get(a) ?? 0) || (count.get(b) ?? 0) - (count.get(a) ?? 0))[0];
}

export const ROUTE_KINDS = ["hunt", "acesso"] as const;
export type RouteKind = (typeof ROUTE_KINDS)[number];
export const ROUTE_KIND_LABEL: Record<RouteKind, string> = { hunt: "Rota da hunt", acesso: "Como chegar" };

export const STATUS_LABEL = { draft: "Rascunho", pending: "Em revisão", published: "Publicada", rejected: "Recusada" } as const;
export type RouteStatus = keyof typeof STATUS_LABEL;

/** "90+", "até 200", "90–200" ou null quando a rota não informa level. */
export function formatLevelRange(min: number | null, max: number | null): string | null {
  if (min && max) return min === max ? String(min) : `${min}–${max}`;
  if (min) return `${min}+`;
  if (max) return `até ${max}`;
  return null;
}
