"use client";

import { useEffect, useMemo, useState } from "react";
import {
  DAILY_GOAL_OPTIONS,
  WEEKLY_GOAL_OPTIONS,
  goalProgress,
  type UserPreferences,
} from "@/lib/goals";
import type { ProgressRecord } from "@/lib/progress";
import { Icon } from "./Icon";
import { showError, showSuccess } from "@/lib/toast";

interface Props {
  records: ProgressRecord[];
  initialPreferences: UserPreferences;
  configured: boolean;
}

export function GoalsPanel({ records, initialPreferences, configured }: Props) {
  const [preferences, setPreferences] = useState(initialPreferences);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  useEffect(() => { if (error) showError(error); }, [error]);
  useEffect(() => { if (message) showSuccess(message); }, [message]);

  const progress = useMemo(
    () => goalProgress(records, preferences),
    [records, preferences],
  );

  async function save(next: UserPreferences) {
    setPreferences(next);
    setMessage("");
    setError("");
    if (!configured) {
      setError(
        "Metas em configuração: o dono do site precisa rodar a migração de ranking e metas no Supabase para salvar.",
      );
      return;
    }
    setBusy(true);
    try {
      const response = await fetch("/api/preferences", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(next),
      });
      const data = (await response.json().catch(() => null)) as {
        preferences?: UserPreferences;
        error?: string;
      } | null;
      if (!response.ok || !data?.preferences) {
        setError(data?.error ?? "Não foi possível salvar agora. Tente de novo.");
        return;
      }
      setPreferences(data.preferences);
      setMessage("Preferências salvas na sua conta.");
    } catch {
      setError("Falha de conexão. Suas metas não foram alteradas no servidor.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="goals-panel">
      <div className="goal-cards">
        <article className="goal-card">
          <p className="goal-title"><Icon name="target" size={19} /> Meta de hoje</p>
          <strong className="goal-big">
            {progress.doneToday}/{preferences.dailyGoal}{" "}
            {preferences.dailyGoal === 1 ? "missão" : "missões"}
          </strong>
          <div className="progress-track small-track" aria-label={`Meta diária: ${progress.dailyPercent}%`}>
            <span style={{ width: `${progress.dailyPercent}%` }} />
          </div>
          <p className="muted small">
            {progress.dailyMet
              ? "Meta de hoje cumprida. Amanhã tem mais."
              : "Uma missão de cada vez. Comece pela próxima da trilha."}
          </p>
          <div className="goal-options" role="group" aria-label="Escolher meta diária">
            {DAILY_GOAL_OPTIONS.map((option) => (
              <button
                key={option}
                type="button"
                className={preferences.dailyGoal === option ? "chip active" : "chip"}
                disabled={busy}
                onClick={() => save({ ...preferences, dailyGoal: option })}
              >
                {option}/dia
              </button>
            ))}
          </div>
        </article>

        <article className="goal-card">
          <p className="goal-title"><Icon name="calendar" size={19} /> Meta da semana</p>
          <strong className="goal-big">
            {progress.doneThisWeek}/{preferences.weeklyGoal} missões
          </strong>
          <div className="progress-track small-track" aria-label={`Meta semanal: ${progress.weeklyPercent}%`}>
            <span style={{ width: `${progress.weeklyPercent}%` }} />
          </div>
          <p className="muted small">
            {progress.weeklyMet
              ? "Meta da semana cumprida. Ritmo de quem não para."
              : "Constância vence intensidade: pouco toda semana, sem parar."}
          </p>
          <div className="goal-options" role="group" aria-label="Escolher meta semanal">
            {WEEKLY_GOAL_OPTIONS.map((option) => (
              <button
                key={option}
                type="button"
                className={preferences.weeklyGoal === option ? "chip active" : "chip"}
                disabled={busy}
                onClick={() => save({ ...preferences, weeklyGoal: option })}
              >
                {option}/semana
              </button>
            ))}
          </div>
        </article>

        <article className="goal-card streak-card">
          <p className="goal-title"><Icon name="flame" size={19} /> Sequência de estudo</p>
          <strong className="goal-big">
            {progress.streak} {progress.streak === 1 ? "dia" : "dias"}
          </strong>
          <p className="muted small">
            {progress.streak > 0
              ? "Não quebre a sequência: uma missão hoje mantém a chama acesa."
              : "Conclua uma missão hoje para acender sua sequência."}
          </p>
        </article>
      </div>

      {!configured ? (
        <p className="muted small" role="status">
          Metas estão em configuração neste site (migração pendente
          no Supabase). Você pode ver como funciona, mas ainda não salva.
        </p>
      ) : null}
    </div>
  );
}
