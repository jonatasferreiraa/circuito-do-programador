import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  formatNationalPhone,
  normalizeInternationalPhone,
  parseStoredPhone,
  PHONE_COUNTRIES,
  phoneCountryByCode,
} from "../lib/phone";
import { validateOnboardingAnswers } from "../lib/onboarding";

function read(path: string) {
  return readFileSync(new URL(path, import.meta.url), "utf8");
}

test("telefone internacional normaliza com DDI e mantém a regra do Brasil", () => {
  assert.equal(normalizeInternationalPhone("(11) 99999-9999", "BR"), "+5511999999999");
  assert.equal(normalizeInternationalPhone("+55 11 3333-4444"), "+551133334444");
  assert.equal(normalizeInternationalPhone("912 345 678", "PT"), "+351912345678");
  assert.equal(normalizeInternationalPhone("+351 912 345 678"), "+351912345678");
  assert.equal(normalizeInternationalPhone("(555) 123-4567", "US"), "+15551234567");
  assert.equal(normalizeInternationalPhone("99 123 456", "UY"), "+59899123456");
  assert.equal(normalizeInternationalPhone("123", "BR"), null);
  assert.equal(normalizeInternationalPhone("(11) 89999-9999", "BR"), null);
  assert.equal(normalizeInternationalPhone("+999 123456789"), null);
  assert.equal(PHONE_COUNTRIES[0].code, "BR");
  assert.equal(PHONE_COUNTRIES.length, 22);
});

test("telefone salvo volta para país e máscara da tela", () => {
  const br = parseStoredPhone("+5511999999999");
  assert.equal(br.country.code, "BR");
  assert.equal(formatNationalPhone(br.country, br.national), "(11) 99999-9999");
  const pt = parseStoredPhone("+351912345678");
  assert.equal(pt.country.code, "PT");
  assert.equal(formatNationalPhone(pt.country, pt.national), "912 345 678");
  assert.equal(parseStoredPhone(null).country.code, "BR");
  assert.equal(phoneCountryByCode("XX").code, "BR");
});

test("onboarding exige aceite da privacidade e aceita telefone de outro país", () => {
  const base = {
    goal: "virar-backend-python",
    area: "backend",
    skills: ["Python"],
    displayName: "Jonatas",
    studyMinutesPerDay: 60,
    phone: "+351912345678",
    phoneCountry: "PT",
    phoneConsent: true,
    privacyAccepted: true,
  };
  const answers = validateOnboardingAnswers(base);
  assert.ok(answers);
  assert.equal(answers.phone, "+351912345678");
  assert.equal(validateOnboardingAnswers({ ...base, privacyAccepted: false }), null);
  assert.equal(validateOnboardingAnswers({ ...base, phoneConsent: false }), null);
});

test("migração 11 relaxa o telefone e cria o aceite, sem apagar dados", () => {
  const sql = read(
    "../supabase/migrations/20261216001100_telefone_internacional_e_privacidade.sql",
  );
  assert.ok(sql.includes("profiles_phone_international_check"));
  assert.ok(sql.includes("phone ~ '^\\+[1-9][0-9]{8,14}$'"));
  assert.ok(sql.includes("profiles_phone_requires_consent"));
  assert.ok(sql.includes("add column if not exists privacy_accepted_at timestamptz"));
  assert.ok(!/drop table|delete from|truncate/i.test(sql));
});

