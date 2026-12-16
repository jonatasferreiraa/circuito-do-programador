import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  authCallbackDestination,
  postAuthDestination,
  postAuthDestinationWithNext,
  safeInternalNext,
} from "../lib/auth-redirect";

test("pós-login: onboarding pendente primeiro, concluído ou pulado vai ao dashboard", () => {
  assert.equal(
    postAuthDestination({ completed: false, skipped: false, configured: true }),
    "/onboarding",
  );
  assert.equal(
    postAuthDestination({ completed: true, skipped: false, configured: true }),
    "/dashboard",
  );
  assert.equal(
    postAuthDestination({ completed: false, skipped: true, configured: true }),
    "/dashboard",
  );
  // Sem migração/consulta indisponível, não prende o usuário.
  assert.equal(
    postAuthDestination({ completed: false, skipped: false, configured: false }),
    "/dashboard",
  );
});

test("callback preserva recuperação e rejeita next externo", () => {
  const pending = { completed: false, skipped: false, configured: true };
  const done = { completed: true, skipped: false, configured: true };
  assert.equal(authCallbackDestination("/dashboard", pending), "/onboarding");
  assert.equal(authCallbackDestination("/dashboard", done), "/dashboard");
  assert.equal(authCallbackDestination(null, done), "/dashboard");
  assert.equal(
    authCallbackDestination("/redefinir-senha", pending),
    "/redefinir-senha",
  );
  assert.equal(safeInternalNext("https://exemplo.com"), "/dashboard");
  assert.equal(safeInternalNext("//exemplo.com"), "/dashboard");
  assert.equal(safeInternalNext("/\\exemplo.com"), "/dashboard");
  assert.equal(safeInternalNext("/api/progress"), "/dashboard");
  assert.equal(safeInternalNext("/trilhas/tecnologia/python"), "/trilhas/tecnologia/python");
  assert.equal(safeInternalNext("/desafio"), "/desafio");
  assert.equal(authCallbackDestination("//exemplo.com", done), "/dashboard");
  assert.equal(
    authCallbackDestination("/trilhas/tecnologia/python", pending),
    "/onboarding?next=%2Ftrilhas%2Ftecnologia%2Fpython",
  );
  assert.equal(
    postAuthDestinationWithNext(done, "/trilhas/guiada?fase=fase-1-python-basico#fase-detalhe"),
    "/trilhas/guiada?fase=fase-1-python-basico#fase-detalhe",
  );
});

test("login, cadastro e confirmação usam a mesma regra de destino", () => {
  const auth = readFileSync("components/AuthPanel.tsx", "utf8");
  assert.ok(auth.includes("emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(safeNext)}`"));
  assert.match(auth, /router\.push\(await destinationForUser\(supabase, data\.user\.id\)\)/);
  assert.match(auth, /await destinationForUser\(supabase, signInData\.user\.id\)/);
  // Confirmação por código também usa a mesma regra de destino.
  assert.match(auth, /handleCodeVerified/);
  assert.match(auth, /router\.push\(await destinationForUser\(supabase, userId\)\)/);
  // Recuperação por código: o pedido passa pela rota do servidor, que
  // mantém o redirectTo antigo para links já enviados funcionarem.
  const recoveryRoute = readFileSync(
    "app/api/auth/password-recovery/request-code/route.ts",
    "utf8",
  );
  assert.match(recoveryRoute, /redirectTo: `\$\{origin\}\/auth\/callback\?next=\/redefinir-senha`/);

  const callback = readFileSync("app/auth/callback/route.ts", "utf8");
  assert.match(callback, /authCallbackDestination\(nextParam/);
  assert.match(callback, /safeInternalNext\(nextParam\)/);

  for (const page of ["app/entrar/page.tsx", "app/cadastro/page.tsx"]) {
    const source = readFileSync(page, "utf8");
    assert.match(
      source,
      /if \(session\.user\) redirect\(postAuthDestinationWithNext\(session\.onboarding, safeNext\)\);/,
      page,
    );
  }
});

test("raiz logado redireciona no servidor, deslogado vê a home pública", () => {
  const home = readFileSync("app/page.tsx", "utf8");
  assert.match(
    home,
    /if \(session\.user\) redirect\(postAuthDestination\(session\.onboarding\)\);/,
  );
  assert.match(home, /<LandingPage/);
});

test("onboarding final e pular levam ao dashboard, trilha é secundária", () => {
  const flow = readFileSync("components/OnboardingFlow.tsx", "utf8");
  assert.match(flow, /router\.push\(safeReturnTo\)/);
  const actions = flow.slice(flow.indexOf("onboarding-done-actions"));
  assert.ok(
    actions.indexOf("href={safeReturnTo}") < actions.indexOf("Ver minha trilha"),
  );
  assert.match(
    actions,
    /<Button asChild size="lg"><Link href=\{safeReturnTo\}>[\s\S]*Ir para o dashboard/,
  );
  assert.match(
    actions,
    /<Button asChild variant="ghost" size="lg"><Link href=\{myTrackHref\(\{ recommendedTrack: finished\.id \}\)\}>[\s\S]*Ver minha trilha/,
  );
});
