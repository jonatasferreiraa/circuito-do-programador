import type { CSSProperties } from "react";
import { techIconOnDark, techIconSurface } from "@/lib/track-card";
import { techIcon } from "@/lib/tech-icons";
import { Icon, type IconName } from "./Icon";

/**
 * Símbolo da tecnologia: brand mark oficial (Simple Icons, CC0) quando
 * existe; ícone genérico coerente quando não existe. Sempre acompanhado
 * do nome em texto no contexto — aqui é decorativo.
 *
 * O tamanho pedido vira token CSS. Contextos como card, detalhe e chip
 * podem ajustar `--tech-icon-context-size` e `--tech-icon-padding` sem
 * deformar o SVG nem duplicar medidas no componente.
 */
export function TechIcon({
  slug,
  size = 26,
  badge = false,
}: {
  slug: string;
  size?: number;
  badge?: boolean;
}) {
  const icon = techIcon(slug);
  const requestedSize = {
    "--tech-icon-requested-size": `${size}px`,
  } as CSSProperties;
  // Chips de seleção do Java usam a xícara enviada pelo Jonatas, a
  // mesma dos cards, em vez do símbolo genérico escuro.
  const glyph = slug === "java" && !badge ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/icons/java.png"
      alt=""
      width={96}
      height={96}
      className="tech-icon-java-img"
      style={requestedSize}
      aria-hidden="true"
    />
  ) : icon.path ? (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={badge ? icon.hex : techIconOnDark(icon.hex)}
      aria-hidden="true"
      focusable="false"
      className="tech-icon-glyph"
      style={requestedSize}
    >
      <path d={icon.path} />
    </svg>
  ) : (
    <span
      className="tech-icon-generic"
      style={{ ...requestedSize, color: badge ? icon.hex : techIconOnDark(icon.hex) }}
      aria-hidden="true"
    >
      <Icon name={(icon.generic as IconName) ?? "code"} size={size} />
    </span>
  );
  if (!badge) return glyph;
  const surface = techIconSurface(icon.hex);
  return (
    <span
      className={`tech-icon-badge tech-icon-badge-${surface.tone}`}
      style={
        {
          ...requestedSize,
          "--brand": icon.hex,
          "--brand-surface": surface.surface,
        } as CSSProperties
      }
      aria-hidden="true"
    >
      {glyph}
    </span>
  );
}
