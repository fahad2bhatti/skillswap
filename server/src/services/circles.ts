import { In, Not } from "typeorm";
import { AppDataSource, db } from "../data-source";
import type { Circle, CircleMember } from "../entities/Circle";
import type { User } from "../entities/User";
import { LEVELS, type SkillLevel, type UserSkill } from "../entities/UserSkill";
import { badRequest, conflict, forbidden, notFound } from "../lib/http";
import { circleProgress } from "./circleProgress";
import { generateCirclePlan } from "./plan";
import { confirmSession, meetUrl } from "./swaps";
import { getStats } from "./stats";

/*
 * Swap circles. Pairs only work when two people each want what the other teaches.
 * A circle finds three people where that fails but a loop works:
 *   me → C → B → me   (I teach C, C teaches B, B teaches me)
 * Each member gives as many sessions as they receive, so nobody ends up owing.
 */

const OPEN = ["proposed", "active"] as const;
const rank = (l: SkillLevel) => LEVELS.indexOf(l);
const fit = (teacher: UserSkill, learner: UserSkill) => {
  const d = rank(teacher.level) - rank(learner.level);
  return d > 0 ? 1 : d === 0 ? 0.6 : 0.2;
};

type Person = User & { teach: Map<number, UserSkill>; learn: Map<number, UserSkill> };

function person(u: User): Person {
  const teach = new Map<number, UserSkill>();
  const learn = new Map<number, UserSkill>();
  for (const s of u.skills ?? []) (s.type === "teach" ? teach : learn).set(s.skillId, s);
  return Object.assign(u, { teach, learn });
}

export interface CircleSuggestion {
  key: string;
  score: number;
  /** In teaching order: members[0] (me) teaches members[1], who teaches members[2], who teaches me. */
  members: {
    id: string;
    name: string;
    university: string;
    isBot: boolean;
    teaches: { id: number; name: string };
    learns: { id: number; name: string };
  }[];
  /** True when I could not swap with my teacher directly: the circle is the only way. */
  onlyWay: boolean;
  why: string;
}

