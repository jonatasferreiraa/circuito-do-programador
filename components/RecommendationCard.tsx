import Link from "next/link";
import type { CSSProperties } from "react";
import type { TrackRecommendation } from "@/lib/onboarding";
import { technologyTrackMetaForSkill } from "@/lib/technology-track-meta";
import { Icon } from "./Icon";
import { TechIcon } from "./TechIcon";
import { Button } from "@/components/ui/button";

interface Props {
  recommendation: TrackRecommendation;
  selectedSkills?: string[];
  nextStep?: string;
  primaryHref?: string;
  primaryLabel?: string;
  headingId: string;
}

/**
 * Container da trilha recomendada.
 *
 * Hierarquia pensada para leitura rápida: selo pequeno, título em tamanho
 * controlado, motivo curto, chips da base/sugestões e um painel lateral com
 * área, primeiro foco e próximo passo. A cor da trilha é acento (misturada
 * com branco no título para não virar neon), nunca o único sinal.
 */
export function RecommendationCard({
  recommendation,
  selectedSkills = [],
  nextStep,
  primaryHref = "/trilhas",
  primaryLabel = "Continuar trilha",
  headingId,
}: Props) {
  const selected = new Set(selectedSkills);
  const baseSkills = recommendation.suggestedTechnologies.filter((skill) =>
    selected.has(skill),
  );
  // Dentro da área de estudo, só tecnologias marcadas no onboarding.
  const suggestedSkills: string[] = [];

  return (
    <article
      className="recommendation-card accent-card"
      style={{ "--accent": recommendation.accent } as CSSProperties}
      aria-labelledby={headingId}
    >
      <div className="recommendation-main">
        <p className="recommendation-eyebrow">
          <Icon name="trail" size={15} />
          Trilha recomendada para você
          <span aria-hidden="true">·</span>
          <span>{recommendation.area}</span>
        </p>
        <h2 id={headingId} className="recommendation-title">
          {recommendation.title}
        </h2>
        <p className="recommendation-focus">{recommendation.focus}</p>
        <p className="recommendation-reason">
          <strong>Por que esta trilha:</strong> {recommendation.explanation}
        </p>

        {baseSkills.length || suggestedSkills.length ? (
          <div className="recommendation-skills" aria-label="Tecnologias da recomendação">
            {baseSkills.map((skill) => (
              <span key={skill} className="recommendation-chip is-base">
                {technologyTrackMetaForSkill(skill) ? <TechIcon slug={technologyTrackMetaForSkill(skill)!.slug} size={16} /> : <Icon name="check" size={14} />} {skill}
                <small>sua base</small>
              </span>
            ))}
            {suggestedSkills.map((skill) => (
              <span key={skill} className="recommendation-chip">
                {technologyTrackMetaForSkill(skill) ? <TechIcon slug={technologyTrackMetaForSkill(skill)!.slug} size={16} /> : null}
                {skill}
              </span>
            ))}
          </div>
        ) : null}

        <div className="recommendation-actions">
          <Button asChild><Link href={primaryHref}>
            {primaryLabel} <span aria-hidden="true">→</span>
          </Link></Button>
          <Button asChild variant="ghost"><Link href="/onboarding">
            Ajustar respostas
          </Link></Button>
        </div>
      </div>

      <aside className="recommendation-side" aria-label="Resumo e próximo passo">
        <div className="recommendation-side-block">
          <span className="recommendation-side-label">
            <Icon name="target" size={15} /> Primeiro foco
          </span>
          <strong>{recommendation.firstFocus}</strong>
        </div>
        <div className="recommendation-side-block">
          <span className="recommendation-side-label">
            <Icon name="play" size={15} /> Próximo passo
          </span>
          <strong>
            {nextStep ?? "Abrir a trilha e fazer a primeira missão liberada."}
          </strong>
          <small>
            A recomendação muda o foco, não pula missões: você avança na ordem.
          </small>
        </div>
        <div className="recommendation-side-block">
          <span className="recommendation-side-label">
            <Icon name="clock" size={15} /> Ritmo sugerido
          </span>
          <strong>
            {recommendation.suggestedDailyGoal}{" "}
            {recommendation.suggestedDailyGoal === 1 ? "missão" : "missões"} por dia
            {" · "}
            {recommendation.suggestedWeeklyGoal} por semana
          </strong>
        </div>
      </aside>
    </article>
  );
}
