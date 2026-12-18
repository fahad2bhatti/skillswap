import crypto from "node:crypto";
import { In } from "typeorm";
import { z } from "zod";
import { config } from "../config";
import { db } from "../data-source";
import type { QuizQuestion, SkillQuiz } from "../entities/SkillQuiz";
import { badRequest, conflict, HttpError, notFound } from "../lib/http";
import { QUIZ_BANK } from "./quizBank";

/*
 * AI Skill Check: before you teach a skill, prove it. Groq writes 5 multiple-choice
 * questions at the level you claim; 4 right earns "Verified by AI" on that skill.
 * The answers never leave the server until you submit.
 */
export const QUESTIONS = 5;
export const PASS = 4;

const questionSchema = z.object({
  question: z.string().trim().min(8).max(300),
  options: z.array(z.string().trim().min(1).max(160)).length(4),
  answer: z.number().int().min(0).max(3),
  explanation: z.string().trim().max(400).catch(""),
});

async function askGroq(skill: string, level: string): Promise<QuizQuestion[]> {
  const prompt = `Write a ${QUESTIONS}-question multiple-choice quiz that checks whether someone really knows ${skill} at a ${level} level, well enough to teach it to a beginner.
Practical questions about how things work and what code does, not trivia, history or version numbers. Each question has exactly 4 options and exactly one correct answer. The wrong options must be plausible.
Reply with JSON only: {"questions":[{"question":"...","options":["...","...","...","..."],"answer":0,"explanation":"one sentence why"}]}
"answer" is the 0-based index of the correct option. No emoji.`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20_000);
  try {
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      signal: controller.signal,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${config.groqApiKey}` },
      body: JSON.stringify({
        model: config.groqModel,
        temperature: 0.5,
        response_format: { type: "json_object" },
        ...(config.groqModel.startsWith("openai/gpt-oss") ? { reasoning_effort: "low" } : {}),
        messages: [
          { role: "system", content: "You are a strict senior developer writing fair technical quizzes. Output valid JSON only." },
          { role: "user", content: prompt },
        ],
      }),
    });
    if (!res.ok) throw new Error(`Groq responded ${res.status}`);
    const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    const raw = JSON.parse(data.choices?.[0]?.message?.content ?? "{}") as { questions?: unknown[] };
    const good = (raw.questions ?? []).flatMap((q) => {
      const r = questionSchema.safeParse(q);
      return r.success ? [r.data] : [];
    });
    if (good.length < QUESTIONS) throw new Error(`Only ${good.length} usable questions`);
    return good.slice(0, QUESTIONS);
  } finally {
    clearTimeout(timer);
  }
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

export async function startQuiz(userId: string, skillId: number) {
  const teaches = await db.userSkills().findOne({ where: { userId, skillId, type: "teach" } });
  if (!teaches) throw badRequest("Add this skill to your 'Can teach' list first.");
  const skill = teaches.skill;

  let questions: QuizQuestion[] | null = null;
  let source: "ai" | "bank" = "ai";
  if (config.groqApiKey) {
    try {
      questions = await askGroq(skill.name, teaches.level);
    } catch (err) {
      console.warn(`Skill Check quiz failed for ${skill.name}:`, (err as Error).message);
    }
  }
  if (!questions && QUIZ_BANK[skill.name]) {
    questions = QUIZ_BANK[skill.name]!;
    source = "bank";
  }
  if (!questions) throw new HttpError(503, "The AI couldn't write your quiz right now. Try again in a minute.");

  const quiz = await db.skillQuizzes().save(
    db.skillQuizzes().create({ userId, skillId, level: teaches.level, questions: shuffle(questions), source }),
  );
  return publicQuiz(quiz, skill.name);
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
  if (passed) {
    await db.skillVerifications().upsert(
      { userId, skillId: quiz.skillId, score, total: quiz.questions.length, level: quiz.level, verifiedAt: new Date() },
      ["userId", "skillId"],
    );
  }
  const skill = await db.skills().findOneBy({ id: quiz.skillId });
  return {
    skill: { id: quiz.skillId, name: skill?.name ?? "" },
    score,
    total: quiz.questions.length,
    pass: PASS,
    passed,
    review: quiz.questions.map((q, i) => ({
      question: q.question,
      options: q.options,
      chosen: answers[i],
      answer: q.answer,
      explanation: q.explanation,
    })),
  };
}

/** userId → skill ids that user verified. */
export async function verifiedSkills(userIds: string[]): Promise<Map<string, Set<number>>> {
  const out = new Map<string, Set<number>>();
  if (userIds.length === 0) return out;
  for (const v of await db.skillVerifications().findBy({ userId: In(userIds) })) {
    if (!out.has(v.userId)) out.set(v.userId, new Set());
    out.get(v.userId)!.add(v.skillId);
  }
  return out;
}

/** A user's skills as the API shows them, with `verified` on teach skills that passed a Skill Check. */
export async function skillsWithVerification(
  userId: string,
  skills: { skillId: number; skill: { name: string; category: string }; type: "teach" | "learn"; level: string }[],
) {
  const verified = (await verifiedSkills([userId])).get(userId) ?? new Set<number>();
  return skills.map((s) => ({
    skillId: s.skillId,
    name: s.skill.name,
    category: s.skill.category,
    type: s.type,
    level: s.level,
    verified: s.type === "teach" && verified.has(s.skillId),
  }));
}
