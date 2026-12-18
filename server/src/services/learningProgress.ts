import { In } from "typeorm";
import { db } from "../data-source";
import type { LearningProgress } from "../entities/LearningProgress";
import { badRequest, notFound } from "../lib/http";
import { getLearningPath } from "./learning";

/*
 * Learning progress on AI learning paths: start a path, tick off roadmap steps, mark videos and
 * docs as done, finish. Finished paths show on the profile as a learning journey.
 */

export function progressView(p: LearningProgress) {
  const total = p.roadmap.length;
  const done = p.doneSteps.filter((i) => i < total).length;
  const next = p.roadmap.findIndex((_, i) => !p.doneSteps.includes(i));
  return {
    level: p.level,
    doneSteps: [...p.doneSteps].sort((a, b) => a - b),
    watched: p.watched,
    done,
    total,
    percent: total ? Math.round((100 * done) / total) : 0,
    /** Index of the first step not done yet; -1 when the roadmap is finished. */
    nextStep: next,
    startedAt: p.startedAt,
    updatedAt: p.updatedAt,
    completedAt: p.completedAt,
  };
}

export const findProgress = (userId: string, skillId: number) => db.learningProgress().findOneBy({ userId, skillId });

async function mustFind(userId: string, skillId: number) {
  const p = await findProgress(userId, skillId);
  if (!p) throw notFound("Learning progress");
  return p;
}

/** The path as the learner sees it: their saved copy once started. */
export async function pathFor(userId: string, skillId: number, level: string) {
  const p = await findProgress(userId, skillId);
  if (p) {
    const skill = await db.skills().findOneBy({ id: skillId });
    if (!skill) return null;
    return { skill, level: p.level, roadmap: p.roadmap, resources: p.resources, searched: p.searched, cachedAt: p.startedAt, progress: progressView(p) };
  }
  const path = await getLearningPath(skillId, level);
  return path ? { ...path, progress: null } : null;
}

/** Starts (or restarts) the path: copies today's roadmap and resources for this learner. */
export async function startPath(userId: string, skillId: number, level: string, restart = false) {
  const existing = await findProgress(userId, skillId);
  if (existing && !restart) return pathFor(userId, skillId, level);
  const path = await getLearningPath(skillId, level);
  if (!path) throw notFound("Skill");
  await db.learningProgress().upsert(
    {
      userId,
      skillId,
      level,
      roadmap: path.roadmap,
      resources: path.resources,
      searched: path.searched,
      doneSteps: [],
      watched: [],
      completedAt: null,
      startedAt: new Date(),
    },
    ["userId", "skillId"],
  );
  return pathFor(userId, skillId, level);
}

export async function setStep(userId: string, skillId: number, index: number, done: boolean) {
  const p = await mustFind(userId, skillId);
  if (index < 0 || index >= p.roadmap.length) throw badRequest("That step isn't on your roadmap.");
  const steps = new Set(p.doneSteps);
  if (done) steps.add(index);
  else steps.delete(index);
  p.doneSteps = [...steps].sort((a, b) => a - b);
  const finished = p.roadmap.every((_, i) => steps.has(i));
  p.completedAt = finished ? (p.completedAt ?? new Date()) : null;
  await db.learningProgress().save(p);
  return pathFor(userId, skillId, p.level);
}

export async function setWatched(userId: string, skillId: number, url: string, watched: boolean) {
  const p = await mustFind(userId, skillId);
  if (!p.resources.some((r) => r.url === url)) throw badRequest("That link isn't on your path.");
  const set = new Set(p.watched);
  if (watched) set.add(url);
  else set.delete(url);
  p.watched = [...set];
  await db.learningProgress().save(p);
  return pathFor(userId, skillId, p.level);
}

export async function stopPath(userId: string, skillId: number) {
  await db.learningProgress().delete({ userId, skillId });
}

/** Learning journey for profiles and the dashboard: newest activity first. */
export async function learningJourney(userId: string) {
  const rows = await db.learningProgress().find({ where: { userId }, order: { updatedAt: "DESC" } });
  const skills = new Map((await db.skills().findBy({ id: In(rows.map((r) => r.skillId)) })).map((s) => [s.id, s.name]));
  return rows.map((p) => {
    const v = progressView(p);
    return {
      skill: { id: p.skillId, name: skills.get(p.skillId) ?? "" },
      level: v.level,
      done: v.done,
      total: v.total,
      percent: v.percent,
      nextStepTitle: v.nextStep >= 0 ? p.roadmap[v.nextStep]?.title ?? null : null,
      startedAt: v.startedAt,
      updatedAt: v.updatedAt,
      completedAt: v.completedAt,
    };
  });
}
