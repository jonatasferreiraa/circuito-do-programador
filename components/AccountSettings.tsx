"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  avatarStoragePath,
  AVATAR_ACCEPT,
  AVATAR_BUCKET,
  needsReauthentication,
  normalizeProfileLinkUrl,
  passwordChangeErrorMessage,
  validateAvatarFile,
  validatePasswordChange,
  type AccountAccess,
  type ProfileLink,
} from "@/lib/account";
import { validateName } from "@/lib/auth-validation";
import { normalizeSearchText } from "@/lib/search-text";
import { type OnboardingSkill } from "@/lib/onboarding";
import {
  formatNationalPhone,
  normalizeInternationalPhone,
  parseStoredPhone,
  type PhoneCountry,
} from "@/lib/phone";
import { EyeIcon } from "./PasswordField";
import { PhoneField } from "./PhoneField";
import { showError, showSuccess } from "@/lib/toast";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { technologyTrackMetas } from "@/lib/technology-track-meta";
import type { GuidedTrackSummary } from "@/lib/guided-progress";
import { DeleteAccount } from "./DeleteAccount";
import { Icon, type IconName } from "./Icon";
import { LogoutButton } from "./LogoutButton";
import { TechIcon } from "./TechIcon";

interface Props {
  userId: string;
  email: string;
  initialName: string;
  avatarUrl: string | null;
  avatarPath: string | null;
  access: AccountAccess;
  /** false = migração 7 pendente: expert/foto avisam e não fingem salvar. */
  configured: boolean;
  initialExpert: OnboardingSkill[];
  /** true quando a seleção inicial veio do onboarding (ainda não salva). */
  expertFromOnboarding: boolean;
  /** false = falta SUPABASE_SERVICE_ROLE_KEY no servidor; exclusão avisa. */
  deletionConfigured: boolean;
  turnstileConfigured: boolean;
  turnstileSiteKey: string;
  initialPhone: string | null;
  initialPhoneConsent: boolean;
  initialLinks: ProfileLink[];
  level: number;
  levelTitle: string;
  xp: number;
  /** Destino de "Minha trilha" (guiada recomendada) para o atalho lateral. */
  myTrackHref: string;
  memberSince: string | null;
  areaLabel: string | null;
  streak: number;
  missionsDone: number;
  missionsTotal: number;
  weeklyRank: number | null;
  percentToNext: number;
  nextLevel: number | null;
  xpToNext: number;
  /** Progresso real das três trilhas guiadas (pop-up Trilhas concluídas). */
  guidedTracks: GuidedTrackSummary[];
}

type AccountSection = "perfil" | "seguranca" | "excluir" | "links" | "trilhas-concluidas";

type Notice = { kind: "success" | "error" | "warning"; text: string } | null;

/** Aviso da conta vira notificação: vermelha para erro, verde para sucesso. */
function NoticeBox({ notice }: { notice: Notice }) {
  useEffect(() => {
    if (!notice) return;
    if (notice.kind === "success") showSuccess(notice.text);
    else showError(notice.text);
  }, [notice]);
  return null;
}

function PasswordInput({
  id,
  label,
  value,
  onChange,
  autoComplete,
  hint,
  error,
  disabled,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: string;
  hint?: string;
  error?: string;
  disabled?: boolean;
}) {
  const [visible, setVisible] = useState(false);
  const describedBy =
    [hint ? `${id}-hint` : null, error ? `${id}-error` : null].filter(Boolean).join(" ") ||
    undefined;
  return (
    <div className="auth-field">
      <label htmlFor={id}>{label}</label>
      <span className="auth-password-wrap">
        <input
          id={id}
          type={visible ? "text" : "password"}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          autoComplete={autoComplete}
          aria-describedby={describedBy}
          aria-invalid={error ? true : undefined}
          disabled={disabled}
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
      ) : null}
    </div>
  );
}

