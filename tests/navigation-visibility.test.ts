import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { brandHref, brandLabel } from "../lib/my-track";

function read(path: string) {
  return readFileSync(new URL(path, import.meta.url), "utf8");
}

test("menu desktop: deslogado Home/Trilhas gratuitas, logado Painel/Minha trilha", () => {
  const chrome = read("../components/SiteChrome.tsx");

  assert.ok(chrome.includes("const mainMenuLinks = session.user"));
  assert.ok(chrome.includes('label: "Home",'));
  assert.ok(chrome.includes('label: "Trilhas gratuitas",'));
  assert.ok(chrome.includes('href: "/dashboard",'));
  assert.ok(chrome.includes('label: "Painel",'));
  assert.ok(chrome.includes('label: "Minha trilha",'));
  assert.ok(chrome.includes("myTrackHref({"));
  assert.ok(chrome.includes("skills: session.onboarding.skills"));
  assert.ok(!chrome.includes('label: "Início",'));

  // Deslogado mantém Entrar/Começar agora; logado mantém sino/perfil.
  assert.ok(chrome.includes('className="brand"'));
  assert.ok(chrome.includes('href="/entrar" className="nav-enter"'));
  assert.ok(chrome.includes('<Button asChild size="sm" className="btn-start"><Link href="/cadastro">'));
  assert.ok(chrome.includes("{session.user ? <ProfileMenu"));

  // Ranking continua fora do menu principal e do rodapé.
  assert.ok(!chrome.includes('{ href: "/ranking", label: "Ranking"'));
  assert.ok(!chrome.includes('<Link href="/ranking">Ranking</Link>'));
});

test("menu principal é só desktop nos dois estados; mobile mantém logo e ações essenciais/perfil", () => {
  const chrome = read("../components/SiteChrome.tsx");
  const css = read("../app/globals.css") + read("../app/globals-extras.css");
  const profileMenu = read("../components/ProfileMenu.tsx");

  // Sem barra inferior mobile em nenhum estado de sessão.
  assert.ok(!chrome.includes("mobile-bottom-nav"));
  assert.ok(!css.includes(".mobile-bottom-nav"));

  // No breakpoint mobile, a navegação principal some por completo.
  assert.ok(css.includes(".site-nav, .nav-links { display: none; }"));
  assert.ok(!chrome.includes("menu-button"));
  assert.ok(!chrome.includes("Abrir menu"));

  // Logado continua com sino/perfil; acesso interno também pelo perfil.
  assert.ok(chrome.includes("{session.user ? <ProfileMenu"));
  for (const label of ["Meu dashboard", "Ranking", "Minha trilha guiada"]) {
    assert.ok(profileMenu.includes(label), label);
  }
});

test("sessão resolvida no servidor evita piscar o menu", () => {
  const layout = read("../app/layout.tsx");
  const chrome = read("../components/SiteChrome.tsx");

  assert.ok(layout.includes("const session = await getSessionData();"));
  assert.ok(layout.includes("<SiteHeader session={headerSession} />"));
  // Sem estado inicial de cliente que mostre o menu antes de saber a sessão.
  assert.ok(!chrome.includes("useState"));
});

test("auth e onboarding continuam sem header e menu principal", () => {
  const chrome = read("../components/SiteChrome.tsx");

  for (const route of ["/entrar", "/cadastro", "/redefinir-senha", "/onboarding"]) {
    assert.ok(chrome.includes(`"${route}"`), route);
  }
  assert.ok(
    chrome.indexOf("CHROMELESS_ROUTES.has(pathname)") <
      chrome.indexOf('className="site-nav"'),
  );
});

