"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  challengePreviewDocument,
  evaluateCodeChallenge,
  type CodeChallenge as CodeChallengeData,
  type CodeChallengeResult,
} from "@/lib/code-challenges";
import { Icon } from "./Icon";
import { Button } from "@/components/ui/button";
import {
  challengeCreditMessage,
  DAILY_CHALLENGE_ATTEMPT_LIMIT,
  type ChallengeSubmission,
  type ChallengeSubmitResult,
} from "@/lib/challenge-xp";
import { showError, showSuccess } from "@/lib/toast";

interface StoredAttempt {
  html: string;
  css: string;
  bestScore: number;
  attempts: number;
  lastResult: CodeChallengeResult | null;
}

function formatCountdown(milliseconds: number): string {
  const totalSeconds = Math.max(0, Math.floor(milliseconds / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return [hours, minutes, seconds]
    .map((value) => String(value).padStart(2, "0"))
    .join(":");
}

export function CodeChallenge({
  challenge,
  number,
  dateKey,
  endsAt,
  userId,
  ranking,
  initialSubmission = null,
  xpConfigured = false,
}: {
  challenge: CodeChallengeData;
  number: number;
  dateKey: string;
  endsAt: string;
  userId: string;
  ranking: ReactNode;
  /** Envio de hoje já salvo no banco, quando a migração 13 já rodou. */
  initialSubmission?: ChallengeSubmission | null;
  xpConfigured?: boolean;
}) {
  const storageKey = `circuito:desafio:${userId}:${dateKey}:${challenge.id}`;
  const [html, setHtml] = useState(challenge.starterHtml);
  const [css, setCss] = useState(challenge.starterCss);
  const [loaded, setLoaded] = useState(false);
  const [bestScore, setBestScore] = useState(initialSubmission?.best_score ?? 0);
  const [attempts, setAttempts] = useState(initialSubmission?.attempts ?? 0);
  const [creditedXp, setCreditedXp] = useState(
    initialSubmission?.xp_credited ?? 0,
  );
  const [creditMessage, setCreditMessage] = useState<string | null>(null);
  const [pendingMigration, setPendingMigration] = useState(!xpConfigured);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<CodeChallengeResult | null>(null);
  const [remaining, setRemaining] = useState(() =>
    Math.max(0, new Date(endsAt).getTime() - Date.now()),
  );
  const [previewScale, setPreviewScale] = useState(0.78);
  const [activeTab, setActiveTab] = useState<"alvo" | "codigo" | "resultado">("alvo");
  const [copiedColor, setCopiedColor] = useState<string | null>(null);
  const previewsRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      try {
        const raw = window.localStorage.getItem(storageKey);
        if (raw) {
          const stored = JSON.parse(raw) as Partial<StoredAttempt>;
          if (typeof stored.html === "string") setHtml(stored.html);
          if (typeof stored.css === "string") setCss(stored.css);
          if (typeof stored.bestScore === "number") {
            setBestScore((current) => Math.max(current, stored.bestScore as number));
          }
          if (typeof stored.attempts === "number") {
            setAttempts((current) => Math.max(current, stored.attempts as number));
          }
          if (stored.lastResult) setResult(stored.lastResult);
        }
      } catch {
        // Rascunho local é opcional; o desafio continua utilizável sem ele.
      } finally {
        setLoaded(true);
      }
    });
    return () => window.cancelAnimationFrame(frame);
  }, [storageKey]);

  useEffect(() => {
    if (!loaded) return;
    try {
      const stored: StoredAttempt = {
        html,
        css,
        bestScore,
        attempts,
        lastResult: result,
      };
      window.localStorage.setItem(storageKey, JSON.stringify(stored));
    } catch {
      // Sem espaço ou sem permissão no aparelho, apenas não salva o rascunho.
    }
  }, [attempts, bestScore, css, html, loaded, result, storageKey]);

  useEffect(() => {
    const update = () =>
      setRemaining(Math.max(0, new Date(endsAt).getTime() - Date.now()));
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [endsAt]);

  useEffect(() => {
    const frame = previewsRef.current?.querySelector(".code-preview-frame");
    if (!frame) return;
    const update = () => {
      const width = frame.clientWidth;
      if (width > 0) setPreviewScale(Math.min(1, width / challenge.canvas.width));
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(frame);
    return () => observer.disconnect();
  }, [challenge.canvas.width]);

  const previewDocument = useMemo(
    () => challengePreviewDocument(html, css),
    [css, html],
  );
  const targetDocument = useMemo(
    () => challengePreviewDocument(challenge.targetHtml, challenge.targetCss),
    [challenge],
  );
  const potentialFromBest = Math.round((challenge.potentialXp * bestScore) / 100);
  const attemptsRemaining = Math.max(
    0,
    DAILY_CHALLENGE_ATTEMPT_LIMIT - attempts,
  );
  const attemptLimitReached = !pendingMigration && attemptsRemaining === 0;

  async function submit() {
    if (submitting) return;
    const nextResult = evaluateCodeChallenge(challenge, html, css);
    setActiveTab("resultado");
    setResult(nextResult);
    setBestScore((current) => Math.max(current, nextResult.score));
    setSubmitting(true);
    try {
      const response = await fetch("/api/challenge/submit", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          challengeId: challenge.id,
          score: nextResult.score,
        }),
      });
      const data = (await response.json().catch(() => null)) as {
        submission?: ChallengeSubmitResult;
        error?: string;
        pendingMigration?: boolean;
      } | null;

      if (data?.submission) {
        const submission = data.submission;
        setPendingMigration(false);
        setAttempts(submission.attempts);
        setBestScore((current) => Math.max(current, submission.bestScore));
        setCreditedXp(submission.xpCredited);
        const message = challengeCreditMessage(submission);
        setCreditMessage(message);
        if (submission.accepted && submission.xpAdded > 0) {
          showSuccess(message);
        } else if (!submission.accepted) {
          showError(message);
        }
      } else if (data?.pendingMigration) {
        // Migração 13 ainda não rodou: nota e rascunho ficam no aparelho,
        // sem fingir que o XP entrou.
        setPendingMigration(true);
        setAttempts((current) => current + 1);
        const message =
          data.error ??
          "O XP do desafio ainda não entrou. Sua nota continua salva neste aparelho.";
        setCreditMessage(message);
        showError(message);
      } else {
        const message =
          data?.error ?? "Não foi possível creditar o XP agora. Tente de novo.";
        setCreditMessage(message);
        showError(message);
      }
    } catch {
      const message =
        "Falha de conexão ao enviar. Sua nota e seu rascunho continuam salvos neste aparelho.";
      setCreditMessage(message);
      showError(message);
    } finally {
      setSubmitting(false);
      window.requestAnimationFrame(() => {
        document
          .getElementById("resultado-desafio")
          ?.scrollIntoView({ behavior: "smooth", block: "center" });
      });
    }
  }

  async function copyColor(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedColor(value);
      window.setTimeout(() => setCopiedColor(null), 1600);
    } catch {
      setCopiedColor(null);
    }
  }

  function resetDraft() {
    setHtml(challenge.starterHtml);
    setCss(challenge.starterCss);
    setResult(null);
  }

  function handleTab(
    event: React.KeyboardEvent<HTMLTextAreaElement>,
    value: string,
    setValue: (next: string) => void,
  ) {
    if (event.key !== "Tab") return;
    event.preventDefault();
    const target = event.currentTarget;
    const start = target.selectionStart;
    const end = target.selectionEnd;
    const next = `${value.slice(0, start)}  ${value.slice(end)}`;
    setValue(next);
    window.requestAnimationFrame(() => {
      target.selectionStart = start + 2;
      target.selectionEnd = start + 2;
    });
  }

  return (
    <div className="code-challenge" data-mobile-tab={activeTab}>
      <section className="code-challenge-top" aria-labelledby="desafio-titulo">
        <div>
          <p className="challenge-kicker">
            Desafio diário de HTML e CSS · {dateKey.split("-").reverse().join("/")}
          </p>
          <h1 id="desafio-titulo">
            Desafio #{number} · {challenge.name}
          </h1>
          <div className="code-challenge-badges">
            <span>{dateKey.split("-").reverse().slice(0, 2).join("/")}</span>
            <span>{challenge.level}</span>
            <span>Até +{challenge.potentialXp} XP</span>
            <span>
              {pendingMigration
                ? "XP aguardando a migração 13"
                : "XP no saldo e no ranking"}
            </span>
            <span>Conta para a ofensiva</span>
          </div>
        </div>
        <div className="code-challenge-countdown">
          <span>{remaining > 0 ? "Termina em" : "Novo desafio disponível"}</span>
          <strong aria-label={`Tempo restante ${formatCountdown(remaining)}`}>
            {formatCountdown(remaining)}
          </strong>
          {remaining > 0 ? (
            <Button
              type="button"
              onClick={submit}
              disabled={submitting || attemptLimitReached}
            >
              <Icon name="play" size={16} />{" "}
              {submitting ? "Enviando..." : "Enviar"}
            </Button>
          ) : (
            <Button type="button" onClick={() => window.location.reload()}>
              Ver novo desafio
            </Button>
          )}
          <small>
            {pendingMigration
              ? "XP entra depois da migração 13"
              : attemptsRemaining === 1
                ? "Resta 1 envio hoje"
                : `Restam ${attemptsRemaining} envios hoje`}
          </small>
        </div>
      </section>

      <div className="code-challenge-tabs" role="tablist" aria-label="Partes do desafio">
        {([
          ["alvo", "Alvo", "target"],
          ["codigo", "Código", "code"],
          ["resultado", "Resultado", "trophy"],
        ] as const).map(([tab, label, icon]) => (
          <button
            key={tab}
            type="button"
            role="tab"
            id={`desafio-aba-${tab}`}
            aria-selected={activeTab === tab}
            aria-controls={`desafio-painel-${tab}`}
            className={activeTab === tab ? "active" : undefined}
            onClick={() => setActiveTab(tab)}
          >
            <Icon name={icon} size={16} /> {label}
          </button>
        ))}
      </div>

      <section className="code-challenge-reward" aria-label="Recompensa do desafio">
        <span className="code-challenge-xp" aria-hidden="true">
          +{challenge.potentialXp}
          <small>XP</small>
        </span>
        <h2>Até +{challenge.potentialXp} XP no seu saldo</h2>
        <p>{challenge.summary}</p>
        <p className="code-challenge-honest-note">
          {pendingMigration
            ? "A nota é calculada no seu navegador e fica salva neste aparelho. O XP ainda não entrou no saldo nem no ranking: falta rodar a migração 13 no banco."
            : "Ao enviar, o XP entra de verdade no seu saldo, no nível e no ranking. Se enviar de novo, só entra a diferença quando a nota melhora. O envio de hoje também conta para a sua ofensiva."}
          {bestScore
            ? pendingMigration
              ? ` Sua melhor nota de hoje é ${bestScore}, equivalente a ${potentialFromBest} XP potenciais.`
              : ` Sua melhor nota de hoje é ${bestScore}, com ${creditedXp} XP já creditados.`
            : ""}
        </p>
        {creditMessage ? (
          <p className="code-challenge-credit" role="status">
            {creditMessage}
          </p>
        ) : null}
      </section>

      <section id="desafio-painel-codigo" className="code-editors" aria-label="Editores do desafio">
        <div className="code-editor-card">
          <div className="code-editor-head">
            <label htmlFor="desafio-html">
              <span className="code-editor-dot html" aria-hidden="true" /> HTML
            </label>
            <span>{new Blob([html]).size} bytes</span>
          </div>
          <textarea
            id="desafio-html"
            value={html}
            onChange={(event) => setHtml(event.target.value)}
            onKeyDown={(event) => handleTab(event, html, setHtml)}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            aria-describedby="desafio-editor-ajuda"
          />
        </div>
        <div className="code-editor-card">
          <div className="code-editor-head">
            <label htmlFor="desafio-css">
              <span className="code-editor-dot css" aria-hidden="true" /> CSS
            </label>
            <span>{new Blob([css]).size} bytes</span>
          </div>
          <textarea
            id="desafio-css"
            value={css}
            onChange={(event) => setCss(event.target.value)}
            onKeyDown={(event) => handleTab(event, css, setCss)}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            aria-describedby="desafio-editor-ajuda"
          />
        </div>
      </section>
      <p id="desafio-editor-ajuda" className="code-editor-help">
        A prévia atualiza enquanto você escreve. O rascunho fica salvo neste
        aparelho, separado para a sua conta.
      </p>

      <section ref={previewsRef} className="code-previews" aria-label="Prévia e alvo do desafio">
        <article id="desafio-painel-resultado" className="code-preview-card code-preview-user">
          <div className="code-preview-head">
            <h2>Como está ficando</h2>
            <span>
              {challenge.canvas.width} × {challenge.canvas.height}px
            </span>
          </div>
          <div className="code-preview-frame">
            <iframe
              title="Prévia isolada do seu código"
              sandbox=""
              style={{ transform: `scale(${previewScale})` }}
              srcDoc={previewDocument}
            />
          </div>
        </article>
        <article id="desafio-painel-alvo" className="code-preview-card code-preview-target">
          <div className="code-preview-head">
            <h2>Alvo para recriar</h2>
            <span>
              {challenge.canvas.width} × {challenge.canvas.height}px
            </span>
          </div>
          <div className="code-preview-frame">
            <iframe
              title="Alvo visual do desafio de hoje"
              sandbox=""
              style={{ transform: `scale(${previewScale})` }}
              srcDoc={targetDocument}
            />
          </div>
        </article>
      </section>

      <section
        id="resultado-desafio"
        className={`code-challenge-result${result ? " visible" : ""}`}
        aria-live="polite"
      >
        {result ? (
          <>
            <div className="code-result-score">
              <strong>{result.score}</strong>
              <span>nota de 0 a 100</span>
            </div>
            <div className="code-result-copy">
              <h2>
                {result.score === 100
                  ? "Você acertou todos os pontos conferidos"
                  : result.score >= 70
                    ? "Quase lá. Confira o que faltou"
                    : "Bom começo. Ajuste e envie de novo"}
              </h2>
              <p>
                Esta conferência olha elementos, textos e estilos principais.
                Ela não compara cada pixel com o alvo.
              </p>
              {result.passed.length ? (
                <div>
                  <h3>O que já está certo</h3>
                  <ul>
                    {result.passed.map((item) => (
                      <li key={item}>
                        <Icon name="check" size={15} /> {item}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
              {result.missing.length ? (
                <div>
                  <h3>O que faltou</h3>
                  <ul>
                    {result.missing.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
              <div className="challenge-actions">
                <Button
                  type="button"
                  onClick={submit}
                  disabled={submitting || attemptLimitReached}
                >
                  {submitting ? "Enviando..." : "Enviar novamente"}
                </Button>
                <Button type="button" variant="ghost" onClick={resetDraft}>
                  Restaurar código inicial
                </Button>
              </div>
            </div>
          </>
        ) : (
          <>
            <div className="code-result-score">
              <strong>{bestScore || "—"}</strong>
              <span>{bestScore ? "melhor nota de hoje" : "sem envio ainda"}</span>
            </div>
            <div className="code-result-copy">
              <h2>Quando terminar, toque em Enviar</h2>
              <p>
                Você recebe uma nota e a lista do que acertou e do que faltou.
                Pode ajustar e enviar de novo: são até{" "}
                {DAILY_CHALLENGE_ATTEMPT_LIMIT} envios por dia e só entra a
                diferença de XP quando a nota melhora.
              </p>
              <div className="challenge-actions">
                <Button
                  type="button"
                  onClick={submit}
                  disabled={submitting || attemptLimitReached}
                >
                  <Icon name="play" size={16} />{" "}
                  {submitting ? "Enviando..." : "Enviar para conferir"}
                </Button>
                <Button type="button" variant="ghost" onClick={resetDraft}>
                  Restaurar código inicial
                </Button>
              </div>
            </div>
          </>
        )}
      </section>

      <div className="code-challenge-info-grid">
        <article className="code-specs-card" aria-labelledby="desafio-especificacoes">
          <h2 id="desafio-especificacoes">
            <Icon name="code" size={18} /> Especificações
          </h2>
          <p>{challenge.summary}</p>
          <div className="code-specs-columns">
            <div>
              <h3>Canvas</h3>
              <p>
                {challenge.canvas.width} × {challenge.canvas.height}px. O alvo
                usa exatamente esse tamanho, com fundo <code>{challenge.canvas.background}</code>.
              </p>
            </div>
            <div>
              <h3>Fonte</h3>
              <p>{challenge.font}</p>
            </div>
          </div>
          <h3>Paleta</h3>
          <ul className="code-palette" aria-label="Cores do alvo">
            {challenge.palette.map((color) => (
              <li key={`${color.name}-${color.value}`}>
                <button
                  type="button"
                  className="code-palette-copy"
                  onClick={() => copyColor(color.value)}
                  aria-label={`Copiar cor ${color.name}, ${color.value}`}
                >
                  <span
                    className="code-palette-swatch"
                    style={{ background: color.value }}
                    aria-hidden="true"
                  />
                  <span>
                    {color.name} <code>{color.value}</code>
                  </span>
                  <small>{copiedColor === color.value ? "Copiado" : "Copiar"}</small>
                </button>
              </li>
            ))}
          </ul>
          <h3>Medidas</h3>
          <ul className="code-measures">
            {challenge.measures.map((measure) => (
              <li key={measure}>{measure}</li>
            ))}
          </ul>
          <h3>Dicas</h3>
          <ul className="code-measures code-tips">
            <li>Monte primeiro a estrutura no HTML e só depois ajuste o CSS.</li>
            <li>Use as cores da paleta exatamente como estão escritas.</li>
            <li>Confira a prévia na aba Resultado antes de enviar.</li>
          </ul>
        </article>
        {ranking}
      </div>

      <div className="code-challenge-mobile-submit">
        <span>
          <small>{remaining > 0 ? "Termina em" : "Novo desafio"}</small>
          <strong>{formatCountdown(remaining)}</strong>
        </span>
        {remaining > 0 ? (
          <Button
            type="button"
            onClick={submit}
            disabled={submitting || attemptLimitReached}
          >
            <Icon name="play" size={16} />{" "}
            {submitting ? "Enviando..." : "Enviar"}
          </Button>
        ) : (
          <Button type="button" onClick={() => window.location.reload()}>
            Ver novo desafio
          </Button>
        )}
      </div>
    </div>
  );
}