export function AccountSettings({
  userId,
  email,
  initialName,
  avatarUrl,
  avatarPath,
  access,
  configured,
  initialExpert,
  expertFromOnboarding,
  deletionConfigured,
  turnstileConfigured,
  turnstileSiteKey,
  initialPhone,
  initialPhoneConsent,
  initialLinks,
  level,
  levelTitle,
  xp,
  myTrackHref,
  memberSince,
  areaLabel,
  streak,
  missionsDone,
  missionsTotal,
  weeklyRank,
  percentToNext,
  nextLevel,
  xpToNext,
  guidedTracks,
}: Props) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(initialName);
  const [nameError, setNameError] = useState("");
  const initialParsedPhone = parseStoredPhone(initialPhone);
  const [phoneCountry, setPhoneCountry] = useState<PhoneCountry>(
    initialParsedPhone.country,
  );
  const [phone, setPhone] = useState(() =>
    formatNationalPhone(initialParsedPhone.country, initialParsedPhone.national),
  );
  const [phoneConsent, setPhoneConsent] = useState(initialPhoneConsent);
  const [phoneError, setPhoneError] = useState("");
  const [expert, setExpert] = useState<OnboardingSkill[]>(initialExpert);
  const [expertSearch, setExpertSearch] = useState("");
  const [profileBusy, setProfileBusy] = useState(false);
  const [profileNotice, setProfileNotice] = useState<Notice>(null);

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoNotice, setPhotoNotice] = useState<Notice>(null);

  const [currentPassword, setCurrentPassword] = useState("");
  const [nextPassword, setNextPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [nonce, setNonce] = useState("");
  const [needsNonce, setNeedsNonce] = useState(false);
  const [passwordErrors, setPasswordErrors] = useState<{
    current?: string;
    next?: string;
    confirmation?: string;
  }>({});
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [passwordNotice, setPasswordNotice] = useState<Notice>(null);

  const [section, setSection] = useState<AccountSection | null>(() => {
    if (typeof window === "undefined") return null;
    const hash = window.location.hash.replace("#", "");
    return hash === "perfil" || hash === "seguranca" || hash === "excluir" || hash === "links" || hash === "trilhas-concluidas"
      ? hash
      : null;
  });
  const modalRef = useRef<HTMLDivElement>(null);
  const lastTriggerRef = useRef<HTMLElement | null>(null);

  function openSection(next: AccountSection) {
    setSection(next);
    window.history.replaceState(null, "", `#${next}`);
  }
  function closeModal() {
    setSection(null);
    window.history.replaceState(
      null,
      "",
      `${window.location.pathname}${window.location.search}`,
    );
    lastTriggerRef.current?.focus();
  }

  // Modal: trava o scroll da página, foca dentro, Esc fecha e Tab circula.
  useEffect(() => {
    if (!section) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const modal = modalRef.current;
    const active = document.activeElement;
    if (active instanceof HTMLElement && active !== document.body && !modal?.contains(active)) {
      lastTriggerRef.current = active;
    }
    const focusables = () =>
      modal
        ? Array.from(
            modal.querySelectorAll<HTMLElement>(
              'button:not([disabled]), input:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
            ),
          ).filter((el) => el.offsetParent !== null)
        : [];
    (focusables()[0] ?? modal)?.focus();
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        closeModal();
        return;
      }
      if (event.key !== "Tab") return;
      const items = focusables();
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [section]);

  const memberSinceLabel = memberSince
    ? new Date(memberSince).toLocaleDateString("pt-BR", {
        month: "long",
        year: "numeric",
        timeZone: "America/Sao_Paulo",
      })
    : null;
  const expertTracks = technologyTrackMetas.filter((track) =>
    expert.includes(track.skill),
  );

  const completedTracks = guidedTracks.filter((track) => track.complete);
  const inProgressTracks = guidedTracks.filter(
    (track) => !track.complete && track.missionsDone > 0,
  );

  const socialOnly = access.kind === "social";
  const linked = access.kind === "social+email";
  const socialLabel = access.socialLabel ?? "Google";
  const shownAvatar = previewUrl ?? avatarUrl;

  const visibleTracks = useMemo(() => {
    const query = normalizeSearchText(expertSearch.trim());
    if (!query) return technologyTrackMetas;
    return technologyTrackMetas.filter(
      (track) =>
        normalizeSearchText(track.title).includes(query) ||
        normalizeSearchText(track.category).includes(query),
    );
  }, [expertSearch]);

  function toggleExpert(skill: OnboardingSkill) {
    setExpert((current) =>
      current.includes(skill)
        ? current.filter((item) => item !== skill)
        : [...current, skill],
    );
    setProfileNotice(null);
  }

  async function saveProfile(event: React.FormEvent) {
    event.preventDefault();
    setProfileNotice(null);
    const error = validateName(name);
    setNameError(error ?? "");
    const phoneDigits = phone.replace(/\D/g, "");
    const phoneValue = phoneDigits ? `+${phoneCountry.dial}${phoneDigits}` : "";
    const phoneInvalid = phoneValue
      ? !normalizeInternationalPhone(phoneValue, phoneCountry.code)
        ? `Telefone inválido para ${phoneCountry.name}. Confira o número.`
        : !phoneConsent
          ? "Autorize o uso do telefone para salvar."
          : ""
      : "";
    setPhoneError(phoneInvalid);
    if (error || phoneInvalid) return;
    setProfileBusy(true);
    try {
      const response = await fetch("/api/account", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          action: "profile",
          displayName: name.trim(),
          expertTechnologies: expert,
          phone: phoneValue,
          phoneCountry: phoneCountry.code,
          phoneConsent,
        }),
      });
      const data = (await response.json().catch(() => null)) as {
        error?: string;
        partial?: boolean;
        warning?: string;
      } | null;
      if (!response.ok) {
        setProfileNotice({
          kind: "error",
          text: data?.error ?? "Não foi possível salvar agora. Tente de novo.",
        });
        return;
      }
      router.refresh();
      if (data?.partial) {
        setProfileNotice({
          kind: "warning",
          text: data.warning ?? "Salvo parcialmente.",
        });
      } else {
        closeModal();
        showSuccess("Perfil atualizado.");
      }
    } catch {
      setProfileNotice({ kind: "error", text: "Falha de conexão. Tente de novo." });
    } finally {
      setProfileBusy(false);
    }
  }

  async function uploadPhoto(file: File) {
    setPhotoNotice(null);
    if (!configured) {
      setPhotoNotice({
        kind: "warning",
        text: "Foto ainda não disponível: o dono do site precisa rodar a migração 7 no Supabase.",
      });
      return;
    }
    const header = new Uint8Array(await file.slice(0, 16).arrayBuffer());
    const validation = validateAvatarFile({ type: file.type, size: file.size, header });
    if ("error" in validation) {
      setPhotoNotice({ kind: "error", text: validation.error });
      return;
    }
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setPhotoNotice({ kind: "error", text: "Site ainda não configurado." });
      return;
    }
    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);
    setPhotoBusy(true);
    const path = avatarStoragePath(userId, validation.kind, crypto.randomUUID());
    try {
      // Upload direto ao Supabase Storage com a sessão do aluno; as
      // policies só deixam escrever na pasta do próprio usuário.
      const { error: uploadError } = await supabase.storage
        .from(AVATAR_BUCKET)
        .upload(path, file, { contentType: file.type, upsert: false, cacheControl: "3600" });
      if (uploadError) {
        setPhotoNotice({
          kind: "error",
          text: "Não foi possível enviar a foto. Confira o arquivo e tente de novo.",
        });
        setPreviewUrl(null);
        return;
      }
      const response = await fetch("/api/account", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "avatar", path }),
      });
      const data = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) {
        await supabase.storage.from(AVATAR_BUCKET).remove([path]);
        setPreviewUrl(null);
        setPhotoNotice({
          kind: "error",
          text: data?.error ?? "Não foi possível salvar a foto. Tente de novo.",
        });
        return;
      }
      setPhotoNotice({ kind: "success", text: "Foto atualizada." });
      router.refresh();
    } catch {
      setPreviewUrl(null);
      setPhotoNotice({ kind: "error", text: "Falha de conexão ao enviar a foto." });
    } finally {
      URL.revokeObjectURL(objectUrl);
      setPhotoBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function removePhoto() {
    setPhotoNotice(null);
    setPhotoBusy(true);
    try {
      const response = await fetch("/api/account", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "remove-avatar" }),
      });
      const data = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) {
        setPhotoNotice({
          kind: "error",
          text: data?.error ?? "Não foi possível remover a foto agora.",
        });
        return;
      }
      setPreviewUrl(null);
      setPhotoNotice({
        kind: "success",
        text: linked
          ? `Foto enviada removida. Voltou a foto do ${socialLabel}.`
          : "Foto removida. Seu perfil mostra a inicial do nome.",
      });
      router.refresh();
    } catch {
      setPhotoNotice({ kind: "error", text: "Falha de conexão. Tente de novo." });
    } finally {
      setPhotoBusy(false);
    }
  }

  async function changePassword(event: React.FormEvent) {
    event.preventDefault();
    setPasswordNotice(null);
    const errors = validatePasswordChange({
      current: currentPassword,
      next: nextPassword,
      confirmation,
    });
    setPasswordErrors(errors);
    if (Object.keys(errors).length) return;
    if (needsNonce && !nonce.trim()) {
      setPasswordNotice({
        kind: "error",
        text: "Digite o código de confirmação enviado para seu e-mail.",
      });
      return;
    }
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setPasswordNotice({ kind: "error", text: "Site ainda não configurado." });
      return;
    }
    setPasswordBusy(true);
    try {
      // Direto no Supabase Auth: a senha nunca passa pelo nosso servidor.
      const { error } = await supabase.auth.updateUser({
        password: nextPassword,
        current_password: currentPassword,
        ...(needsNonce ? { nonce: nonce.trim() } : {}),
      });
      if (error) {
        if (!needsNonce && needsReauthentication(error)) {
          const { error: reauthError } = await supabase.auth.reauthenticate();
          if (!reauthError) {
            setNeedsNonce(true);
            setPasswordNotice({
              kind: "warning",
              text: "Para confirmar, enviamos um código para seu e-mail. Digite o código e salve de novo.",
            });
            return;
          }
        }
        setPasswordNotice({ kind: "error", text: passwordChangeErrorMessage(error) });
        return;
      }
      setCurrentPassword("");
      setNextPassword("");
      setConfirmation("");
      setNonce("");
      setNeedsNonce(false);
      router.refresh();
      closeModal();
      showSuccess("Senha alterada.");
    } catch {
      setPasswordNotice({ kind: "error", text: "Falha de conexão. Tente de novo." });
    } finally {
      setPasswordBusy(false);
    }
  }

  const [links, setLinks] = useState<ProfileLink[]>(initialLinks);
  const [linkRows, setLinkRows] = useState<ProfileLink[]>(initialLinks);
  const [linksBusy, setLinksBusy] = useState(false);
  const [linksNotice, setLinksNotice] = useState<Notice>(null);

  function openLinks() {
    setLinkRows(links);
    setLinksNotice(null);
    openSection("links");
  }

  async function saveLinks(event: React.FormEvent) {
    event.preventDefault();
    setLinksNotice(null);
    const cleaned: ProfileLink[] = [];
    for (const row of linkRows) {
      const title = row.title.trim();
      const url = normalizeProfileLinkUrl(row.url);
      if (!title || title.length > 40 || !url) {
        setLinksNotice({
          kind: "error",
          text: "Confira os links: cada um precisa de título curto e URL válida (ex.: github.com/seu-usuario).",
        });
        return;
      }
      cleaned.push({ title, url });
    }
    setLinksBusy(true);
    try {
      const response = await fetch("/api/account", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "links", links: cleaned }),
      });
      const data = (await response.json().catch(() => null)) as {
        error?: string;
        links?: ProfileLink[];
      } | null;
      if (!response.ok) {
        setLinksNotice({
          kind: "error",
          text: data?.error ?? "Não foi possível salvar os links agora.",
        });
        return;
      }
      setLinks(data?.links ?? cleaned);
      router.refresh();
      closeModal();
      showSuccess("Links salvos no seu perfil.");
    } catch {
      setLinksNotice({ kind: "error", text: "Falha de conexão. Tente de novo." });
    } finally {
      setLinksBusy(false);
    }
  }

  const menuItem = (
    icon: IconName,
    title: string,
    subtitle: string,
    onClick: () => void,
    active = false,
    danger = false,
  ) => (
    <button
      type="button"
      className={`account-menu-item${active ? " active" : ""}${danger ? " danger" : ""}`}
      aria-haspopup="dialog"
      onClick={onClick}
    >
      <span className="account-menu-icon"><Icon name={icon} size={17} /></span>
      <span className="account-menu-text">
        <strong>{title}</strong>
        <small>{subtitle}</small>
      </span>
      <Icon name="chevronRight" size={16} />
    </button>
  );


  const modalHeader = (title: string) => (
    <header className="account-modal-head">
      <h2 id="conta-modal-titulo">{title}</h2>
      <button
        type="button"
        className="account-modal-close"
        aria-label="Fechar"
        onClick={closeModal}
      >
        ×
      </button>
    </header>
  );

  return (
    <main className="account-page">
      {!configured ? (
        <p className="account-notice account-notice-warning" role="status">
          Tecnologias expert e foto ainda estão em configuração: o dono do
          site precisa rodar a migração 7 no Supabase. Nome e senha já
          funcionam normalmente.
        </p>
      ) : null}

      <div className="account-top">
        <section className="account-profile-hero" aria-labelledby="conta-nome">
          <div className="account-hero-main">
            <span className="account-hero-avatar-wrap">
              {shownAvatar ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img className="account-hero-avatar" src={shownAvatar} alt="" width={84} height={84} />
              ) : (
                <span className="account-hero-avatar account-photo-fallback" aria-hidden="true">
                  {name.trim().slice(0, 1).toUpperCase() || "?"}
                </span>
              )}
              <span className="account-online-dot" aria-hidden="true" />
              <span className="account-level-badge" aria-label={`Nível ${level}`}>{level}</span>
            </span>
            <span className="account-hero-identity">
              <h1 id="conta-nome">{name}</h1>
              <p>
                {[areaLabel, memberSinceLabel ? `Membro desde ${memberSinceLabel}` : null]
                  .filter(Boolean)
                  .join(" · ") || "Sua conta no Circuito"}
              </p>
              <span className="account-level-chip">
                <Icon name="flag" size={13} /> {levelTitle}
              </span>
              {links.length ? (
                <span className="account-hero-links">
                  {links.map((link) => (
                    <a
                      key={link.url + link.title}
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {link.title}
                    </a>
                  ))}
                </span>
              ) : null}
            </span>
          </div>
          <footer className="account-hero-foot">
            <span className="account-hero-email">
              <Icon name="mail" size={14} /> {email}
            </span>
            <span className="account-online-now">
              <span className="account-online-dot inline" aria-hidden="true" /> Online agora
            </span>
            <button
              type="button"
              className="account-hero-links-button"
              aria-haspopup="dialog"
              onClick={openLinks}
            >
              + {links.length ? "Atualizar links" : "Adicionar links"}
            </button>
          </footer>
        </section>

        <aside className="account-menu-card" aria-label="Conta">
          <h2>Conta</h2>
          <nav className="account-menu" aria-label="Configurações da conta">
            {menuItem("settings", "Editar perfil", "Foto, nome e tecnologias expert", () => openSection("perfil"))}
            {menuItem("key", "Alterar senha", socialOnly ? `Acesso gerenciado pelo ${socialLabel}` : "Troque a senha de acesso", () => openSection("seguranca"))}
            {menuItem("check", "Trilhas concluídas", "Trilhas guiadas que você finalizou", () => openSection("trilhas-concluidas"))}
          </nav>
          <LogoutButton
            className="account-menu-item danger account-menu-logout"
            label="Sair da plataforma"
            subtitle="Você pode entrar de novo quando quiser"
          />
        </aside>
      </div>

      <section className="account-stats" aria-label="Seus números">
        <article className="account-stat">
          <span className="account-stat-icon violet"><Icon name="flag" size={17} /></span>
          <strong>{level}</strong>
          <span>{levelTitle}</span>
          <small>{nextLevel ? `${xpToNext} XP pro nível ${nextLevel}` : "Nível máximo"}</small>
        </article>
        <article className="account-stat">
          <span className="account-stat-icon amber"><Icon name="flame" size={17} /></span>
          <strong>{streak}</strong>
          <span>{streak === 1 ? "dia de ofensiva" : "dias de ofensiva"}</span>
          <small>Estude hoje pra acender</small>
        </article>
        <article className="account-stat">
          <span className="account-stat-icon green"><Icon name="check" size={17} /></span>
          <strong>{missionsDone}</strong>
          <span>missões concluídas</span>
          <small>de {missionsTotal} nas trilhas guiadas</small>
        </article>
        <article className="account-stat">
          <span className="account-stat-icon gold"><Icon name="trophy" size={17} /></span>
          <strong>{weeklyRank ? `${weeklyRank}º` : "—"}</strong>
          <span>no ranking da semana</span>
          <small>{weeklyRank ? "Continue pontuando" : "Pontue pra entrar"}</small>
        </article>
      </section>

      <section className="account-journey" aria-labelledby="conta-jornada">
        <header>
          <h2 id="conta-jornada">Sua jornada</h2>
          <Link href={myTrackHref}>Ver minha trilha <Icon name="chevronRight" size={14} /></Link>
        </header>
        <p className="account-journey-line">
          <span><Icon name="spark" size={14} /> Nível {level} · {levelTitle}</span>
          <span>{xp} XP</span>
        </p>
        <div
          className="account-journey-bar"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(percentToNext)}
          aria-label={`Progresso até o próximo nível: ${Math.round(percentToNext)}%`}
        >
          <span style={{ width: `${Math.min(100, Math.max(0, percentToNext))}%` }} />
        </div>
        <p className="muted small">
          {nextLevel ? <>Faltam <strong>{xpToNext} XP</strong> pro nível {nextLevel}</> : "Você chegou ao nível máximo."}
        </p>
      </section>

      <section className="account-techs" aria-labelledby="conta-tecnologias">
        <header>
          <h2 id="conta-tecnologias">Tecnologias</h2>
          <button type="button" className="account-techs-edit" aria-haspopup="dialog" onClick={() => openSection("perfil")}>
            <Icon name="settings" size={14} /> Editar
          </button>
        </header>
        {expertTracks.length ? (
          <ul className="account-tech-chips">
            {expertTracks.map((track) => (
              <li key={track.slug}>
                <TechIcon slug={track.slug} size={16} /> {track.title}
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted small">
            Nenhuma tecnologia expert selecionada ainda. Toque em Editar e
            marque só o que você domina de verdade.
          </p>
        )}
      </section>

      {section ? (
        <div
          className="account-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeModal();
          }}
        >
          <div
            ref={modalRef}
            className="account-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="conta-modal-titulo"
            tabIndex={-1}
          >
            {section === "perfil" ? (
              <form className="account-modal-form" onSubmit={saveProfile} noValidate>
                {modalHeader("Editar perfil")}
                <div className="account-modal-body">
                  <section className="account-modal-photo" aria-label="Foto de perfil">
                    <span className="account-modal-avatar-wrap">
                      {shownAvatar ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          className="account-modal-avatar"
                          src={shownAvatar}
                          alt="Sua foto de perfil atual"
                          width={112}
                          height={112}
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <span className="account-modal-avatar account-photo-fallback" aria-hidden="true">
                          {name.trim().slice(0, 1).toUpperCase() || "P"}
                        </span>
                      )}
                      {!socialOnly ? (
                        <button
                          type="button"
                          className="account-modal-camera"
                          aria-label={avatarPath ? "Trocar foto" : "Enviar foto"}
                          title={avatarPath ? "Trocar foto" : "Enviar foto"}
                          disabled={photoBusy || !configured}
                          onClick={() => fileRef.current?.click()}
                        >
                          <Icon name="camera" size={18} />
                        </button>
                      ) : null}
                    </span>
                    {socialOnly ? (
                      <p className="muted small account-modal-photo-note">
                        Sua foto vem da sua conta {socialLabel} e é gerenciada
                        por lá. Para trocar, altere a foto no {socialLabel}.
                        Aqui ela atualiza sozinha no próximo login.
                      </p>
                    ) : (
                      <>
                        <p className="muted small account-modal-photo-note">
                          JPG, PNG ou WebP, até 2 MB.
                          {linked
                            ? ` Remover a foto enviada volta para a foto do ${socialLabel}.`
                            : ""}
                        </p>
                        {avatarPath ? (
                          <button
                            type="button"
                            className="account-modal-remove-photo"
                            disabled={photoBusy}
                            onClick={removePhoto}
                          >
                            {photoBusy ? "Aguarde…" : "Remover foto"}
                          </button>
                        ) : null}
                        <input
                          ref={fileRef}
                          type="file"
                          accept={AVATAR_ACCEPT}
                          className="account-file-input"
                          aria-label="Escolher foto de perfil"
                          disabled={photoBusy || !configured}
                          onChange={(event) => {
                            const file = event.target.files?.[0];
                            if (file) void uploadPhoto(file);
                          }}
                        />
                      </>
                    )}
                    <div aria-live="polite">
                      <NoticeBox notice={photoNotice} />
                    </div>
                  </section>

                  <div className="auth-field">
                    <label htmlFor="account-name">Nome</label>
                    <input
                      id="account-name"
                      type="text"
                      value={name}
                      onChange={(event) => {
                        setName(event.target.value);
                        setNameError("");
                        setProfileNotice(null);
                      }}
                      autoComplete="name"
                      aria-invalid={nameError ? true : undefined}
                      aria-describedby={nameError ? "account-name-error" : undefined}
                    />
                    {nameError ? (
                      <span className="auth-field-error" id="account-name-error" role="alert">
                        {nameError}
                      </span>
                    ) : null}
                  </div>

                  <div className="auth-field">
                    <label htmlFor="account-phone">Telefone</label>
                    <PhoneField
                      id="account-phone"
                      country={phoneCountry}
                      onCountryChange={(country) => {
                        setPhoneCountry(country);
                        setPhoneError("");
                        setProfileNotice(null);
                      }}
                      value={phone}
                      onChange={(value) => {
                        setPhone(value);
                        setPhoneError("");
                        setProfileNotice(null);
                      }}
                      invalid={Boolean(phoneError)}
                      describedBy={phoneError ? "account-phone-error" : undefined}
                    />
                    {phoneError ? (
                      <span className="auth-field-error" id="account-phone-error" role="alert">
                        {phoneError}
                      </span>
                    ) : null}
                    {phone.trim() ? (
                      <label className="account-phone-consent">
                        <input
                          type="checkbox"
                          checked={phoneConsent}
                          onChange={(event) => {
                            setPhoneConsent(event.target.checked);
                            setPhoneError("");
                          }}
                        />
                        <span>Autorizo o uso do telefone para avisos importantes da conta.</span>
                      </label>
                    ) : null}
                  </div>

                  <p className="account-modal-email">
                    <Icon name="mail" size={16} />
                    <span>
                      {access.socialLabel
                        ? `Conectado com ${access.socialLabel}: `
                        : "E-mail da conta: "}
                      <strong>{email}</strong>
                    </span>
                  </p>

                  <fieldset className="account-expert" disabled={!configured}>
                    <legend>Tecnologias em que você é expert</legend>
                    <p className="muted small">
                      Marque só o que você domina de verdade.
                      {expertFromOnboarding
                        ? " Pré-selecionamos as habilidades do seu onboarding: ajuste e salve."
                        : ""}
                    </p>
                    <div className="account-expert-tools">
                      <label className="account-search">
                        <span className="sr-only">Buscar tecnologia</span>
                        <input
                          type="search"
                          value={expertSearch}
                          onChange={(event) => setExpertSearch(event.target.value)}
                          placeholder="Buscar tecnologia…"
                        />
                      </label>
                      <span className="account-expert-count" aria-live="polite">
                        {expert.length} {expert.length === 1 ? "selecionada" : "selecionadas"}
                      </span>
                    </div>
                    <div className="account-expert-grid">
                      {visibleTracks.map((track) => {
                        const selected = expert.includes(track.skill);
                        return (
                          <button
                            key={track.slug}
                            type="button"
                            className={`account-expert-chip${selected ? " selected" : ""}`}
                            aria-pressed={selected}
                            onClick={() => toggleExpert(track.skill)}
                          >
                            <TechIcon slug={track.slug} size={18} />
                            <span>{track.title}</span>
                            {selected ? <Icon name="check" size={15} /> : null}
                          </button>
                        );
                      })}
                    </div>
                    {!visibleTracks.length ? (
                      <p className="muted small">Nenhuma tecnologia encontrada para essa busca.</p>
                    ) : null}
                  </fieldset>

                  <div aria-live="polite">
                    <NoticeBox notice={profileNotice} />
                  </div>

                  <div className="account-modal-delete">
                    <button
                      type="button"
                      className="account-modal-delete-button"
                      aria-haspopup="dialog"
                      disabled={!deletionConfigured}
                      onClick={() => openSection("excluir")}
                    >
                      <Icon name="trash" size={15} /> Excluir conta
                    </button>
                    <p className="account-delete-warning">
                      {deletionConfigured
                        ? "A exclusão é permanente e apaga seus dados."
                        : "Exclusão em configuração no servidor."}
                    </p>
                  </div>
                </div>
                <footer className="account-modal-foot">
                  <button type="button" className="account-modal-cancel" onClick={closeModal}>
                    Cancelar
                  </button>
                  <button type="submit" className="account-modal-save" disabled={profileBusy}>
                    {profileBusy ? "Salvando…" : "Salvar"}
                  </button>
                </footer>
              </form>
            ) : section === "seguranca" ? (
              socialOnly ? (
                <div className="account-modal-form">
                  {modalHeader("Alterar senha")}
                  <div className="account-modal-body">
                    <p className="muted">
                      Sua conta entra com {socialLabel} e não tem senha aqui
                      no Circuito. A segurança do acesso é a da sua conta{" "}
                      {socialLabel}. Ative a verificação em duas etapas por
                      lá.
                    </p>
                  </div>
                  <footer className="account-modal-foot">
                    <button type="button" className="account-modal-cancel" onClick={closeModal}>
                      Cancelar
                    </button>
                  </footer>
                </div>
              ) : (
                <form className="account-modal-form" onSubmit={changePassword} noValidate>
                  {modalHeader("Alterar senha")}
                  <div className="account-modal-body">
                    <p className="muted small">
                      A troca é feita direto no Supabase Auth, com sua senha
                      atual. A senha nunca passa pelo servidor do Circuito.
                      {linked
                        ? ` Trocar a senha não afeta o login com ${socialLabel}.`
                        : ""}
                    </p>
                    <PasswordInput
                      id="account-current-password"
                      label="Senha atual"
                      value={currentPassword}
                      onChange={(value) => {
                        setCurrentPassword(value);
                        setPasswordErrors((current) => ({ ...current, current: undefined }));
                      }}
                      autoComplete="current-password"
                      error={passwordErrors.current}
                    />
                    <PasswordInput
                      id="account-next-password"
                      label="Nova senha"
                      value={nextPassword}
                      onChange={(value) => {
                        setNextPassword(value);
                        setPasswordErrors((current) => ({ ...current, next: undefined }));
                      }}
                      autoComplete="new-password"
                      hint="Mínimo de 8 caracteres, com letras e números."
                      error={passwordErrors.next}
                    />
                    <PasswordInput
                      id="account-confirmation-password"
                      label="Confirmar nova senha"
                      value={confirmation}
                      onChange={(value) => {
                        setConfirmation(value);
                        setPasswordErrors((current) => ({ ...current, confirmation: undefined }));
                      }}
                      autoComplete="new-password"
                      error={passwordErrors.confirmation}
                    />
                    {needsNonce ? (
                      <div className="auth-field">
                        <label htmlFor="account-nonce">Código de confirmação do e-mail</label>
                        <input
                          id="account-nonce"
                          type="text"
                          inputMode="numeric"
                          autoComplete="one-time-code"
                          value={nonce}
                          onChange={(event) => setNonce(event.target.value)}
                          placeholder="Digite o código recebido"
                        />
                      </div>
                    ) : null}
                    <div aria-live="polite">
                      <NoticeBox notice={passwordNotice} />
                    </div>
                  </div>
                  <footer className="account-modal-foot">
                    <button type="button" className="account-modal-cancel" onClick={closeModal}>
                      Cancelar
                    </button>
                    <button type="submit" className="account-modal-save" disabled={passwordBusy}>
                      {passwordBusy ? "Salvando…" : "Salvar"}
                    </button>
                  </footer>
                </form>
              )
            ) : section === "links" ? (
              <form className="account-modal-form" onSubmit={saveLinks} noValidate>
                {modalHeader("Meus links")}
                <div className="account-modal-body account-links-body">
                  <p className="muted small account-links-subtitle">
                    Links que aparecem no seu perfil pra comunidade
                  </p>
                  {linkRows.map((row, index) => (
                    <div className="account-link-row" key={index}>
                      <div className="auth-field">
                        <span className="account-link-field-head">
                          <label htmlFor={`account-link-title-${index}`}>Título</label>
                        </span>
                        <input
                          id={`account-link-title-${index}`}
                          type="text"
                          maxLength={40}
                          placeholder="Ex.: GitHub"
                          value={row.title}
                          onChange={(event) =>
                            setLinkRows((current) =>
                              current.map((item, i) =>
                                i === index ? { ...item, title: event.target.value } : item,
                              ),
                            )
                          }
                        />
                      </div>
                      <div className="auth-field">
                        <span className="account-link-field-head">
                          <label htmlFor={`account-link-url-${index}`}>URL</label>
                        </span>
                        <input
                          id={`account-link-url-${index}`}
                          type="url"
                          inputMode="url"
                          placeholder="github.com/seu-usuario"
                          value={row.url}
                          onChange={(event) =>
                            setLinkRows((current) =>
                              current.map((item, i) =>
                                i === index ? { ...item, url: event.target.value } : item,
                              ),
                            )
                          }
                        />
                      </div>
                      <button
                        type="button"
                        className="account-link-remove"
                        aria-label={`Remover link ${row.title || index + 1}`}
                        title="Remover link"
                        onClick={() =>
                          setLinkRows((current) => current.filter((_, i) => i !== index))
                        }
                      >
                        <Icon name="trash" size={16} />
                      </button>
                    </div>
                  ))}
                  {linkRows.length < 5 ? (
                    <button
                      type="button"
                      className="account-link-add"
                      onClick={() =>
                        setLinkRows((current) => [...current, { title: "", url: "" }])
                      }
                    >
                      + Adicionar link
                    </button>
                  ) : (
                    <p className="muted small">Limite de 5 links atingido.</p>
                  )}
                  <div aria-live="polite">
                    <NoticeBox notice={linksNotice} />
                  </div>
                </div>
                <footer className="account-modal-foot">
                  <button type="button" className="account-modal-cancel" onClick={closeModal}>
                    Cancelar
                  </button>
                  <button type="submit" className="account-modal-save" disabled={linksBusy}>
                    {linksBusy ? "Salvando…" : "Salvar"}
                  </button>
                </footer>
              </form>
            ) : section === "trilhas-concluidas" ? (
              <div className="account-modal-form">
                {modalHeader("Trilhas concluídas")}
                <div className="account-modal-body">
                  {completedTracks.length ? (
                    <ul className="account-completed-list">
                      {completedTracks.map((track) => (
                        <li key={track.id} className="account-completed-card">
                          <span className="account-completed-icon" aria-hidden="true">
                            <Icon name="check" size={18} />
                          </span>
                          <span className="account-completed-text">
                            <strong>{track.title}</strong>
                            <small>
                              {track.phases} fases · {track.missionsDone}/{track.missionsTotal} missões · {track.xp.toLocaleString("pt-BR")} XP
                            </small>
                          </span>
                          <span className="account-completed-badge">Concluída</span>
                          <Link className="account-completed-open" href={track.href}>
                            Abrir trilha
                          </Link>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="muted account-completed-empty">
                      Você ainda não concluiu nenhuma trilha guiada. Conclua
                      todas as missões de uma guiada e ela aparece aqui.
                    </p>
                  )}
                  {inProgressTracks.length ? (
                    <section aria-labelledby="conta-trilhas-andamento">
                      <h3 id="conta-trilhas-andamento" className="account-completed-subtitle">
                        Em andamento
                      </h3>
                      <ul className="account-completed-list">
                        {inProgressTracks.map((track) => (
                          <li key={track.id} className="account-completed-card in-progress">
                            <span className="account-completed-text">
                              <strong>{track.title}</strong>
                              <small>
                                {track.missionsDone}/{track.missionsTotal} missões · {track.percent}%
                              </small>
                              <span
                                className="account-completed-bar"
                                role="progressbar"
                                aria-valuemin={0}
                                aria-valuemax={100}
                                aria-valuenow={track.percent}
                                aria-label={`Progresso na trilha ${track.title}: ${track.percent}%`}
                              >
                                <span style={{ width: `${track.percent}%` }} />
                              </span>
                            </span>
                            <Link className="account-completed-open" href={track.href}>
                              Continuar
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </section>
                  ) : null}
                </div>
                <footer className="account-modal-foot">
                  <button type="button" className="account-modal-cancel" onClick={closeModal}>
                    Fechar
                  </button>
                  <Link className="account-modal-save account-completed-cta" href={myTrackHref}>
                    Ir para Minha trilha
                  </Link>
                </footer>
              </div>
            ) : (
              <div className="account-modal-form">
                {modalHeader("Excluir conta")}
                <div className="account-modal-body">
                  <DeleteAccount
                    userId={userId}
                    email={email}
                    deletionConfigured={deletionConfigured}
                    turnstileConfigured={turnstileConfigured}
                    turnstileSiteKey={turnstileSiteKey}
                    autoOpen
                    onCancel={closeModal}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </main>
  );
}
