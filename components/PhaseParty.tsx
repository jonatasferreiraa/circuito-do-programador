"use client";

import Link from "next/link";
import type { CSSProperties } from "react";
import type { PhaseCelebration } from "@/lib/guided-track";
import type { GuidedPhase } from "@/lib/guided-tracks";
import { guidedPhaseHref } from "@/lib/guided-track-meta";
import type { GuidedTrackId } from "@/lib/guided-track-meta";
import { Icon } from "./Icon";
import { Button } from "@/components/ui/button";

/* Confetes determinísticos, animados só com CSS e desligados com
   prefers-reduced-motion (a mensagem continua). */
const CONFETTI_COLORS = ["#22d3ee", "#a78bfa", "#f472b6", "#fbbf24", "#34d399", "#fb7185"];
const CONFETTI_PIECES = Array.from({ length: 56 }, (_, index) => ({
  left: `${(index * 37) % 100}%`,
  delay: `${(index % 14) * 90}ms`,
  duration: `${2400 + (index % 9) * 260}ms`,
  color: CONFETTI_COLORS[index % CONFETTI_COLORS.length],
  drift: `${((index * 53) % 160) - 80}px`,
  spin: `${360 + (index % 5) * 180}deg`,
  round: index % 3 === 0,
}));

export function PhaseParty({
  party,
  trackId,
  onClose,
}: {
  party: PhaseCelebration<GuidedPhase> & { levelNote: string };
  trackId: GuidedTrackId;
  onClose: () => void;
}) {
  return (
    <div className="phase-party" role="presentation">
      <div className="phase-party-confetti" aria-hidden="true">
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
      <article className="phase-party-card" role="status" aria-live="polite">
        <span className="phase-party-badge" aria-hidden="true">
          <Icon name="trophy" size={30} />
        </span>
        <h3>
          {party.trailComplete
            ? "Trilha concluída!"
            : `Fase ${party.completedPhase.number} concluída!`}
        </h3>
        <p>
          {party.completedPhase.title} ficou para trás
          {party.xpGained ? (
            <>
              {" "}e você ganhou <strong>+{party.xpGained} XP</strong>
            </>
          ) : null}
          .
          {party.nextPhase ? (
            <>
              {" "}A{" "}
              <strong>
                Fase {party.nextPhase.number}: {party.nextPhase.title}
              </strong>{" "}
              foi liberada.
            </>
          ) : (
            <> Você concluiu todas as fases e projetos desta trilha guiada.</>
          )}
        </p>
        {party.levelNote ? <p className="phase-party-level">{party.levelNote}</p> : null}
        <div className="phase-party-actions">
          {party.nextPhase ? (
            <Button asChild><Link href={guidedPhaseHref(trackId, party.nextPhase.number)} onClick={onClose}>
              Ir para a Fase {party.nextPhase.number} →
            </Link></Button>
          ) : (
            <Button asChild><Link href="/dashboard" onClick={onClose}>
              Ver meu painel
            </Link></Button>
          )}
          <Button variant="ghost" type="button" onClick={onClose}>
            Continuar aqui
          </Button>
        </div>
      </article>
    </div>
  );
}
