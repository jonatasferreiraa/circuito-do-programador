import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  accountAccess,
  avatarPublicUrl,
  avatarStoragePath,
  detectAvatarImageKind,
  isOwnAvatarPath,
  needsReauthentication,
  passwordChangeErrorMessage,
  validateAccountProfile,
  validateAvatarFile,
  validateExpertTechnologies,
  validatePasswordChange,
  validateProfileLinks,
  normalizeProfileLinkUrl,
} from "../lib/account";

const USER_ID = "123e4567-e89b-12d3-a456-426614174000";
const RANDOM_ID = "123e4567-e89b-42d3-a456-426614174001";

test("conta só Google não troca foto nem senha", () => {
  const access = accountAccess({
    appMetadata: { provider: "google", providers: ["google"] },
    identities: [{ provider: "google" }],
  });
  assert.equal(access.kind, "social");
  assert.equal(access.socialLabel, "Google");
  assert.equal(access.canChangePhoto, false);
  assert.equal(access.canChangePassword, false);
});

test("conta só GitHub não troca foto nem senha", () => {
  const access = accountAccess({
    appMetadata: { provider: "github", providers: ["github"] },
    identities: [{ provider: "github" }],
  });
  assert.equal(access.kind, "social");
  assert.equal(access.hasGithub, true);
  assert.deepEqual(access.socialProviders, ["github"]);
  assert.equal(access.socialLabel, "GitHub");
  assert.equal(access.canChangePhoto, false);
  assert.equal(access.canChangePassword, false);
});

test("GitHub + e-mail vinculado pode, pela identidade de e-mail", () => {
  const access = accountAccess({
    appMetadata: { provider: "github", providers: ["github", "email"] },
    identities: [{ provider: "github" }, { provider: "email" }],
  });
  assert.equal(access.kind, "social+email");
  assert.equal(access.canChangePhoto, true);
  assert.equal(access.canChangePassword, true);
});

test("conta e-mail/senha troca foto e senha", () => {
  const access = accountAccess({
    appMetadata: { provider: "email", providers: ["email"] },
    identities: [{ provider: "email" }],
  });
  assert.equal(access.kind, "email");
  assert.equal(access.canChangePhoto, true);
  assert.equal(access.canChangePassword, true);
});

test("Google + e-mail vinculado pode, pela identidade de e-mail", () => {
  const access = accountAccess({
    appMetadata: { provider: "google", providers: ["google", "email"] },
    identities: [{ provider: "google" }, { provider: "email" }],
  });
  assert.equal(access.kind, "social+email");
  assert.equal(access.canChangePhoto, true);
  assert.equal(access.canChangePassword, true);
});

test("sem provedor conhecido, foto e senha ficam desativadas", () => {
  const access = accountAccess({ appMetadata: {}, identities: [] });
  assert.equal(access.kind, "outro");
  assert.equal(access.canChangePhoto, false);
  assert.equal(access.canChangePassword, false);
});

test("expert aceita só as 26 tecnologias, sem repetir e na ordem oficial", () => {
  assert.deepEqual(validateExpertTechnologies(["Python", "HTML", "Python"]), [
    "HTML",
    "Python",
  ]);
  assert.deepEqual(validateExpertTechnologies([]), []);
  assert.equal(validateExpertTechnologies(["Cobol"]), null);
  assert.equal(validateExpertTechnologies("Python"), null);
  assert.equal(validateExpertTechnologies([42]), null);
});

test("perfil valida nome e expert juntos", () => {
  assert.deepEqual(
    validateAccountProfile({ displayName: " Jonatas Ferreira ", expertTechnologies: ["React"] }),
    { displayName: "Jonatas Ferreira", expertTechnologies: ["React"], phone: undefined },
  );
  assert.equal(validateAccountProfile({ displayName: "J", expertTechnologies: [] }), null);
  assert.equal(
    validateAccountProfile({ displayName: "Jonatas", expertTechnologies: ["PHP", "x"] }),
    null,
  );
  // Telefone brasileiro opcional, só com consentimento; vazio apaga.
  assert.deepEqual(
    validateAccountProfile({
      displayName: "Jonatas",
      expertTechnologies: [],
      phone: "(32) 99117-4236",
      phoneConsent: true,
    }),
    { displayName: "Jonatas", expertTechnologies: [], phone: "+5532991174236" },
  );
  assert.equal(
    validateAccountProfile({
      displayName: "Jonatas",
      expertTechnologies: [],
      phone: "32991174236",
      phoneConsent: false,
    }),
    null,
  );
  assert.deepEqual(
    validateAccountProfile({ displayName: "Jonatas", expertTechnologies: [], phone: "" }),
    { displayName: "Jonatas", expertTechnologies: [], phone: null },
  );
});

