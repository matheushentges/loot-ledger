import Image from "next/image";

// Moldura de navegador simples para os prints da vitrine na página inicial.
export function BrowserFrame({ src, alt, path, badge }: { src: string; alt: string; path: string; badge?: string }) {
  return (
    <figure className="overflow-hidden rounded-xl border border-line-strong bg-surface shadow-2xl shadow-black/40">
      <div className="flex items-center gap-3 border-b border-line px-4 py-2.5">
        <span className="flex gap-1.5" aria-hidden>
          <span className="size-2.5 rounded-full bg-line-strong" />
          <span className="size-2.5 rounded-full bg-line-strong" />
          <span className="size-2.5 rounded-full bg-line-strong" />
        </span>
        <span className="min-w-0 flex-1 truncate rounded-md bg-raised px-3 py-1 text-center text-[11px] text-faint">
          loot-ledger-mu.vercel.app{path}
        </span>
        {badge && <span className="shrink-0 rounded-full bg-yellow/15 px-2.5 py-0.5 text-[11px] font-semibold text-yellow">{badge}</span>}
      </div>
      <Image src={src} alt={alt} width={1600} height={1453} sizes="(min-width: 1024px) 620px, 100vw" className="h-auto w-full" />
    </figure>
  );
}
