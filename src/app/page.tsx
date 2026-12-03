import Link from "next/link";
import { LogoMark } from "@/components/brand/pixel-art";
import { Wordmark } from "@/components/shell/app-shell";
import { Chip } from "@/components/ui";
import { BlockedNotice } from "@/components/auth/blocked-notice";
import { DiscordLoginButton } from "@/components/auth/discord-login-button";
import { SupportButton } from "@/components/support/support-button";
import { SupportOptions } from "@/components/support/support-options";
import { Suspense } from "react";
import { BoostedToday } from "@/components/boosted/boosted-today";
import { ShowcaseCarousel, type ShowcaseSlide } from "@/components/landing/showcase-carousel";

const FEATURES = [
  "Importação em segundos, sem baixar nada",
  "Evolução de level e XP ao longo do tempo",
  "Guia de hunts por vocação, level e set",
];

const SHOWCASE: ShowcaseSlide[] = [
  {
    title: "Dashboard",
    text: "Lucro, XP/h e evolução de cada sessão, a partir do Hunt Analyser.",
    src: "/landing/dashboard.webp",
    path: "/dashboard",
    alt: "Dashboard com XP/h e lucro médios, gráfico de XP por sessão, top monstros e últimas hunts",
    badge: "Dados de exemplo",
  },
  {
    title: "Hunting places",
    text: "Mais de 400 hunts com level, fraquezas e XP/h real da comunidade.",
    src: "/landing/hunts.webp",
    path: "/hunts",
    alt: "Lista de hunting places com filtros por vocação, cidade e level",
  },
  {
    title: "Rotas e kit",
    text: "O caminho no mapa, andar por andar, com imbuements e supplies recomendados.",
    src: "/landing/spot.webp",
    path: "/guia/asura-palace",
    alt: "Página do Asura Palace com a rota no mapa, criaturas e imbuements recomendados",
  },
];

export default function LandingPage() {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[1760px] flex-col px-5 sm:px-8 lg:px-12 2xl:px-16">
      <header className="flex items-center gap-3 py-5">
        <LogoMark size={28} />
        <span className="whitespace-nowrap">
          <Wordmark />
        </span>
        <span className="flex flex-1 justify-center">
          <Suspense fallback={null}>
            <BoostedToday className="hidden lg:flex" />
          </Suspense>
        </span>
        <Link href="/hunts" className="hidden text-sm font-medium text-muted hover:text-fg sm:inline">
          Hunting places
        </Link>
        <Link href="/sobre" className="hidden text-sm font-medium text-muted hover:text-fg sm:inline">
          Sobre
        </Link>
        <SupportButton compact>
          <SupportOptions />
        </SupportButton>
        <DiscordLoginButton size="sm" />
      </header>
      <Suspense fallback={null}>
        <BoostedToday className="lg:hidden" />
      </Suspense>
      <Suspense fallback={null}>
        <BlockedNotice />
      </Suspense>

      <section className="grid flex-1 grid-cols-[minmax(0,1fr)] items-center gap-10 py-8 md:py-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] xl:gap-16">
        <div className="flex flex-col gap-6">
          <div>
            <Chip tone="yellow">Feito para jogadores de RubinOT</Chip>
          </div>
          <h1 className="text-4xl font-bold leading-tight md:text-5xl md:leading-[1.1] xl:text-[60px]">
            Cole sua hunt.
            <br />
            Entenda sua evolução.
          </h1>
          <p className="max-w-xl text-lg leading-7 text-muted">
            Analise lucro, XP/h e dano recebido a partir do Hunt Analyser do jogo, acompanhe o progresso do seu personagem e
            descubra hunts e builds ideais para o seu level e set.
          </p>
          <ul className="flex flex-col gap-3">
            {FEATURES.map((f) => (
              <li key={f} className="flex items-center gap-2.5 text-[15px] font-medium">
                <span className="size-2 rounded-full bg-yellow" aria-hidden />
                {f}
              </li>
            ))}
          </ul>
          <div className="flex flex-col gap-3 pt-2">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <DiscordLoginButton />
              <Link href="/hunts" className="text-center text-sm font-medium text-yellow hover:underline sm:text-left">
                Explorar as hunts sem login
              </Link>
            </div>
            <p className="text-xs leading-relaxed text-faint">
              Ao continuar você aceita os{" "}
              <Link href="/termos" className="underline">
                Termos
              </Link>{" "}
              e a{" "}
              <Link href="/privacidade" className="underline">
                Política de Privacidade
              </Link>
              .
            </p>
          </div>
        </div>

        <ShowcaseCarousel slides={SHOWCASE} />
      </section>

      <footer className="py-8 text-center text-xs text-faint">
        Loot Ledger é um projeto da comunidade e não é afiliado à CipSoft ou ao RubinOT. Tibia é marca da CipSoft GmbH.
      </footer>
    </div>
  );
}
