import type { ReactNode } from "react";
import { Icon, type IconName } from "./Icon";

/**
 * Cabeçalho de seção padronizado: eyebrow em pill, título com palavra em
 * gradiente (quem chama decide onde) e subtítulo opcional.
 */
export function SectionHeader({
  eyebrow,
  icon,
  title,
  titleId,
  subtitle,
  headingLevel = 2,
}: {
  eyebrow: string;
  icon?: IconName;
  title: ReactNode;
  titleId?: string;
  subtitle?: ReactNode;
  /** 1 quando este é o texto principal da página, mantendo o visual. */
  headingLevel?: 1 | 2;
}) {
  const Heading = headingLevel === 1 ? "h1" : "h2";
  return (
    <div className="section-header">
      <p className="eyebrow eyebrow-pill">
        {icon ? <Icon name={icon} size={15} /> : null}
        {eyebrow}
      </p>
      <Heading id={titleId} className="section-header-title">{title}</Heading>
      {subtitle ? <p className="muted section-lead">{subtitle}</p> : null}
    </div>
  );
}
