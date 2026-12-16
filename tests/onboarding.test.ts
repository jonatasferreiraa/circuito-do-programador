import assert from "node:assert/strict";
import test from "node:test";
import {
  normalizeBrazilianPhone,
  recommendTrack,
  validateOnboardingAnswers,
} from "../lib/onboarding";
import { sortWeeklyRanking, weekActivity, type RankingEntry } from "../lib/goals";

test("recomendação: do zero sem habilidades vai para Python do Zero", () => {
  const rec = recommendTrack({
    goal: "aprender-do-zero",
    area: "ainda-nao-sei",
    skills: [],
    studyMinutesPerDay: 60,
  });
  assert.equal(rec.id, "python-do-zero");
  assert.match(rec.explanation, /sem pular fase/);
});

test("recomendação: objetivo dados + SQL vai para Dados e SQL", () => {
  const rec = recommendTrack({
    goal: "dados-sql",
    area: "dados",
    skills: ["Python", "SQL", "Excel"],
    studyMinutesPerDay: 90,
  });
  assert.equal(rec.id, "dados-sql-python");
  assert.equal(rec.suggestedDailyGoal, 2);
});

test("recomendação: front-end querendo APIs usa a ponte full-stack", () => {
  const rec = recommendTrack({
    goal: "criar-apis-projetos",
    area: "full-stack",
    skills: ["HTML", "CSS", "JavaScript", "React", "WordPress"],
    studyMinutesPerDay: 60,
  });
  assert.equal(rec.id, "ponte-full-stack-backend");
});

test("recomendação: DevOps com Docker/Linux/AWS", () => {
  const rec = recommendTrack({
    goal: "devops-docker",
    area: "devops-infra",
    skills: ["Python", "Docker", "Linux", "AWS"],
    studyMinutesPerDay: 120,
  });
  assert.equal(rec.id, "devops-deploy-docker");
  assert.equal(rec.suggestedWeeklyGoal, 7);
});

test("recomendação: primeira vaga com Git/testes", () => {
  const rec = recommendTrack({
    goal: "primeira-vaga-junior",
    area: "backend",
    skills: ["Python", "Git", "GitHub", "Testes"],
    studyMinutesPerDay: 90,
  });
  assert.equal(rec.id, "backend-primeira-vaga");
});

test("validação aceita respostas completas e normaliza telefone", () => {
  const answers = validateOnboardingAnswers({
    goal: "virar-backend-python",
    area: "backend",
    skills: ["Python", "Python", "Git"],
    displayName: " Jonatas ",
    studyMinutesPerDay: 90,
    phone: "(11) 99999-9999",
    phoneConsent: true,
    privacyAccepted: true,
  });
  assert.ok(answers);
  assert.equal(answers.displayName, "Jonatas");
  assert.deepEqual(answers.skills, ["Python", "Git"]);
  assert.equal(answers.phone, "+5511999999999");
});

test("validação recusa enum inválido, habilidade fora da lista e telefone sem consentimento", () => {
  const base = {
    goal: "virar-backend-python",
    area: "backend",
    skills: ["Python"],
    displayName: "Jonatas",
    studyMinutesPerDay: 60,
    phone: "",
    phoneConsent: false,
    privacyAccepted: true,
  };
  assert.equal(validateOnboardingAnswers({ ...base, goal: "hackear" }), null);
  assert.equal(validateOnboardingAnswers({ ...base, skills: ["Cobol"] }), null);
  assert.equal(
    validateOnboardingAnswers({ ...base, phone: "11999999999", phoneConsent: false }),
    null,
  );
  assert.equal(validateOnboardingAnswers({ ...base, studyMinutesPerDay: 45 }), null);
  assert.equal(normalizeBrazilianPhone("123"), null);
  assert.equal(normalizeBrazilianPhone("+55 11 3333-4444"), "+551133334444");
});

test("ranking da semana ordena por XP semanal sem inventar dados", () => {
  const entries: RankingEntry[] = [
    { displayName: "Ana", avatarUrl: null, xp: 900, weeklyXp: 40, level: 5, percent: 50, completedTasks: 26, isCurrentUser: false },
    { displayName: "Beto", avatarUrl: null, xp: 300, weeklyXp: 120, level: 3, percent: 30, completedTasks: 16, isCurrentUser: true },
    { displayName: "Cida", avatarUrl: null, xp: 500, weeklyXp: null, level: 4, percent: 40, completedTasks: 21, isCurrentUser: false },
  ];
  assert.deepEqual(
    sortWeeklyRanking(entries).map((entry) => entry.displayName),
    ["Beto", "Ana", "Cida"],
  );
});

test("atividade da semana marca segunda a domingo conforme missões válidas", () => {
  // 2026-12-15 é terça-feira; semana começa na segunda 2026-12-14.
  const now = new Date(2026, 11, 15, 12, 0, 0);
  const records = [
    { task_id: "f1-ambiente", completed_at: new Date(2026, 11, 14, 10).toISOString() },
    { task_id: "f1-variaveis", completed_at: new Date(2026, 11, 15, 10).toISOString() },
    // Fora de ordem (sem as anteriores) não conta como atividade válida.
    { task_id: "f1-projeto", completed_at: new Date(2026, 11, 16, 10).toISOString() },
  ];
  assert.deepEqual(weekActivity(records, now), [true, true, false, false, false, false, false]);
});
