import { In, Not } from "typeorm";
import { db } from "../data-source";
import type { User } from "../entities/User";
import { LEVELS, type SkillLevel, type UserSkill } from "../entities/UserSkill";
import { isVerified, verifiedSkills } from "./skillCheck";
import { getStats } from "./stats";

/**
 * Match score (0–100):
 *   45% mutual coverage  – how much of each person's learn list the other can teach
 *   20% level fit        – the teacher knows the skill better than the learner
 *   15% trust score
 *   10% same university (or 6% same city)
 *   10% recently active
 * A one-way match (only one side can teach) still shows, but ranks below mutual ones.
 */
export const WEIGHTS = { coverage: 0.45, level: 0.2, trust: 0.15, place: 0.1, activity: 0.1 };

export interface SkillRef {
  id: number;
  name: string;
  level: SkillLevel;
  /** Teacher passed an AI Skill Check for it. */
  verified?: boolean;
}

export interface Match {
  user: {
    id: string;
    name: string;
    bio: string;
    university: string;
    city: string;
    isBot: boolean;
  };
  score: number;
  mutual: boolean;
  /** Skills they can teach me. */
  theyTeach: SkillRef[];
  /** Skills I can teach them. */
  iTeach: SkillRef[];
  /** Best pair to pre-fill a request with. */
  suggested: { iTeachSkillId: number; theyTeachSkillId: number } | null;
  reasons: string[];
  breakdown: Record<keyof typeof WEIGHTS, number>;
  trustScore: number;
  existingSwapId: string | null;
}

const rank = (l: SkillLevel) => LEVELS.indexOf(l);

function split(skills: UserSkill[]) {
  const teach = new Map<number, UserSkill>();
  const learn = new Map<number, UserSkill>();
  for (const s of skills) (s.type === "teach" ? teach : learn).set(s.skillId, s);
  return { teach, learn };
}

/** 1 if the teacher is ahead of the learner, 0.5 if level, 0 if behind. */
function levelFit(teacher: UserSkill, learner: UserSkill): number {
  const diff = rank(teacher.level) - rank(learner.level);
  return diff > 0 ? 1 : diff === 0 ? 0.5 : 0;
}

function activityScore(lastActiveAt: Date): number {
  const days = (Date.now() - new Date(lastActiveAt).getTime()) / 86_400_000;
  return days <= 7 ? 1 : days <= 30 ? 0.5 : 0.2;
}

function placeScore(me: User, them: User): { score: number; reason: string | null } {
  if (me.university && me.university === them.university) {
    return { score: 1, reason: `Also at ${them.university}` };
  }
  if (me.city && me.city === them.city) return { score: 0.6, reason: `Also in ${them.city}` };
  return { score: 0, reason: null };
}

