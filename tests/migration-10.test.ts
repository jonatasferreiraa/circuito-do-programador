import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const migration = readFileSync(
  "supabase/migrations/20261215001000_seguranca_auditoria.sql",
  "utf8",
);

test("migração 10 trava completed_at no banco sem quebrar o upsert", () => {
  // Insert força a data real; update mantém a original.
  assert.match(migration, /new\.completed_at := now\(\);/);
  assert.match(migration, /new\.completed_at := old\.completed_at;/);
  assert.match(
    migration,
    /create trigger task_progress_force_completed_at\s+before insert or update on public\.task_progress/,
  );
  // Idempotente e com search_path travado.
  assert.match(
    migration,
    /drop trigger if exists task_progress_force_completed_at/,
  );
  assert.match(migration, /create or replace function public\.force_task_completed_at\(\)/);
  assert.match(migration, /set search_path = ''/);
});

test("migração 10 normaliza antes de travar nome, avatar e links", () => {
  const normalizeAt = migration.indexOf("update public.profiles");
  const constraintAt = migration.indexOf("add constraint profiles_display_name_size");
  assert.ok(normalizeAt > -1 && constraintAt > normalizeAt);
  assert.match(
    migration,
    /add constraint profiles_display_name_size\s+check \(\s+display_name is null\s+or char_length\(btrim\(display_name\)\) between 2 and 80/,
  );
  assert.match(migration, /add constraint profiles_avatar_url_format/);
  assert.match(migration, /char_length\(avatar_url\) <= 2048/);
  assert.match(migration, /avatar_url ~ '\^https:\/\//);
  // Links: função imutável valida array, título e URL http/https.
  assert.match(
    migration,
    /create or replace function public\.profile_links_valid\(links jsonb\)\s+returns boolean\s+language sql\s+immutable/,
  );
  assert.match(migration, /jsonb_array_length\(links\) <= 5/);
  assert.match(migration, /between 1 and 60/);
  assert.match(migration, /\^https\?:\/\//);
  assert.match(
    migration,
    /add constraint profiles_profile_links_format\s+check \(public\.profile_links_valid\(profile_links\)\)/,
  );
  // Constraints recriadas de forma idempotente.
  for (const name of [
    "profiles_display_name_size",
    "profiles_avatar_url_format",
    "profiles_profile_links_format",
  ]) {
    assert.ok(
      migration.includes(`drop constraint if exists ${name};`),
      name,
    );
  }
});

test("migração 10 remove listagem pública de avatars e mantém o dono", () => {
  assert.ok(
    migration.includes(
      'drop policy if exists "avatars_select_public" on storage.objects;',
    ),
  );
  // Não recria select público; só o dono vê a própria pasta.
  assert.doesNotMatch(migration, /create policy "avatars_select_public"/);
  assert.match(
    migration,
    /create policy "avatars_select_own"\s+on storage\.objects for select\s+to authenticated\s+using \(\s+bucket_id = 'avatars'\s+and \(storage\.foldername\(name\)\)\[1\] = \(select auth\.uid\(\)\)::text/,
  );
  // Bucket continua público: a foto abre pela URL sem política de select.
  assert.match(migration, /'avatars',\s+'avatars',\s+true,/);
});
