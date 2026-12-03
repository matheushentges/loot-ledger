import Link from "next/link";
import { LogoMark } from "@/components/brand/pixel-art";
import { Wordmark } from "@/components/shell/app-shell";
import { Chip } from "@/components/ui";
import { DiscordLoginButton } from "@/components/auth/discord-login-button";
import { SupportButton } from "@/components/support/support-button";
import { SupportOptions } from "@/components/support/support-options";
import { BrowserFrame } from "@/components/landing/browser-frame";

const FEATURES = [
  "Importação em segundos, sem baixar nada",
  "Evolução de level e XP ao longo do tempo",
  "Guia de hunts por vocação, level e set",
];

const SHOWCASE = [
  {
    title: "Dashboard",
    text: "Lucro, XP/h e evolução de cada sessão, a partir do Hunt Analyser.",
    src: "/landing/dashboard.webp",
    path: "/dashboard",
    alt: "Dashboard com KPIs de XP/h e lucro, gráfico de XP por hunt, top monstros e últimas hunts",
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
    alt: "Página de um hunting place com a rota no mapa, criaturas e kit recomendado",
  },
];

export default function LandingPage() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-6xl flex-col px-5 md:px-16">
      <header className="flex items-center gap-3 py-5">
        <LogoMark size={28} />
        <span className="flex-1">
          <Wordmark />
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
      </header>

      <section className="grid flex-1 items-center gap-12 py-10 md:grid-cols-[1fr_440px] md:py-14">
        <div className="flex flex-col gap-6">
          <div>
            <Chip tone="yellow">Feito para jogadores de RubinOT</Chip>
          </div>
          <h1 className="text-4xl font-bold leading-tight md:text-[56px] md:leading-[62px]">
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
        </div>

        <div className="flex flex-col gap-5 rounded-2xl border border-line-strong bg-surface p-8">
          <h2 className="text-[22px] font-bold">Entrar na plataforma</h2>
          <p className="text-sm leading-relaxed text-muted">Use sua conta do Discord. Sem senha para criar ou lembrar.</p>
          <DiscordLoginButton />
          <Link href="/hunts" className="text-center text-sm font-medium text-yellow hover:underline">
            Explorar as hunts sem login
          </Link>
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
      </section>

      <section aria-labelledby="vitrine" className="border-t border-line py-16 md:py-20">
        <h2 id="vitrine" className="text-center text-3xl font-bold md:text-4xl">
          Veja por dentro
        </h2>
        <div className="mt-12 flex flex-col gap-16 md:gap-20">
          {SHOWCASE.map((s, i) => (
            <div key={s.src} className={`grid items-center gap-8 md:gap-12 ${i % 2 === 1 ? "md:grid-cols-[1.6fr_1fr]" : "md:grid-cols-[1fr_1.6fr]"}`}>
              <div className={i % 2 === 1 ? "md:order-2" : undefined}>
                <h3 className="text-2xl font-bold">{s.title}</h3>
                <p className="mt-3 text-lg leading-7 text-muted">{s.text}</p>
              </div>
              <BrowserFrame src={s.src} alt={s.alt} path={s.path} badge={s.badge} />
            </div>
          ))}
        </div>
        <div className="mx-auto mt-16 flex max-w-sm flex-col gap-4">
          <DiscordLoginButton />
          <Link href="/hunts" className="text-center text-sm font-medium text-yellow hover:underline">
            Explorar as hunts sem login
          </Link>
        </div>
      </section>

      <footer className="py-8 text-center text-xs text-faint">
        Loot Ledger é um projeto da comunidade e não é afiliado à CipSoft ou ao RubinOT. Tibia é marca da CipSoft GmbH.
      </footer>
    </div>
  );
}
