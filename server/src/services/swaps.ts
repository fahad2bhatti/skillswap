import { In } from "typeorm";
import { db } from "../data-source";
import type { Session } from "../entities/Session";
import type { Swap } from "../entities/Swap";
import type { User } from "../entities/User";
import { badRequest, conflict, forbidden, notFound } from "../lib/http";
import { checkCircleCompletion } from "./circleProgress";
import { generatePlan } from "./plan";

const BOT_DELAY_MS = 2500;

export function meetUrl(swapId: string): string {
  return `https://meet.jit.si/SkillSwap-${swapId.slice(0, 8)}`;
}

/** Loads a swap only if the user is part of it. Outsiders get 404, not a hint that it exists. */
export async function loadSwapFor(userId: string, swapId: string): Promise<Swap> {
  const swap = await db.swaps().findOne({
    where: { id: swapId },
    relations: { requester: true, receiver: true },
  });
  if (!swap || (swap.requesterId !== userId && swap.receiverId !== userId)) throw notFound("Swap");
  return swap;
}

async function learnLevel(userId: string, skillId: number): Promise<string> {
  const row = await db.userSkills().findOne({ where: { userId, skillId, type: "learn" } });
  return row?.level ?? "beginner";
}

export async function acceptSwap(swap: Swap): Promise<Swap> {
  if (swap.status !== "pending") throw conflict("This request has already been answered.");
  const { plan, source } = await generatePlan({
    requesterName: swap.requester.name,
    receiverName: swap.receiver.name,
    requesterSkill: swap.requesterSkill.name,
    receiverSkill: swap.receiverSkill.name,
    requesterLevelInReceiverSkill: await learnLevel(swap.requesterId, swap.receiverSkillId),
    receiverLevelInRequesterSkill: await learnLevel(swap.receiverId, swap.requesterSkillId),
    sessions: swap.sessionsEach,
  });
  swap.status = "accepted";
  swap.plan = plan;
  swap.planSource = source;
  await db.swaps().save(swap);
  return swap;
}

export async function regeneratePlan(swap: Swap): Promise<Swap> {
  if (swap.status !== "accepted") throw conflict("The plan can only change before both of you sign.");
  swap.status = "pending";
  const updated = await acceptSwap(swap);
  updated.requesterSignedAt = null;
  updated.receiverSignedAt = null;
  return db.swaps().save(updated);
}

export async function signSwap(swap: Swap, userId: string): Promise<Swap> {
  if (swap.status !== "accepted") throw conflict("This contract can't be signed right now.");
  const now = new Date();
  if (swap.requesterId === userId) {
    if (swap.requesterSignedAt) throw conflict("You already signed this contract.");
    swap.requesterSignedAt = now;
  } else {
    if (swap.receiverSignedAt) throw conflict("You already signed this contract.");
    swap.receiverSignedAt = now;
  }
  if (swap.requesterSignedAt && swap.receiverSignedAt) swap.status = "active";
  await db.swaps().save(swap);
  return swap;
}

export async function logSession(
  swap: Swap,
  teacherId: string,
  input: { topic?: string; notes?: string; scheduledAt?: Date | null },
): Promise<Session> {
  if (swap.status !== "active") throw conflict("Sessions can be logged only on an active swap.");
  const isRequester = swap.requesterId === teacherId;
  const learnerId = isRequester ? swap.receiverId : swap.requesterId;
  const skillId = isRequester ? swap.requesterSkillId : swap.receiverSkillId;

  const mine = await db.sessions().find({ where: { swapId: swap.id, teacherId }, order: { number: "ASC" } });
  if (mine.some((s) => s.status === "logged")) {
    throw conflict("Your last session is still waiting for your partner to confirm it.");
  }
  if (mine.length >= swap.sessionsEach) throw conflict("You have already taught every session you promised.");

  const number = mine.length + 1;
  const steps = isRequester ? swap.plan?.requesterTeaches : swap.plan?.receiverTeaches;
  const topic = input.topic?.trim() || steps?.[number - 1]?.title || `Session ${number}`;

  const session = db.sessions().create({
    swapId: swap.id,
    teacherId,
    learnerId,
    skillId,
    number,
    topic,
    notes: input.notes ?? "",
    scheduledAt: input.scheduledAt ?? null,
    status: "logged",
  });
  await db.sessions().save(session);
  return session;
}