test("conta sem confete, confete só na tela final do onboarding e privacidade sem travessão", () => {
  const accountCss = read("../app/globals-account.css");
  assert.ok(accountCss.includes(".account-hero-avatar {"));
  assert.ok(accountCss.includes("aspect-ratio: 1 / 1; flex: 0 0 auto;\n  border-radius: 50%; object-fit: cover; object-position: center;"));
  assert.ok(!accountCss.includes(".account-confetti"));
  const conta = read("../app/conta/page.tsx");
  assert.ok(!conta.includes("Confetti"));
  const css = read("../app/globals.css");
  assert.ok(css.includes(".onboarding-confetti {"));
  assert.ok(css.includes("pointer-events: none; overflow: hidden;"));
  assert.ok(css.includes("@media (prefers-reduced-motion: reduce) {\n  .onboarding-confetti { display: none; }"));
  assert.ok(css.includes("width: 132px; height: 132px; border-radius: 50%; object-fit: cover;"));

  const privacy = read("../app/privacidade/page.tsx");
  assert.ok(privacy.includes("Política de Privacidade"));
  assert.ok(privacy.includes("jonferreira.psd@gmail.com"));
  assert.ok(privacy.includes("Supabase"));
  assert.ok(privacy.includes("Turnstile"));
  assert.ok(!privacy.includes("—"));

  const chrome = read("../components/SiteChrome.tsx");
  assert.ok(chrome.includes('<Link href="/privacidade">Política de Privacidade</Link>'));

  const flow = read("../components/OnboardingFlow.tsx");
  assert.ok(flow.includes("Li e aceito a"));
  assert.ok(flow.includes('href="/privacidade" target="_blank"'));
  assert.ok(flow.includes("Sua foto é gerenciada pelo {socialLabel}."));
  assert.ok(flow.includes("PhoneField"));
  assert.ok(flow.includes("<OnboardingConfetti />"));
  assert.ok(flow.includes("Perfil configurado"));
  assert.ok(flow.includes("Por que esta trilha"));
});

test("Meus links: Título, URL e lixeira na mesma linha, bloco compacto", () => {
  const css = read("../app/globals-account.css");
  // Título mais estreito, URL mais largo e lixeira à direita, mesma linha.
  assert.ok(css.includes("grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.7fr) 40px;"));
  // No mobile continuam na mesma linha, sem estourar e sem zoom ao focar.
  assert.ok(css.includes("grid-template-columns: minmax(0, 0.85fr) minmax(0, 1.55fr) 38px;"));
  // Bloco compacto: rótulo coladinho no input e caixa mais baixa.
  assert.ok(css.includes("grid-template-rows: 20px 44px;"));
  assert.ok(css.includes("gap: 3px; min-width: 0;"));
  assert.ok(css.includes("min-height: 44px; height: 44px;"));
  assert.ok(css.includes("font-size: 16px;"));
  assert.ok(css.includes(".account-links-body { gap: 12px; }"));
  // Lixeira só o ícone, alinhada com os inputs: sem background e sem stroke.
  assert.ok(css.includes("width: 40px; height: 44px; flex: 0 0 auto;"));
  assert.ok(css.includes("border: 0; background: transparent;"));
  assert.ok(css.includes(".account-modal-cancel, .account-modal-save {\n  flex: 1 1 0; min-width: 0;"));
  const settings = read("../components/AccountSettings.tsx");
  const links = settings.slice(settings.indexOf('modalHeader("Meus links")'));
  // A lixeira vem depois dos dois inputs, como terceira coluna da linha.
  assert.ok(links.indexOf("account-link-title-") < links.indexOf("account-link-remove"));
  assert.ok(links.indexOf("account-link-url-") < links.indexOf("account-link-remove"));
  assert.ok(!links.includes('className="account-link-field-head">\n                          <label htmlFor={`account-link-url-${index}`}>URL</label>\n                          <button'));
});

test("e-mail da conta usa ícone de envelope, não o de grade", () => {
  const settings = read("../components/AccountSettings.tsx");
  // Rodapé do card de perfil e linha do e-mail no Editar perfil.
  assert.ok(settings.includes('<Icon name="mail" size={14} /> {email}'));
  assert.ok(settings.includes('<Icon name="mail" size={16} />'));
  assert.ok(!settings.includes('<Icon name="sheet"'));
  const icon = read("../components/Icon.tsx");
  assert.ok(icon.includes('mail: ["M3 6h18v12H3Z", "M3 7.5l9 6 9-6"]'));
});
