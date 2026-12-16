"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import type { SessionData } from "@/lib/session-types";
import { brandHref, brandLabel, myTrackHref } from "@/lib/my-track";
import { Logo } from "./Logo";
import { ProfileMenu } from "./ProfileMenu";
import { Button } from "@/components/ui/button";

function NavIcon({ path }: { path: string }) {
  return (
    <svg
      className="nav-icon"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={path} />
    </svg>
  );
}

/* Autenticação e onboarding usam tela limpa: sem header principal e sem
   footer. O card mantém logo/avatar e os links discretos entre entrar,
   cadastro e início. */
const CHROMELESS_ROUTES = new Set([
  "/entrar",
  "/cadastro",
  "/redefinir-senha",
  "/onboarding",
]);

/* Menu principal só no desktop. Logado: Painel e Minha trilha. Deslogado:
   Home e Trilhas gratuitas (vitrine; cursos só abrem logado), mantendo
   Entrar e Começar agora. Ranking continua fora do menu principal.
   No mobile não há menu principal nem barra inferior. */
const loggedMenuLinks = [
  {
    href: "/dashboard",
    label: "Painel",
    icon: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  },
  {
    href: "/trilhas",
    label: "Minha trilha",
    icon: "M4 19c4-1 4-6 8-7s4-5 8-6M4 19a2 2 0 1 0 0.01 0M20 6a2 2 0 1 0 0.01 0",
  },
];

const visitorMenuLinks = [
  {
    href: "/",
    label: "Home",
    icon: "M3 11.5 12 4l9 7.5M5.5 10v9h13v-9",
  },
  {
    href: "/trilhas",
    label: "Trilhas gratuitas",
    icon: "M4 19c4-1 4-6 8-7s4-5 8-6M4 19a2 2 0 1 0 0.01 0M20 6a2 2 0 1 0 0.01 0",
  },
];

export function SiteHeader({ session }: { session: SessionData }) {
  const pathname = usePathname();
  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

  /* Reveal ao rolar: observa elementos .reveal da página atual e revela
     com fade + subida. Sem IntersectionObserver ou com movimento reduzido,
     tudo aparece direto. */
  useEffect(() => {
    const elements = Array.from(document.querySelectorAll<HTMLElement>(".reveal:not(.inview)"));
    if (!elements.length) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || !("IntersectionObserver" in window)) {
      elements.forEach((el) => el.classList.add("inview"));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("inview");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
    );
    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [pathname]);

  if (CHROMELESS_ROUTES.has(pathname)) return null;

  /* A sessão chega resolvida do servidor (layout), então o menu principal
     já nasce no estado certo, sem piscar: logado vê Painel/Minha trilha;
     deslogado vê Home/Trilhas gratuitas + Entrar/Começar agora. */
  const isChallenge = pathname === "/desafio";
  const mainMenuLinks = session.user
    ? loggedMenuLinks.map((link) =>
        link.label === "Minha trilha"
          ? {
              ...link,
              href: myTrackHref({
                skills: session.onboarding.skills,
                recommendedTrack: session.onboarding.recommendedTrack,
              }),
            }
          : link,
      )
    : visitorMenuLinks;

  return (
    <div className="header-shell">
      <header className={`site-header${isChallenge ? " challenge-site-header" : ""}`}>
        {isChallenge ? (
          <>
            <Link href="/dashboard" className="challenge-header-back" aria-label="Voltar para o painel">
              <NavIcon path="M15 5l-7 7 7 7" />
            </Link>
            <span className="challenge-header-title">Desafio diário</span>
          </>
        ) : null}
        <Link
          href={brandHref(Boolean(session.user))}
          className="brand"
          aria-label={brandLabel(Boolean(session.user))}
        >
          <Logo compact />
        </Link>

        <nav className="site-nav" aria-label="Navegação principal">
          <span className="nav-links">
            {mainMenuLinks.map((link) => (
              <Link
                key={link.href + link.label}
                href={link.href}
                aria-current={isActive(link.href) ? "page" : undefined}
              >
                <NavIcon path={link.icon} />
                {link.label}
              </Link>
            ))}
          </span>
        </nav>

        {!session.user ? (
          <span className="nav-actions">
            <Link href="/entrar" className="nav-enter">
              Entrar
            </Link>
            <Button asChild size="sm" className="btn-start"><Link href="/cadastro">
              Começar agora
            </Link></Button>
          </span>
        ) : null}

        {session.user ? <ProfileMenu key={pathname} session={session} /> : null}
      </header>
    </div>
  );
}

export function SiteFooter({ session }: { session: SessionData }) {
  const pathname = usePathname();
  if (CHROMELESS_ROUTES.has(pathname)) return null;
  const loggedIn = Boolean(session.user);
  const year = new Date().getFullYear();
  const myTrack = myTrackHref({
    skills: session.onboarding.skills,
    recommendedTrack: session.onboarding.recommendedTrack,
  });
  return (
    <footer className="site-footer">
      <div className="footer-main">
        <div className="footer-brand">
          <Link href={brandHref(loggedIn)} className="brand" aria-label={brandLabel(loggedIn)}>
            <Logo />
          </Link>
          <p>
            Escola de programação completa e gratuita, com trilhas guiadas,
            cursos em vídeo e projetos práticos para você estudar sem parar
            no caminho.
          </p>
          <Button asChild className="footer-cta">
            <Link href={loggedIn ? myTrack : "/entrar"}>
              {loggedIn ? "Continuar estudando" : "Entrar na plataforma"}
            </Link>
          </Button>
        </div>

        <nav className="footer-columns" aria-label="Links do rodapé">
          <div className="footer-column">
            <h2>Trilhas</h2>
            <Link href="/trilhas/guiada/front-end">Front-end</Link>
            <Link href="/trilhas/guiada">Back-end Python</Link>
            <Link href="/trilhas/guiada/devops">DevOps</Link>
            <Link href="/trilhas">Todas as trilhas</Link>
          </div>
          <div className="footer-column">
            <h2>Plataforma</h2>
            {/* Logado não precisa da home; o Painel na coluna Conta já
                cobre o destino, então "Início" só aparece para visitante. */}
            {!loggedIn ? <Link href="/">Início</Link> : null}
            <Link href="/trilhas">Trilhas gratuitas</Link>
            <Link href="/privacidade">Privacidade</Link>
          </div>
          <div className="footer-column">
            <h2>Conta</h2>
            {loggedIn ? (
              <>
                <Link href="/dashboard">Painel</Link>
                <Link href={myTrack}>Minha trilha</Link>
                <Link href="/conta">Minha conta</Link>
              </>
            ) : (
              <>
                <Link href="/entrar">Entrar</Link>
                <Link href="/cadastro">Criar conta</Link>
              </>
            )}
          </div>
        </nav>
      </div>

      <div className="footer-bottom">
        <p>© {year} Circuito do Programador. Todos os direitos reservados.</p>
        <Link href="/privacidade">Política de Privacidade</Link>
      </div>
    </footer>
  );
}