export async function confirmSession(sessionId: string, userId: string): Promise<Session> {
  const session = await db.sessions().findOne({ where: { id: sessionId } });
  if (!session || (session.learnerId !== userId && session.teacherId !== userId)) throw notFound("Session");
  if (session.learnerId !== userId) throw forbidden("Only the learner can confirm a session.");
  if (session.status === "confirmed") throw conflict("This session is already confirmed.");
  session.status = "confirmed";
  session.confirmedAt = new Date();
  await db.sessions().save(session);
  if (session.swapId) await checkCompletion(session.swapId);
  if (session.circleId) await checkCircleCompletion(session.circleId);
  return session;
}

export async function progress(swap: Swap) {
  const sessions = await db.sessions().find({ where: { swapId: swap.id }, order: { createdAt: "ASC" } });
  const confirmedBy = (teacherId: string) =>
    sessions.filter((s) => s.teacherId === teacherId && s.status === "confirmed").length;
  const requesterGiven = confirmedBy(swap.requesterId);
  const receiverGiven = confirmedBy(swap.receiverId);
  const total = swap.sessionsEach * 2;
  return {
    sessions,
    requesterGiven,
    receiverGiven,
    sessionsEach: swap.sessionsEach,
    percent: Math.round((100 * (requesterGiven + receiverGiven)) / total),
  };
}

async function checkCompletion(swapId: string) {
  const swap = await db.swaps().findOneByOrFail({ id: swapId });
  if (swap.status !== "active") return;
  const p = await progress(swap);
  if (p.requesterGiven >= swap.sessionsEach && p.receiverGiven >= swap.sessionsEach) {
    swap.status = "completed";
    swap.completedAt = new Date();
    await db.swaps().save(swap);
  }
}

/** Shape a swap for the person looking at it. */
export function swapView(swap: Swap, viewerId: string) {
  const iAmRequester = swap.requesterId === viewerId;
  const partner: User = iAmRequester ? swap.receiver : swap.requester;
  return {
    id: swap.id,
    status: swap.status,
    role: iAmRequester ? "requester" : "receiver",
    direction: iAmRequester ? "outgoing" : "incoming",
    partner: partner ? { id: partner.id, name: partner.name, university: partner.university, isBot: partner.isBot } : null,
    iTeach: iAmRequester ? swap.requesterSkill : swap.receiverSkill,
    theyTeach: iAmRequester ? swap.receiverSkill : swap.requesterSkill,
    message: swap.message,
    matchScore: swap.matchScore,
    sessionsEach: swap.sessionsEach,
    plan: swap.plan
      ? {
          iTeach: iAmRequester ? swap.plan.requesterTeaches : swap.plan.receiverTeaches,
          theyTeach: iAmRequester ? swap.plan.receiverTeaches : swap.plan.requesterTeaches,
          source: swap.planSource,
        }
      : null,
    iSigned: Boolean(iAmRequester ? swap.requesterSignedAt : swap.receiverSignedAt),
    theySigned: Boolean(iAmRequester ? swap.receiverSignedAt : swap.requesterSignedAt),
    meetUrl: ["active", "completed"].includes(swap.status) ? meetUrl(swap.id) : null,
    completedAt: swap.completedAt,
    createdAt: swap.createdAt,
  };
}

