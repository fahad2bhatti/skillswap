import crypto from "node:crypto";
import { In, IsNull, Not } from "typeorm";
import { config } from "../config";
import { db } from "../data-source";
import type { QuizQuestion, SkillQuiz } from "../entities/SkillQuiz";
import type { SkillLevel } from "../entities/UserSkill";
import { badRequest, conflict, HttpError, notFound } from "../lib/http";
import { QUIZ_BANK } from "./quizBank";

/*
 * AI Skill Check: before you teach a skill, prove it. Groq writes 5 multiple-choice
 * questions at the level you claim; 4 right earns "Verified by AI" on that skill.
 * The answers never leave the server until you submit.
 */
export const QUESTIONS = 5;
export const PASS = 4;

/** Text from a field that may be missing or not a string. */
const str = (v: unknown) => (typeof v === "string" ? v.trim() : typeof v === "number" ? String(v) : "");

/** Pulls the JSON object out of a reply that may have code fences or prose around it. */
function extractJson(raw: string): unknown {
  const text = raw.replace(/```(?:json)?/gi, "");
  const a = Math.min(...["{", "["].map((c) => text.indexOf(c)).filter((i) => i >= 0));
  const b = Math.max(text.lastIndexOf("}"), text.lastIndexOf("]"));
  if (!Number.isFinite(a) || b <= a) throw new Error("No JSON in the reply");
  return JSON.parse(text.slice(a, b + 1));
}

/**
 * Turns whatever shape the model wrote into clean questions. Models vary: the answer may be
 * an index, "B", "2" or the option's text; options may be an object {A: ..., B: ...} or carry
 * "A) " prefixes. Questions that still don't make sense are dropped one by one.
 */
export function normalizeQuiz(raw: unknown): QuizQuestion[] {
  const r = raw as Record<string, unknown> | unknown[] | null;
  const list: unknown[] = Array.isArray(r)
    ? r
    : ((r?.questions ?? r?.quiz ?? r?.items ?? r?.data ?? []) as unknown[]);
  if (!Array.isArray(list)) return [];
  const out: QuizQuestion[] = [];
  for (const item of list) {
    const q = (item ?? {}) as Record<string, unknown>;
    const question = str(q.question ?? q.q ?? q.prompt ?? q.text).slice(0, 300);
    let opts = q.options ?? q.choices ?? q.answers;
    if (opts && !Array.isArray(opts) && typeof opts === "object") opts = Object.values(opts as object);
    if (!Array.isArray(opts)) continue;
    const options = opts.map((o) => str(typeof o === "object" && o ? (o as Record<string, unknown>).text ?? (o as Record<string, unknown>).option : o).replace(/^\s*\(?[A-Da-d][).:-]\s+/, "").slice(0, 160));
    if (question.length < 8 || options.length !== 4 || options.some((o) => !o)) continue;
    if (new Set(options.map((o) => o.toLowerCase())).size !== 4) continue;

    const given = q.answer ?? q.correct ?? q.correctIndex ?? q.correct_index ?? q.correct_answer ?? q.correctAnswer ?? q.answerIndex ?? q.answer_index;
    let answer = -1;
    if (typeof given === "number" && Number.isInteger(given)) answer = given >= 0 && given <= 3 ? given : given === 4 ? 3 : -1;
    else if (typeof given === "string") {
      const g = given.trim();
      if (/^[A-Da-d]$/.test(g)) answer = g.toUpperCase().charCodeAt(0) - 65;
      else if (/^[0-3]$/.test(g)) answer = Number(g);
      else {
        const t = g.replace(/^\s*\(?[A-Da-d][).:-]\s+/, "").toLowerCase();
        answer = options.findIndex((o) => o.toLowerCase() === t);
        if (answer < 0) answer = options.findIndex((o) => t.length > 3 && (o.toLowerCase().includes(t) || t.includes(o.toLowerCase())));
      }
    }
    if (answer < 0 || answer > 3) continue;
    out.push({ question, options, answer, explanation: str(q.explanation ?? q.why ?? q.reason).slice(0, 400) });
  }
  return out;
}

const SYSTEM = "You are a strict senior developer writing fair technical quizzes. Output valid JSON only.";

async function callGroq(prompt: string, jsonMode: boolean): Promise<QuizQuestion[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 25_000);
  try {
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      signal: controller.signal,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${config.groqApiKey}` },
      body: JSON.stringify({
        model: config.groqModel,
        temperature: 0.4,
        max_completion_tokens: 4096,
        ...(jsonMode ? { response_format: { type: "json_object" } } : {}),
        ...(config.groqModel.startsWith("openai/gpt-oss") ? { reasoning_effort: "low" } : {}),
        messages: [
          { role: "system", content: SYSTEM },
          { role: "user", content: prompt },
        ],
      }),
    });
    const body = await res.text();
    if (!res.ok) {
      // JSON mode can reject an almost-right reply; Groq sends it back as failed_generation.
      const failed = (() => {
        try {
          return (JSON.parse(body) as { error?: { failed_generation?: string } }).error?.failed_generation;
        } catch {
          return undefined;
        }
      })();
      if (failed) {
        const rescued = normalizeQuiz(extractJson(failed));
        if (rescued.length >= QUESTIONS) return rescued.slice(0, QUESTIONS);
      }
      throw new Error(`Groq responded ${res.status}: ${body.slice(0, 200)}`);
    }
    const content = (JSON.parse(body) as { choices?: { message?: { content?: string } }[] }).choices?.[0]?.message?.content ?? "";
    const good = normalizeQuiz(extractJson(content));
    if (good.length < QUESTIONS) throw new Error(`Only ${good.length} usable questions`);
    return good.slice(0, QUESTIONS);
  } finally {
    clearTimeout(timer);
  }
}

