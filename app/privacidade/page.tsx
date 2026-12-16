import Link from "next/link";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Política de Privacidade · Circuito do Programador",
  description:
    "Quais dados o Circuito do Programador guarda, para que eles servem e como você pode apagar sua conta e seus dados.",
  path: "/privacidade",
});

export default function PrivacyPage() {
  return (
    <main className="privacy-page">
      <article className="privacy-card">
        <p className="privacy-eyebrow">Circuito do Programador</p>
        <h1>Política de Privacidade</h1>
        <p className="privacy-lead">
          Esta página explica, em linguagem simples, quais dados o Circuito
          do Programador guarda sobre você e para que eles servem. O site é
          uma escola de programação gratuita mantida por Jonatas da Silva
          Ferreira.
        </p>

        <h2>Dados da sua conta</h2>
        <p>
          Quando você cria uma conta, guardamos seu nome de exibição, seu
          e-mail e sua foto de perfil, quando você envia uma foto ou entra
          com o Google ou com o GitHub. A senha da conta com e-mail fica
          guardada de forma protegida pelo serviço de login e nunca aparece
          para nós em texto
          aberto.
        </p>

        <h2>Seu progresso nos estudos</h2>
        <p>
          Guardamos as missões que você conclui, seu XP, seu nível, suas
          metas de estudo, suas respostas do onboarding e as tecnologias que
          você marca no perfil. Isso serve para salvar seu progresso, montar
          seu painel e recomendar a trilha certa para você. Seu progresso
          detalhado só você acessa, com a sua conta.
        </p>

        <h2>Ranking público</h2>
        <p>
          O ranking mostra apenas seu nome de exibição, sua foto, seu XP e
          seu nível. Seu e-mail e seu telefone nunca aparecem no ranking nem
          para outros alunos.
        </p>

        <h2>Telefone, só se você quiser</h2>
        <p>
          O telefone é opcional. Ele só é guardado se você preencher o campo
          e marcar a autorização, e serve apenas para avisos importantes da
          sua conta. Você pode apagar o telefone quando quiser, na página
          Conta ou refazendo o onboarding.
        </p>

        <h2>Links do perfil</h2>
        <p>
          Se você adicionar links no seu perfil, como GitHub ou LinkedIn,
          eles ficam guardados na sua conta e aparecem no seu card de
          perfil. Você pode editar ou remover esses links a qualquer
          momento.
        </p>

        <h2>Favoritos no seu aparelho</h2>
        <p>
          As trilhas que você marca como favoritas ficam guardadas no seu
          próprio aparelho, no navegador. Elas não são enviadas para o nosso
          banco de dados e somem se você limpar os dados do navegador.
        </p>

        <h2>Serviços que usamos</h2>
        <ul>
          <li>
            <strong>Supabase:</strong> guarda sua conta, seu progresso e sua
            foto de perfil.
          </li>
          <li>
            <strong>Vercel:</strong> hospeda o site.
          </li>
          <li>
            <strong>Cloudflare Turnstile:</strong> protege o cadastro e
            os fluxos por código contra robôs. A página de entrar não
            usa essa verificação.
          </li>
          <li>
            <strong>Google:</strong> só quando você escolhe entrar com a sua
            conta Google. Nesse caso, recebemos seu nome, seu e-mail e sua
            foto do Google.
          </li>
          <li>
            <strong>GitHub:</strong> só quando você escolhe entrar com a sua
            conta GitHub. Nesse caso, recebemos seu nome, seu e-mail e sua
            foto do GitHub.
          </li>
        </ul>
        <p>
          Não vendemos seus dados e não usamos seus dados para publicidade.
        </p>

        <h2>Apagar sua conta e seus dados</h2>
        <p>
          Você pode excluir sua conta a qualquer momento na página{" "}
          <Link href="/conta">Conta</Link>, em Editar perfil. A exclusão
          apaga sua conta, seu progresso, sua foto e seus dados guardados no
          site. Essa ação não tem volta.
        </p>

        <h2>Contato</h2>
        <p>
          Dúvidas sobre privacidade ou sobre os seus dados: fale com Jonatas
          pelo e-mail{" "}
          <a href="mailto:jonferreira.psd@gmail.com">
            jonferreira.psd@gmail.com
          </a>
          .
        </p>

        <p className="privacy-updated">
          Última atualização: 16 de dezembro de 2026.
        </p>
      </article>
    </main>
  );
}