export async function assertCanRequest(requesterId: string, receiverId: string, mySkillId: number, theirSkillId: number) {
  if (requesterId === receiverId) throw badRequest("You can't send a swap request to yourself.");
  const receiver = await db.users().findOneBy({ id: receiverId });
  if (!receiver || receiver.isDemo) throw notFound("User");

  const iTeach = await db.userSkills().findOneBy({ userId: requesterId, skillId: mySkillId, type: "teach" });
  if (!iTeach) throw badRequest("Add this skill to your 'Can teach' list first.");
  const theyTeach = await db.userSkills().findOneBy({ userId: receiverId, skillId: theirSkillId, type: "teach" });
  if (!theyTeach) throw badRequest(`${receiver.name} doesn't teach that skill.`);

  const open = await db.swaps()
    .createQueryBuilder("s")
    .where("s.status IN (:...open)", { open: ["pending", "accepted", "active"] })
    .andWhere(
      "((s.requesterId = :a AND s.receiverId = :b) OR (s.requesterId = :b AND s.receiverId = :a))",
      { a: requesterId, b: receiverId },
    )
    .getOne();
  if (open) throw conflict(`You already have an open swap with ${receiver.name}.`);
  return receiver;
}

// ---------------------------------------------------------------------------
// Demo partners: bots answer on their own so a judge can finish a swap alone.
// They act when the app next asks about the swap (the client polls every 3 s
// while it waits on a bot), not on a timer, so this also works on serverless
// hosts where nothing runs after the response is sent.
// ---------------------------------------------------------------------------

const BOT_WAIT_MS = 2000;
const waited = (since: Date | null | undefined) => !since || Date.now() - new Date(since).getTime() >= BOT_WAIT_MS;

async function fullSwap(id: string) {
  return db.swaps().findOneOrFail({ where: { id }, relations: { requester: true, receiver: true } });
}

async function advanceSwap(start: Swap, botIds: string[]) {
  let swap = start;

  // A bot that received a request accepts it (the plan is written here).
  if (swap.status === "pending" && botIds.includes(swap.receiverId) && waited(swap.createdAt)) {
    swap = await acceptSwap(swap);
    return; // sign on the next poll, so the "accepted" step is visible
  }

  // Bots sign a contract once it has been on screen for a moment.
  if (swap.status === "accepted" && waited(swap.updatedAt)) {
    for (const id of botIds) {
      const signed = id === swap.requesterId ? swap.requesterSignedAt : swap.receiverSignedAt;
      if (!signed && swap.status === "accepted") swap = await signSwap(swap, id);
    }
    return;
  }

  if (swap.status !== "active") return;
  const sessions = await db.sessions().find({ where: { swapId: swap.id }, order: { number: "ASC" } });

  for (const id of botIds) {
    // Confirm what the human taught them.
    for (const s of sessions) {
      if (s.learnerId === id && s.status === "logged" && waited(s.createdAt)) await confirmSession(s.id, id);
    }
    // Teach their next session once the last one was confirmed.
    const taught = sessions.filter((s) => s.teacherId === id);
    if (taught.some((s) => s.status === "logged") || taught.length >= swap.sessionsEach) continue;
    const since = taught.length ? taught[taught.length - 1]!.confirmedAt : swap.updatedAt;
    if (!waited(since)) continue;
    const fresh = await fullSwap(swap.id);
    if (fresh.status === "active") await logSession(fresh, id, {});
  }
}

/** Moves every swap between this user and a demo partner one step forward, if it is the bot's turn. */
export async function advanceBots(userId: string) {
  const open = await db.swaps().find({
    where: [
      { requesterId: userId, status: In(["pending", "accepted", "active"]) },
      { receiverId: userId, status: In(["pending", "accepted", "active"]) },
    ],
    relations: { requester: true, receiver: true },
  });
  for (const swap of open) {
    const botIds = [swap.requester, swap.receiver].filter((u) => u?.isBot).map((u) => u.id);
    if (botIds.length === 0) continue;
    try {
      await advanceSwap(swap, botIds);
    } catch (err) {
      // Another poll may have done the same step a moment earlier; that's fine.
      console.warn("Demo partner step skipped:", (err as Error).message);
    }
  }
}