export async function suggestCircles(meId: string, limit = 6): Promise<CircleSuggestion[]> {
  const meUser = await db.users().findOneOrFail({ where: { id: meId }, relations: { skills: true } });
  const me = person(meUser);
  if (me.teach.size === 0 || me.learn.size === 0) return [];

  const others = (await db.users().find({ where: { id: Not(meId), isDemo: false }, relations: { skills: true } })).map(person);
  const skills = new Map((await db.skills().find()).map((s) => [s.id, s.name]));
  const stats = await getStats(others.map((o) => o.id));

  // People already in an open circle with me are not suggested again.
  const busy = new Set<string>();
  for (const c of await openCirclesOf(meId)) c.memberIds.forEach((id) => busy.add(id));
  // Prefer new faces over people I already swap with.
  const swapping = new Set<string>();
  for (const s of await db.swaps().find({
    where: [
      { requesterId: meId, status: In(["pending", "accepted", "active"]) },
      { receiverId: meId, status: In(["pending", "accepted", "active"]) },
    ],
  })) swapping.add(s.requesterId === meId ? s.receiverId : s.requesterId);

  const best = new Map<string, CircleSuggestion>();
  for (const b of others) {
    if (busy.has(b.id)) continue;
    for (const [x, iWant] of me.learn) {
      const bHas = b.teach.get(x);
      if (!bHas) continue;
      const onlyWay = ![...b.learn.keys()].some((k) => me.teach.has(k));
      for (const [y, bWants] of b.learn) {
        for (const c of others) {
          if (c.id === b.id || busy.has(c.id)) continue;
          const cHas = c.teach.get(y);
          if (!cHas) continue;
          for (const [z, cWants] of c.learn) {
            const iHave = me.teach.get(z);
            if (!iHave) continue;
            const levels = (fit(iHave, cWants) + fit(cHas, bWants) + fit(bHas, iWant)) / 3;
            const trust = ((stats.get(b.id)?.trustScore ?? 50) + (stats.get(c.id)?.trustScore ?? 50)) / 200;
            // Demo partners answer on their own, so a judge can finish their circle.
            // A guest only gets circles with demo partners: real people would never answer a guest.
            if (me.isDemo && !(b.isBot && c.isBot)) continue;
            const bots = me.isDemo ? 1 : 0;
            const known = (swapping.has(b.id) ? 1 : 0) + (swapping.has(c.id) ? 1 : 0);
            const score = Math.round(100 * (0.45 * levels + 0.25 * trust + 0.3 * (onlyWay ? 1 : 0.4)) - 12 * known + bots * 100);
            const key = [b.id, c.id].sort().join(":");
            if ((best.get(key)?.score ?? -1) >= score) continue;
            const ref = (id: number) => ({ id, name: skills.get(id) ?? "Skill" });
            best.set(key, {
              key,
              score: Math.min(score, 100 + bots * 100),
              onlyWay,
              members: [
                { id: me.id, name: me.name, university: me.university, isBot: me.isBot, teaches: ref(z), learns: ref(x) },
                { id: c.id, name: c.name, university: c.university, isBot: c.isBot, teaches: ref(y), learns: ref(z) },
                { id: b.id, name: b.name, university: b.university, isBot: b.isBot, teaches: ref(x), learns: ref(y) },
              ],
              why: onlyWay
                ? `${first(b.name)} teaches ${ref(x).name} but needs nothing you teach. ${first(c.name)} closes the loop: you teach ${first(c.name)} ${ref(z).name}, and ${first(c.name)} teaches ${first(b.name)} ${ref(y).name}.`
                : `A three-way loop: you teach ${ref(z).name}, ${first(c.name)} teaches ${ref(y).name}, ${first(b.name)} teaches you ${ref(x).name}.`,
            });
          }
        }
      }
    }
  }
  return [...best.values()]
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((s) => ({ ...s, score: Math.min(99, s.score > 100 ? s.score - 100 : s.score) }));
}

const first = (name: string) => name.split(" ")[0];

async function openCirclesOf(userId: string): Promise<Circle[]> {
  return db
    .circles()
    .createQueryBuilder("c")
    .where(":id = ANY(c.memberIds)", { id: userId })
    .andWhere("c.status IN (:...open)", { open: [...OPEN] })
    .getMany();
}

export async function myCircles(userId: string): Promise<Circle[]> {
  return db
    .circles()
    .createQueryBuilder("c")
    .where(":id = ANY(c.memberIds)", { id: userId })
    .orderBy("c.createdAt", "DESC")
    .getMany();
}

export async function loadCircleFor(userId: string, id: string): Promise<Circle> {
  const circle = await db.circles().findOneBy({ id });
  if (!circle || !circle.memberIds.includes(userId)) throw notFound("Circle");
  return circle;
}

