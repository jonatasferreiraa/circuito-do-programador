import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { guidedTracks, guidedTrackById } from "../lib/guided-tracks";
import {
  guidedPhaseHref,
  guidedTrackIdForRecommendation,
  guidedTrackMetas,
  GUIDED_TOTAL_MISSIONS,
} from "../lib/guided-track-meta";
import {
  phaseCompletionCelebration,
  phaseTimeline,
  taskCourse,
  timelineFillPercent,
} from "../lib/guided-track";
import { canCompleteInTrack } from "../lib/progress";
import { guidedTrackSummaries, totalGuidedXp } from "../lib/guided-progress";
import { technologyTracks } from "../lib/technology-tracks";
import { phases as backendPhases, PHASE_BONUS_XP } from "../lib/roadmap";

function read(path: string) {
  return readFileSync(new URL(path, import.meta.url), "utf8");
}

test("só três guiadas: Front-end, Back-end atual e DevOps", () => {
  assert.deepEqual(
    guidedTracks.map((track) => track.id),
    ["front-end", "back-end", "devops"],
  );
  const backend = guidedTrackById("back-end")!;
  assert.equal(backend.href, "/trilhas/guiada");
  assert.deepEqual(
    backend.phases.map((phase) => phase.id),
    backendPhases.map((phase) => phase.id),
  );
  assert.equal(
    backend.phases.flatMap((phase) => phase.tasks).length,
    53,
  );
  for (const track of guidedTracks) {
    assert.ok(track.phases.length >= 5, track.id);
    for (const phase of track.phases) {
      const last = phase.tasks[phase.tasks.length - 1];
      assert.equal(last.kind, "project", `${track.id} fase ${phase.number}`);
      assert.equal(last.xp, 100);
    }
  }
  assert.equal(GUIDED_TOTAL_MISSIONS, 113);
  // Metadados públicos batem com as definições completas.
  for (const meta of guidedTrackMetas) {
    const track = guidedTrackById(meta.id)!;
    assert.equal(meta.phaseCount, track.phases.length, meta.id);
    assert.equal(
      meta.missionCount,
      track.phases.flatMap((phase) => phase.tasks).length,
      meta.id,
    );
    assert.equal(
      meta.courseCount,
      track.phases.reduce((sum, phase) => sum + phase.courses.length, 0),
      meta.id,
    );
  }
});

test("cursos das guiadas novas vêm do catálogo verificado, sem inventar", () => {
  const catalogUrls = new Set(
    technologyTracks.flatMap((track) => track.resources.map((r) => r.url)),
  );
  for (const track of guidedTracks) {
    if (track.id === "back-end") continue;
    for (const phase of track.phases) {
      for (const course of phase.courses) {
        assert.ok(catalogUrls.has(course.url), course.url);
        assert.ok(course.badge.length > 0, course.name);
      }
    }
  }
});

test("mapeamento da recomendação para as três guiadas", () => {
  assert.equal(guidedTrackIdForRecommendation("front-end-web"), "front-end");
  assert.equal(
    guidedTrackIdForRecommendation("sites-design-ferramentas"),
    "front-end",
  );
  assert.equal(guidedTrackIdForRecommendation("devops-deploy-docker"), "devops");
  for (const focus of [
    "python-do-zero",
    "backend-python-apis",
    "dados-sql-python",
    "backend-primeira-vaga",
    "ponte-full-stack-backend",
    null,
  ] as const) {
    assert.equal(guidedTrackIdForRecommendation(focus), "back-end");
  }
  assert.equal(guidedPhaseHref("devops", 3), "/trilhas/guiada/devops/fase/3");
});

test("linha do tempo reflete estados reais e fase bloqueada não abre", () => {
  const front = guidedTrackById("front-end")!;
  const empty = phaseTimeline([], front.phases);
  assert.deepEqual(
    empty.map((item) => item.status),
    ["current", "locked", "locked", "locked", "locked"],
  );
  assert.equal(timelineFillPercent([], front.phases), 0);

  const phase1 = front.phases[0].tasks.map((task) => ({ task_id: task.id, completed_at: "2026-12-15T12:00:00Z" }));
  const afterPhase1 = phaseTimeline(phase1, front.phases);
  assert.deepEqual(
    afterPhase1.map((item) => item.status),
    ["complete", "current", "locked", "locked", "locked"],
  );
  assert.equal(afterPhase1[1].lockedHint, null);
  assert.equal(afterPhase1[2].lockedHint, "Conclua a Fase 2 para liberar");

  // Progresso de uma guiada não destrava outra.
  const devops = guidedTrackById("devops")!;
  assert.equal(phaseTimeline(phase1, devops.phases)[0].status, "current");
  assert.equal(
    canCompleteInTrack(devops.phases, devops.phases[1].tasks[0].id, new Set()),
    false,
  );
  assert.equal(
    canCompleteInTrack(front.phases, front.phases[1].tasks[0].id, new Set()),
    false,
  );
  assert.equal(
    canCompleteInTrack(
      front.phases,
      front.phases[1].tasks[0].id,
      new Set(phase1.map((record) => record.task_id)),
    ),
    true,
  );

  // Desmarcar rebloqueia sem apagar o salvo.
  const partial = phaseTimeline(phase1.slice(0, -1), front.phases);
  assert.equal(partial[0].status, "current");
  assert.equal(partial[1].status, "locked");
});

