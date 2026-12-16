interface LogoImageProps {
  width?: number;
  className?: string;
}

/**
 * Logo principal criada pelo Jonatas, na versão em melhor resolução
 * enviada por ele, sem redesenho nem distorção.
 */
export function LogoImage({ width = 146, className = "brand-logo" }: LogoImageProps) {
  const height = Math.round((width * 263) / 1000);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className={className}
      src="/logo-principal-branco.webp"
      width={width}
      height={height}
      alt="Circuito .prog"
    />
  );
}

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="logo">
      <LogoImage width={compact ? 146 : 183} />
    </span>
  );
}
