"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { showError } from "@/lib/toast";
import { Icon } from "./Icon";

export function LogoutButton({
  className = "btn btn-ghost",
  label = "Sair",
  subtitle,
}: {
  className?: string;
  label?: string;
  subtitle?: string;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const cancelRef = useRef<HTMLButtonElement | null>(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    cancelRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  function close() {
    if (busy) return;
    setOpen(false);
    window.requestAnimationFrame(() => triggerRef.current?.focus());
  }

  async function logout() {
    if (busy) return;
    setBusy(true);
    try {
      const response = await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "same-origin",
      });
      if (!response.ok) {
        throw new Error("logout failed");
      }
      // Navegação completa: limpa estado visual/cache da interface para
      // nenhum progresso pessoal continuar na tela após sair.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign("/");
    } catch {
      setBusy(false);
      showError("Não foi possível sair agora. Confira sua conexão e tente de novo.");
    }
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      close();
      return;
    }
    if (event.key !== "Tab" || !dialogRef.current) return;
    const focusable = Array.from(
      dialogRef.current.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      ),
    );
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className={className}
        onClick={() => setOpen(true)}
        disabled={busy}
        role={className.includes("profile-menu-item") ? "menuitem" : undefined}
        aria-haspopup="dialog"
      >
        {className.includes("profile-menu-item") ||
        className.includes("account-menu-item") ? (
          <span className="account-menu-icon">
            <Icon name="logout" size={17} />
          </span>
        ) : null}
        <span className="account-menu-text">
          <strong>{label}</strong>
          {subtitle ? <small>{subtitle}</small> : null}
        </span>
      </button>

      {open
        ? createPortal(
            <div
              className="account-modal-overlay logout-confirm-overlay"
              onPointerDown={(event) => event.stopPropagation()}
              onMouseDown={(event) => {
                event.stopPropagation();
                if (event.target === event.currentTarget) close();
              }}
            >
              <div
                ref={dialogRef}
                className="account-modal logout-confirm-modal"
                role="dialog"
                aria-modal="true"
                aria-labelledby={titleId}
                aria-describedby={descriptionId}
                onKeyDown={handleKeyDown}
              >
                <div className="account-modal-form logout-confirm-content">
                  <button
                    type="button"
                    className="account-modal-close logout-confirm-close"
                    onClick={close}
                    disabled={busy}
                    aria-label="Cancelar saída"
                  >
                    <Icon name="x" size={16} />
                  </button>
                  <div className="logout-confirm-icon" aria-hidden="true">
                    <Icon name="logout" size={28} />
                  </div>
                  <h2 id={titleId} className="logout-confirm-title">
                    Sair da plataforma?
                  </h2>
                  <p id={descriptionId} className="logout-confirm-text">
                    Você pode entrar de novo a qualquer momento. Seu progresso
                    continua salvo para quando voltar.
                  </p>
                  <footer className="account-modal-foot logout-confirm-actions">
                    <button
                      ref={cancelRef}
                      type="button"
                      className="account-modal-cancel logout-confirm-cancel"
                      onClick={close}
                      disabled={busy}
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      className="account-modal-save logout-confirm-submit"
                      onClick={logout}
                      disabled={busy}
                    >
                      {busy ? (
                        "Saindo…"
                      ) : (
                        <>
                          <Icon name="logout" size={18} />
                          Sair
                        </>
                      )}
                    </button>
                  </footer>
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
