import { NextResponse } from "next/server";
import { canCompleteInTrack } from "@/lib/progress";
import { guidedTaskIndex } from "@/lib/guided-tracks";
import { isSameOrigin, rateLimit, readJsonBody, safeError } from "@/lib/security";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/**
 * Salva ou remove uma tarefa do usuário logado.
 * Defesas em camadas:
 * - mesma origem (CSRF) e rate limit;
 * - sessão obrigatória, validada no servidor com getUser();
 * - tarefa precisa existir numa das três guiadas e respeitar a sequência
 *   daquela trilha (sem pular fases), mesmo manipulando o navegador;
 * - RLS no banco garante que cada usuário só mexe no próprio progresso;
 * - trigger no banco repete a regra da sequência.
 */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return safeError("Origem não permitida.", 403);
  if (!rateLimit(request, "progress", 60, 60_000)) {
    return safeError("Muitas ações seguidas. Aguarde um pouco.", 429);
  }

  const body = await readJsonBody(request);
  const taskId = body?.taskId;
  const completed = body?.completed;
  const entry = typeof taskId === "string" ? guidedTaskIndex.get(taskId) : undefined;
  if (typeof taskId !== "string" || typeof completed !== "boolean" || !entry) {
    return safeError("Tarefa inválida.", 400);
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return safeError("Progresso ainda não configurado neste site.", 503);

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError || !user) return safeError("Faça login para salvar seu progresso.", 401);

  const { data: rows, error: readError } = await supabase
    .from("task_progress")
    .select("task_id, completed_at")
    .eq("user_id", user.id);
  if (readError) return safeError("Não foi possível ler seu progresso agora.", 502);

  const storedIds = (rows ?? []).map((row) => row.task_id as string);

  if (completed) {
    if (!canCompleteInTrack(entry.track.phases, taskId, storedIds)) {
      return safeError("Missão bloqueada: conclua as missões anteriores e o projeto prático da fase.", 409);
    }
    const { error } = await supabase.from("task_progress").upsert(
      { user_id: user.id, task_id: taskId },
      { onConflict: "user_id,task_id" },
    );
    if (error) {
      // FK: missão ainda não existe no banco = migração 8 não rodou.
      if (error.code === "23503") {
        return safeError(
          "Configuração pendente desta trilha: o progresso dela libera depois da migração nova do banco.",
          503,
        );
      }
      return safeError("Não foi possível salvar agora. Tente de novo.", 502);
    }
  } else {
    const { error } = await supabase
      .from("task_progress")
      .delete()
      .eq("user_id", user.id)
      .eq("task_id", taskId);
    if (error) return safeError("Não foi possível atualizar agora. Tente de novo.", 502);
  }

  const { data: updated } = await supabase
    .from("task_progress")
    .select("task_id, completed_at")
    .eq("user_id", user.id)
    .order("completed_at", { ascending: true });

  return NextResponse.json({ progress: updated ?? [] });
}
