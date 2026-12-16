import type { GuidedPathStep } from "@/lib/guided-track-meta";
import { Icon, type IconName } from "./Icon";
import { TechIcon } from "./TechIcon";

/**
 * Tecnologias e etapas da trilha guiada em chips: pílula escura com
 * contorno sutil, símbolo colorido da tecnologia à esquerda e nome ao
 * lado, quebrando em linhas com respiro quando não cabe. Etapa sem
 * marca usa ícone genérico honesto. Java usa a xícara dos chips.
 */
export function GuidedPathChips({
  steps,
  label,
}: {
  steps: GuidedPathStep[];
  label: string;
}) {
  return (
    <ul className="guided-path-chips" aria-label={label}>
      {steps.map((step) => (
        <li key={step.label} className="guided-path-chip">
          {step.slug ? (
            <TechIcon slug={step.slug} size={18} />
          ) : (
            <span className="guided-path-chip-generic" aria-hidden="true">
              <Icon name={(step.icon as IconName) ?? "trail"} size={17} />
            </span>
          )}
          <span>{step.label}</span>
        </li>
      ))}
    </ul>
  );
}
