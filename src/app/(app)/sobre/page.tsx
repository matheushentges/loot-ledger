import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SupportOptions } from "@/components/support/support-options";
import { CopyButton } from "@/components/support/copy-button";
import { TibiaIcon } from "@/components/tibia-icon";
import { getCurrentUser } from "@/lib/auth";
import { isAdmin } from "@/lib/route-data";
import { SUPPORT, SUPPORT_METHOD_LABEL } from "@/lib/support";
import { getSupporters } from "@/lib/supporters";
import type { TibiaIconKey } from "@/lib/tibia-icons";

export const metadata: Metadata = {
  title: "Sobre",
  description: "Por que o Loot Ledger existe, como apoiar o projeto e quem já apoiou.",
};

const FEATURES: { href: string; icon: TibiaIconKey; title: string; text: string }[] = [
  { href: "/importar", icon: "nav.import", title: "Importar hunt", text: "Cole o Hunt Analyser e veja lucro, XP/h, supplies e o que mais rendeu." },
  { href: "/evolucao", icon: "nav.evolution", title: "Evolução", text: "Histórico do level e das hunts para enxergar o progresso de verdade." },
  { href: "/hunts", icon: "nav.hunts", title: "Hunting places", text: "Hunts por vocação, level e set, com fraquezas, charms e imbuements." },
  { href: "/rotas", icon: "nav.routes", title: "Rotas de hunt", text: "O trajeto da hunt e o caminho até ela, desenhados no mapa por andar." },
  { href: "/comunidade", icon: "nav.community", title: "Comunidade", text: "Personagens públicos, sets e o desempenho típico de quem compartilha." },
];

const h2 = "text-xl font-bold";
const section = "flex flex-col gap-3 rounded-2xl border border-line bg-surface p-5 md:p-6";

