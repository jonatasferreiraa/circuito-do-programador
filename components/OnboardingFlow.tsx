"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import {
  avatarStoragePath,
  AVATAR_ACCEPT,
  AVATAR_BUCKET,
  validateAvatarFile,
  type AccountAccess,
} from "@/lib/account";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  formatNationalPhone,
  parseStoredPhone,
  type PhoneCountry,
} from "@/lib/phone";
import { PhoneField } from "./PhoneField";
import { showError, showSuccess } from "@/lib/toast";
import { OnboardingConfetti } from "./OnboardingConfetti";
import {
  ONBOARDING_SKILLS,
  STUDY_MINUTES_OPTIONS,
  recommendTrack,
  validateOnboardingAnswers,
  type OnboardingArea,
  type OnboardingGoal,
  type OnboardingSkill,
  type TrackRecommendation,
} from "@/lib/onboarding";
import { safeInternalNext } from "@/lib/auth-redirect";
import { brandHref, brandLabel, myTrackHref } from "@/lib/my-track";
import { technologyTrackMetaForSkill, technologyTrackMetasForSkills } from "@/lib/technology-track-meta";
import { Icon, type IconName } from "./Icon";
import { LogoImage } from "./Logo";
import { TechIcon } from "./TechIcon";
import { Button } from "@/components/ui/button";

interface Props {
  userId: string;
  userName: string;
  avatarUrl: string | null;
  avatarPath: string | null;
  access: AccountAccess;
  /** false = migração 7 pendente: foto avisa e não finge salvar. */
  accountConfigured: boolean;
  configured: boolean;
  returnTo?: string;
  initial: {
    goal: OnboardingGoal | null;
    area: OnboardingArea | null;
    skills: string[];
    studyMinutesPerDay: number | null;
    phone: string;
    privacyAccepted: boolean;
  };
}

const GOAL_OPTIONS: Array<{
  value: OnboardingGoal;
  title: string;
  detail: string;
  icon: IconName;
}> = [
  { value: "aprender-do-zero", title: "Aprender a programar", detail: "Estou começando e quero dar os primeiros passos com calma.", icon: "code" },
  { value: "virar-backend-python", title: "Virar back-end", detail: "Servidor e APIs com Python, Node.js, Java ou PHP.", icon: "api" },
  { value: "front-end-sites", title: "Criar sites e interfaces", detail: "Front-end, WordPress, design e páginas que as pessoas usam.", icon: "code" },
  { value: "dados-sql", title: "Trabalhar com dados", detail: "Quero dominar SQL, bancos de dados e consultas.", icon: "database" },
  { value: "criar-apis-projetos", title: "Criar projetos próprios", detail: "APIs, sites e sistemas para tirar ideias do papel.", icon: "rocket" },
  { value: "devops-docker", title: "Evoluir para DevOps", detail: "Quero aprender Docker, deploy e infraestrutura.", icon: "box" },
  { value: "primeira-vaga-junior", title: "Conseguir a primeira vaga", detail: "Quero me preparar para vagas júnior com projetos reais.", icon: "flag" },
];

const AREA_OPTIONS: Array<{
  value: OnboardingArea;
  title: string;
  detail: string;
  icon: IconName;
}> = [
  { value: "front-end", title: "Front-end", detail: "Telas, HTML, CSS, JavaScript e React.", icon: "code" },
  { value: "backend", title: "Back-end", detail: "APIs, regras de negócio e banco de dados.", icon: "api" },
  { value: "sites-design", title: "Sites e design", detail: "WordPress, Elementor, Figma e páginas para clientes.", icon: "spark" },
  { value: "dados", title: "Dados", detail: "Consultas, modelagem e organização de informações.", icon: "database" },
  { value: "full-stack", title: "Full-stack", detail: "Telas e servidor trabalhando juntos.", icon: "code" },
  { value: "devops-infra", title: "DevOps / Infra", detail: "Servidores, deploy, contêineres e monitoramento.", icon: "box" },
  { value: "automacao", title: "Automação", detail: "Scripts e tarefas repetitivas feitas pelo computador.", icon: "spark" },
  { value: "ainda-nao-sei", title: "Ainda não sei", detail: "Quero experimentar e descobrir no caminho.", icon: "trail" },
];