/** Proposes a circle in teaching order [me, c, b]; checks every leg is still real. */
export async function proposeCircle(meId: string, order: { userId: string; teachesSkillId: number }[], sessionsEach: number) {
  if (order.length !== 3 || order[0]!.userId !== meId) throw badRequest("A circle has you and two other people.");
  if (new Set(order.map((o) => o.userId)).size !== 3) throw badRequest("A circle needs three different people.");

  const users = await db.users().find({ where: { id: In(order.map((o) => o.userId)) }, relations: { skills: true } });
  const byId = new Map(users.map((u) => [u.id, person(u)]));
  for (const id of order.map((o) => o.userId).slice(1)) {
    const u = byId.get(id);
    if (!u || u.isDemo) throw notFound("User");
  }
  const busy = new Set<string>();
  for (const c of await openCirclesOf(meId)) c.memberIds.forEach((id) => busy.add(id));
  if (order.slice(1).some((o) => busy.has(o.userId))) throw conflict("You already have an open circle with one of these people.");

  const skillRows = await db.skills().findBy({ id: In(order.map((o) => o.teachesSkillId)) });
  const skillName = new Map(skillRows.map((s) => [s.id, s.name]));
  const members: CircleMember[] = [];
  const legs = [];
  for (let i = 0; i < 3; i++) {
    const t = byId.get(order[i]!.userId)!;
    const l = byId.get(order[(i + 1) % 3]!.userId)!;
    const skillId = order[i]!.teachesSkillId;
    if (!t.teach.has(skillId)) throw badRequest(`${t.name} doesn't teach that skill.`);
    const wants = l.learn.get(skillId);
    if (!wants) throw badRequest(`${l.name} doesn't want to learn ${skillName.get(skillId) ?? "that skill"}.`);
    members.push({ userId: t.id, name: t.name, isBot: t.isBot, teachesSkillId: skillId, teachesSkill: skillName.get(skillId) ?? "Skill", signedAt: null });
    legs.push({ teacher: t.name, learner: l.name, skill: skillName.get(skillId) ?? "Skill", learnerLevel: wants.level });
  }

  const { plan, source } = await generateCirclePlan(legs, sessionsEach);
  members[0]!.signedAt = new Date().toISOString(); // proposing is signing
  return db.circles().save(
    db.circles().create({ memberIds: members.map((m) => m.userId), members, status: "proposed", sessionsEach, plan, planSource: source, createdById: meId }),
  );
}

export async function signCircle(circle: Circle, userId: string) {
  if (circle.status !== "proposed") throw conflict("This circle can't be signed right now.");
  const m = circle.members.find((x) => x.userId === userId);
  if (!m) throw forbidden();
  if (m.signedAt) throw conflict("You already signed this circle.");
  m.signedAt = new Date().toISOString();
  circle.members = [...circle.members];
  if (circle.members.every((x) => x.signedAt)) circle.status = "active";
  return db.circles().save(circle);
}

export async function declineCircle(circle: Circle) {
  if (circle.status !== "proposed") throw conflict("Only a circle that hasn't started can be declined.");
  circle.status = "declined";
  return db.circles().save(circle);
}

export async function logCircleSession(circle: Circle, teacherId: string, input: { topic?: string; notes?: string }) {
  if (circle.status !== "active") throw conflict("Sessions can be logged only on an active circle.");
  const i = circle.members.findIndex((m) => m.userId === teacherId);
  if (i < 0) throw forbidden();
  const learner = circle.members[(i + 1) % circle.members.length]!;
  const mine = await db.sessions().find({ where: { circleId: circle.id, teacherId }, order: { number: "ASC" } });
  if (mine.some((s) => s.status === "logged")) throw conflict(`Your last session is still waiting for ${first(learner.name)} to confirm it.`);
  if (mine.length >= circle.sessionsEach) throw conflict("You have already taught every session you promised.");
  const number = mine.length + 1;
  const topic = input.topic?.trim() || circle.plan?.[i]?.[number - 1]?.title || `Session ${number}`;
  return db.sessions().save(
    db.sessions().create({
      swapId: null,
      circleId: circle.id,
      teacherId,
      learnerId: learner.userId,
      skillId: circle.members[i]!.teachesSkillId,
      number,
      topic,
      notes: input.notes ?? "",
      status: "logged",
    }),
  );
}