test("foto confere assinatura real, tipo e tamanho", () => {
  const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0]);
  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const webp = new Uint8Array([
    ...new TextEncoder().encode("RIFF"),
    0, 0, 0, 0,
    ...new TextEncoder().encode("WEBP"),
  ]);
  assert.equal(detectAvatarImageKind(jpeg), "jpeg");
  assert.equal(detectAvatarImageKind(png), "png");
  assert.equal(detectAvatarImageKind(webp), "webp");
  assert.deepEqual(validateAvatarFile({ type: "image/png", size: 1000, header: png }), {
    kind: "png",
  });
  // MIME mentindo sobre o conteúdo é recusado.
  assert.ok("error" in validateAvatarFile({ type: "image/png", size: 1000, header: jpeg }));
  assert.ok(
    "error" in validateAvatarFile({ type: "image/gif", size: 1000, header: png }),
  );
  assert.ok(
    "error" in
      validateAvatarFile({ type: "image/jpeg", size: 3 * 1024 * 1024, header: jpeg }),
  );
  assert.ok("error" in validateAvatarFile({ type: "image/jpeg", size: 0, header: jpeg }));
});

test("caminho da foto fica na pasta do próprio usuário", () => {
  const path = avatarStoragePath(USER_ID, "webp", RANDOM_ID);
  assert.equal(path, `${USER_ID}/avatar-${RANDOM_ID}.webp`);
  assert.equal(isOwnAvatarPath(path, USER_ID), true);
  assert.equal(isOwnAvatarPath(path, RANDOM_ID), false);
  assert.equal(isOwnAvatarPath(`${USER_ID}/../segredo.png`, USER_ID), false);
  assert.equal(isOwnAvatarPath(`${USER_ID}/avatar-${RANDOM_ID}.gif`, USER_ID), false);
  assert.equal(isOwnAvatarPath("https://exemplo.com/foto.png", USER_ID), false);
  assert.equal(
    avatarPublicUrl("https://projeto.supabase.co/", path),
    `https://projeto.supabase.co/storage/v1/object/public/avatars/${path}`,
  );
});

test("troca de senha exige atual, regra forte, confirmação e diferença", () => {
  assert.deepEqual(
    validatePasswordChange({
      current: "circuito2026",
      next: "circuito2027",
      confirmation: "circuito2027",
    }),
    {},
  );
  assert.ok(
    validatePasswordChange({ current: "", next: "circuito2027", confirmation: "circuito2027" })
      .current,
  );
  assert.ok(
    validatePasswordChange({
      current: "circuito2026",
      next: "circuito2026",
      confirmation: "circuito2026",
    }).next,
  );
  assert.ok(
    validatePasswordChange({ current: "x1", next: "fraca", confirmation: "fraca" }).next,
  );
  assert.ok(
    validatePasswordChange({
      current: "circuito2026",
      next: "circuito2027",
      confirmation: "outra2027",
    }).confirmation,
  );
});

test("erros de senha são traduzidos e reautenticação é detectada", () => {
  assert.match(
    passwordChangeErrorMessage({ message: "Current password is incorrect" }),
    /senha atual não confere/,
  );
  assert.equal(
    needsReauthentication({ code: "reauthentication_needed", message: "reauthentication" }),
    true,
  );
  assert.equal(needsReauthentication({ message: "weak password" }), false);
});

test("card superior do menu abre Configurar conta sem item duplicado", () => {
  const menu = readFileSync("components/ProfileMenu.tsx", "utf8");
  assert.match(
    menu,
    /<Link\s+href="\/conta"\s+className="profile-dropdown-head"[\s\S]*aria-label=\{`Configurar conta de \$\{user\.name\}`\}[\s\S]*title="Configurar conta"/,
  );
  assert.doesNotMatch(menu, /label: "Configurar conta"/);
  assert.doesNotMatch(menu, /href: "\/conta"/);
  assert.match(menu, /label: "Meu dashboard"/);
  assert.match(menu, /label: "Sair da plataforma"|label="Sair da plataforma"/);
  // No menu, especialidades são só símbolos: nome fica em aria-label/title.
  assert.match(menu, /technologyTrackMetasForSkills\(session\.account\.expertTechnologies\)/);
  assert.match(menu, /<TechIcon slug=\{track\.slug\} size=\{18\} badge \/>/);
  assert.match(menu, /aria-label=\{`Expert em \$\{track\.title\}`\}/);
  assert.match(menu, /title=\{track\.title\}/);
  assert.match(menu, /visibleExpertTracks = expertTracks\.slice\(0, 8\)/);
  assert.doesNotMatch(menu, /Expert em \$\{session\.account\.expertTechnologies/);
  assert.doesNotMatch(menu, /<span key=\{skill\}>\{skill\}<\/span>/);
  const css = readFileSync("app/globals-account.css", "utf8");
  assert.match(css, /\.profile-expert-icon \{[^}]*--tech-icon-context-size: 18px;[^}]*--tech-icon-padding: 7px;/s);
  assert.match(css, /\.profile-expert-chips \{[^}]*flex-wrap: wrap;[^}]*gap: 7px;/s);
  const page = readFileSync("app/conta/page.tsx", "utf8");
  assert.match(page, /AccountSettings/);
  assert.match(page, /Entre para configurar sua conta/);
});

