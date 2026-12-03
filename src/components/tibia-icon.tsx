import Image from "next/image";
import { tibiaIcon, type TibiaIconKey } from "@/lib/tibia-icons";

/**
 * Ícone do Tibia em pixel art. `size` é o lado da caixa em px; o desenho mantém a proporção.
 * Ícones animados mostram o primeiro quadro e animam no hover/foco do link, botão ou `.ti-host` em volta
 * (nunca com "reduzir movimento"). `alt` vazio quando o texto ao lado já diz o que é.
 */
export function TibiaIcon({ name, size = 22, alt = "", className = "" }: { name: TibiaIconKey; size?: number; alt?: string; className?: string }) {
  const icon = tibiaIcon(name);
  const scale = size / Math.max(icon.w, icon.h);
  const w = Math.round(icon.w * scale);
  const h = Math.round(icon.h * scale);
  const img = (src: string, cls: string, a: string) => (
    <Image src={src} alt={a} width={w} height={h} unoptimized className={`pixelated ${cls}`} style={{ width: w, height: h }} />
  );
  return (
    <span className={`ti-icon inline-grid shrink-0 place-items-center ${className}`} style={{ width: size, height: size }}>
      {icon.still ? (
        <>
          {img(icon.still, "ti-still", alt)}
          {img(icon.src, "ti-anim", "")}
        </>
      ) : (
        img(icon.src, "", alt)
      )}
    </span>
  );
}