/** Tries JSON mode first, then plain text with the JSON cut out of it. */
async function askGroq(skill: string, level: string, problems: string[]): Promise<QuizQuestion[] | null> {
  const prompt = `Write a ${QUESTIONS + 1}-question multiple-choice quiz that checks whether someone really knows ${skill} at a ${level} level, well enough to teach it to a beginner.
Practical questions about how things work and what code does, not trivia, history or version numbers. Each question has exactly 4 options and exactly one correct answer. The wrong options must be plausible.
Keep code inside questions short and use single quotes in code, so the JSON stays valid.
Reply with JSON only: {"questions":[{"question":"...","options":["...","...","...","..."],"answer":0,"explanation":"one sentence why"}]}
"answer" is the 0-based index (0 to 3) of the correct option. No emoji.`;
  for (const jsonMode of [true, false]) {
    try {
      return await callGroq(prompt, jsonMode);
    } catch (err) {
      const why = err instanceof Error ? (err.name === "AbortError" ? "timed out" : err.message) : String(err);
      problems.push(`${jsonMode ? "json mode" : "text mode"}: ${why}`.slice(0, 300));
      console.warn(`Skill Check quiz for ${skill} (${jsonMode ? "json" : "text"} mode) failed:`, why);
    }
  }
  return null;
}

/** Shuffles each question's options so the right answer's position tells nothing. */
function shuffle(questions: QuizQuestion[]): QuizQuestion[] {
  return questions.map((q) => {
    const order = q.options.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) {
      const j = crypto.randomInt(i + 1);
      [order[i], order[j]] = [order[j]!, order[i]!];
    }
    return { ...q, options: order.map((i) => q.options[i]!), answer: order.indexOf(q.answer) };
  });
}

/** What the browser may see before submitting: no answers, no explanations. */
export const publicQuiz = (quiz: SkillQuiz, skillName: string) => ({
  id: quiz.id,
  skill: { id: quiz.skillId, name: skillName },
  level: quiz.level,
  source: quiz.source,
  pass: PASS,
  questions: quiz.questions.map((q) => ({ question: q.question, options: q.options })),
});

export async function startQuiz(userId: string, skillId: number, chosenLevel?: SkillLevel) {
  const skill = await db.skills().findOneBy({ id: skillId });
  if (!skill) throw notFound("Skill");
  // Teach skills are checked at the level you claim; anything else at the level you pick.
  const mine = await db.userSkills().findOne({ where: { userId, skillId } });
  const level: SkillLevel = mine?.type === "teach" ? mine.level : (chosenLevel ?? (mine?.type === "learn" ? "beginner" : "intermediate"));
  const teaches = { level, skill };

  let questions: QuizQuestion[] | null = null;
  let source: "ai" | "bank" = "ai";
  const problems: string[] = [];
  if (config.groqApiKey) questions = await askGroq(skill.name, teaches.level, problems);
  else problems.push("GROQ_API_KEY is not set");
  if (!questions && QUIZ_BANK[skill.name]) {
    questions = QUIZ_BANK[skill.name]!;
    source = "bank";
  }
  if (!questions) throw new HttpError(503, "The AI couldn't write your quiz right now. Try again in a minute.");

  const quiz = await db.skillQuizzes().save(
    db.skillQuizzes().create({ userId, skillId, level: teaches.level, questions: shuffle(questions), source }),
  );
  // Why the AI didn't write this quiz, so a fallback is easy to diagnose from the browser.
  return { ...publicQuiz(quiz, skill.name), ...(source === "bank" ? { aiNote: problems.join(" | ") } : {}) };
}

