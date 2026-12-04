import type { Metadata } from "next";
import Link from "next/link";
import { CONTACT_URL, LegalPage } from "@/components/legal";

export const metadata: Metadata = { title: "Política de privacidade" };

export default function PrivacidadePage() {
  return (
    <LegalPage title="Política de privacidade">
      <section>
        <p>
          Esta política explica quais dados o Loot Ledger trata, por quê e como você controla esses dados, conforme a Lei
          Geral de Proteção de Dados (Lei nº 13.709/2018, LGPD).
        </p>
      </section>

      <section>
        <h2>1. Quem é o responsável</h2>
        <p>
          O controlador dos dados é a <strong>equipe Loot Ledger</strong>, responsável pelo projeto comunitário.
          Pedidos sobre seus dados podem ser feitos pela página <Link href="/conta">Meus dados</Link> ou abrindo uma issue em{" "}
          <a href={CONTACT_URL} target="_blank" rel="noopener noreferrer">github.com/matheushentges/loot-ledger/issues</a>.
          Não coloque informações pessoais sensíveis na issue, que é pública.
        </p>
      </section>

      <section>
        <h2>2. Dados que tratamos</h2>
        <ul>
          <li><strong>Conta do Discord:</strong> identificador, nome de usuário e foto de perfil, recebidos no login. Não pedimos seu e-mail nem sua senha do Discord.</li>
          <li><strong>Personagens:</strong> nome, vocação, level, set equipado e objetivo que você informa, e o histórico de level.</li>
          <li><strong>Hunts:</strong> o texto do Hunt Analyser que você cola e os números extraídos dele (duração, XP, loot, supplies, dano, monstros e itens).</li>
          <li><strong>Rotas e votos:</strong> as rotas que você cria e os votos que você dá.</li>
          <li><strong>Dados técnicos:</strong> cookies de sessão para manter você logado e registros de acesso guardados pelos provedores de hospedagem.</li>
        </ul>
      </section>

      <section>
        <h2>3. Para que usamos e com qual base legal</h2>
        <ul>
          <li><strong>Funcionamento da sua conta e das ferramentas</strong> (dashboard, evolução, guia, rotas): execução do serviço que você pediu (art. 7º, V).</li>
          <li><strong>Estatísticas da comunidade</strong> (medianas de XP/h e lucro/h por spot e sets mais usados): legítimo interesse (art. 7º, IX). Só são exibidas quando reúnem pelo menos 3 jogadores e 5 hunts, sem identificar ninguém.</li>
          <li><strong>Ranking mensal</strong> (total do mês de XP e de profit dos 3 primeiros): legítimo interesse (art. 7º, IX), com opção de sair a qualquer momento no cadastro do personagem.</li>
          <li><strong>Segurança e prevenção de abuso</strong> (limites de uso, moderação de rotas): legítimo interesse (art. 7º, IX).</li>
        </ul>
        <p className="mt-2">Não vendemos dados, não usamos publicidade e não usamos ferramentas de rastreamento ou analytics.</p>
      </section>

      <section>
        <h2>4. O que fica público</h2>
        <ul>
          <li>Estatísticas agregadas da comunidade (medianas por spot), sem nomes e só com o mínimo de jogadores descrito acima.</li>
          <li>
            <strong>Ranking mensal (ligado por padrão, dá para sair):</strong> os 3 personagens com mais XP e os 3 com mais profit no
            mês aparecem com nome, vocação, mundo e o total do mês, somando todas as hunts importadas. Hunts individuais, logs e horários
            nunca são mostrados. Para sair, marque &quot;Ocultar do ranking mensal&quot; no cadastro do personagem.
          </li>
          <li>Rotas publicadas após moderação. A página da rota não mostra o nome do autor. O placar mostra só o total de votos, nunca quem votou.</li>
          <li>
            <strong>Perfil público do personagem (opcional, desligado por padrão):</strong> nome, vocação, level, mundo e sets de
            equipamento aparecem na página Comunidade e no perfil do personagem.
          </li>
          <li>
            <strong>Estatísticas de hunt (opção à parte, desligada por padrão, exige perfil público):</strong> XP/h e lucro/h
            medianos, número de hunts, horas caçadas e os hunting places onde você caça. Hunts individuais, logs e horários nunca são
            mostrados.
          </li>
        </ul>
        <p className="mt-2">
          <strong>Mural de apoiadores:</strong> quem apoia o projeto só aparece na página Sobre com permissão, com o nome do personagem,
          o mundo e uma mensagem opcional; basta pedir pelo contato da página Sobre para sair do mural. Contribuições via Pix são feitas
          no Livepix, que tem política de privacidade própria: o Loot Ledger não recebe nem guarda dados de pagamento.
        </p>
        <p className="mt-2">
          Sem essas opções, seus personagens, hunts e histórico de level só são visíveis para você. Você liga ou desliga cada uma a
          qualquer momento no cadastro do personagem, e o efeito é imediato.
        </p>
      </section>

      <section>
        <h2>5. Com quem compartilhamos (operadores)</h2>
        <ul>
          <li><strong>Supabase:</strong> banco de dados e autenticação, com servidores em São Paulo (Brasil).</li>
          <li><strong>Vercel:</strong> hospedagem do site. Pode processar dados técnicos de acesso fora do Brasil, com as garantias contratuais do provedor (art. 33).</li>
          <li><strong>Discord:</strong> apenas para o login. O Discord trata seus dados conforme a política dele.</li>
          <li><strong>GitHub Pages (tibiamaps.io):</strong> as imagens do mapa são carregadas diretamente desse serviço pelo seu navegador, que recebe seu endereço IP como em qualquer acesso à internet.</li>
        </ul>
      </section>

      <section>
        <h2>6. Por quanto tempo guardamos</h2>
        <p>
          Enquanto sua conta existir. Quando você exclui a conta em <Link href="/conta">Meus dados</Link>, tudo ligado a ela é
          apagado na hora: perfil, personagens, hunts, histórico, rotas e votos. Cópias de segurança e registros técnicos dos
          provedores podem manter dados por um período curto, até serem substituídos.
        </p>
      </section>

      <section>
        <h2>7. Seus direitos</h2>
        <p>Pela LGPD (art. 18), você pode, a qualquer momento:</p>
        <ul>
          <li>confirmar que tratamos seus dados e acessá-los: use <strong>Baixar meus dados</strong> em <Link href="/conta">Meus dados</Link>;</li>
          <li>corrigir dados: o level pode ser corrigido na página Evolução; para outros dados, abra uma issue;</li>
          <li>pedir a exclusão: use <strong>Excluir minha conta</strong> em <Link href="/conta">Meus dados</Link>;</li>
          <li>pedir a portabilidade: o arquivo exportado está em formato JSON aberto;</li>
          <li>se opor a um tratamento ou pedir informações: abra uma issue no GitHub;</li>
          <li>reclamar à Autoridade Nacional de Proteção de Dados (ANPD).</li>
        </ul>
      </section>

      <section>
        <h2>8. Crianças e adolescentes</h2>
        <p>
          O Loot Ledger é voltado a jogadores a partir de 13 anos. Menores de 18 anos devem usar o site com o conhecimento
          dos responsáveis. Se você é responsável e quer remover dados de um menor, use <Link href="/conta">Meus dados</Link>{" "}
          na conta dele ou abra uma issue.
        </p>
      </section>

      <section>
        <h2>9. Cookies</h2>
        <p>
          Usamos apenas cookies essenciais de sessão, necessários para o login funcionar. Não há cookies de publicidade ou de
          análise.
        </p>
      </section>

      <section>
        <h2>10. Mudanças nesta política</h2>
        <p>Se esta política mudar, a data no topo será atualizada. Mudanças relevantes também serão avisadas no site.</p>
      </section>
    </LegalPage>
  );
}
