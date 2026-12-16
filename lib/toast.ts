/**
 * Notificações do site (toast): caixa no canto inferior direito da tela.
 * Vermelha para erro, verde para confirmação. Qualquer componente chama
 * showError/showSuccess e o componente Toasts, montado no layout, mostra.
 */
export type ToastKind = "error" | "success";

export interface ToastDetail {
  kind: ToastKind;
  text: string;
}

export const TOAST_EVENT = "circuito:toast";

/** Tempo de cada notificação em tela: 5 segundos, erro e sucesso. */
export const TOAST_DURATION_MS = 5000;

export function showToast(kind: ToastKind, text: string) {
  if (typeof window === "undefined" || !text.trim()) return;
  window.dispatchEvent(
    new CustomEvent<ToastDetail>(TOAST_EVENT, { detail: { kind, text } }),
  );
}

export function showError(text: string) {
  showToast("error", text);
}

export function showSuccess(text: string) {
  showToast("success", text);
}
