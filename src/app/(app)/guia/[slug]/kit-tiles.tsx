import Image from "next/image";

/** Quadrado com o ícone do item; nome e detalhes no tooltip. Badge opcional (ex.: "2x"). */
export function IconTile({ src, name, title, badge, tone = "plain" }: { src: string | null; name: string; title?: string; badge?: string; tone?: "plain" | "loot" }) {
  return (
    <span
      title={title ?? name}
      className={`relative grid size-12 shrink-0 place-items-center rounded-lg border bg-ink ${tone === "loot" ? "border-info/60" : "border-line-strong"}`}
    >
      {src ? (
        <Image src={src} alt={name} width={32} height={32} unoptimized className="pixelated size-8" />
      ) : (
        <span className="px-1 text-center text-[8px] leading-tight text-faint">{name}</span>
      )}
      {badge && (
        <span className="absolute -right-1.5 -bottom-1.5 rounded-full bg-yellow px-1.5 py-px font-mono text-[10px] font-bold text-ink">{badge}</span>
      )}
    </span>
  );
}

export function TileGrid({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-wrap gap-2.5">{children}</div>;
}
