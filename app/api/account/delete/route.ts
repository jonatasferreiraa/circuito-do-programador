import { NextResponse } from "next/server";
import { AVATAR_BUCKET, isOwnAvatarPath } from "@/lib/account";
import { validateDeleteAccountInput } from "@/lib/account-deletion";
import { isAccountDeletionConfigured } from "@/lib/env";
import { isSameOrigin, rateLimit, readJsonBody, safeError } from "@/lib/security";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/**
 * Exclusão permanente da própria conta.
 *
 * Barreiras no servidor, sem confiar só no cliente:
 * 1. mesma origem + rate limit + corpo estrito (ação + código de 6 dígitos);
 * 2. sessão válida confirmada no Supabase Auth (getUser), apagando
 *    somente o usuário dessa sessão — nenhum userId vem do cliente;
 * 3. o código é conferido no Supabase Auth (verifyOtp) contra o e-mail
 *    da sessão e precisa pertencer ao mesmo usuário, antes de apagar;
 * 4. só então a service_role (variável secreta só do servidor) apaga a
 *    foto do Storage e o usuário do Auth. Perfil, progresso e metas
 *    somem em cascata (FK on delete cascade); ranking e histórico são
 *    derivados dessas tabelas, então somem junto.
 *
 * Sem SUPABASE_SERVICE_ROLE_KEY na Vercel, responde 503 com aviso
 * honesto e não apaga nada. Erros nunca vazam detalhe interno.
 */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return safeError("Origem não permitida.", 403);
  if (!rateLimit(request, "account-delete", 5, 10 * 60_000)) {
    return safeError("Muitas tentativas. Aguarde alguns minutos.", 429);
  }

  const body = await readJsonBody(request);
  const input = body ? validateDeleteAccountInput(body) : null;
  if (!input) {
    return safeError("Digite o código de 6 dígitos enviado ao seu e-mail.", 400);
  }

  if (!isAccountDeletionConfigured()) {
    return safeError(
      "A exclusão de conta ainda está em configuração: o dono do site precisa adicionar a variável secreta SUPABASE_SERVICE_ROLE_KEY na Vercel (só no servidor). Nada foi apagado.",
      503,
    );
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return safeError("Site ainda não configurado.", 503);

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError || !user) return safeError("Faça login para excluir sua conta.", 401);
  if (!user.email) {
    return safeError(
      "Sua conta não tem e-mail para receber o código. Nada foi apagado.",
      400,
    );
  }

  // Conferência do código no servidor, antes de apagar qualquer coisa.
  // O código precisa ser o enviado ao e-mail desta sessão e confirmar
  // exatamente este usuário. Código errado ou expirado não apaga nada.
  const { data: verified, error: verifyError } = await supabase.auth.verifyOtp({
    email: user.email,
    token: input.code,
    type: "email",
    options: input.captchaToken ? { captchaToken: input.captchaToken } : undefined,
  });
  if (verifyError || !verified.user || verified.user.id !== user.id) {
    const raw = `${verifyError?.code ?? ""} ${verifyError?.message ?? ""}`.toLowerCase();
    if (raw.includes("captcha")) {
      return safeError(
        "A verificação anti-robô falhou ou expirou. Complete a verificação no pop-up e tente de novo. Nada foi apagado.",
        400,
      );
    }
    if (
      raw.includes("rate limit") ||
      raw.includes("too many") ||
      raw.includes("over_request_rate_limit")
    ) {
      return safeError(
        "Muitas tentativas em pouco tempo. Aguarde alguns minutos. Nada foi apagado.",
        429,
      );
    }
    return safeError(
      "Código incorreto ou expirado. Confira os 6 dígitos ou peça um novo código. Nada foi apagado.",
      400,
    );
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return safeError("A exclusão de conta ainda está em configuração. Nada foi apagado.", 503);
  }

  // Foto enviada: apaga todos os arquivos da pasta do próprio usuário
  // antes de apagar a conta, para não deixar foto pública órfã.
  const avatarPaths = new Set<string>();
  const { data: profile } = await supabase
    .from("profiles")
    .select("avatar_path")
    .eq("id", user.id)
    .maybeSingle();
  if (profile && isOwnAvatarPath(profile.avatar_path, user.id)) {
    avatarPaths.add(profile.avatar_path);
  }

  const pageSize = 100;
  for (let offset = 0; ; offset += pageSize) {
    const { data: objects, error: listError } = await admin.storage
      .from(AVATAR_BUCKET)
      .list(user.id, { limit: pageSize, offset });
    if (listError) {
      return safeError(
        "Não foi possível concluir a exclusão agora. Nada foi apagado; tente de novo em alguns minutos.",
        503,
      );
    }
    for (const object of objects ?? []) {
      if (object.name) avatarPaths.add(`${user.id}/${object.name}`);
    }
    if (!objects || objects.length < pageSize) break;
  }

  if (avatarPaths.size) {
    const { error: removeError } = await admin.storage
      .from(AVATAR_BUCKET)
      .remove([...avatarPaths]);
    if (removeError) {
      return safeError(
        "Não foi possível concluir a exclusão agora. Nada foi apagado; tente de novo em alguns minutos.",
        503,
      );
    }
    // Se a etapa seguinte falhar, o perfil não fica apontando para
    // uma foto que já não existe.
    await supabase
      .from("profiles")
      .update({ avatar_url: null, avatar_path: null })
      .eq("id", user.id);
  }

  const { error: deleteError } = await admin.auth.admin.deleteUser(user.id, false);
  if (deleteError) {
    return safeError(
      "Não foi possível excluir a conta agora. Tente de novo em alguns minutos.",
      503,
    );
  }

  // Limpa os cookies desta sessão; o usuário já não existe no Auth.
  await supabase.auth.signOut({ scope: "local" }).catch(() => undefined);

  return NextResponse.json({ deleted: true });
}
