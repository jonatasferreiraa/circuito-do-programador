import type { CSSProperties } from "react";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { Button } from "@/components/ui/button";
import type { dailyChallengeDetails } from "@/lib/daily-challenge";

const CONFETTI_COLORS = ["#22d3ee", "#a78bfa", "#f472b6", "#fbbf24", "#34d399"];
const CONFETTI_PIECES = Array.from({ length: 28 }, (_, index) => ({
  left: `${(index * 37) % 100}%`,
  delay: `${(index % 10) * 90}ms`,
  duration: `${2200 + (index % 7) * 240}ms`,
  color: CONFETTI_COLORS[index % CONFETTI_COLORS.length],
  drift: `${((index * 43) % 120) - 60}px`,
  spin: `${360 + (index % 5) * 180}deg`,
  round: index % 3 === 0,
}));

export function MyMissions({
  daily,
}: {
  daily: ReturnType<typeof dailyChallengeDetails>;
}) {
  const mission = daily.nextMission;
  const rhythmText = daily.studyMinutesPerDay
    ? `Seu ritmo no onboarding é de ${daily.studyMinutesPerDay} minutos por dia.`
    : "Sua meta atual vem do seu plano de estudos.";

  return (
    <>
      <header className="challenge-study-head">
        <p className="eyebrow eyebrow-pill">
          <Icon name="calendarCheck" size={15} /> Sua missão da trilha
        </p>
        <h1>Minhas missões</h1>
        <p>
          {daily.dateLabel}. {rhythmText} A meta de hoje é concluir{" "}
          {daily.dailyGoal} {daily.dailyGoal === 1 ? "missão" : "missões"},
          somando {daily.xpGoal} XP nas missões reais do seu caminho.
        </p>
      </header>

      <div className="challenge-layout">
        <article
          className={`challenge-main-card${daily.done ? " done" : ""}`}
          aria-labelledby="missoes-missao-titulo"
        >
          {daily.done ? (
            <div className="challenge-confetti" aria-hidden="true">
              {CONFETTI_PIECES.map((piece, index) => (
                <span
                  key={index}
                  className={piece.round ? "round" : undefined}
                  style={
                    {
                      left: piece.left,
                      background: piece.color,
                      animationDelay: piece.delay,
                      animationDuration: piece.duration,
                      "--confetti-drift": piece.drift,
                      "--confetti-spin": piece.spin,
                    } as CSSProperties
                  }
                />
              ))}
            </div>
          ) : null}

          <div className="challenge-card-top">
            <span className={`challenge-status${daily.done ? " done" : ""}`}>
              <Icon name={daily.done ? "check" : "target"} size={15} />
              {daily.trackComplete
                ? "Trilha completa"
                : daily.done
                  ? "Meta de missões cumprida hoje"
                  : "Missão em aberto"}
            </span>
            {mission ? (
              <span className="challenge-reward">+{mission.xp} XP</span>
            ) : null}
          </div>

          {mission ? (
            <>
              <p className="challenge-track-line">
                {daily.track.title} · Fase {daily.phase.number}: {daily.phase.title}
              </p>
              <h3 id="missoes-missao-titulo">{mission.title}</h3>
              <p className="challenge-mission-detail">{mission.detail}</p>
            </>
          ) : (
            <>
              <p className="challenge-track-line">{daily.track.title}</p>
              <h3 id="missoes-missao-titulo">Você concluiu a trilha guiada</h3>
              <p className="challenge-mission-detail">
                Todas as missões desta guiada foram concluídas. Escolha uma
                tecnologia no catálogo para continuar evoluindo.
              </p>
            </>
          )}

          <div className="challenge-progress-block">
            <div className="challenge-progress-label">
              <span>Missões de hoje</span>
              <strong>
                {daily.doneToday}/{daily.dailyGoal}
              </strong>
            </div>
            <div
              className="progress-track"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={daily.dailyPercent}
              aria-label={`Meta diária: ${daily.doneToday} de ${daily.dailyGoal} missões`}
            >
              <span style={{ width: `${daily.dailyPercent}%` }} />
            </div>
            <p>
              {daily.done
                ? "Meta batida. Se quiser, continue pela próxima missão sem pressa."
                : daily.remainingToday === 1
                  ? "Falta 1 missão para bater a meta de hoje."
                  : `Faltam ${daily.remainingToday} missões para bater a meta de hoje.`}
            </p>
          </div>

          <div className="challenge-actions">
            {mission ? (
              <Button asChild size="lg">
                <Link href={daily.missionHref}>
                  <Icon name="play" size={17} />
                  {daily.done ? "Continuar na fase" : "Abrir a fase e fazer a missão"}
                </Link>
              </Button>
            ) : (
              <Button asChild size="lg">
                <Link href="/trilhas">
                  <Icon name="trail" size={17} /> Explorar o catálogo
                </Link>
              </Button>
            )}
            <Button asChild variant="ghost" size="lg">
              <Link href="/dashboard">Ver meu painel</Link>
            </Button>
          </div>
        </article>

        <div className="challenge-side">
          <article className="challenge-stat-card">
            <p className="challenge-stat-label">
              <Icon name="flame" size={17} /> Ofensiva atual
            </p>
            <strong>
              {daily.streak} {daily.streak === 1 ? "dia" : "dias"}
            </strong>
            <p>
              {daily.streak > 0
                ? "seguidos com missão concluída."
                : "Conclua a missão de hoje para começar."}
            </p>
          </article>

          <article className="challenge-stat-card">
            <p className="challenge-stat-label">
              <Icon name="target" size={17} /> Meta de XP de hoje
            </p>
            <strong>
              {daily.xpToday}/{daily.xpGoal} XP
            </strong>
            <div
              className="progress-track small-track"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={daily.xpPercent}
              aria-label={`Meta de XP de hoje: ${daily.xpToday} de ${daily.xpGoal} XP`}
            >
              <span style={{ width: `${daily.xpPercent}%` }} />
            </div>
            <p>XP real das missões, sem bônus inventado.</p>
          </article>
        </div>
      </div>

      <article className="challenge-week-card" aria-labelledby="missoes-semana-titulo">
        <div>
          <h2 id="missoes-semana-titulo">Sua semana</h2>
          <p>Dias marcados pelo histórico real de missões concluídas.</p>
        </div>
        <ol className="challenge-week-days" aria-label="Dias de estudo nesta semana">
          {daily.week.map((day) => (
            <li
              key={day.label}
              className={`${day.active ? "done" : ""}${day.isToday ? " today" : ""}${day.isFuture ? " future" : ""}`}
              aria-label={`${day.label}, dia ${day.dayNumber}: ${
                day.active
                  ? "missão concluída"
                  : day.isFuture
                    ? "dia futuro"
                    : "sem missão concluída"
              }${day.isToday ? ", hoje" : ""}`}
            >
              <span>{day.label}</span>
              <i aria-hidden="true">{day.active ? <Icon name="check" size={17} /> : day.dayNumber}</i>
            </li>
          ))}
        </ol>
      </article>
    </>
  );
}
