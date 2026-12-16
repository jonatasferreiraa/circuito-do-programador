import Link from "next/link";
import type { CSSProperties } from "react";
import type { SessionData } from "@/lib/session-types";
import { dashboardHeroContent } from "@/lib/dashboard-hero";
import { goalProgress, sortWeeklyRanking, weekActivity } from "@/lib/goals";
import { buildDashboard, buildGuidedProgress } from "@/lib/progress";
import { guidedAchievements, totalGuidedXp } from "@/lib/guided-progress";
import { challengeActiveDates, totalChallengeXp } from "@/lib/challenge-xp";
import { levelForXp } from "@/lib/progress";
import { guidedTrackForRecommendation } from "@/lib/guided-tracks";
import { guidedPhaseHref } from "@/lib/guided-track-meta";
import { myTrackHref } from "@/lib/my-track";
import { GoalsPanel } from "./GoalsPanel";
import { Icon, type IconName } from "./Icon";
import { RankingPodium } from "./RankingPodium";
import { RecommendationCard } from "./RecommendationCard";
import { TechIcon } from "./TechIcon";
import {
  technologyTrackMetas,
  technologyTrackMetasForSkills,
} from "@/lib/technology-track-meta";
import type { Skill } from "@/lib/roadmap";
import { Button } from "@/components/ui/button";

const achievementIcons: Record<string, IconName> = {
  "primeira-tarefa": "flag",
  "primeiro-projeto": "rocket",
  "github-em-dia": "git",
  "banco-criado": "database",
  "primeira-api": "api",
  "api-banco": "database",
  "testes-passando": "shield",
  "docker-no-ar": "box",
  "primeiro-certificado": "award",
  "roadmap-completo": "trophy",
};

const skillTechnologySlug: Record<Skill, string> = {
  Python: "python",
  "Git/GitHub": "github",
  "SQL/PostgreSQL": "postgresql",
  FastAPI: "fastapi",
  Testes: "testes",
  "Docker/Deploy": "docker",
};

function skillStudyLevel(percent: number) {
  if (percent >= 100) return "Completa no mapa";
  if (percent >= 80) return "Forte no mapa de estudo";
  if (percent >= 40) return "Em evolução";
  if (percent > 0) return "Iniciando";
  return "Ainda não iniciada";
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}