export async function submitQuiz(userId: string, quizId: string, answers: number[]) {
  const quiz = await db.skillQuizzes().findOneBy({ id: quizId });
  if (!quiz || quiz.userId !== userId) throw notFound("Quiz");
  if (quiz.submittedAt) throw conflict("This quiz was already submitted.");
  if (answers.length !== quiz.questions.length) throw badRequest("Answer every question first.");

  const score = quiz.questions.reduce((n, q, i) => n + (answers[i] === q.answer ? 1 : 0), 0);
  quiz.answers = answers;
  quiz.score = score;
  quiz.submittedAt = new Date();
  await db.skillQuizzes().save(quiz);

  const passed = score >= PASS;
  const before = await db.skillVerifications().findOneBy({ userId, skillId: quiz.skillId });
  if (passed && !(before && (RANK[before.level] ?? 0) > (RANK[quiz.level] ?? 0))) {
    await db.skillVerifications().upsert(
      { userId, skillId: quiz.skillId, score, total: quiz.questions.length, level: quiz.level, verifiedAt: new Date() },
      ["userId", "skillId"],
    );
  }
  return reviewOf(quiz);
}

/** A submitted attempt with its answers and explanations, for the result screen and the record. */
async function reviewOf(quiz: SkillQuiz) {
  const skill = await db.skills().findOneBy({ id: quiz.skillId });
  const teach = await db.userSkills().findOne({ where: { userId: quiz.userId, skillId: quiz.skillId, type: "teach" } });
  const answers = quiz.answers ?? [];
  const score = quiz.score ?? 0;
  return {
    id: quiz.id,
    skill: { id: quiz.skillId, name: skill?.name ?? "" },
    level: quiz.level,
    source: quiz.source,
    submittedAt: quiz.submittedAt,
    /** False when the skill isn't in the user's teach list yet: the badge shows once it is. */
    teaches: Boolean(teach),
    score,
    total: quiz.questions.length,
    pass: PASS,
    passed: score >= PASS,
    review: quiz.questions.map((q, i) => ({
      question: q.question,
      options: q.options,
      chosen: answers[i] ?? -1,
      answer: q.answer,
      explanation: q.explanation,
    })),
  };
}

/** My Skill Check record: every submitted attempt, newest first, plus a summary. */
export async function quizHistory(userId: string) {
  const quizzes = await db.skillQuizzes().find({
    where: { userId, submittedAt: Not(IsNull()) },
    order: { submittedAt: "DESC" },
    take: 100,
  });
  const skills = new Map((await db.skills().findBy({ id: In([...new Set(quizzes.map((q) => q.skillId))]) })).map((s) => [s.id, s.name]));
  const attempts = quizzes.map((q) => ({
    id: q.id,
    skill: { id: q.skillId, name: skills.get(q.skillId) ?? "" },
    level: q.level,
    source: q.source,
    score: q.score ?? 0,
    total: q.questions.length,
    passed: (q.score ?? 0) >= PASS,
    submittedAt: q.submittedAt,
  }));
  const passed = attempts.filter((a) => a.passed);
  return {
    summary: {
      attempts: attempts.length,
      passed: passed.length,
      skillsVerified: new Set(passed.map((a) => a.skill.id)).size,
      averageScore: attempts.length ? Math.round((10 * attempts.reduce((n, a) => n + a.score, 0)) / attempts.length) / 10 : 0,
    },
    attempts,
  };
}

export async function quizAttempt(userId: string, id: string) {
  const quiz = await db.skillQuizzes().findOneBy({ id });
  if (!quiz || quiz.userId !== userId || !quiz.submittedAt) throw notFound("Quiz");
  return reviewOf(quiz);
}

const RANK: Record<string, number> = { beginner: 0, intermediate: 1, advanced: 2 };

/**
 * userId → skillId → level the user passed a Skill Check at. A badge only counts up to that
 * level: raise your teach level above it and the skill needs a new check.
 */
export async function verifiedSkills(userIds: string[]): Promise<Map<string, Map<number, string>>> {
  const out = new Map<string, Map<number, string>>();
  if (userIds.length === 0) return out;
  for (const v of await db.skillVerifications().findBy({ userId: In(userIds) })) {
    if (!out.has(v.userId)) out.set(v.userId, new Map());
    out.get(v.userId)!.set(v.skillId, v.level);
  }
  return out;
}

/** True when the user passed a check for this skill at or above the level they claim now. */
export const isVerified = (verified: Map<string, Map<number, string>>, userId: string, skillId: number, claimed: string) => {
  const at = verified.get(userId)?.get(skillId);
  return at !== undefined && (RANK[at] ?? 0) >= (RANK[claimed] ?? 0);
};

/** A user's skills as the API shows them, with `verified` on teach skills that passed a Skill Check. */
export async function skillsWithVerification(
  userId: string,
  skills: { skillId: number; skill: { name: string; category: string }; type: "teach" | "learn"; level: string }[],
) {
  const verified = await verifiedSkills([userId]);
  return skills.map((s) => ({
    skillId: s.skillId,
    name: s.skill.name,
    category: s.skill.category,
    type: s.type,
    level: s.level,
    verified: s.type === "teach" && isVerified(verified, userId, s.skillId, s.level),
  }));
}