async function Supporters() {
  const [supporters, user] = await Promise.all([getSupporters(), getCurrentUser()]);
  const admin = await isAdmin(user?.id);
  return (
    <section className={section} aria-labelledby="mural">
      <div className="flex items-center gap-3">
        <h2 id="mural" className={`${h2} flex-1`}>Mural de apoiadores</h2>
        {admin && <Link href="/sobre/apoiadores" className="text-xs text-yellow hover:underline">Gerenciar</Link>}
      </div>
      {supporters.length === 0 ? (
        <p className="text-sm text-muted">Ainda ninguém por aqui. Seja o primeiro a apoiar e apareça no mural (só com a sua permissão).</p>
      ) : (
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {supporters.map((s) => (
            <li key={s.id} className="rounded-xl border border-line bg-ink p-3">
              <p className="flex items-center gap-1.5 font-semibold">
                <TibiaIcon name={s.method === "coins" ? "ind.crystal" : "ind.gold"} size={14} />
                {s.character_name}
              </p>
              <p className="text-[11px] text-faint">
                {[s.world, SUPPORT_METHOD_LABEL[s.method], new Date(s.created_at).toLocaleDateString("pt-BR", { month: "short", year: "numeric" })].filter(Boolean).join(" · ")}
              </p>
              {s.message && <p className="mt-1.5 text-sm text-muted">“{s.message}”</p>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function SobrePage() {
  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      <header className="flex flex-col gap-2">
        <p className="text-[11px] font-semibold tracking-[0.08em] text-faint">SOBRE O PROJETO</p>
        <h1 className="text-3xl font-bold">Feito por um jogador, para quem joga RubinOT</h1>
      </header>

      <section className={section} aria-labelledby="porque">
        <h2 id="porque" className={h2}>Por que o Loot Ledger existe</h2>
        <div className="flex flex-col gap-3 leading-7 text-muted">
          <p>
            O Hunt Analyser do jogo mostra muito bem uma sessão, mas some quando você fecha o cliente. Não dá para comparar a hunt de hoje
            com a da semana passada, saber se aquele set novo realmente rendeu mais ou descobrir qual spot vale o seu tempo no seu level.
          </p>
          <p>
            O Loot Ledger nasceu para resolver isso: você cola a hunt, o site guarda e organiza os números e, com o tempo, mostra a sua
            evolução. Em volta disso foram surgindo o guia de hunting places, as rotas no mapa para chegar e caçar sem se perder, e a
            Comunidade, onde quem quiser compartilha o set e o desempenho típico para todo mundo aprender junto.
          </p>
          <p>
            É um projeto independente, mantido nas horas vagas e gratuito. As estatísticas da comunidade são sempre anônimas ou opcionais:
            nada do seu personagem fica público sem você escolher.
          </p>
        </div>
        <ul className="mt-2 grid gap-2 sm:grid-cols-2">
          {FEATURES.map((f) => (
            <li key={f.href}>
              <Link href={f.href} className="ti-host flex h-full items-start gap-3 rounded-xl border border-line bg-ink p-3 transition hover:border-line-strong hover:bg-raised">
                <TibiaIcon name={f.icon} size={28} />
                <span>
                  <span className="block text-sm font-semibold text-fg">{f.title}</span>
                  <span className="block text-xs text-muted">{f.text}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section id="apoio" className={`${section} scroll-mt-6`} aria-labelledby="apoio-titulo">
        <h2 id="apoio-titulo" className={h2}>Apoie o projeto</h2>
        <p className="leading-7 text-muted">O apoio é voluntário e ajuda a:</p>
        <ul className="grid gap-2 text-sm text-muted sm:grid-cols-3">
          <li className="rounded-xl border border-line bg-ink p-3"><strong className="block text-fg">Manter o site no ar</strong>Servidor, banco de dados e domínio.</li>
          <li className="rounded-xl border border-line bg-ink p-3"><strong className="block text-fg">Melhorar os dados</strong>Mais mapas, rotas revisadas e hunts atualizadas.</li>
          <li className="rounded-xl border border-line bg-ink p-3"><strong className="block text-fg">Novas funções</strong>Tempo para construir o que a comunidade pede.</li>
        </ul>
        <SupportOptions />
        <p className="text-xs text-faint">
          Apoiar não libera nenhuma vantagem no site: tudo continua gratuito para todos. Não é uma compra nem uma doação dedutível.
        </p>
      </section>

      <Suspense fallback={<div className="h-40 animate-pulse rounded-2xl bg-surface" />}>
        <Supporters />
      </Suspense>

      <section className={section} aria-labelledby="contato">
        <h2 id="contato" className={h2}>Contato</h2>
        <p className="text-sm text-muted">Sugestões, bugs ou rotas para corrigir? Fale comigo:</p>
        <div className="flex flex-wrap gap-3">
          <div className="ti-host flex items-center gap-3 rounded-xl border border-line bg-ink p-3">
            <TibiaIcon name="outfit.none" size={32} />
            <div>
              <p className="font-semibold">{SUPPORT.character}</p>
              <p className="text-xs text-muted">no jogo, mundo {SUPPORT.world}</p>
            </div>
          </div>
          {SUPPORT.discordUser && (
            <div className="flex items-center gap-3 rounded-xl border border-line bg-ink p-3">
              <div>
                <p className="font-semibold">{SUPPORT.discordUser}</p>
                <p className="text-xs text-muted">no Discord</p>
              </div>
              <CopyButton text={SUPPORT.discordUser} />
            </div>
          )}
        </div>
      </section>

      <p className="text-xs leading-5 text-faint">
        Projeto de fãs, sem vínculo com a CipSoft ou com o RubinOT. Tibia é marca da CipSoft GmbH. Dados e imagens de criaturas, itens e
        mapas vêm do TibiaWiki (CC-BY-SA) e do tibiamaps.io; rotas importadas com autorização do TibiaDoZero e do phziin, com crédito em
        cada rota. Veja também os <Link href="/termos" className="underline">termos</Link> e a{" "}
        <Link href="/privacidade" className="underline">política de privacidade</Link>.
      </p>
    </div>
  );
}
