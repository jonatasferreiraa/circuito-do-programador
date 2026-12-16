import { NextResponse } from "next/server";
import { isTurnstileServerConfigured, turnstileSecret } from "@/lib/env";

/** Resposta de erro genérica: nunca vaza detalhes internos para o navegador. */
export function safeError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

/**
 * Proteção CSRF/origem: requisições que mudam estado só são aceitas
 * vindas da própria origem do site.
 */
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).origin === new URL(request.url).origin;
  } catch {
    return false;
  }
}

/**
 * Rate limiting básico em memória, por IP e rota.
 * Limitação honesta: em ambiente serverless cada instância tem sua memória,
 * então isto é uma primeira barreira. Ative também os limites da Vercel
 * (Firewall/WAF) e do Supabase Auth em produção.
 */
const buckets = new Map<string, { count: number; resetAt: number }>();

export function rateLimit(request: Request, route: string, limit: number, windowMs: number): boolean {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = forwarded || request.headers.get("x-real-ip") || "desconhecido";
  const key = `${route}:${ip}`;
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket || now > bucket.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  bucket.count += 1;
  return bucket.count <= limit;
}

/**
 * Verifica o token do Cloudflare Turnstile no servidor.
 * Falha fechado: se o Turnstile estiver configurado e o token for
 * inválido, ausente ou a verificação falhar, retorna false.
 */
export async function verifyTurnstile(token: unknown, request: Request): Promise<boolean> {
  if (!isTurnstileServerConfigured()) return false;
  if (typeof token !== "string" || token.length < 10 || token.length > 4096) return false;

  const form = new URLSearchParams();
  form.set("secret", turnstileSecret());
  form.set("response", token);
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (ip) form.set("remoteip", ip);

  try {
    const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: form,
      cache: "no-store",
    });
    if (!response.ok) return false;
    const data = (await response.json()) as { success?: boolean };
    return data.success === true;
  } catch {
    return false;
  }
}

export async function readJsonBody(request: Request): Promise<Record<string, unknown> | null> {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return null;
  try {
    const text = await request.text();
    if (text.length > 8192) return null;
    const parsed = JSON.parse(text) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
    return parsed as Record<string, unknown>;
  } catch {
    return null;
  }
}
