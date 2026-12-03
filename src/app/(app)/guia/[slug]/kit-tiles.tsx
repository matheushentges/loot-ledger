import Image from "next/image";

/** Quadrado com o ícone do item; nome e detalhes no tooltip. Badge opcional (ex.: "2x"). */
export function IconTile({ src, name, title, badge, tone = "plain", size = "md" }: { src: string | null; name: string; title?: string; badge?: string; tone?: "plain" | "loot"; size?: "md" | "lg" }) {
  const lg = size === "lg";
  return (
    <span
      title={title ?? name}
      className={`relative grid ${lg ? "size-16" : "size-12"} shrink-0 place-items-center rounded-lg border bg-ink ${tone === "loot" ? "border-info/60" : "border-line-strong"}`}
    >
      {src ? (
        <Image src={src} alt={name} width={lg ? 48 : 32} height={lg ? 48 : 32} unoptimized className={`pixelated ${lg ? "size-12" : "size-8"}`} />
      ) : (
        <span className="px-1 text-center text-[8px] leading-tight text-faint">{name}</span>
      )}
      {badge && (
        <span className={`absolute -right-1.5 -bottom-1.5 rounded-full bg-yellow font-mono font-bold text-ink shadow ${lg ? "px-2 py-0.5 text-xs" : "px-1.5 py-px text-[10px]"}`}>{badge}</span>
      )}
    </span>
  );
}

export function TileGrid({ children, gap = "md" }: { children: React.ReactNode; gap?: "md" | "lg" }) {
  return <div className={`flex flex-wrap ${gap === "lg" ? "gap-3.5 pr-1.5 pb-1.5" : "gap-2.5"}`}>{children}</div>;
}
