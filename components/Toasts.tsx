"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  TOAST_DURATION_MS,
  TOAST_EVENT,
  type ToastDetail,
  type ToastKind,
} from "@/lib/toast";
import { Icon } from "./Icon";

interface ToastItem {
  id: number;
  kind: ToastKind;
  text: string;
}

const MAX_TOASTS = 4;

/**
 * Notificações no canto inferior direito: caixa vermelha para erro e verde
 * para confirmação, texto branco forte para o contraste prevalecer.
 * Cada aviso fica 5 segundos em tela, com uma barrinha embaixo esvaziando
 * em sincronia com o fechamento. Passar o mouse ou focar pausa a contagem
 * e a barrinha, para dar tempo de ler. Tem botão de fechar e empilha
 * quando há mais de uma.
 */
export function Toasts() {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextId = useRef(1);

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  useEffect(() => {
    function onToast(event: Event) {
      const detail = (event as CustomEvent<ToastDetail>).detail;
      if (!detail?.text) return;
      const id = nextId.current++;
      setToasts((current) => {
        // Mesma mensagem repetida não empilha duplicada: renova a que já está.
        const withoutSame = current.filter(
          (toast) => !(toast.kind === detail.kind && toast.text === detail.text),
        );
        return [...withoutSame, { id, kind: detail.kind, text: detail.text }].slice(
          -MAX_TOASTS,
        );
      });
    }
    window.addEventListener(TOAST_EVENT, onToast);
    return () => window.removeEventListener(TOAST_EVENT, onToast);
  }, []);

  if (!toasts.length) return null;

  return (
    <div className="toast-stack">
      {toasts.map((toast) => (
        <ToastCard key={toast.id} toast={toast} onDismiss={dismiss} />
      ))}
    </div>
  );
}

function ToastCard({
  toast,
  onDismiss,
}: {
  toast: ToastItem;
  onDismiss: (id: number) => void;
}) {
  const [paused, setPaused] = useState(false);
  const remainingRef = useRef(TOAST_DURATION_MS);
  const startedAtRef = useRef(0);

  // Contagem de 5s: pausa com mouse ou foco e retoma de onde parou,
  // em sincronia com a barrinha (animation-play-state no CSS).
  useEffect(() => {
    if (paused) return;
    startedAtRef.current = Date.now();
    const timer = setTimeout(
      () => onDismiss(toast.id),
      Math.max(0, remainingRef.current),
    );
    return () => {
      clearTimeout(timer);
      remainingRef.current -= Date.now() - startedAtRef.current;
    };
  }, [paused, toast.id, onDismiss]);

  return (
    <div
      className={`toast toast-${toast.kind}${paused ? " toast-paused" : ""}`}
      role={toast.kind === "error" ? "alert" : "status"}
      aria-live={toast.kind === "error" ? "assertive" : "polite"}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <span className="toast-icon" aria-hidden="true">
        <Icon name={toast.kind === "error" ? "alert" : "check"} size={20} />
      </span>
      <p className="toast-text">{toast.text}</p>
      <button
        type="button"
        className="toast-close"
        aria-label="Fechar notificação"
        onClick={() => onDismiss(toast.id)}
      >
        <Icon name="x" size={16} />
      </button>
      <span className="toast-progress" aria-hidden="true">
        <span
          className="toast-progress-bar"
          style={{ animationDuration: `${TOAST_DURATION_MS}ms` }}
        />
      </span>
    </div>
  );
}

/** Dispara uma notificação ao montar (ex.: erro vindo na URL, conta excluída). */
export function ToastOnMount({ kind, text }: { kind: ToastKind; text: string }) {
  const shown = useRef(false);
  useEffect(() => {
    if (shown.current) return;
    shown.current = true;
    const timer = setTimeout(() => {
      window.dispatchEvent(
        new CustomEvent<ToastDetail>(TOAST_EVENT, { detail: { kind, text } }),
      );
    }, 60);
    return () => clearTimeout(timer);
  }, [kind, text]);
  return null;
}
