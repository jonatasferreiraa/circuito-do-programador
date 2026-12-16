"use client";

import Link from "next/link";
import { Fragment, useState, type CSSProperties } from "react";
import type { SessionData } from "@/lib/session-types";
import { estimateWeeks } from "@/lib/ranking-display";
import { publicLevels } from "@/lib/public-roadmap-meta";
import type { GuidedProgressMap } from "@/lib/public-catalog";
import { myTrackHref } from "@/lib/my-track";
import {
  GUIDED_TOTAL_MISSIONS,
  GUIDED_TOTAL_PHASES,
  guidedTrackIdForRecommendation,
  guidedTrackMetas,
  type GuidedTrackId,
} from "@/lib/guided-track-meta";
import { Icon, type IconName } from "./Icon";
import { RankingList } from "./RankingList";
import { SectionHeader } from "./SectionHeader";
import { HomeTrackCarousel } from "./TechnologyTracks";
import { TechIcon } from "./TechIcon";
import { GuidedPathChips } from "./GuidedPathChips";
import { ToastOnMount } from "./Toasts";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";

const guidedIcons: Record<GuidedTrackId, IconName> = {
  "front-end": "code",
  "back-end": "api",
  devops: "box",
};

const method = [
  {
    icon: "trail" as IconName,
    title: "Um passo de cada vez, na ordem certa",
    text: "Nada de pular etapa e travar depois. Cada missão libera a próxima, e a fase seguinte só abre quando você entrega o projeto prático.",
  },
  {
    icon: "code" as IconName,
    title: "Projeto em toda fase, não só teoria",
    text: "Você termina cada fase com algo feito por você, e cada tecnologia tem seu projeto sugerido, do site em HTML à API com Docker.",
  },
  {
    icon: "trophy" as IconName,
    title: "XP, níveis e conquistas para não parar",
    text: "Cada missão vale XP. Metas diárias, sequência de dias e ranking mostram seu avanço e dão motivo para voltar amanhã.",
  },
  {
    icon: "play" as IconName,
    title: "Cursos em vídeo em português",
    text: "29 trilhas no total: 3 guiadas e 26 por tecnologia, com cursos gratuitos e selo honesto de certificado. Sem letra miúda escondida.",
  },
];

const faqs = [
  {
    q: "Preciso saber programar para começar?",
    a: "Não. Você escolhe a área no cadastro, seja front-end, back-end, dados, sites ou design, e começa do básico, em ordem. O que você precisa é constância: um pouco por dia, toda semana.",
  },
  {
    q: "Quanto tempo leva para concluir?",
    a: "A trilha guiada Backend Python foi desenhada para cerca de 24 semanas estudando 1h30 por dia, 5 dias por semana; as trilhas por tecnologia você faz no seu ritmo. Use a calculadora de ritmo aqui na página para estimar com a sua rotina. É estimativa de planejamento, não promessa de prazo.",
  },
  {
    q: "Os certificados são gratuitos?",
    a: "Vários cursos têm certificado gratuito e o selo de cada curso mostra a situação com clareza. Confira sempre na página oficial antes de começar.",
  },
  {
    q: "Isso garante uma vaga de emprego?",
    a: "Não, e desconfie de quem promete isso. O que a trilha faz é te levar a construir projetos reais e saber explicar o código, que é o que você mostra numa entrevista júnior. A vaga depende também de você aplicar, treinar e continuar praticando.",
  },
  {
    q: "Meu progresso fica salvo?",
    a: "Sim. Com sua conta, seja pelo Google, pelo GitHub ou por e-mail e senha, missões, XP, nível, metas e conquistas ficam salvos. Você sai, volta outro dia e continua de onde parou. Só você acessa os seus dados.",
  },
  {
    q: "XP e ranking: como pontuo?",
    a: "Cada missão concluída rende XP e sobe seu nível. O ranking mostra quem mais avançou, para você acompanhar seu ritmo e se motivar com o progresso de outros alunos.",
  },
];

export interface LandingSummary {
  level: number;
  levelTitle: string;
  xp: number;
  totalXpPossible: number;
  percentRoadmap: number;
  percentToNext: number;
  nextTitle: string | null;
  guidedProgress?: GuidedProgressMap;
}

