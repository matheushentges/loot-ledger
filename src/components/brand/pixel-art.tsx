// Pixel art original do Loot Ledger (logo e ícones do menu), desenhada em grade.
// Cada string é uma linha; cada caractere é uma cor da paleta ("." = transparente).

type PixelArtProps = { rows: readonly string[]; palette: Record<string, string>; size?: number; title?: string };

export function PixelArt({ rows, palette, size = 24, title }: PixelArtProps) {
  const w = Math.max(...rows.map((r) => r.length));
  const h = rows.length;
  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${w} ${h}`}
      shapeRendering="crispEdges"
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      {rows.flatMap((row, y) =>
        [...row].map((ch, x) => (palette[ch] ? <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={palette[ch]} /> : null)),
      )}
    </svg>
  );
}

const LOGO_PALETTE = { o: "#0B1020", U: "#2563EB", h: "#93C5FD", y: "#FACC15", w: "#E8E1C8", g: "#B8860B", Y: "#FDE047" };
const LOGO = [
  "................",
  "..oooooooooo....",
  ".oUUUUUUUUUUo...",
  ".oUhhhhhhhhUo...",
  ".oUUUUUUUUUUo...",
  ".oUUUUUUUUUUo...",
  ".oUUUyyyyUUUo...",
  ".oUUUUUUUUUUo...",
  ".oUUUUUUUUUUo...",
  ".oUUUUUUUoooo...",
  ".oUUUUUUoggggo..",
  ".oUUUUUogYYYYgo.",
  ".owwwwwogYggYgo.",
  ".ooooooogYYYYgo.",
  "........oggggo..",
  ".........oooo...",
] as const;

export function LogoMark({ size = 28 }: { size?: number }) {
  return <PixelArt rows={LOGO} palette={LOGO_PALETTE} size={size} title="Loot Ledger" />;
}

const SPRITE_PALETTE = {
  o: "#2A1B3D", b: "#8B5A2B", g: "#FACC15", w: "#E8E1C8", l: "#8A8466", s: "#C9D3E8", u: "#2563EB", h: "#93C5FD", r: "#DC2626", k: "#0B1020",
};

export const SPRITES = {
  chest: ["............", "............", ".oooooooooo.", ".obbbbbbbbo.", ".obbbbbbbbo.", ".oooooooooo.", ".obbbggbbbo.", ".obbbggbbbo.", ".obbbbbbbbo.", ".oooooooooo.", "............", "............"],
  scroll: ["............", "..oooooooo..", ".owwwwwwwwo.", ".owllllllwo.", ".owwwwwwwwo.", ".owllllllwo.", ".owwwwwwwwo.", ".owllllllwo.", ".owwwwwwwwo.", "..oooooooo..", "............", "............"],
  sword: ["..........oo", ".........oso", "........osso", ".......osso.", "..o...osso..", "..oo.osso...", "...ooosso...", "....oggo....", "...oggo.....", "..obbo......", ".obo........", "............"],
  book: ["............", ".oooooooooo.", ".ouuuuuuuuo.", ".ouwwwwwwuo.", ".ouwllllwuo.", ".ouwwwwwwuo.", ".ouwllllwuo.", ".ouwwwwwwuo.", ".ouuuuuuuuo.", ".oooooooooo.", "............", "............"],
  skull: ["............", "...oooooo...", "..owwwwwwo..", ".owwwwwwwwo.", ".owkkwwkkwo.", ".owkkwwkkwo.", ".owwwwwwwwo.", "..owwkkwwo..", "...owwwwo...", "...owowowo..", "....ooooo...", "............"],
  map: ["............", ".oooooooooo.", ".owwwwwwwwo.", ".owgwwwwwwo.", ".owwgwwwwwo.", ".owwwgwwwwo.", ".owwwwggwwo.", ".owwwwwwgwo.", ".owwwwwrwro.", ".owwwwwwrwo.", ".owwwwwrwro.", ".oooooooooo."],
  helmet: ["............", "...oooooo...", "..osssssso..", ".osssssssso.", ".osssssssso.", ".osooooooso.", ".osohhhhoso.", ".osooooooso.", ".osssssssso.", ".osso..osso.", "..oo....oo..", "............"],
} as const;

export type SpriteName = keyof typeof SPRITES;

export function Sprite({ name, size = 24 }: { name: SpriteName; size?: number }) {
  return <PixelArt rows={SPRITES[name]} palette={SPRITE_PALETTE} size={size} />;
}