const STEP_TITLES = [
  { title: "O que você busca nesta jornada?", subtitle: "Escolha a opção que mais combina com seu momento atual." },
  { title: "Quais habilidades você já tem?", subtitle: "Marque tudo que você já usou alguma vez. Pode deixar vazio." },
  { title: "Em qual área você quer focar?", subtitle: "Escolha a área que melhor representa onde você quer chegar." },
  { title: "Vamos deixar seu perfil com a sua cara", subtitle: "Esse é o nome e a foto que você verá no seu painel. E-mail e telefone ficam privados." },
];

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "P";
}

export function OnboardingFlow({
  userId,
  userName,
  avatarUrl,
  avatarPath,
  access,
  accountConfigured,
  configured,
  initial,
  returnTo,
}: Props) {
  const safeReturnTo = safeInternalNext(returnTo);
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState<"next" | "back">("next");
  const [goal, setGoal] = useState<OnboardingGoal | null>(initial.goal);
  const [area, setArea] = useState<OnboardingArea | null>(initial.area);
  const [skills, setSkills] = useState<OnboardingSkill[]>(
    initial.skills.filter((skill): skill is OnboardingSkill =>
      (ONBOARDING_SKILLS as readonly string[]).includes(skill),
    ),
  );
  const [search, setSearch] = useState("");
  const [displayName, setDisplayName] = useState(userName);
  const [minutes, setMinutes] = useState(initial.studyMinutesPerDay ?? 60);
  const initialPhone = parseStoredPhone(initial.phone || null);
  const [phoneCountry, setPhoneCountry] = useState<PhoneCountry>(initialPhone.country);
  const [phone, setPhone] = useState(() =>
    formatNationalPhone(initialPhone.country, initialPhone.national),
  );
  const [phoneConsent, setPhoneConsent] = useState(Boolean(initial.phone));
  const [privacyAccepted, setPrivacyAccepted] = useState(initial.privacyAccepted);
  const [privacyError, setPrivacyError] = useState("");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [photoRemovedFor, setPhotoRemovedFor] = useState<string | null>(null);
  const [hasUploadedPhoto, setHasUploadedPhoto] = useState(Boolean(avatarPath));
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoNotice, setPhotoNotice] = useState<{
    kind: "error" | "success" | "warning";
    text: string;
  } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const socialOnly = access.kind === "social";
  const socialLabel = access.socialLabel ?? "Google";
  const shownAvatar =
    previewUrl ?? (photoRemovedFor && photoRemovedFor === avatarUrl ? null : avatarUrl);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [warning, setWarning] = useState("");
  // Avisos viram notificação no canto inferior direito.
  useEffect(() => { if (error) showError(error); }, [error]);
  useEffect(() => { if (warning) showError(warning); }, [warning]);
  useEffect(() => {
    if (!photoNotice) return;
    if (photoNotice.kind === "success") showSuccess(photoNotice.text);
    else showError(photoNotice.text);
  }, [photoNotice]);
  const [finished, setFinished] = useState<TrackRecommendation | null>(null);

  const filteredSkills = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return [...ONBOARDING_SKILLS];
    return ONBOARDING_SKILLS.filter((skill) => skill.toLowerCase().includes(term));
  }, [search]);

  const canContinue =
    step === 0
      ? Boolean(goal)
      : step === 1
        ? true
        : step === 2
          ? Boolean(area)
          : displayName.trim().length >= 2;

  function go(nextStep: number) {
    setDirection(nextStep > step ? "next" : "back");
    setError("");
    setStep(nextStep);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function toggleSkill(skill: OnboardingSkill) {
    setSkills((current) =>
      current.includes(skill) ? current.filter((item) => item !== skill) : [...current, skill],
    );
  }

  async function uploadPhoto(file: File) {
    setPhotoNotice(null);
    if (!accountConfigured) {
      setPhotoNotice({
        kind: "warning",
        text: "Foto ainda não disponível agora. Você pode concluir sem foto e adicionar depois na página Conta.",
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
    setPhotoBusy(true);
    const path = avatarStoragePath(userId, validation.kind, crypto.randomUUID());
    try {
      const { error: uploadError } = await supabase.storage
        .from(AVATAR_BUCKET)
        .upload(path, file, { contentType: file.type, upsert: false, cacheControl: "3600" });
      if (uploadError) {
        URL.revokeObjectURL(objectUrl);
        setPhotoNotice({
          kind: "error",
          text: "Não foi possível enviar a foto. Confira o arquivo e tente de novo, ou conclua sem foto.",
        });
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
        URL.revokeObjectURL(objectUrl);
        setPhotoNotice({
          kind: "error",
          text: data?.error ?? "Não foi possível salvar a foto. Você pode concluir sem foto.",
        });
        return;
      }
      setPreviewUrl((current) => {
        if (current) URL.revokeObjectURL(current);
        return objectUrl;
      });
      setPhotoRemovedFor(null);
      setHasUploadedPhoto(true);
      setPhotoNotice({ kind: "success", text: "Foto salva no seu perfil." });
      router.refresh();
    } catch {
      URL.revokeObjectURL(objectUrl);
      setPhotoNotice({
        kind: "error",
        text: "Falha de conexão ao enviar a foto. Você pode concluir sem foto.",
      });
    } finally {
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
      setPreviewUrl((current) => {
        if (current) URL.revokeObjectURL(current);
        return null;
      });
      setPhotoRemovedFor(avatarUrl);
      setHasUploadedPhoto(false);
      setPhotoNotice({ kind: "success", text: "Foto removida." });
      router.refresh();
    } catch {
      setPhotoNotice({ kind: "error", text: "Falha de conexão. Tente de novo." });
    } finally {
      setPhotoBusy(false);
    }
  }

  async function skip() {
    setBusy(true);
    setError("");
    try {
      await fetch("/api/onboarding", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "skip" }),
      });
    } catch {
      // Pular nunca prende o usuário, mesmo se salvar falhar.
    } finally {
      router.push(safeReturnTo);
      router.refresh();
    }
  }

  async function finish() {
    if (!goal || !area) return;
    if (!privacyAccepted) {
      setPrivacyError(
        "Para concluir, marque que você leu e aceita a Política de Privacidade.",
      );
      setError("Falta aceitar a Política de Privacidade para concluir.");
      return;
    }
    const phoneDigits = phone.replace(/\D/g, "");
    const answers = {
      goal,
      area,
      skills,
      displayName,
      studyMinutesPerDay: minutes,
      phone: phoneDigits ? `+${phoneCountry.dial}${phoneDigits}` : "",
      phoneCountry: phoneCountry.code,
      phoneConsent,
      privacyAccepted,
    };
    const validated = validateOnboardingAnswers(answers);
    if (!validated) {
      setError(
        phone.trim() && !phoneConsent
          ? "Para salvar o telefone, marque a autorização. Ou apague o telefone e continue sem ele."
          : `Confira nome e telefone. O telefone é opcional e precisa ser válido para ${phoneCountry.name}.`,
      );
      return;
    }
    const recommendation = recommendTrack(validated);
    setBusy(true);
    setError("");
    setWarning("");
    try {
      const response = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "complete", answers }),
      });
      const data = (await response.json().catch(() => null)) as {
        recommendation?: TrackRecommendation;
        error?: string;
        warning?: string;
      } | null;
      if (!response.ok) {
        setWarning(
          data?.error ??
            "Não foi possível salvar agora, mas sua recomendação já está pronta abaixo.",
        );
        setFinished(recommendation);
        return;
      }
      if (data?.warning) setWarning(data.warning);
      setFinished(data?.recommendation ?? recommendation);
    } catch {
      setWarning("Falha de conexão ao salvar. Sua recomendação está pronta e você pode seguir para a trilha.");
      setFinished(recommendation);
    } finally {
      setBusy(false);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  if (finished) {
    return (
      <main className="onboarding-page onboarding-done-page">
        <OnboardingConfetti />
        <section className="onboarding-done" aria-labelledby="onboarding-pronto">
          <span className="onboarding-done-orb" aria-hidden="true">
            <span className="onboarding-done-ring" />
            {shownAvatar ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={shownAvatar} alt="" width={132} height={132} referrerPolicy="no-referrer" />
            ) : (
              <span className="onboarding-done-initials">{initials(displayName)}</span>
            )}
          </span>
          <p className="onboarding-configured-seal">
            <Icon name="check" size={16} /> Perfil configurado
          </p>
          <h1 id="onboarding-pronto">Tudo pronto!</h1>
          <p className="onboarding-done-lead">
            Sua área recomendada é <strong>{finished.area}</strong> e sua trilha é{" "}
            <strong>{finished.title}</strong>. {finished.focus}
          </p>
          <article className="onboarding-recommendation-card">
            <p className="eyebrow">Por que esta trilha</p>
            <p>{finished.explanation}</p>
            <p>
              <strong>Primeiro foco:</strong> {finished.firstFocus}
            </p>
            <p className="muted small">
              Ritmo escolhido: {minutes} min por dia · meta sugerida de{" "}
              {finished.suggestedDailyGoal} missão(ões) por dia e{" "}
              {finished.suggestedWeeklyGoal} por semana. As missões continuam em
              ordem, sem pular fase.
            </p>
          </article>
          <div className="onboarding-tech-shortcuts" aria-label="Tecnologias que você marcou no onboarding">
            {technologyTrackMetasForSkills(skills).map((track) => (
              <Link
                key={track.slug}
                href={`/trilhas/tecnologia/${track.slug}`}
                className="chip tech-related-chip"
                style={{ "--accent": track.accent } as CSSProperties}
              >
                <TechIcon slug={track.slug} size={16} /> {track.title}
              </Link>
            ))}
          </div>
          <div className="onboarding-done-actions">
            <Button asChild size="lg"><Link href={safeReturnTo}>
              {safeReturnTo === "/dashboard" ? "Ir para o dashboard" : "Continuar para a trilha"} <span aria-hidden="true">→</span>
            </Link></Button>
            <Button asChild variant="ghost" size="lg"><Link href={myTrackHref({ recommendedTrack: finished.id })}>
              Ver minha trilha
            </Link></Button>
          </div>
        </section>
      </main>
    );
  }

  const heading = STEP_TITLES[step];

  return (
    <main className="onboarding-page">
      <header className="onboarding-top">
        {/* Onboarding só existe logado: a logo leva ao painel, não à home. */}
        <Link href={brandHref(true)} className="onboarding-brand" aria-label={brandLabel(true)}>
          <LogoImage width={146} />
        </Link>
        <span className="onboarding-step-pill">Pergunta {step + 1} de 4</span>
        <div className="onboarding-segments" aria-label={`Progresso: pergunta ${step + 1} de 4`}>
          {[0, 1, 2, 3].map((index) => (
            <span key={index} className={index <= step ? "filled" : ""} />
          ))}
        </div>
      </header>

      <section
        key={step}
        className={`onboarding-step onboarding-step-${direction}`}
        aria-labelledby="onboarding-titulo"
      >
        <h1 id="onboarding-titulo">{heading.title}</h1>
        <p className="onboarding-subtitle">{heading.subtitle}</p>

        {!configured ? (
          <p className="onboarding-config-warning" role="status">
            O salvamento do onboarding ainda está em configuração neste site.
            Você pode responder e ver sua recomendação, ou pular por agora.
          </p>
        ) : null}

        {step === 0 ? (
          <div className="onboarding-options" role="radiogroup" aria-label="Objetivo principal">
            {GOAL_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                role="radio"
                aria-checked={goal === option.value}
                className={`onboarding-option${goal === option.value ? " selected" : ""}`}
                onClick={() => setGoal(option.value)}
              >
                <span className="onboarding-option-icon">
                  <Icon name={option.icon} size={22} />
                </span>
                <span className="onboarding-option-text">
                  <strong>{option.title}</strong>
                  <small>{option.detail}</small>
                </span>
                <span className="onboarding-radio" aria-hidden="true">
                  {goal === option.value ? <Icon name="check" size={14} /> : null}
                </span>
              </button>
            ))}
          </div>
        ) : null}

        {step === 1 ? (
          <div className="onboarding-skills">
            <label className="onboarding-search">
              <span className="sr-only">Buscar tecnologia</span>
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Buscar tecnologia (ex.: Python, SQL, Figma)"
                autoComplete="off"
              />
            </label>
            <p className="onboarding-skill-count" aria-live="polite">
              {skills.length === 0
                ? "Nenhuma selecionada. Tudo bem, dá para começar do zero."
                : `${skills.length} habilidade(s) selecionada(s)`}
            </p>
            <div className="onboarding-chips" role="group" aria-label="Habilidades atuais">
              {filteredSkills.map((skill) => {
                const selected = skills.includes(skill);
                return (
                  <button
                    key={skill}
                    type="button"
                    aria-pressed={selected}
                    className={`onboarding-chip${selected ? " selected" : ""}`}
                    onClick={() => toggleSkill(skill)}
                  >
                    <span className="onboarding-chip-initial" aria-hidden="true">
                      {technologyTrackMetaForSkill(skill) ? (
                        <TechIcon slug={technologyTrackMetaForSkill(skill)!.slug} size={17} />
                      ) : (
                        skill.slice(0, 1)
                      )}
                    </span>
                    {skill}
                    {selected ? <Icon name="check" size={14} /> : null}
                  </button>
                );
              })}
              {filteredSkills.length === 0 ? (
                <p className="muted">Nenhuma tecnologia encontrada para essa busca.</p>
              ) : null}
            </div>
          </div>
        ) : null}

        {step === 2 ? (
          <div className="onboarding-options" role="radiogroup" aria-label="Área de foco">
            {AREA_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                role="radio"
                aria-checked={area === option.value}
                className={`onboarding-option${area === option.value ? " selected" : ""}`}
                onClick={() => setArea(option.value)}
              >
                <span className="onboarding-option-icon">
                  <Icon name={option.icon} size={22} />
                </span>
                <span className="onboarding-option-text">
                  <strong>{option.title}</strong>
                  <small>{option.detail}</small>
                </span>
                <span className="onboarding-radio" aria-hidden="true">
                  {area === option.value ? <Icon name="check" size={14} /> : null}
                </span>
              </button>
            ))}
          </div>
        ) : null}

        {step === 3 ? (
          <div className="onboarding-profile-card">
            <span className="onboarding-avatar-wrap">
              <span className="onboarding-profile-avatar" aria-hidden="true">
                {shownAvatar ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={shownAvatar} alt="" width={116} height={116} referrerPolicy="no-referrer" />
                ) : (
                  <span>{initials(displayName)}</span>
                )}
              </span>
              {!socialOnly ? (
                <button
                  type="button"
                  className="onboarding-avatar-camera"
                  aria-label={hasUploadedPhoto ? "Trocar foto" : "Enviar foto"}
                  title={hasUploadedPhoto ? "Trocar foto" : "Enviar foto"}
                  disabled={photoBusy}
                  onClick={() => fileRef.current?.click()}
                >
                  <Icon name="camera" size={18} />
                </button>
              ) : null}
            </span>
            {socialOnly ? (
              <p className="muted small onboarding-avatar-note">
                Sua foto é gerenciada pelo {socialLabel}. Para trocar, altere
                a foto na sua conta {socialLabel}.
              </p>
            ) : (
              <>
                <p className="muted small onboarding-avatar-note">
                  Foto opcional, em círculo no seu perfil. JPG, PNG ou WebP,
                  até 2 MB. Você pode concluir sem foto.
                </p>
                <div className="onboarding-photo-actions">
                  <Button variant="ghost" className="onboarding-photo-button" type="button" disabled={photoBusy} onClick={() => fileRef.current?.click()}
                  >
                    {photoBusy
                      ? "Enviando…"
                      : hasUploadedPhoto
                        ? "Trocar foto"
                        : "Enviar foto"}
                  </Button>
                  {hasUploadedPhoto ? (
                    <Button variant="ghost" className="onboarding-photo-button onboarding-photo-remove" type="button" disabled={photoBusy} onClick={removePhoto}>
                      Remover foto
                    </Button>
                  ) : null}
                </div>
                <input
                  ref={fileRef}
                  type="file"
                  accept={AVATAR_ACCEPT}
                  className="account-file-input"
                  aria-label="Escolher foto de perfil"
                  disabled={photoBusy}
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) void uploadPhoto(file);
                  }}
                />
              </>
            )}
            <div className="auth-field">
              <label htmlFor="onboarding-name">Nome de exibição</label>
              <input
                id="onboarding-name"
                type="text"
                value={displayName}
                onChange={(event) => setDisplayName(event.target.value)}
                autoComplete="name"
                maxLength={80}
                required
              />
            </div>

            <fieldset className="onboarding-minutes">
              <legend>Quanto tempo por dia você quer estudar?</legend>
              <div>
                {STUDY_MINUTES_OPTIONS.map((option) => (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={minutes === option}
                    className={`chip${minutes === option ? " active" : ""}`}
                    onClick={() => setMinutes(option)}
                  >
                    {option === 60 ? "1h" : option === 90 ? "1h30" : option === 120 ? "2h" : "30 min"}
                  </button>
                ))}
              </div>
            </fieldset>

            <div className="auth-field">
              <label htmlFor="onboarding-phone">Telefone (opcional)</label>
              <PhoneField
                id="onboarding-phone"
                country={phoneCountry}
                onCountryChange={setPhoneCountry}
                value={phone}
                onChange={setPhone}
                describedBy="onboarding-phone-hint"
              />
              <span className="auth-field-hint" id="onboarding-phone-hint">
                Só usamos para avisos importantes da sua conta, se você autorizar. Fica privado e nunca aparece no ranking.
              </span>
            </div>

            {phone.trim() ? (
              <label className="onboarding-consent">
                <input
                  type="checkbox"
                  checked={phoneConsent}
                  onChange={(event) => setPhoneConsent(event.target.checked)}
                />
                <span>Autorizo guardar meu telefone para avisos da conta. Posso remover depois refazendo o onboarding.</span>
              </label>
            ) : null}

            <div className="onboarding-privacy">
              <label className="onboarding-consent">
                <input
                  type="checkbox"
                  checked={privacyAccepted}
                  aria-invalid={privacyError ? true : undefined}
                  aria-describedby={privacyError ? "onboarding-privacy-error" : undefined}
                  onChange={(event) => {
                    setPrivacyAccepted(event.target.checked);
                    if (event.target.checked) {
                      setPrivacyError("");
                      setError("");
                    }
                  }}
                />
                <span>
                  Li e aceito a{" "}
                  <a href="/privacidade" target="_blank" rel="noopener noreferrer">
                    Política de Privacidade
                  </a>
                  .
                </span>
              </label>
              {privacyError ? (
                <span className="auth-field-error" id="onboarding-privacy-error" role="alert">
                  {privacyError}
                </span>
              ) : null}
            </div>
          </div>
        ) : null}

      </section>

      <footer className="onboarding-footer">
        <div className="onboarding-footer-inner">
          {step > 0 ? (
            <Button variant="ghost" className="onboarding-back" type="button" onClick={() => go(step - 1)} disabled={busy}>
              ← Voltar
            </Button>
          ) : (
            <Button variant="ghost" className="onboarding-back" type="button" onClick={skip} disabled={busy}>
              Pular por agora
            </Button>
          )}
          {step > 0 ? (
            <button type="button" className="onboarding-skip" onClick={skip} disabled={busy}>
              Pular por agora
            </button>
          ) : (
            <span />
          )}
          {step < 3 ? (
            <Button size="lg" className="onboarding-continue" type="button" disabled={!canContinue || busy} onClick={() => go(step + 1)}
            >
              Continuar <span aria-hidden="true">→</span>
            </Button>
          ) : (
            <Button size="lg" className="onboarding-continue" type="button" disabled={!canContinue || busy} onClick={finish}>
              {busy ? "Salvando…" : "Concluir"} <span aria-hidden="true">→</span>
            </Button>
          )}
        </div>
      </footer>
    </main>
  );
}