export function LandingPage({
  session,
  accountDeleted = false,
  summary,
}: {
  session: SessionData;
  accountDeleted?: boolean;
  summary: LandingSummary;
}) {
  const [hoursPerDay, setHoursPerDay] = useState(1.5);
  const [daysPerWeek, setDaysPerWeek] = useState(5);
  // Padrão: a guiada recomendada para quem está logado; visitante começa
  // pela Back-end, sem esconder Front-end e DevOps nas pílulas.
  const [selectedGuided, setSelectedGuided] = useState<GuidedTrackId>(() =>
    session.user
      ? guidedTrackIdForRecommendation(session.onboarding.recommendedTrack)
      : "back-end",
  );
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const weeks = estimateWeeks(hoursPerDay, daysPerWeek);
  const guided = guidedTrackMetas.find((track) => track.id === selectedGuided) ?? guidedTrackMetas[1];
  const ctaHref = session.user ? "/dashboard" : "/cadastro";
  const ctaLabel = session.user ? "Abrir meu dashboard" : "Começar agora, é grátis";
  const heroPrimaryHref = session.user ? "/dashboard" : "/trilhas";
  const heroPrimaryLabel = session.user ? "Abrir meu dashboard" : "Escolher minha trilha";

  return (
    <main className="landing">
      {accountDeleted ? (
        <ToastOnMount
          kind="success"
          text="Sua conta foi excluída e seus dados foram apagados. Se mudar de ideia, você pode criar uma conta nova quando quiser."
        />
      ) : null}
      <section className="landing-hero">
        <div className="hero-copy">
          <p className="eyebrow eyebrow-pill"><Icon name="spark" size={15} /> Escola de programação completa · Gamificada</p>
          <h1>
            Saia do “um dia eu aprendo” e aprenda{" "}
            <span className="gradient-text">programação de verdade</span>
          </h1>
          <p className="lead">
            Front-end, back-end, dados, DevOps, sites e design: trilhas por
            tecnologia com cursos gratuitos, missões em ordem, projeto prático
            e XP a cada passo. Sem pular etapa, sem se perder no caminho.
          </p>
          <div className="hero-ctas">
            <Button asChild size="lg"><Link href={heroPrimaryHref}>
              <Icon name="rocket" size={20} /> {heroPrimaryLabel}
            </Link></Button>
            <Button asChild variant="ghost" size="lg"><Link href={session.user ? "/trilhas" : "/cadastro"}>
              {session.user ? "Ver trilhas e tecnologias" : "Criar conta grátis"}
            </Link></Button>
          </div>
          <ul className="hero-proof">
            <li><Icon name="check" size={17} /> {GUIDED_TOTAL_MISSIONS} missões guiadas em ordem, sem atalho</li>
            <li><Icon name="check" size={17} /> {GUIDED_TOTAL_PHASES} projetos práticos para o portfólio</li>
            <li><Icon name="check" size={17} /> Progresso salvo na sua conta</li>
          </ul>
          {!session.user ? (
            <p className="hero-stats" aria-label="Resumo da escola">
              <span><strong>29</strong> trilhas</span>
              <span><strong>{GUIDED_TOTAL_MISSIONS}</strong> missões guiadas</span>
              <span><strong>{publicLevels.length}</strong> níveis</span>
            </p>
          ) : null}
        </div>

        {session.user ? (
          <aside className="player-card hero-card" aria-label="Seu painel do jogador">
            <p className="eyebrow">Seu painel de jogador</p>
            <div className="level-line">
              <span className="level-badge">{summary.level}</span>
              <div>
                <strong>
                  Nível {summary.level}: {summary.levelTitle}
                </strong>
                <p className="muted">
                  {summary.xp} de {summary.totalXpPossible} XP · {summary.percentRoadmap}% da trilha
                </p>
              </div>
            </div>
            <div className="progress-track" aria-label={`Progresso até o próximo nível: ${summary.percentToNext}%`}>
              <span style={{ width: `${summary.percentToNext}%` }} />
            </div>
            <div className="next-mission">
              <span>Próxima missão</span>
              <strong>{summary.nextTitle ?? "Trilha completa!"}</strong>
              <Button asChild><Link href={myTrackHref({ recommendedTrack: session.onboarding.recommendedTrack })}>
                Continuar de onde parei
              </Link></Button>
            </div>
            <p className="muted small hero-card-note">
              <Icon name="lock" size={15} /> A fase seguinte só libera quando você
              conclui as missões e o projeto prático da fase atual.
            </p>
          </aside>
        ) : (
          <div className="home-hero-visual" aria-hidden="true">
            <svg className="home-hero-circuit" viewBox="0 0 520 460" focusable="false">
              <defs>
                <linearGradient id="home-circuit-gradient" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#67e8f9" />
                  <stop offset="52%" stopColor="#a78bfa" />
                  <stop offset="100%" stopColor="#f472b6" />
                </linearGradient>
              </defs>
              <circle className="home-hero-orbit home-hero-orbit-outer" cx="260" cy="230" r="190" />
              <circle className="home-hero-orbit home-hero-orbit-inner" cx="260" cy="230" r="132" />
              <path className="home-hero-trace" d="M92 318h92l42-48h74l38 38h88" />
              <path className="home-hero-trace home-hero-trace-alt" d="M116 126h76l44 44h62l42-42h72" />
              <circle className="home-hero-node" cx="92" cy="318" r="7" />
              <circle className="home-hero-node" cx="426" cy="308" r="7" />
              <circle className="home-hero-node" cx="116" cy="126" r="7" />
              <circle className="home-hero-node" cx="412" cy="128" r="7" />
            </svg>
            <div className="home-hero-plate">
              <span className="home-hero-plate-dots"><i /><i /><i /></span>
              <span className="home-hero-code">&lt;/&gt;</span>
              <span className="home-hero-plate-label">Circuito</span>
              <span className="home-hero-progress"><i /></span>
            </div>
            <span className="home-hero-tech home-hero-tech-html"><TechIcon slug="html" size={34} badge /></span>
            <span className="home-hero-tech home-hero-tech-js"><TechIcon slug="javascript" size={34} badge /></span>
            <span className="home-hero-tech home-hero-tech-react"><TechIcon slug="react" size={34} badge /></span>
            <span className="home-hero-tech home-hero-tech-python"><TechIcon slug="python" size={34} badge /></span>
            <span className="home-hero-tech home-hero-tech-docker"><TechIcon slug="docker" size={34} badge /></span>
            <span className="home-hero-tech home-hero-tech-figma"><TechIcon slug="figma" size={34} badge /></span>
            <span className="home-hero-coin home-hero-coin-xp">XP</span>
            <span className="home-hero-coin home-hero-coin-plus">+20</span>
          </div>
        )}
      </section>

      <div className="skills-marquee" aria-label="Tecnologias da escola">
        <div className="skills-track">
          {[0, 1].map((copy) => (
            <Fragment key={copy}>
              {(
                [
                  ["html", "HTML"], ["css", "CSS"], ["javascript", "JavaScript"],
                  ["typescript", "TypeScript"], ["react", "React"], ["python", "Python"],
                  ["nodejs", "Node.js"], ["sql", "SQL"], ["postgresql", "PostgreSQL"],
                  ["fastapi", "FastAPI"], ["docker", "Docker"], ["wordpress", "WordPress"],
                  ["figma", "Figma"], ["git", "Git"], ["github", "GitHub"], ["aws", "AWS"],
                  ["java", "Java"], ["php", "PHP"], ["linux", "Linux"], ["excel", "Excel"],
                ] as const
              ).map(([slug, skill]) => (
                <span key={`${copy}-${slug}`} aria-hidden={copy === 1}>
                  <TechIcon slug={slug} size={19} /> {skill}
                </span>
              ))}
            </Fragment>
          ))}
        </div>
      </div>

      <HomeTrackCarousel
        selectedSkills={session.user ? session.onboarding.skills : []}
        loggedIn={Boolean(session.user)}
        userId={session.user?.id ?? null}
        guidedProgress={summary.guidedProgress}
      />

      <section className="section reveal" aria-labelledby="metodo">
        <SectionHeader
          eyebrow="Por que funciona"
          icon="spark"
          titleId="metodo"
          title={<>Estudar sozinho trava. Com circuito, <span className="gradient-text">você avança</span>.</>}
          subtitle="O problema raramente é falta de conteúdo. É falta de ordem, de prática e de motivo para voltar amanhã. O Circuito resolve os três."
        />
        <div className="method-grid">
          {method.map((item) => (
            <article key={item.title} className="method-card">
              <span className="method-icon"><Icon name={item.icon} size={24} /></span>
              <h3>{item.title}</h3>
              <p className="muted">{item.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="section reveal" aria-labelledby="trilha-preview">
        <SectionHeader
          eyebrow="O que você vai aprender"
          icon="code"
          titleId="trilha-preview"
          title={<>Trilhas guiadas de Front-end, Back-end e DevOps: passo a passo até o <span className="gradient-text">projeto completo</span></>}
          subtitle="Três caminhos guiados, fase por fase, com projeto prático travando cada etapa. São 29 trilhas no total: 3 guiadas + 26 por tecnologia."
        />
        <div className="phase-tabs" role="tablist" aria-label="Trilhas guiadas">
          {guidedTrackMetas.map((track) => (
            <button
              key={track.id}
              type="button"
              role="tab"
              aria-selected={selectedGuided === track.id}
              className={selectedGuided === track.id ? "phase-tab active" : "phase-tab"}
              style={{ "--accent": track.accent } as CSSProperties}
              onClick={() => setSelectedGuided(track.id)}
            >
              <Icon name={guidedIcons[track.id]} size={18} />
              {track.area}
            </button>
          ))}
        </div>
        <article className="phase-preview accent-card" key={guided.id} style={{ "--accent": guided.accent } as CSSProperties}>
          <div>
            <p className="eyebrow">Trilha guiada · {guided.phaseCount} fases</p>
            <h3><span className="accent-title">{guided.title}</span></h3>
            <p className="muted">{guided.description}</p>
            <GuidedPathChips
              steps={guided.path}
              label={`Tecnologias da trilha guiada ${guided.title}`}
            />
          </div>
          <div className="phase-preview-side">
            <ul className="phase-preview-stats">
              <li>
                <span className="phase-stat-icon"><Icon name="target" size={18} /></span>
                <span className="phase-stat-text">
                  <strong>{guided.missionCount}</strong>
                  <small>missões em ordem</small>
                </span>
              </li>
              <li>
                <span className="phase-stat-icon"><Icon name="play" size={18} /></span>
                <span className="phase-stat-text">
                  <strong>{guided.courseCount}</strong>
                  <small>cursos em vídeo</small>
                </span>
              </li>
              <li>
                <span className="phase-stat-icon"><Icon name="trail" size={18} /></span>
                <span className="phase-stat-text">
                  <strong>{guided.phaseCount}</strong>
                  <small>fases guiadas</small>
                </span>
              </li>
              <li className="phase-preview-note">
                <span className="phase-stat-icon"><Icon name="lock" size={18} /></span>
                <span>Missões e cursos abrem na sua conta, sem pular fase.</span>
              </li>
            </ul>
            <Button asChild className="phase-preview-cta"><Link href={session.user ? guided.href : `/cadastro?next=${encodeURIComponent(guided.href)}`}>
              {session.user ? "Abrir esta trilha guiada" : "Entrar para abrir esta trilha"}
            </Link></Button>
          </div>
        </article>
      </section>

      <section className="section rhythm-section reveal" aria-labelledby="ritmo">
        <div>
          <p className="eyebrow eyebrow-pill"><Icon name="clock" size={15} /> Calculadora de ritmo</p>
          <h2 id="ritmo">Quanto tempo leva com a sua rotina?</h2>
          <p className="muted">
            Ajuste as horas por dia e os dias por semana. A estimativa usa o
            tamanho real da trilha, cerca de 180 horas de estudo e prática.
            Ritmo menor também chega: o que mata o plano é parar, não ir devagar.
          </p>
        </div>
        <div className="rhythm-card">
          <p className="rhythm-card-badge"><Icon name="clock" size={15} /> Seu ritmo de estudo</p>
          <div className="rhythm-controls">
            <div className="rhythm-control">
              <span className="rhythm-control-head">
                <span>Horas por dia</span>
                <strong className="rhythm-value">{hoursPerDay.toLocaleString("pt-BR")}h</strong>
              </span>
              <Slider
                min={0.5}
                max={4}
                step={0.5}
                value={[hoursPerDay]}
                thumbLabel="Horas por dia"
                onValueChange={([value]) => setHoursPerDay(value)}
              />
              <span className="rhythm-scale" aria-hidden="true"><span>0,5h</span><span>4h</span></span>
            </div>
            <div className="rhythm-control">
              <span className="rhythm-control-head">
                <span>Dias por semana</span>
                <strong className="rhythm-value">{daysPerWeek} {daysPerWeek === 1 ? "dia" : "dias"}</strong>
              </span>
              <Slider
                min={1}
                max={7}
                step={1}
                value={[daysPerWeek]}
                thumbLabel="Dias por semana"
                onValueChange={([value]) => setDaysPerWeek(value)}
              />
              <span className="rhythm-scale" aria-hidden="true"><span>1 dia</span><span>7 dias</span></span>
            </div>
          </div>
          <div className="rhythm-result" aria-live="polite">
            <span className="rhythm-result-label">Nesse ritmo, você conclui a trilha em cerca de</span>
            <strong className="rhythm-result-weeks">{weeks} <span>semanas</span></strong>
            <span className="rhythm-result-note">
              {weeks <= 26
                ? "Dentro do plano original de 24 semanas."
                : "Um pouco acima do plano original de 24 semanas, e tudo bem: constância vence pressa."}
            </span>
          </div>
          <Button asChild className="rhythm-cta">
            <Link href={heroPrimaryHref}>
              {session.user ? "Continuar nesse ritmo" : "Escolher minha trilha"}
            </Link>
          </Button>
        </div>
      </section>

      <section className="section reveal" aria-labelledby="anti-abandono">
        <SectionHeader
          eyebrow="Feito para você não parar no meio"
          icon="flame"
          titleId="anti-abandono"
          title={<>Metas, conquistas e ranking <span className="gradient-text">puxando você de volta</span></>}
        />
        <div className="method-grid">
          <article className="method-card">
            <span className="method-icon"><Icon name="target" size={24} /></span>
            <h3>Meta diária e semanal</h3>
            <p className="muted">Você escolhe o tamanho da meta. O dashboard mostra o quanto falta hoje e na semana, sem culpa, com direção.</p>
          </article>
          <article className="method-card">
            <span className="method-icon"><Icon name="flame" size={24} /></span>
            <h3>Sequência de dias</h3>
            <p className="muted">Estudou hoje? A chama acende. Ver a sequência crescer dá vontade de não quebrar a corrente.</p>
          </article>
          <article className="method-card">
            <span className="method-icon"><Icon name="award" size={24} /></span>
            <h3>Conquistas e certificados</h3>
            <p className="muted">Primeiro projeto, banco criado, primeira API, testes passando: marcos claros do que você já provou saber fazer.</p>
          </article>
          <article className="method-card">
            <span className="method-icon"><Icon name="users" size={24} /></span>
            <h3>Ranking de progresso</h3>
            <p className="muted">Ganhe XP a cada missão e acompanhe sua posição. Ver outras pessoas avançando é o empurrão que faltava nos dias difíceis.</p>
          </article>
        </div>
        {session.user ? (
          <div className="landing-ranking">
            <RankingList
              title="Ranking agora"
              entries={session.ranking}
              viewerLoggedIn
              configured={session.rankingConfigured}
              limit={5}
              showLink
            />
          </div>
        ) : null}
      </section>

      <div className="home-faq-cta">
      <section className="section home-faq reveal" aria-labelledby="faq">
        <SectionHeader
          eyebrow="Perguntas frequentes"
          icon="shield"
          titleId="faq"
          title={<>Antes de começar, <span className="gradient-text">sem letra miúda</span></>}
        />
        <div className="faq-list">
          {faqs.map((item, index) => (
            <details
              key={item.q}
              className="faq-item"
              open={openFaq === index}
              onToggle={(event) => {
                if (event.currentTarget.open) setOpenFaq(index);
                else if (openFaq === index) setOpenFaq(null);
              }}
            >
              <summary>
                {item.q}
                <svg
                  className="faq-chevron"
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </summary>
              <div className="faq-answer">
                <div>
                  <p className="muted">{item.a}</p>
                </div>
              </div>
            </details>
          ))}
        </div>
      </section>

      <section className="final-cta home-final-cta reveal" aria-labelledby="cta-final">
        <span className="method-icon"><Icon name="rocket" size={28} /></span>
        <h2 id="cta-final">Sua primeira missão leva menos de uma hora.</h2>
        <p className="muted">
          Escolha sua área, faça a primeira missão e ganhe os primeiros XP.
          Amanhã, a segunda. É assim que a escola inteira acontece.
        </p>
        <div className="hero-ctas centered home-final-cta-actions">
          <Button asChild size="lg" className="home-final-cta-button home-final-cta-primary"><Link href={ctaHref}>
            <span className="home-final-cta-icon" aria-hidden="true">
              <Icon name={session.user ? "chart" : "rocket"} size={20} />
            </span>
            <span>{ctaLabel}</span>
            <span className="home-final-cta-arrow" aria-hidden="true">
              <Icon name="chevronRight" size={18} />
            </span>
          </Link></Button>
          {!session.user ? (
            <Button asChild variant="ghost" size="lg" className="home-final-cta-button home-final-cta-secondary"><Link href="/entrar">
              <span className="home-final-cta-icon" aria-hidden="true">
                <Icon name="login" size={20} />
              </span>
              <span>Já tenho conta, entrar</span>
            </Link></Button>
          ) : null}
        </div>
      </section>
      </div>
    </main>
  );
}