test("logo leva logado ao painel e visitante à home, sem bloquear a home", () => {
  assert.equal(brandHref(true), "/dashboard");
  assert.equal(brandHref(false), "/");
  assert.ok(brandLabel(true).includes("ir para o painel"));
  assert.ok(brandLabel(false).includes("início"));

  const chrome = read("../components/SiteChrome.tsx");
  const layout = read("../app/layout.tsx");
  // Header e rodapé usam a mesma regra, com a sessão resolvida no servidor.
  assert.ok(chrome.includes("href={brandHref(Boolean(session.user))}"));
  assert.ok(chrome.includes("href={brandHref(loggedIn)}"));
  assert.ok(layout.includes("<SiteFooter session={headerSession} />"));
  // Rodapé em colunas: "Início" só para visitante; logado tem Painel,
  // Minha trilha e Minha conta na coluna Conta, sem ranking no rodapé.
  assert.ok(chrome.includes('{!loggedIn ? <Link href="/">Início</Link> : null}'));
  assert.ok(chrome.includes('<Link href="/dashboard">Painel</Link>'));
  assert.ok(chrome.includes("<h2>Trilhas</h2>"));
  assert.ok(chrome.includes("<h2>Plataforma</h2>"));
  assert.ok(chrome.includes("<h2>Conta</h2>"));
  assert.ok(chrome.includes("Entrar na plataforma"));
  assert.ok(chrome.includes("Continuar estudando"));
  assert.ok(!chrome.includes('href="/ranking"'));
  // Nenhuma logo fixa para a home no chrome.
  assert.ok(!chrome.includes('<Link href="/" className="brand"'));

  // Breadcrumbs de páginas só de logado apontam para o painel.
  for (const path of [
    "../components/GuidedPhasePage.tsx",
    "../app/trilhas/tecnologia/[slug]/page.tsx",
  ]) {
    const page = read(path);
    assert.ok(page.includes('<Link href="/dashboard">Painel</Link>'), path);
    assert.ok(!page.includes('<Link href="/">Início</Link>'), path);
  }
});

test("seção da home fala das 3 trilhas guiadas, não só da Backend Python", () => {
  const landing = read("../components/LandingPage.tsx");
  assert.ok(landing.includes("Trilhas guiadas de Front-end, Back-end e DevOps"));
  assert.ok(!landing.includes("Trilha guiada Backend Python: 7 fases"));
  assert.ok(landing.includes("guidedTrackMetas.map"));
  assert.ok(landing.includes('aria-label="Trilhas guiadas"'));
  assert.ok(landing.includes("Entrar para abrir esta trilha"));
  assert.ok(landing.includes("<GuidedPathChips"));
  assert.ok(!landing.includes('guided.path.join(" → ")'));
  // Números vêm dos metadados reais, sem texto fixo de uma trilha só.
  // Painel de informações ao lado, com ícones e botão logo embaixo.
  assert.ok(landing.includes("phase-preview-stats"));
  assert.ok(landing.includes("<strong>{guided.missionCount}</strong>"));
  assert.ok(landing.includes("missões em ordem"));
  assert.ok(landing.includes("<strong>{guided.courseCount}</strong>"));
  assert.ok(landing.includes("cursos em vídeo"));
  assert.ok(landing.includes("<strong>{guided.phaseCount}</strong>"));
  assert.ok(landing.includes("<small>fases guiadas</small>"));
  assert.ok(landing.includes("sem pular fase"));
  assert.ok(!landing.includes("phase-preview-tasks"));
});

test("card de missão alterna sem checkbox visível, com teclado e trava", () => {
  const page = read("../components/GuidedPhasePage.tsx");
  const css = read("../app/globals-guided.css");
  assert.ok(!page.includes('type="checkbox"'));
  assert.ok(page.includes('role="checkbox"'));
  assert.ok(page.includes("aria-checked={done}"));
  assert.ok(page.includes("tabIndex={canToggle ? 0 : -1}"));
  assert.ok(page.includes('event.key === "Enter" || event.key === " "'));
  // Botões/links internos não alternam; trava sequencial preservada.
  assert.ok(page.includes('closest("a, button")'));
  assert.ok(page.includes("const canToggle = configured && !locked"));
  assert.ok(page.includes("void toggle(task.id, !done)"));
  // Estado selecionado/ativado visível no card inteiro.
  assert.ok(css.includes(".task-toggle.done"));
  assert.ok(css.includes(".task-toggle:focus-visible"));
});

test("conta no layout de referência, só com itens e dados reais", () => {
  const account = read("../components/AccountSettings.tsx");
  const page = read("../app/conta/page.tsx");
  for (const label of [
    "Editar perfil", "Alterar senha",
    "Trilhas concluídas", "Excluir conta", "Sair da plataforma",
    "Online agora", "Sua jornada", "Tecnologias", "missões concluídas",
    "no ranking da semana",
  ]) {
    assert.ok(account.includes(label), label);
  }
  // Nada inventado da referência.
  for (const fake of ["Pessoas bloqueadas", "Meus certificados", "Política de privacidade", "Termos de uso", "Ajustar onboarding", "Meu painel"]) {
    assert.ok(!account.includes(fake), fake);
  }
  assert.ok(account.includes("Membro desde"));
  assert.ok(page.includes("memberSince={session.user.memberSince}"));
  assert.ok(page.includes("sortWeeklyRanking(session.ranking)"));
  // Hash das seções continua funcionando.
  assert.ok(account.includes("window.location.hash"));
  assert.ok(account.includes("`#${next}`"));
});