test("hero do dashboard sem background e com padding vertical de 40px", () => {
  const css = readFileSync("app/globals-extras.css", "utf8");
  const hero = css.slice(css.indexOf(".dashboard-hero {"), css.indexOf(".dashboard-hero-copy"));
  assert.match(hero, /background: none;/);
  assert.match(hero, /padding: 40px var\(--dashboard-hero-inline\) calc\(var\(--dashboard-hero-overlap\) \+ 40px\);/);
  assert.doesNotMatch(hero, /radial-gradient|linear-gradient/);
  assert.doesNotMatch(css, /\.dashboard-hero::before|\.dashboard-hero::after/);
  // Título em gradiente e placa de vidro continuam.
  assert.match(css, /\.dashboard-hero-accent-title \{[^}]*linear-gradient/);
  assert.match(css, /\.dashboard-hero-plate \{/);
});

test("migração 7 é idempotente e não usa position como coluna de retorno", () => {
  const migration = readFileSync(
    "supabase/migrations/20261215000700_configurar_conta.sql",
    "utf8",
  );
  // position é palavra reservada no PostgreSQL: a coluna é rank_position.
  assert.match(migration, /rank_position integer,/);
  assert.doesNotMatch(migration, /^\s+position integer,/m);
  // Trocar nome de coluna de retorno exige DROP antes do CREATE.
  assert.match(
    migration,
    /drop function if exists public\.get_ranking_history\(integer, integer\);/,
  );
  assert.match(migration, /drop function if exists public\.get_progress_ranking\(integer\);/);
  // Rodar de novo após falha no meio não quebra: colunas, bucket e policies.
  assert.match(migration, /add column if not exists expert_technologies/);
  assert.match(migration, /add column if not exists avatar_path/);
  assert.match(migration, /on conflict \(id\) do update/);
  for (const policy of [
    "avatars_select_public",
    "avatars_insert_own",
    "avatars_update_own",
    "avatars_delete_own",
  ]) {
    assert.ok(
      migration.includes(`drop policy if exists "${policy}" on storage.objects;`),
      policy,
    );
  }
});

test("editar perfil abre em pop-up com foto, nome, telefone e expert", () => {
  const component = readFileSync("components/AccountSettings.tsx", "utf8");
  const css = readFileSync("app/globals-account.css", "utf8");

  // Pop-up centralizado, sem painel embaixo.
  assert.match(component, /account-modal-overlay/);
  assert.match(component, /role="dialog"[\s\S]*aria-modal="true"/);
  assert.doesNotMatch(component, /account-panel-content|conta-painel/);
  // Avatar centralizado com câmera, nome, telefone +55 e expert no modal.
  assert.match(
    component,
    /modalHeader\("Editar perfil"\)[\s\S]*account-modal-avatar[\s\S]*account-modal-camera[\s\S]*htmlFor="account-name"[\s\S]*htmlFor="account-phone"[\s\S]*<PhoneField[\s\S]*Tecnologias em que você é expert[\s\S]*account-modal-delete-button[\s\S]*account-modal-cancel[\s\S]*account-modal-save/,
  );
  // Conta só Google continua sem upload, com aviso dentro do pop-up.
  assert.match(
    component,
    /socialOnly \? \([\s\S]*Sua foto vem da sua conta \{socialLabel\} e é gerenciada/,
  );
  // Sem itens inventados da referência.
  assert.doesNotMatch(component, /Desconectar|Crie uma senha para poder desconectar|\+1</);
  assert.match(css, /\.account-page \{[^}]*width: min\(1240px,/s);
  assert.match(css, /\.account-modal \{[^}]*width: min\(560px, 100%\);/s);
  assert.match(css, /\.account-hero-main \{[^}]*flex: 1;[^}]*align-items: center;[^}]*justify-content: flex-start;/s);
});


test("links do perfil: só http/https, completa https e limita a 5", () => {
  assert.equal(normalizeProfileLinkUrl("github.com/jonatas"), "https://github.com/jonatas");
  assert.equal(normalizeProfileLinkUrl("https://github.com/jonatas"), "https://github.com/jonatas");
  assert.equal(normalizeProfileLinkUrl("javascript:alert(1)"), null);
  assert.equal(normalizeProfileLinkUrl("sem-dominio"), null);
  assert.deepEqual(
    validateProfileLinks([{ title: " GitHub ", url: "github.com/jonatas" }]),
    [{ title: "GitHub", url: "https://github.com/jonatas" }],
  );
  assert.deepEqual(validateProfileLinks([]), []);
  assert.equal(
    validateProfileLinks(Array.from({ length: 6 }, () => ({ title: "x", url: "a.com" }))),
    null,
  );
  assert.equal(validateProfileLinks([{ title: "", url: "a.com" }]), null);
  const component = readFileSync("components/AccountSettings.tsx", "utf8");
  assert.ok(component.includes('modalHeader("Meus links")'));
  assert.ok(component.includes("Adicionar links"));
  assert.ok(component.includes("Atualizar links"));
  assert.ok(component.includes('rel="noopener noreferrer"'));
  const migration = readFileSync(
    "supabase/migrations/20261215000900_links_do_perfil.sql",
    "utf8",
  );
  assert.ok(migration.includes("add column if not exists profile_links jsonb"));
  assert.ok(migration.includes("jsonb_array_length(profile_links) <= 5"));
});
