"use client";

import { usePathname } from "next/navigation";

/** Terminal próprio da 404, mostrando a rota que a pessoa tentou abrir. */
export function NotFoundTerminal() {
  const pathname = usePathname() || "/";
  let route = pathname;
  try {
    route = decodeURIComponent(pathname);
  } catch {
    route = pathname;
  }

  return (
    <div className="not-found-terminal" aria-label="Resumo do erro no terminal">
      <div className="not-found-terminal-bar" aria-hidden="true">
        <span />
        <span />
      </div>
      <div className="not-found-terminal-body">
        <p className="not-found-terminal-line">
          <span className="not-found-terminal-prompt">$</span> circuito abrir{" "}
          <span className="not-found-terminal-route">{route}</span>
        </p>
        <p className="not-found-terminal-line not-found-terminal-error">
          erro 404: essa rota não existe
        </p>
        <p className="not-found-terminal-line">
          A página pode ter mudado de lugar. Volte para um caminho conhecido.
          <span className="not-found-terminal-cursor" aria-hidden="true" />
        </p>
      </div>
    </div>
  );
}
