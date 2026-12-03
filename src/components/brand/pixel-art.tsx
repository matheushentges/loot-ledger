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
