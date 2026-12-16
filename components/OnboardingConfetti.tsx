import type { CSSProperties } from "react";

/* Chuva de confete leve ao chegar na tela final do onboarding (conta configurada), uma vez por abertura.
   Mesmo padrão da festa de fase: peças determinísticas animadas só com
   CSS, sem bloquear cliques e desligadas com prefers-reduced-motion. */
const CONFETTI_COLORS = ["#22d3ee", "#a78bfa", "#f472b6", "#fbbf24", "#34d399", "#fb7185"];
const CONFETTI_PIECES = Array.from({ length: 48 }, (_, index) => ({
  left: `${(index * 41) % 100}%`,
  delay: `${(index % 12) * 110}ms`,
  duration: `${2600 + (index % 8) * 280}ms`,
  color: CONFETTI_COLORS[index % CONFETTI_COLORS.length],
  drift: `${((index * 47) % 140) - 70}px`,
  spin: `${360 + (index % 5) * 180}deg`,
  round: index % 3 === 0,
}));

export function OnboardingConfetti() {
  return (
    <div className="onboarding-confetti" aria-hidden="true">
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
  );
}
