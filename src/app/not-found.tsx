import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { TibiaIcon } from "@/components/tibia-icon";
import type { TibiaIconKey } from "@/lib/tibia-icons";

export const metadata: Metadata = { title: "Página não encontrada", robots: { index: false, follow: false } };

// Linhas no estilo do chat do servidor do Tibia.
const LOG: { time: string; text: string; tone: string }[] = [
  { time: "04:04", text: "Loot of a página: nothing.", tone: "text-fg" },
  { time: "04:04", text: "You see a closed door. It is locked.", tone: "text-fg" },
  { time: "04:04", text: "Sorry, not possible.", tone: "text-negative" },
];

const LINKS: { href: string; label: string; icon: TibiaIconKey; primary?: boolean }[] = [
  { href: "/", label: "Voltar ao início", icon: "marker.flag", primary: true },
  { href: "/hunts", label: "Hunting places", icon: "nav.hunts" },
  { href: "/rotas", label: "Rotas", icon: "nav.routes" },
];

export default function NotFound() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-ink px-4 py-10">
      <div className="flex w-full max-w-xl flex-col items-center gap-6 text-center">
        <div className="flex items-center gap-3 sm:gap-5">
          <span className="font-display text-7xl leading-none font-bold text-yellow drop-shadow-[0_4px_0_rgb(0_0_0/0.6)] sm:text-8xl">4</span>
          {/* O sprite ocupa só o canto (x 32–64, y 36–59) do quadro de 64 px: recorta e amplia 3x. */}
          <span className="ghost-float relative block h-[69px] w-24 overflow-hidden" role="img" aria-label="Um fantasma do Tibia">
            <Image src="/creatures/ghost.webp" alt="" width={192} height={192} unoptimized priority className="pixelated absolute max-w-none" style={{ width: 192, height: 192, left: -96, top: -108 }} />
          </span>
          <span className="font-display text-7xl leading-none font-bold text-yellow drop-shadow-[0_4px_0_rgb(0_0_0/0.6)] sm:text-8xl">4</span>
        </div>

        <div className="flex flex-col items-center gap-2">
          <h1 className="flex items-center gap-2 font-display text-2xl font-bold tracking-wide sm:text-3xl">
            <TibiaIcon name="marker.skull" size={24} />
            There is no way.
          </h1>
          <p className="max-w-md text-sm text-muted sm:text-base">
            Esse andar não existe no mapa. A página que você procurou sumiu ou nunca existiu.
          </p>
        </div>

        <div className="w-full overflow-hidden rounded-lg border border-line-strong bg-surface text-left shadow-lg">
          <div className="flex items-center gap-2 border-b border-line bg-raised px-3 py-1.5 text-[11px] font-semibold tracking-wide text-muted">
            <span className="rounded-sm bg-ink px-2 py-0.5 text-yellow">Server Log</span>
            <span>Default</span>
          </div>
          <ul className="flex flex-col gap-1 px-3 py-2.5 font-mono text-xs sm:text-[13px]">
            {LOG.map((l) => (
              <li key={l.text}>
                <span className="text-positive">{l.time}</span> <span className={l.tone}>{l.text}</span>
              </li>
            ))}
          </ul>
        </div>

        <nav className="flex w-full flex-col gap-2 sm:flex-row sm:justify-center">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition ${
                l.primary ? "bg-yellow text-ink hover:brightness-110" : "border border-line-strong bg-surface text-fg hover:bg-raised"
              }`}
            >
              <TibiaIcon name={l.icon} size={18} />
              {l.label}
            </Link>
          ))}
        </nav>
      </div>
    </main>
  );
}
