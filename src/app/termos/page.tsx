import type { Metadata } from "next";
import Link from "next/link";
import { CONTACT_URL, LegalPage } from "@/components/legal";

export const metadata: Metadata = { title: "Termos de uso" };

export default function TermosPage() {
  return (
    <LegalPage title="Termos de uso">
      <section>
        <p>
          Ao usar o Loot Ledger, você concorda com estes termos. Se não concordar, não use o site.
        </p>
      </section>

      <section>
        <h2>1. O que é o Loot Ledger</h2>
        <p>
          Um projeto comunitário, gratuito e sem fins lucrativos, mantido pela equipe Loot Ledger, para analisar hunts, acompanhar
          a evolução de personagens e compartilhar guias e rotas. O Loot Ledger <strong>não é afiliado</strong> à CipSoft
          GmbH nem ao RubinOT. Tibia e seus elementos são marcas e propriedade da CipSoft GmbH.
        </p>
      </section>

      <section>
        <h2>2. Sua conta</h2>
        <ul>
          <li>O login é feito pelo Discord. Você é responsável pelo que for feito com a sua conta.</li>
          <li>É preciso ter pelo menos 13 anos. Menores de 18 anos devem usar o site com o conhecimento dos responsáveis.</li>
          <li>Você pode excluir a conta a qualquer momento em <Link href="/conta">Meus dados</Link>.</li>
        </ul>
      </section>

      <section>
        <h2>3. O que você publica</h2>
        <ul>
          <li>Você continua dono das rotas, dicas e textos que cria.</li>
          <li>
            Ao enviar uma rota para publicação, você autoriza o Loot Ledger a exibi-la gratuitamente no site enquanto ela
            estiver publicada. Você pode excluí-la a qualquer momento.
          </li>
          <li>As hunts que você importa contribuem para estatísticas agregadas e anônimas da comunidade, como descrito na <Link href="/privacidade">Política de privacidade</Link>.</li>
        </ul>
      </section>

      <section>
        <h2>4. Regras de conduta</h2>
        <p>Não é permitido:</p>
        <ul>
          <li>importar logs falsos ou manipulados para distorcer as estatísticas da comunidade;</li>
          <li>publicar conteúdo ofensivo, discriminatório, ilegal ou dados pessoais de outras pessoas;</li>
          <li>divulgar bots, cheats, venda de contas ou qualquer coisa que viole as regras do jogo ou do servidor;</li>
          <li>copiar conteúdo de outros sites sem permissão;</li>
          <li>tentar burlar limites de uso, a moderação ou a segurança do site.</li>
        </ul>
        <p className="mt-2">
          Rotas passam por moderação antes de ficarem públicas e podem ser recusadas ou removidas. Conteúdo que violar
          estas regras pode ser removido.
        </p>
      </section>

      <section>
        <h2>5. Limites de uso</h2>
        <p>Para proteger o serviço, há limites por conta, como 60 hunts importadas por hora e 10 rotas criadas por dia.</p>
      </section>

      <section>
        <h2>6. Conteúdo de terceiros</h2>
        <ul>
          <li>
            Os dados de hunting places vêm do <a href="https://tibia.fandom.com" target="_blank" rel="noopener noreferrer">TibiaWiki</a>,
            sob licença CC-BY-SA 3.0, adaptados. Eles são do Tibia global, e áreas exclusivas do RubinOT podem não aparecer.
          </li>
          <li>
            O mapa vem do projeto <a href="https://tibiamaps.io" target="_blank" rel="noopener noreferrer">tibiamaps.io</a>. As
            imagens do mapa são da CipSoft.
          </li>
          <li>
            Os ícones de itens, outfits, marcadores do minimapa e da interface vêm do{" "}
            <a href="https://tibia.fandom.com" target="_blank" rel="noopener noreferrer">TibiaWiki</a> (CC-BY-SA). A arte é da
            CipSoft.
          </li>
        </ul>
      </section>

      <section>
        <h2>7. Sem garantias</h2>
        <p>
          O site é oferecido como está, sem garantia de disponibilidade ou de precisão. Estimativas de level, recomendações de
          hunts e estatísticas da comunidade são aproximações e podem conter erros. Use por sua conta e risco. Na medida
          permitida pela lei, o Loot Ledger não se responsabiliza por perdas no jogo ou fora dele decorrentes do uso do site.
        </p>
      </section>

      <section>
        <h2>8. Mudanças e encerramento</h2>
        <p>
          Estes termos podem mudar, e a data no topo será atualizada. O projeto pode ser alterado ou encerrado a qualquer
          momento. Se o projeto for encerrado, seus dados serão apagados.
        </p>
      </section>

      <section>
        <h2>9. Contato e lei aplicável</h2>
        <p>
          Dúvidas e pedidos: abra uma issue em{" "}
          <a href={CONTACT_URL} target="_blank" rel="noopener noreferrer">github.com/matheushentges/loot-ledger/issues</a>.
          Estes termos seguem as leis do Brasil.
        </p>
      </section>
    </LegalPage>
  );
}