test("celebração só na transição real de concluir a fase", () => {
  const front = guidedTrackById("front-end")!;
  const phase1 = front.phases[0].tasks;
  const before = phase1.slice(0, -1).map((task) => ({ task_id: task.id, completed_at: "2026-12-15T12:00:00Z" }));
  const after = phase1.map((task) => ({ task_id: task.id, completed_at: "2026-12-15T12:00:00Z" }));
  const party = phaseCompletionCelebration(before, after, true, front.phases);
  assert.ok(party);
  assert.equal(party.completedPhase.number, 1);
  assert.equal(party.nextPhase?.number, 2);
  assert.equal(party.xpGained, 100 + PHASE_BONUS_XP);

  // Desmarcar, revisitar ou falhar não celebra.
  assert.equal(phaseCompletionCelebration(after, before, false, front.phases), null);
  assert.equal(phaseCompletionCelebration(after, after, true, front.phases), null);

  // Última fase: trilha concluída, sem próxima inventada.
  const all = front.phases.flatMap((phase) => phase.tasks);
  const almost = all.slice(0, -1).map((task) => ({ task_id: task.id, completed_at: "2026-12-15T12:00:00Z" }));
  const done = all.map((task) => ({ task_id: task.id, completed_at: "2026-12-15T12:00:00Z" }));
  const finale = phaseCompletionCelebration(almost, done, true, front.phases);
  assert.equal(finale?.nextPhase, null);
  assert.equal(finale?.completedPhase.number, front.phases.length);
});

test("XP total soma missões válidas das três guiadas sem duplicar", () => {
  const front = guidedTrackById("front-end")!;
  const backend = guidedTrackById("back-end")!;
  const records = [
    ...front.phases[0].tasks.map((task) => ({ task_id: task.id, completed_at: "2026-12-15T12:00:00Z" })),
    { task_id: backend.phases[0].tasks[0].id, completed_at: "2026-12-15T12:00:00Z" },
    // Fora de ordem: não conta.
    { task_id: backend.phases[2].tasks[0].id, completed_at: "2026-12-15T12:00:00Z" },
  ];
  const frontXp =
    front.phases[0].tasks.reduce((sum, task) => sum + task.xp, 0) + PHASE_BONUS_XP;
  assert.equal(totalGuidedXp(records), frontXp + backend.phases[0].tasks[0].xp);
});

test("botão de aula só em missão de estudo/curso com curso da fase", () => {
  const front = guidedTrackById("front-end")!;
  const phase = front.phases[0];
  const study = phase.tasks.find((task) => task.kind === "study")!;
  const project = phase.tasks.find((task) => task.kind === "project")!;
  assert.ok(taskCourse(phase, study));
  assert.equal(taskCourse(phase, project), null);
  const practicePhase = front.phases[front.phases.length - 1];
  assert.equal(practicePhase.courses.length, 0);
  assert.equal(taskCourse(practicePhase, practicePhase.tasks[0]), null);
});

test("página da fase: cursos no topo, botão na checklist, bloqueada redireciona", () => {
  const page = read("../components/GuidedPhasePage.tsx");
  assert.ok(page.indexOf("Cursos disponíveis nesta fase") < page.indexOf("Checklist de missões"));
  assert.ok(page.includes("Comece por este"));
  assert.ok(page.includes("Abrir aula/curso"));
  assert.ok(page.includes("Ir para a aula"));
  assert.ok(page.includes("Ver cursos da fase"));
  assert.ok(page.includes("pode pedir cadastro gratuito"));
  assert.ok(page.includes("<PhaseParty"));

  const route = read("../app/trilhas/guiada/[area]/fase/[n]/page.tsx");
  assert.ok(route.includes("courseAuthHref"));
  assert.ok(route.includes("bloqueada="));
  assert.ok(route.includes("notFound()"));

  const party = read("../components/PhaseParty.tsx");
  assert.ok(party.includes('aria-live="polite"'));
  assert.ok(party.includes("concluída!"));
  assert.ok(party.includes("foi liberada"));
  const css = read("../app/globals-guided.css");
  assert.ok(css.includes("prefers-reduced-motion"));
  assert.ok(css.includes(".guided-timeline"));
  assert.ok(css.includes(".phase-party-confetti"));
});