export function DashboardView({ session }: { session: SessionData }) {
  const baseDashboard = buildDashboard(session.progress);
  // Painel acompanha a guiada recomendada (Front-end, Back-end ou DevOps);
  // XP/nível somam as missões válidas das três guiadas.
  const myTrack = guidedTrackForRecommendation(session.onboarding.recommendedTrack);
  const myProgress = buildGuidedProgress(myTrack.phases, session.progress);
  const dashboard = {
    ...baseDashboard,
    xp: totalGuidedXp(session.progress) + totalChallengeXp(session.challengeSubmissions),
    level: levelForXp(
      totalGuidedXp(session.progress) + totalChallengeXp(session.challengeSubmissions),
    ),
    phase: myProgress.currentPhase,
    next: myProgress.next,
    percentRoadmap: myProgress.percent,
    phaseProgress: myProgress.phaseProgress,
    achievements: guidedAchievements(session.progress),
  };
  const myTrackDestination = myTrackHref({
    recommendedTrack: session.onboarding.recommendedTrack,
  });
  const user = session.user;
  const hasActivity = session.progress.length > 0 || session.challengeSubmissions.length > 0;
  const unlocked = dashboard.achievements.filter((item) => item.unlocked);
  const lockedAchievements = dashboard.achievements.filter((item) => !item.unlocked);
  const goals = goalProgress(session.progress, session.preferences, new Date(), challengeActiveDates(session.challengeSubmissions));
  const week = weekActivity(session.progress, new Date(), challengeActiveDates(session.challengeSubmissions));
  const weeklyRanking = sortWeeklyRanking(
    session.ranking.filter((entry) => typeof entry.weeklyXp === "number"),
  ).slice(0, 3);
  const weeklyConfigured = session.ranking.some(
    (entry) => typeof entry.weeklyXp === "number",
  );
  const recommendation = session.onboarding.recommendation;
  const weekLabels = ["SEG", "TER", "QUA", "QUI", "SEX", "SÁB", "DOM"];
  const currentPhaseInfo =
    dashboard.phaseProgress.find((info) => info.phase.id === dashboard.phase.id) ??
    dashboard.phaseProgress[dashboard.phaseProgress.length - 1];
  const roadmapComplete = dashboard.next === null;
  const weekDaily = dashboard.weekSummary.daily;
  const weekDailyMax = Math.max(1, ...weekDaily.map((day) => day.completed));
  const dayInitial = (value: string) =>
    new Intl.DateTimeFormat("pt-BR", { weekday: "narrow" })
      .format(new Date(value))
      .toUpperCase();
  const achievementsPercent = dashboard.achievements.length
    ? Math.round((unlocked.length / dashboard.achievements.length) * 100)
    : 0;
  const ringCircumference = 2 * Math.PI * 30;
  const completedPhases = dashboard.phaseProgress.filter((info) => info.complete).length;
  const phaseMissionsDone = dashboard.phaseProgress.reduce((sum, info) => sum + info.done, 0);
  const phaseMissionsTotal = dashboard.phaseProgress.reduce((sum, info) => sum + info.total, 0);
  const startedSkills = dashboard.skillProgress.filter((skill) => skill.done > 0).length;
  const skillMissionsDone = dashboard.skillProgress.reduce((sum, skill) => sum + skill.done, 0);
  const skillMissionsTotal = dashboard.skillProgress.reduce((sum, skill) => sum + skill.total, 0);
  const skillPercent = skillMissionsTotal
    ? Math.round((skillMissionsDone / skillMissionsTotal) * 100)
    : 0;
  const hero = dashboardHeroContent({
    userName: user?.name,
    recommendation,
    next: dashboard.next,
    hasActivity,
    phase: dashboard.phase,
    phaseCount: dashboard.phaseProgress.length,
    percentRoadmap: dashboard.percentRoadmap,
  });
  const heroTechnology = hero.technologyName
    ? technologyTrackMetasForSkills([hero.technologyName])[0]
    : undefined;

  return (
    <main className="dashboard">
      <section
        className="dashboard-hero reveal inview"
        aria-labelledby="dashboard-hero-titulo"
        style={{ "--hero-accent": hero.accent } as CSSProperties}
      >
        <div className="dashboard-hero-copy">
          <p className="dashboard-hero-seal">
            <span className="dashboard-hero-seal-dot" aria-hidden="true" />
            {hero.seal}
          </p>
          <h1 id="dashboard-hero-titulo">
            <span>{hero.titleLead}</span>
            <span className="dashboard-hero-accent-title">{hero.titleAccent}</span>
          </h1>
          <p className="dashboard-hero-subtitle">{hero.subtitle}</p>
          <ul className="dashboard-hero-meta" aria-label="Resumo do seu momento">
            {hero.meta.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <div className="dashboard-hero-actions">
            <Button asChild size="lg" className="dashboard-hero-primary"><Link href={hero.primary.href}>
              <Icon name={hero.primary.icon} size={17} /> {hero.primary.label}
            </Link></Button>
            <Link className="btn dashboard-hero-secondary btn-large" href={hero.secondary.href}>
              {hero.secondary.label}
            </Link>
          </div>
        </div>

        <div className="dashboard-hero-visual" aria-hidden="true">
          <div className="dashboard-hero-plate">
            <div className="dashboard-hero-plate-head">
              <span className="dashboard-hero-plate-dots">
                <i /><i /><i />
              </span>
              <span>{heroTechnology ? heroTechnology.category : "Circuito"}</span>
            </div>
            <div className="dashboard-hero-plate-symbol">
              {heroTechnology ? (
                <TechIcon slug={heroTechnology.slug} size={92} badge />
              ) : (
                <span className="dashboard-hero-trophy">
                  <Icon name="trophy" size={76} />
                </span>
              )}
            </div>
            <div className="dashboard-hero-plate-copy">
              <strong>{heroTechnology?.title ?? "Roadmap completo"}</strong>
              <span>
                {heroTechnology
                  ? `${heroTechnology.stepCount} etapas · ${heroTechnology.resourceCount} cursos gratuitos`
                  : "Projetos prontos para revisar e publicar"}
              </span>
            </div>
            <div className="dashboard-hero-plate-bars">
              <i /><i /><i /><i />
            </div>
          </div>
          <span className="dashboard-hero-coin dashboard-hero-coin-xp">XP</span>
          <span className="dashboard-hero-coin dashboard-hero-coin-plus">
            {dashboard.next ? `+${dashboard.next.xp}` : "100%"}
          </span>
          <span className="dashboard-hero-code">&lt;/&gt;</span>
        </div>
      </section>

      <Link className="dashboard-progress-strip reveal inview" href="/desafio">
        <span className="dashboard-strip-icon"><Icon name="spark" size={22} /></span>
        <span>
          <strong>
            {goals.dailyMet
              ? "Meta de hoje cumprida. Mandou bem!"
              : dashboard.next
                ? `Falta pouco: sua próxima missão é “${dashboard.next.title}”.`
                : "Roadmap completo. Hora de revisar e publicar."}
          </strong>
          <small>
            {goals.doneToday}/{session.preferences.dailyGoal} missão(ões) hoje ·{" "}
            {goals.doneThisWeek}/{session.preferences.weeklyGoal} na semana ·{" "}
            {goals.streak > 0
              ? `${goals.streak} dia(s) de ofensiva`
              : "comece sua ofensiva hoje"}
          </small>
        </span>
        <span className="dashboard-strip-arrow" aria-hidden="true">→</span>
      </Link>

      <section id="ofensiva" className="dashboard-top-cards reveal inview" aria-label="Nível, ofensiva e ranking da semana">
        <article className="dash-card dashboard-level-card">
          <p className="dashboard-card-label">Seu nível</p>
          <div className="level-line">
            <span className="level-badge">{dashboard.level.current.level}</span>
            <div>
              <strong>{dashboard.xp} XP</strong>
              <p className="muted small">
                {dashboard.level.next
                  ? `Faltam ${dashboard.level.xpToNext} XP para o Nível ${dashboard.level.next.level}.`
                  : "Nível máximo alcançado."}
              </p>
            </div>
          </div>
          <div className="progress-track">
            <span style={{ width: `${dashboard.level.percentToNext}%` }} />
          </div>
          <p className="dashboard-title-seal">
            <Icon name="award" size={15} /> {dashboard.level.current.title}
          </p>
        </article>

        <article className="dash-card dashboard-streak-card">
          <p className="dashboard-card-label">Ofensiva</p>
          <div className="dashboard-streak-line">
            <span className="dashboard-flame"><Icon name="flame" size={34} /></span>
            <div>
              <strong>{goals.streak} {goals.streak === 1 ? "dia" : "dias"}</strong>
              <p className="muted small">seguidos estudando</p>
            </div>
            <span className={`dashboard-streak-seal${goals.streak > 0 ? " on" : ""}`}>
              {goals.streak > 0 ? "Com ofensiva" : "Sem ofensiva"}
            </span>
          </div>
          <div className="dashboard-week-days" aria-label="Dias de estudo nesta semana">
            {weekLabels.map((label, index) => (
              <span key={label} className={week[index] ? "done" : ""}>
                <i aria-hidden="true">{week[index] ? "✓" : ""}</i>
                {label}
              </span>
            ))}
          </div>
        </article>

        <article className="dash-card dashboard-weekly-card">
          <RankingPodium
            podium={weeklyRanking.map((entry, index) => ({ entry, rank: index + 1 }))}
            title="Ranking da semana"
            xpFor={(entry) => entry.weeklyXp ?? 0}
            actionHref="/ranking"
            actionLabel="Ver ranking completo"
            compact
          />
          {!weeklyRanking.length ? (
            <p className="muted small dashboard-weekly-empty">
              {!session.rankingConfigured || !weeklyConfigured
                ? "Ranking semanal em configuração. Nenhum nome é inventado aqui."
                : "Ainda ninguém pontuou no ranking da semana. Conclua uma missão e apareça aqui."}
            </p>
          ) : null}
        </article>
      </section>

      {!hasActivity ? (
        <section className="notice dashboard-empty">
          <strong>Sua jornada ainda não começou, e está tudo bem.</strong>
          <p>
            Nenhuma missão concluída por enquanto. Sua primeira missão é:{" "}
            <strong>{dashboard.next?.title}</strong>. Conclua ela para ganhar
            seus primeiros {dashboard.next?.xp} XP e desbloquear a primeira conquista.
          </p>
          <Button asChild><Link href={myTrackDestination}>
            Começar a primeira missão
          </Link></Button>
        </section>
      ) : null}

      <section className="dashboard-grid dashboard-grid-three reveal" aria-label="Resumo do desenvolvimento">
        <article
          className="dash-card dashboard-phase-card"
          style={{ "--accent": dashboard.phase.accent } as CSSProperties}
        >
          <p className="dashboard-card-label">
            <Icon name="trail" size={15} /> Fase atual
          </p>
          <div className="dashboard-phase-line">
            <span className="dashboard-phase-badge" aria-hidden="true">
              {dashboard.phase.number}
            </span>
            <div>
              <strong>{dashboard.phase.title}</strong>
              <p className="muted small">
                Fase {dashboard.phase.number} · {dashboard.phase.weeks}
              </p>
            </div>
            {roadmapComplete ? (
              <span className="dashboard-card-seal done">
                <Icon name="check" size={14} /> Concluída
              </span>
            ) : (
              <span className="dashboard-card-seal">{currentPhaseInfo.percent}%</span>
            )}
          </div>
          <div
            className="progress-track accent-track"
            role="progressbar"
            aria-valuenow={currentPhaseInfo.percent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`Progresso da fase ${dashboard.phase.number}: ${currentPhaseInfo.done} de ${currentPhaseInfo.total} missões`}
          >
            <span style={{ width: `${currentPhaseInfo.percent}%` }} />
          </div>
          <p className="muted small dashboard-card-progress-note">
            {currentPhaseInfo.done} de {currentPhaseInfo.total} missões da fase
          </p>
          {dashboard.next ? (
            <div className="dashboard-next-mission">
              <span className="dashboard-next-icon" aria-hidden="true">
                <Icon name="play" size={17} />
              </span>
              <span className="dashboard-next-copy">
                <small>Próxima missão</small>
                <strong>{dashboard.next.title}</strong>
              </span>
              <span className="dashboard-xp-chip">+{dashboard.next.xp} XP</span>
            </div>
          ) : (
            <div className="dashboard-next-mission complete">
              <span className="dashboard-next-icon" aria-hidden="true">
                <Icon name="trophy" size={17} />
              </span>
              <span className="dashboard-next-copy">
                <small>Roadmap completo!</small>
                <strong>Hora de revisar e publicar.</strong>
              </span>
            </div>
          )}
          <Link className="dashboard-card-link" href={myTrackDestination}>
            Ir para as missões →
          </Link>
        </article>

        <article className="dash-card dashboard-week-card">
          <p className="dashboard-card-label">
            <Icon name="chart" size={15} /> Resumo da semana
          </p>
          <div className="dashboard-week-metrics">
            <div>
              <strong>{dashboard.weekSummary.completedThisWeek}</strong>
              <p className="muted small">
                {dashboard.weekSummary.completedThisWeek === 1
                  ? "missão nos últimos 7 dias"
                  : "missões nos últimos 7 dias"}
              </p>
            </div>
            <span className="dashboard-xp-chip large">
              +{dashboard.weekSummary.xpThisWeek} XP
            </span>
          </div>
          <div
            className="dashboard-week-chart"
            role="img"
            aria-label={`Missões por dia nos últimos 7 dias: ${weekDaily
              .map((day) => `${day.completed}`)
              .join(", ")}`}
          >
            {weekDaily.map((day, index) => (
              <span
                key={day.date}
                className={`dashboard-week-bar${index === weekDaily.length - 1 ? " today" : ""}${day.completed ? " active" : ""}`}
                title={`${formatDate(day.date)}: ${day.completed} missão(ões) · +${day.xp} XP`}
              >
                <i
                  style={
                    {
                      "--bar-height": `${day.completed ? Math.max(18, Math.round((day.completed / weekDailyMax) * 100)) : 6}%`,
                      "--bar-delay": `${index * 70}ms`,
                    } as CSSProperties
                  }
                />
                <small>{dayInitial(day.date)}</small>
              </span>
            ))}
          </div>
          <div className="dashboard-week-goal">
            <div className="progress-track small-track">
              <span style={{ width: `${goals.weeklyPercent}%` }} />
            </div>
            <p className="muted small">
              {goals.weeklyMet
                ? `Meta semanal cumprida: ${goals.doneThisWeek}/${session.preferences.weeklyGoal} missões.`
                : `Meta semanal: ${goals.doneThisWeek}/${session.preferences.weeklyGoal} missões.`}
            </p>
          </div>
          {dashboard.weekSummary.completedThisWeek === 0 ? (
            <Link className="dashboard-card-link" href={myTrackDestination}>
              Retomar pela próxima missão →
            </Link>
          ) : null}
        </article>

        <article className="dash-card dashboard-achievements-card">
          <p className="dashboard-card-label">
            <Icon name="trophy" size={15} /> Conquistas
          </p>
          <div className="dashboard-achievements-line">
            <span
              className="dashboard-achievements-ring"
              role="img"
              aria-label={`${unlocked.length} de ${dashboard.achievements.length} conquistas desbloqueadas`}
            >
              <svg viewBox="0 0 72 72" aria-hidden="true">
                <circle className="ring-track" cx="36" cy="36" r="30" />
                <circle
                  className="ring-value"
                  cx="36"
                  cy="36"
                  r="30"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringCircumference * (1 - achievementsPercent / 100)}
                />
              </svg>
              <strong>
                {unlocked.length}/{dashboard.achievements.length}
              </strong>
            </span>
            <div>
              <strong>
                {lockedAchievements.length
                  ? `${achievementsPercent}% desbloqueadas`
                  : "Todas desbloqueadas!"}
              </strong>
              <p className="muted small">
                {lockedAchievements.length
                  ? `Próxima: ${lockedAchievements[0].name}`
                  : "Você provou cada marco do roadmap."}
              </p>
            </div>
          </div>
          <ul className="dashboard-achievements-grid" aria-label="Suas conquistas">
            {dashboard.achievements.map((item) => (
              <li
                key={item.id}
                className={item.unlocked ? "unlocked" : "locked"}
                title={`${item.name}: ${item.unlocked ? "desbloqueada" : item.requirement}`}
              >
                <Icon
                  name={item.unlocked ? (achievementIcons[item.id] ?? "trophy") : "lock"}
                  size={19}
                />
                <span className="sr-only">
                  {item.name}: {item.unlocked ? "desbloqueada" : "bloqueada"}
                </span>
              </li>
            ))}
          </ul>
        </article>
      </section>

      <section className="section reveal" aria-labelledby="trilha-recomendada">
        <h2 id="trilha-recomendada"><Icon name="trail" size={24} /> Sua trilha recomendada</h2>
        {recommendation ? (
          <RecommendationCard
            recommendation={recommendation}
            selectedSkills={session.onboarding.skills}
            nextStep={
              dashboard.next
                ? `${dashboard.next.title} · +${dashboard.next.xp} XP`
                : "Revisar projetos e preparar o portfólio."
            }
            primaryHref={myTrackDestination}
            primaryLabel="Ver minha trilha"
            headingId="trilha-recomendada-card"
          />
        ) : (
          <article className="notice onboarding-dashboard-card">
            <strong>Descubra a trilha ideal para seu momento</strong>
            <p>
              Responda 4 perguntas rápidas e receba uma recomendação com base
              no seu objetivo, habilidades e área de foco.
            </p>
            <Button asChild><Link href="/onboarding">
              Fazer onboarding
            </Link></Button>
          </article>
        )}
      </section>

      <section className="section reveal" aria-labelledby="metas">
        <h2 id="metas"><Icon name="target" size={24} /> Suas metas para não parar</h2>
        <p className="muted">
          Meta pequena cumprida vale mais que plano perfeito abandonado.
          Escolha seu ritmo e avance um pouco todo dia.
        </p>
        <GoalsPanel
          records={session.progress}
          initialPreferences={session.preferences}
          configured={session.preferencesConfigured}
        />
      </section>

      <section
        className="dashboard-progress-panels reveal"
        aria-label="Progresso por fase e habilidades por área"
      >
        <article className="dash-card dashboard-progress-panel" aria-labelledby="progresso-fases-titulo">
          <header className="dashboard-panel-head">
            <div>
              <p className="dashboard-card-label">
                <Icon name="trail" size={15} /> Trilha guiada {myTrack.title}
              </p>
              <h2 id="progresso-fases-titulo">Progresso por fase</h2>
              <p className="muted small">
                {completedPhases} de {dashboard.phaseProgress.length} fases concluídas ·{" "}
                {phaseMissionsDone}/{phaseMissionsTotal} missões
              </p>
            </div>
            <div className="dashboard-panel-summary" aria-label={`${dashboard.percentRoadmap}% da trilha concluída`}>
              <strong>{dashboard.percentRoadmap}%</strong>
              <span>da trilha</span>
            </div>
          </header>

          <ol className="dashboard-phase-list">
            {dashboard.phaseProgress.map((info, index) => {
              const isCurrent = !info.complete && !info.locked;
              const status = info.complete ? "Concluída" : info.locked ? "Bloqueada" : "Atual";
              const rowClassName = `dashboard-phase-row${isCurrent ? " current" : ""}${info.complete ? " complete" : ""}${info.locked ? " locked" : ""}`;
              const rowStyle = {
                "--accent": info.phase.accent,
                "--progress-width": `${info.percent}%`,
                "--row-delay": `${index * 55}ms`,
              } as CSSProperties;
              const rowLabel = info.locked
                ? `Fase ${info.phase.number}, ${info.phase.title}, bloqueada. Conclua a Fase ${info.phase.number - 1} para liberar.`
                : `Fase ${info.phase.number}, ${info.phase.title}, ${status.toLowerCase()}, ${info.done} de ${info.total} missões, ${info.percent}%`;
              const rowContent = (
                <>
                    <span className="dashboard-phase-row-badge" aria-hidden="true">
                      {info.complete ? (
                        <Icon name="check" size={20} />
                      ) : info.locked ? (
                        <Icon name="lock" size={18} />
                      ) : (
                        info.phase.number
                      )}
                    </span>
                    <span className="dashboard-progress-row-main">
                      <span className="dashboard-progress-row-title">
                        <strong>
                          Fase {info.phase.number}: {info.phase.title}
                        </strong>
                        <span className={`dashboard-status-chip ${status.toLowerCase()}`}>{status}</span>
                      </span>
                      <span className="dashboard-progress-row-meta">
                        {info.locked
                          ? `Conclua a Fase ${info.phase.number - 1} para liberar`
                          : `${info.phase.weeks} · ${info.done}/${info.total} missões`}
                      </span>
                      <span
                        className="progress-track small-track accent-track dashboard-progress-track"
                        role="progressbar"
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={info.percent}
                        aria-label={`Progresso da Fase ${info.phase.number}`}
                      >
                        <span />
                      </span>
                    </span>
                    <span className="dashboard-progress-row-value">
                      <strong>{info.percent}%</strong>
                      <small>{info.done}/{info.total}</small>
                    </span>
                    <span className="dashboard-progress-row-arrow" aria-hidden="true">
                      {info.locked ? <Icon name="lock" size={16} /> : "→"}
                    </span>
                </>
              );
              return (
                <li key={info.phase.id}>
                  {info.locked ? (
                    <div className={rowClassName} style={rowStyle} aria-label={rowLabel} aria-disabled="true">
                      {rowContent}
                    </div>
                  ) : (
                    <Link
                      href={guidedPhaseHref(myTrack.id, info.phase.number)}
                      className={rowClassName}
                      style={rowStyle}
                      aria-label={rowLabel}
                    >
                      {rowContent}
                    </Link>
                  )}
                </li>
              );
            })}
          </ol>
        </article>

        <article className="dash-card dashboard-progress-panel" aria-labelledby="habilidades-area-titulo">
          <header className="dashboard-panel-head">
            <div>
              <p className="dashboard-card-label">
                <Icon name="chart" size={15} /> Mapa de estudo
              </p>
              <h2 id="habilidades-area-titulo">Habilidades por área</h2>
              <p className="muted small">
                {startedSkills} de {dashboard.skillProgress.length} áreas iniciadas ·{" "}
                {skillMissionsDone}/{skillMissionsTotal} missões
              </p>
            </div>
            <div className="dashboard-panel-summary" aria-label={`${skillPercent}% das missões de habilidades concluídas`}>
              <strong>{skillPercent}%</strong>
              <span>do mapa</span>
            </div>
          </header>

          <ul className="dashboard-skill-list">
            {dashboard.skillProgress.map((skill, index) => {
              const slug = skillTechnologySlug[skill.skill];
              const track = technologyTrackMetas.find((item) => item.slug === slug);
              const level = skillStudyLevel(skill.percent);
              return (
                <li key={skill.skill}>
                  <Link
                    href={`/trilhas/tecnologia/${slug}`}
                    className="dashboard-skill-row"
                    style={
                      {
                        "--accent": track?.accent ?? "#a78bfa",
                        "--progress-width": `${skill.percent}%`,
                        "--row-delay": `${index * 55}ms`,
                      } as CSSProperties
                    }
                    aria-label={`${skill.skill}, ${level.toLowerCase()}, ${skill.done} de ${skill.total} missões, ${skill.percent}%. Ver trilha`}
                  >
                    <span className="dashboard-skill-icon">
                      <TechIcon slug={slug} size={25} badge />
                    </span>
                    <span className="dashboard-progress-row-main">
                      <span className="dashboard-progress-row-title">
                        <strong>{skill.skill}</strong>
                        <span className="dashboard-status-chip skill">{level}</span>
                      </span>
                      <span className="dashboard-progress-row-meta">
                        {skill.done}/{skill.total} missões da área
                      </span>
                      <span
                        className="progress-track small-track accent-track dashboard-progress-track"
                        role="progressbar"
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={skill.percent}
                        aria-label={`Progresso em ${skill.skill}`}
                      >
                        <span />
                      </span>
                    </span>
                    <span className="dashboard-progress-row-value">
                      <strong>{skill.percent}%</strong>
                      <small>{skill.done}/{skill.total}</small>
                    </span>
                    <span className="dashboard-progress-row-arrow" aria-hidden="true">→</span>
                  </Link>
                </li>
              );
            })}
          </ul>

          <p className="dashboard-panel-note">
            <Icon name="shield" size={16} />
            Calculado das missões concluídas. É um mapa de estudo, não uma nota
            oficial de conhecimento.
          </p>
        </article>
      </section>

    </main>
  );
}
