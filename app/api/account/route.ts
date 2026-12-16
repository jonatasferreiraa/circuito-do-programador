import { NextResponse } from "next/server";
import {
  accountAccess,
  avatarPublicUrl,
  AVATAR_BUCKET,
  isOwnAvatarPath,
  validateAccountProfile,
  validateProfileLinks,
} from "@/lib/account";
import { publicEnv } from "@/lib/env";
import { isSameOrigin, rateLimit, readJsonBody, safeError } from "@/lib/security";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/**
 * Configurar conta: nome, tecnologias expert e foto de perfil.
 * Mesma origem + rate limit + sessão no servidor + validação estrita + RLS.
 * A senha NÃO passa por aqui: a troca é direto no Supabase Auth pelo
 * cliente oficial, com senha atual (e código de reautenticação se o
 * projeto exigir). Foto/senha só para conta com identidade e-mail/senha;
 * conta só social é recusada também no servidor.
 * Sem a migração 7, nome ainda salva e a resposta avisa o que ficou
 * pendente (expert/foto), sem fingir que salvou tudo.
 */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return safeError("Origem não permitida.", 403);
  if (!rateLimit(request, "account", 30, 60_000)) {
    return safeError("Muitas ações seguidas. Aguarde um pouco.", 429);
  }

  const body = await readJsonBody(request);
  if (!body) return safeError("Requisição inválida.", 400);

  const supabase = await createSupabaseServerClient();
  if (!supabase) return safeError("Site ainda não configurado.", 503);

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError || !user) return safeError("Faça login para configurar sua conta.", 401);

  const access = accountAccess({
    appMetadata: user.app_metadata,
    identities: user.identities,
  });
  const now = new Date().toISOString();

  if (body.action === "profile") {
    const profile = validateAccountProfile(body);
    if (!profile) return safeError("Confira o nome e as tecnologias e tente de novo.", 400);

    const phoneFields =
      profile.phone === undefined
        ? {}
        : { phone: profile.phone, phone_consent_at: profile.phone ? now : null };
    const { error } = await supabase.from("profiles").upsert(
      {
        id: user.id,
        display_name: profile.displayName,
        expert_technologies: profile.expertTechnologies,
        expert_technologies_updated_at: now,
        ranking_opt_in: true,
        ...phoneFields,
      },
      { onConflict: "id" },
    );
    if (!error) return NextResponse.json({ saved: true });

    // Antes da migração 11, o banco só aceita telefone brasileiro.
    // Salva o resto do perfil e avisa que o telefone ficou para depois.
    if (profile.phone && !profile.phone.startsWith("+55")) {
      const withoutPhone = await supabase.from("profiles").upsert(
        {
          id: user.id,
          display_name: profile.displayName,
          expert_technologies: profile.expertTechnologies,
          expert_technologies_updated_at: now,
          ranking_opt_in: true,
        },
        { onConflict: "id" },
      );
      if (!withoutPhone.error) {
        return NextResponse.json({
          saved: true,
          partial: true,
          warning:
            "Perfil salvo, mas o telefone de outro país ainda não foi salvo. Ele passa a salvar depois de uma atualização do site. Tente adicionar de novo mais tarde.",
        });
      }
    }

    // Sem a migração 7 as colunas expert não existem: salva só o nome e
    // avisa com honestidade, sem prender o usuário.
    const fallback = await supabase.from("profiles").upsert(
      {
        id: user.id,
        display_name: profile.displayName,
        ranking_opt_in: true,
        ...phoneFields,
      },
      { onConflict: "id" },
    );
    if (fallback.error) {
      // Sem a migração 3 nem a coluna de telefone existe: salva só o nome.
      const nameOnly = await supabase.from("profiles").upsert(
        { id: user.id, display_name: profile.displayName, ranking_opt_in: true },
        { onConflict: "id" },
      );
      if (nameOnly.error) {
        return safeError("Não foi possível salvar agora. Tente de novo em alguns minutos.", 503);
      }
    }
    return NextResponse.json({
      saved: true,
      partial: true,
      warning:
        "Nome salvo. As tecnologias expert ainda não estão disponíveis: o dono do site precisa rodar a migração 7 no Supabase.",
    });
  }

  if (body.action === "avatar" || body.action === "remove-avatar") {
    if (!access.canChangePhoto) {
      return safeError(
        `Conta só com ${access.socialLabel ?? "provedor social"} usa a foto do ${access.socialLabel ?? "provedor"}. Para trocar a foto aqui, entre com e-mail e senha.`,
        403,
      );
    }

    const { data: current } = await supabase
      .from("profiles")
      .select("avatar_path")
      .eq("id", user.id)
      .maybeSingle();
    const previousPath =
      current && typeof current.avatar_path === "string" ? current.avatar_path : null;

    if (body.action === "remove-avatar") {
      const { error } = await supabase.from("profiles").upsert(
        { id: user.id, avatar_url: null, avatar_path: null, ranking_opt_in: true },
        { onConflict: "id" },
      );
      if (error) {
        return safeError(
          "Remover a foto ainda não está disponível: o dono do site precisa rodar a migração 7 no Supabase.",
          503,
        );
      }
      if (previousPath && isOwnAvatarPath(previousPath, user.id)) {
        await supabase.storage.from(AVATAR_BUCKET).remove([previousPath]);
      }
      return NextResponse.json({ removed: true });
    }

    const path = body.path;
    if (!isOwnAvatarPath(path, user.id)) {
      return safeError("Foto inválida. Envie a imagem de novo.", 400);
    }
    // A URL pública é montada no servidor a partir do caminho validado;
    // o navegador nunca manda URL pronta para gravar no perfil.
    const avatarUrl = avatarPublicUrl(publicEnv.supabaseUrl, path);
    const { error } = await supabase.from("profiles").upsert(
      { id: user.id, avatar_url: avatarUrl, avatar_path: path, ranking_opt_in: true },
      { onConflict: "id" },
    );
    if (error) {
      // Não deixa arquivo órfão se o perfil não salvou.
      await supabase.storage.from(AVATAR_BUCKET).remove([path]);
      return safeError(
        "Foto ainda não disponível: o dono do site precisa rodar a migração 7 no Supabase.",
        503,
      );
    }
    if (previousPath && previousPath !== path && isOwnAvatarPath(previousPath, user.id)) {
      await supabase.storage.from(AVATAR_BUCKET).remove([previousPath]);
    }
    return NextResponse.json({ saved: true, avatarUrl });
  }

  if (body.action === "links") {
    const links = validateProfileLinks(body.links);
    if (!links) {
      return safeError(
        "Confira os links: até 5, com título curto e URL válida (http ou https).",
        400,
      );
    }
    const { error } = await supabase.from("profiles").upsert(
      { id: user.id, profile_links: links, ranking_opt_in: true },
      { onConflict: "id" },
    );
    if (error) {
      return safeError(
        "Links ainda não disponíveis: o dono do site precisa rodar a migração 9 no Supabase.",
        503,
      );
    }
    return NextResponse.json({ saved: true, links });
  }

  return safeError("Ação inválida.", 400);
}