test("migração 8 semeia as missões novas e escopa trava/ranking por trilha", () => {
  const migration = read(
    "../supabase/migrations/20261215000800_trilhas_guiadas_front_devops.sql",
  );
  for (const track of guidedTracks) {
    if (track.id === "back-end") continue;
    for (const phase of track.phases) {
      for (const task of phase.tasks) {
        assert.ok(
          migration.includes(
            `('${task.id}',`,
          ) && migration.includes(`'${track.id}', ${task.xp}, ${phase.number})`),
          task.id,
        );
      }
    }
  }
  assert.ok(migration.includes("add column if not exists track_id"));
  assert.ok(migration.includes("on conflict (task_id) do update"));
  assert.ok(migration.includes("rt.track_id = target_track"));
  assert.ok(migration.includes("prev.track_id = rt.track_id"));
  assert.ok(migration.includes("group by track_id, phase_number"));
});

test("conta tem perfil, menu Conta e seções reais com regras preservadas", () => {
  const account = read("../components/AccountSettings.tsx");
  assert.ok(account.includes("account-profile-hero"));
  assert.ok(account.includes("account-menu-card"));
  assert.ok(account.includes('"Editar perfil"'));
  assert.ok(account.includes('"Alterar senha"'));
  assert.ok(account.includes('"Excluir conta"'));
  assert.ok(account.includes('aria-haspopup="dialog"'));
  assert.ok(account.includes('role="dialog"'));
  assert.ok(account.includes('aria-modal="true"'));
  assert.ok(account.includes("account-modal-overlay"));
  assert.ok(!account.includes("account-panel-content"));
  // Excluir conta mora dentro do pop-up Editar perfil, não no menu Conta.
  assert.ok(account.includes("account-modal-delete-button"));
  assert.ok(!account.includes('menuItem("trash", "Excluir conta"'));
  // Menu Conta: Trilhas concluídas no lugar do Ranking (ranking segue
  // na página /ranking, no dashboard e no menu de perfil).
  assert.ok(account.includes('"Trilhas concluídas"'));
  assert.ok(account.includes("Trilhas guiadas que você finalizou"));
  assert.ok(!account.includes('menuLink("trophy", "Ranking"'));
  assert.ok(!account.includes('"/ranking"'));
  assert.ok(account.includes('"trilhas-concluidas"'));
  assert.ok(account.includes("Você ainda não concluiu nenhuma trilha guiada"));
  assert.ok(!account.includes('menuLink("sliders", "Ajustar onboarding"'));
  assert.ok(!account.includes('menuLink("chart", "Meu painel"'));
  assert.ok(!account.includes('menuLink("trail", "Minha trilha"'));
  const css = read("../app/globals-account.css");
  assert.ok(css.includes(".account-top"));
  assert.ok(css.includes(".account-stats"));
});

test("resumo das guiadas: concluída só com todas as missões", () => {
  const empty = guidedTrackSummaries([]);
  assert.equal(empty.length, 3);
  assert.ok(empty.every((track) => !track.complete && track.missionsDone === 0));

  const front = guidedTracks[0];
  const frontTasks = front.phases.flatMap((phase) => phase.tasks);
  const partial = guidedTrackSummaries(
    frontTasks.slice(0, 3).map((task) => ({ task_id: task.id, completed_at: "2026-12-15T12:00:00Z" })),
  );
  const partialFront = partial.find((track) => track.id === "front-end");
  assert.equal(partialFront?.missionsDone, 3);
  assert.equal(partialFront?.complete, false);
  assert.ok((partialFront?.percent ?? 0) > 0);

  const done = guidedTrackSummaries(
    frontTasks.map((task) => ({ task_id: task.id, completed_at: "2026-12-15T12:00:00Z" })),
  );
  const doneFront = done.find((track) => track.id === "front-end");
  assert.equal(doneFront?.complete, true);
  assert.equal(doneFront?.percent, 100);
  assert.equal(doneFront?.missionsDone, doneFront?.missionsTotal);
  assert.equal(doneFront?.phases, front.phases.length);
  assert.ok((doneFront?.xp ?? 0) > 0);
  assert.ok(done.filter((track) => track.complete).length === 1);
});