export async function findMatches(meId: string, limit = 30): Promise<Match[]> {
  const me = await db.users().findOneOrFail({ where: { id: meId }, relations: { skills: true } });
  const mine = split(me.skills);
  if (mine.teach.size === 0 && mine.learn.size === 0) return [];

  const others = await db.users().find({
    where: { id: Not(meId), isDemo: false },
    relations: { skills: true },
  });

  const openSwaps = await db.swaps().find({
    where: [
      { requesterId: meId, status: In(["pending", "accepted", "active"]) },
      { receiverId: meId, status: In(["pending", "accepted", "active"]) },
    ],
  });
  const swapWith = new Map<string, string>();
  for (const s of openSwaps) swapWith.set(s.requesterId === meId ? s.receiverId : s.requesterId, s.id);

  const stats = await getStats(others.map((o) => o.id));
  const verified = await verifiedSkills([meId, ...others.map((o) => o.id)]);
  const matches: Match[] = [];

  for (const them of others) {
    const theirs = split(them.skills);

    const theyTeach: { teacher: UserSkill; learner: UserSkill }[] = [];
    for (const [skillId, want] of mine.learn) {
      const has = theirs.teach.get(skillId);
      if (has) theyTeach.push({ teacher: has, learner: want });
    }
    const iTeach: { teacher: UserSkill; learner: UserSkill }[] = [];
    for (const [skillId, want] of theirs.learn) {
      const has = mine.teach.get(skillId);
      if (has) iTeach.push({ teacher: has, learner: want });
    }
    if (theyTeach.length === 0 && iTeach.length === 0) continue;

    const coverMe = mine.learn.size ? theyTeach.length / mine.learn.size : 0;
    const coverThem = theirs.learn.size ? iTeach.length / theirs.learn.size : 0;
    const coverage = (coverMe + coverThem) / 2;

    const pairs = [...theyTeach, ...iTeach];
    const level = pairs.reduce((n, p) => n + levelFit(p.teacher, p.learner), 0) / pairs.length;

    const s = stats.get(them.id)!;
    const trust = s.trustScore / 100;
    const place = placeScore(me, them);
    const activity = activityScore(them.lastActiveAt);

    const breakdown = { coverage, level, trust, place: place.score, activity };
    const score = Math.round(
      100 *
        (WEIGHTS.coverage * coverage +
          WEIGHTS.level * level +
          WEIGHTS.trust * trust +
          WEIGHTS.place * place.score +
          WEIGHTS.activity * activity),
    );

    const mutual = theyTeach.length > 0 && iTeach.length > 0;
    const reasons: string[] = [];
    const best = (list: typeof theyTeach) =>
      [...list].sort((a, b) => levelFit(b.teacher, b.learner) - levelFit(a.teacher, a.learner) || rank(b.teacher.level) - rank(a.teacher.level))[0];
    const bestTheyTeach = theyTeach.length ? best(theyTeach) : null;
    const bestITeach = iTeach.length ? best(iTeach) : null;

    if (bestTheyTeach) {
      reasons.push(`Can teach you ${bestTheyTeach.teacher.skill.name} (${bestTheyTeach.teacher.level})`);
    }
    if (bestITeach) {
      reasons.push(`Wants to learn ${bestITeach.teacher.skill.name}, which you teach`);
    }
    if (!mutual) reasons.push("One-way match: only one of you can teach the other right now");
    if (place.reason) reasons.push(place.reason);
    if (s.completed > 0) reasons.push(`Completed ${s.completed} swap${s.completed > 1 ? "s" : ""}`);

    const toRef = (p: { teacher: UserSkill }): SkillRef => ({
      id: p.teacher.skillId,
      name: p.teacher.skill.name,
      level: p.teacher.level,
      verified: isVerified(verified, p.teacher.userId, p.teacher.skillId, p.teacher.level),
    });
    const theirVerified = theyTeach.filter((p) => isVerified(verified, them.id, p.teacher.skillId, p.teacher.level));
    if (theirVerified.length) reasons.push(`Verified by AI in ${theirVerified.map((p) => p.teacher.skill.name).join(", ")}`);

    matches.push({
      user: {
        id: them.id,
        name: them.name,
        bio: them.bio,
        university: them.university,
        city: them.city,
        isBot: them.isBot,
      },
      score,
      mutual,
      theyTeach: theyTeach.map(toRef),
      iTeach: iTeach.map(toRef),
      suggested:
        bestTheyTeach && bestITeach
          ? { iTeachSkillId: bestITeach.teacher.skillId, theyTeachSkillId: bestTheyTeach.teacher.skillId }
          : null,
      reasons,
      breakdown,
      trustScore: s.trustScore,
      existingSwapId: swapWith.get(them.id) ?? null,
    });
  }

  matches.sort((a, b) => Number(b.mutual) - Number(a.mutual) || b.score - a.score);
  return matches.slice(0, limit);
}

/** Score for one specific pair, used to store on a new swap request. */
export async function scoreFor(meId: string, otherId: string): Promise<number> {
  const all = await findMatches(meId, 1000);
  return all.find((m) => m.user.id === otherId)?.score ?? 0;
}
