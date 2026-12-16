import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

test("sair pede confirmação em pop-up antes de encerrar a sessão", () => {
  const button = readFileSync(
    new URL("../components/LogoutButton.tsx", import.meta.url),
    "utf8",
  );
  const profile = readFileSync(
    new URL("../components/ProfileMenu.tsx", import.meta.url),
    "utf8",
  );
  const account = readFileSync(
    new URL("../components/AccountSettings.tsx", import.meta.url),
    "utf8",
  );

  assert.match(profile, /<LogoutButton[^>]*label="Sair da plataforma"/);
  assert.match(account, /<LogoutButton[\s\S]*label="Sair da plataforma"/);
  assert.match(button, /onClick=\{\(\) => setOpen\(true\)\}/);
  assert.match(button, /role="dialog"/);
  assert.match(button, /aria-modal="true"/);
  assert.match(button, /Sair da plataforma\?/);
  assert.match(button, /Você pode entrar de novo a qualquer momento/);
  assert.match(button, /Seu progresso\s+continua salvo/);
  assert.match(button, /logout-confirm-icon/);
  assert.match(button, /logout-confirm-close/);
  assert.match(button, />\s*Cancelar\s*</);
  assert.match(button, /busy \? \(\s*"Saindo…"/);
  assert.match(button, /<Icon name="logout" size=\{18\} \/>\s*Sair/);
  assert.match(button, /event\.key === "Escape"/);
  assert.match(button, /event\.target === event\.currentTarget/);
  assert.match(button, /event\.key !== "Tab"/);
  assert.match(button, /cancelRef\.current\?\.focus\(\)/);
  assert.match(button, /triggerRef\.current\?\.focus\(\)/);
  assert.match(button, /fetch\("\/api\/auth\/logout"/);
  assert.match(button, /credentials: "same-origin"/);
  assert.match(button, /if \(!response\.ok\)/);
  assert.match(button, /showError\("Não foi possível sair agora/);
  assert.match(button, /onPointerDown=\{\(event\) => event\.stopPropagation\(\)\}/);
  assert.match(button, /logout-confirm-submit/);
  assert.match(profile, /closest\("\.logout-confirm-overlay"\)/);
  assert.match(button, /window\.location\.assign\("\/"\)/);
  const css = readFileSync(
    new URL("../app/globals-account.css", import.meta.url),
    "utf8",
  );
  assert.match(css, /\.logout-confirm-modal \{[\s\S]*?border-color: rgba\(244, 63, 94/);
  assert.match(css, /\.logout-confirm-content \{[\s\S]*?text-align: center;/);
  assert.match(css, /\.logout-confirm-icon \{[\s\S]*?border-radius: 50%;/);
  assert.match(css, /\.logout-confirm-actions \{[\s\S]*?flex-wrap: nowrap;/);
  assert.match(css, /\.logout-confirm-submit \{[\s\S]*?background: #f43f5e;/);
  const route = readFileSync(
    new URL("../app/api/auth/logout/route.ts", import.meta.url),
    "utf8",
  );
  assert.match(route, /const \{ error \} = await supabase\.auth\.signOut\(\)/);
  assert.match(route, /if \(error\) return safeError/);
});