/** Everything the circle page needs, from the viewer's seat. */
export async function circleView(circle: Circle, viewerId: string) {
  const { sessions, given, percent } = await circleProgress(circle);
  const n = circle.members.length;
  const me = circle.members.findIndex((m) => m.userId === viewerId);
  const users = await db.users().findBy({ id: In(circle.memberIds) });
  const uni = new Map(users.map((u) => [u.id, u.university]));
  return {
    id: circle.id,
    status: circle.status,
    sessionsEach: circle.sessionsEach,
    planSource: circle.planSource,
    percent,
    meetUrl: ["active", "completed"].includes(circle.status) ? meetUrl(circle.id) : null,
    completedAt: circle.completedAt,
    createdAt: circle.createdAt,
    myIndex: me,
    members: circle.members.map((m, i) => {
      const learner = circle.members[(i + 1) % n]!;
      const received = given[(i - 1 + n) % n] ?? 0;
      return {
        id: m.userId,
        name: m.name,
        university: uni.get(m.userId) ?? "",
        isBot: m.isBot,
        isMe: m.userId === viewerId,
        signed: Boolean(m.signedAt),
        teaches: { id: m.teachesSkillId, name: m.teachesSkill },
        teachesTo: { id: learner.userId, name: learner.name },
        given: given[i] ?? 0,
        received,
        /** Splitwise-style: what this person gave minus what they got. */
        balance: (given[i] ?? 0) - received,
        plan: circle.plan?.[i] ?? [],
      };
    }),
    sessions: sessions.map((s) => ({
      id: s.id,
      number: s.number,
      topic: s.topic,
      status: s.status,
      confirmedAt: s.confirmedAt,
      createdAt: s.createdAt,
      teacherId: s.teacherId,
      learnerId: s.learnerId,
      iTaught: s.teacherId === viewerId,
      canConfirm: s.learnerId === viewerId && s.status === "logged",
    })),
  };
}

// ---------------------------------------------------------------------------
// Demo partners in a circle sign and teach on their own, step by step as the
// app polls, exactly like in two-person swaps.
// ---------------------------------------------------------------------------
const BOT_WAIT_MS = 2000;
const waited = (since: Date | string | null | undefined) => !since || Date.now() - new Date(since).getTime() >= BOT_WAIT_MS;

export async function advanceCircleBots(userId: string) {
  for (const circle of await openCirclesOf(userId)) {
    try {
      const bots = circle.members.filter((m) => m.isBot);
      if (bots.length === 0) continue;
      if (circle.status === "proposed") {
        // One bot signs per poll, so the judge sees signatures arrive one by one.
        const next = bots.find((b) => !b.signedAt);
        if (next && waited(circle.updatedAt)) await signCircle(circle, next.userId);
        continue;
      }
      const sessions = await db.sessions().find({ where: { circleId: circle.id }, order: { number: "ASC" } });
      for (const bot of bots) {
        for (const s of sessions) {
          if (s.learnerId === bot.userId && s.status === "logged" && waited(s.createdAt)) await confirmSession(s.id, bot.userId);
        }
        const taught = sessions.filter((s) => s.teacherId === bot.userId);
        if (taught.some((s) => s.status === "logged") || taught.length >= circle.sessionsEach) continue;
        const since = taught.length ? taught[taught.length - 1]!.confirmedAt : circle.updatedAt;
        if (!waited(since)) continue;
        const fresh = await db.circles().findOneBy({ id: circle.id });
        if (fresh?.status === "active") await logCircleSession(fresh, bot.userId, {});
      }
    } catch (err) {
      console.warn("Demo circle step skipped:", (err as Error).message);
    }
  }
}

/** Group balance for the ledger: per circle, sessions I gave minus sessions I got. */
export async function circleLedger(userId: string) {
  const rows: { circleId: string; given: string; received: string }[] = await AppDataSource.query(
    `SELECT s."circleId" AS "circleId",
            COUNT(*) FILTER (WHERE s."teacherId" = $1) AS given,
            COUNT(*) FILTER (WHERE s."learnerId" = $1) AS received
       FROM sessions s
      WHERE s.status = 'confirmed' AND s."circleId" IS NOT NULL AND $1 IN (s."teacherId", s."learnerId")
      GROUP BY s."circleId"`,
    [userId],
  );
  if (rows.length === 0) return [];
  const circles = await db.circles().findBy({ id: In(rows.map((r) => r.circleId)) });
  return rows.map((r) => {
    const c = circles.find((x) => x.id === r.circleId);
    const others = (c?.members ?? []).filter((m) => m.userId !== userId).map((m) => first(m.name));
    const given = Number(r.given);
    const received = Number(r.received);
    return { partnerId: r.circleId, partnerName: `Circle with ${others.join(" & ")}`, given, received, balance: given - received, circle: true };
  });
}
