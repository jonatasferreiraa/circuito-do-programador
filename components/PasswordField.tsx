"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";

export function EyeIcon({ visible }: { visible: boolean }) {
  return (
    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="3" />
      {visible ? <path d="m4 4 16 16" /> : null}
    </svg>
  );
}

/** Campo de senha com mostrar/ocultar, usado no login, cadastro e recuperação. */
export function PasswordField({
  id,
  label,
  value,
  onChange,
  autoComplete,
  hint,
  error,
  placeholder,
  disabled,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: string;
  hint?: string;
  error?: string;
  placeholder?: string;
  disabled?: boolean;
}) {
  const describedBy = [hint ? `${id}-hint` : null, error ? `${id}-error` : null]
    .filter(Boolean)
    .join(" ") || undefined;
  const [visible, setVisible] = useState(false);
  return (
    <div className="auth-field">
      <label htmlFor={id}>{label}</label>
      <span className="auth-password-wrap">
        <Input
          id={id}
          type={visible ? "text" : "password"}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          autoComplete={autoComplete}
          placeholder={placeholder}
          aria-describedby={describedBy}
          aria-invalid={error ? true : undefined}
          disabled={disabled}
          required
        />
        <button
          type="button"
          className={`auth-password-toggle${value ? " has-value" : ""}`}
          onClick={() => setVisible((current) => !current)}
          aria-label={visible ? "Ocultar senha" : "Mostrar senha"}
          aria-pressed={visible}
          disabled={disabled}
        >
          <EyeIcon visible={visible} />
        </button>
      </span>
      {hint && !error ? (
        <span className="auth-field-hint" id={`${id}-hint`}>
          {hint}
        </span>
      ) : null}
      {error ? (
        <span className="auth-field-error" id={`${id}-error`} role="alert">
          {error}
        </span>
      ) : !hint ? (
        <span className="auth-field-spacer" aria-hidden="true" />
      ) : null}
    </div>
  );
}
