import Link from "next/link";
import { LogoMark } from "@/components/brand/pixel-art";
import { Wordmark } from "@/components/shell/app-shell";
import { Chip } from "@/components/ui";
import { DiscordLoginButton } from "@/components/auth/discord-login-button";
import { SupportButton } from "@/components/support/support-button";
import { SupportOptions } from "@/components/support/support-options";

const FEATURES = [
  "Importação em segundos, sem baixar nada",
  "Evolução de level e XP ao longo do tempo",
  "Guia de hunts por vocação, level e set",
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

      <footer className="py-8 text-center text-xs text-faint">
        Loot Ledger é um projeto da comunidade e não é afiliado à CipSoft ou ao RubinOT. Tibia é marca da CipSoft GmbH.
      </footer>
    </div>
  );
}
