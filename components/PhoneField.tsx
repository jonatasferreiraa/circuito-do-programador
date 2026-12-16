"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  formatNationalPhone,
  PHONE_COUNTRIES,
  type PhoneCountry,
} from "@/lib/phone";
import { normalizeSearchText } from "@/lib/search-text";
import { Icon } from "./Icon";

interface Props {
  id: string;
  country: PhoneCountry;
  onCountryChange: (country: PhoneCountry) => void;
  /** Parte nacional já formatada com a máscara do país. */
  value: string;
  onChange: (value: string) => void;
  invalid?: boolean;
  describedBy?: string;
}

/**
 * Campo de telefone com bandeira e escolha do DDI por país.
 * Padrão Brasil +55. A lista tem busca e fecha ao tocar fora ou no Esc.
 */
export function PhoneField({
  id,
  country,
  onCountryChange,
  value,
  onChange,
  invalid,
  describedBy,
}: Props) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const rootRef = useRef<HTMLSpanElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const visible = useMemo(() => {
    const term = normalizeSearchText(search.trim());
    if (!term) return PHONE_COUNTRIES;
    return PHONE_COUNTRIES.filter(
      (item) =>
        normalizeSearchText(item.name).includes(term) ||
        item.dial.includes(term.replace(/\D/g, "")) ||
        item.code.toLowerCase().includes(term),
    );
  }, [search]);

  useEffect(() => {
    if (!open) return;
    searchRef.current?.focus();
    function onPointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  function choose(next: PhoneCountry) {
    onCountryChange(next);
    onChange(formatNationalPhone(next, value));
    setOpen(false);
    setSearch("");
  }

  return (
    <span className="phone-field" ref={rootRef}>
      <button
        type="button"
        className="phone-field-country"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`País do telefone: ${country.name}, código +${country.dial}. Toque para trocar.`}
        onClick={() => setOpen((current) => !current)}
      >
        <span aria-hidden="true">{country.flag}</span>
        <span>+{country.dial}</span>
        <Icon name="chevron" size={14} />
      </button>
      <input
        id={id}
        type="tel"
        inputMode="tel"
        autoComplete="tel-national"
        placeholder={country.placeholder}
        value={value}
        onChange={(event) => onChange(formatNationalPhone(country, event.target.value))}
        aria-invalid={invalid ? true : undefined}
        aria-describedby={describedBy}
      />
      {open ? (
        <span className="phone-field-menu">
          <input
            ref={searchRef}
            type="search"
            className="phone-field-search"
            placeholder="Buscar país ou código"
            aria-label="Buscar país ou código"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <span className="phone-field-list" role="listbox" aria-label="Países">
            {visible.map((item) => (
              <button
                key={item.code}
                type="button"
                role="option"
                aria-selected={item.code === country.code}
                className={`phone-field-option${item.code === country.code ? " selected" : ""}`}
                onClick={() => choose(item)}
              >
                <span aria-hidden="true">{item.flag}</span>
                <span className="phone-field-option-name">{item.name}</span>
                <span className="phone-field-option-dial">+{item.dial}</span>
              </button>
            ))}
            {visible.length === 0 ? (
              <span className="phone-field-empty">Nenhum país encontrado.</span>
            ) : null}
          </span>
        </span>
      ) : null}
    </span>
  );
}
