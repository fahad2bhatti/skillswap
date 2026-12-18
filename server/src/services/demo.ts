import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import { In, LessThan } from "typeorm";
import { db } from "../data-source";
import type { SkillLevel, SkillType } from "../entities/UserSkill";
import { SKILL_CATALOG } from "./catalog";
import { templatePlan } from "./plan";

/** Demo partners created by the seed script. The guest's sample swaps use them. */
export const DEMO_PARTNERS = {
  sara: "sara.ahmed@skillswap.pk",
  hamza: "hamza.khan@skillswap.pk",
  ayesha: "ayesha.malik@skillswap.pk",
  /** Teaches Kotlin but wants nothing the guest teaches: only a swap circle works. */
  mehwish: "mehwish.iqbal@skillswap.pk",
};

export async function ensureCatalog() {
  const count = await db.skills().count();
  if (count > 0) return;
  await db.skills().insert(SKILL_CATALOG);
  console.log(`Seeded ${SKILL_CATALOG.length} skills`);
}

async function skillIds(names: string[]) {
  const rows = await db.skills().findBy({ name: In(names) });
  return new Map(rows.map((r) => [r.name, r.id]));
}

export async function addSkills(userId: string, list: [string, SkillType, SkillLevel][]) {
  const ids = await skillIds(list.map(([n]) => n));
  const rows = list
    .filter(([n]) => ids.has(n))
    .map(([n, type, level]) => ({ userId, skillId: ids.get(n)!, type, level }));
  if (rows.length) await db.userSkills().insert(rows);
}

/** Deletes guest accounts older than a day. Cascades remove their swaps. */
export async function cleanupDemoUsers() {
  const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const old = await db.users().find({ where: { isDemo: true, createdAt: LessThan(cutoff) }, select: { id: true } });
  if (old.length) await db.users().delete(old.map((u) => u.id));
}

/**
 * "Try Demo": a fresh guest for every click, so two judges never share
 * (or break) the same account. The guest starts with:
 *  - one active swap with Sara (ledger shows "you owe Sara 1 session")
 *  - one incoming request from Hamza
 *  - one completed swap with Ayesha (certificate + 5-star review)
 */
export async function createDemoGuest() {
  await cleanupDemoUsers();

  const guest = await db.users().save(
    db.users().create({
      name: "Guest Developer",
      email: `guest-${crypto.randomUUID()}@demo.skillswap.pk`,
      passwordHash: await bcrypt.hash(crypto.randomUUID(), 8),
      bio: "Exploring SkillSwap. Frontend developer who wants to get into mobile.",
      university: "FAST NUCES",
      city: "Lahore",
      isDemo: true,
    }),
  );

  await addSkills(guest.id, [
    ["React", "teach", "advanced"],
    ["TypeScript", "teach", "intermediate"],
    ["Node.js", "teach", "intermediate"],
    ["Flutter", "learn", "beginner"],
    ["Python", "learn", "beginner"],
    ["Docker", "learn", "beginner"],
    ["Kotlin", "learn", "beginner"],
  ]);

  const partners = await db.users().findBy({ email: In(Object.values(DEMO_PARTNERS)) });
  const by = (email: string) => partners.find((p) => p.email === email);
  const sara = by(DEMO_PARTNERS.sara);
  const hamza = by(DEMO_PARTNERS.hamza);
  const ayesha = by(DEMO_PARTNERS.ayesha);
  const ids = await skillIds(["React", "Flutter", "TypeScript", "Python", "Node.js", "Docker"]);
  const day = 86_400_000;
  const now = Date.now();

  if (sara) {
    const swap = await db.swaps().save(
      db.swaps().create({
        requesterId: guest.id,
        receiverId: sara.id,
        requesterSkillId: ids.get("React")!,
        receiverSkillId: ids.get("Flutter")!,
        status: "active",
        message: "I can help you with React hooks. Would love to learn Flutter from you!",
        matchScore: 88,
        plan: { requesterTeaches: templatePlan("React", 4), receiverTeaches: templatePlan("Flutter", 4) },
        planSource: "template",
        requesterSignedAt: new Date(now - 6 * day),
        receiverSignedAt: new Date(now - 6 * day),
      }),
    );
    const plan = swap.plan!;
    await db.sessions().insert([
      { swapId: swap.id, teacherId: sara.id, learnerId: guest.id, skillId: swap.receiverSkillId, number: 1,
        topic: plan.receiverTeaches[0].title, status: "confirmed", confirmedAt: new Date(now - 5 * day) },
      { swapId: swap.id, teacherId: guest.id, learnerId: sara.id, skillId: swap.requesterSkillId, number: 1,
        topic: plan.requesterTeaches[0].title, status: "confirmed", confirmedAt: new Date(now - 4 * day) },
      { swapId: swap.id, teacherId: sara.id, learnerId: guest.id, skillId: swap.receiverSkillId, number: 2,
        topic: plan.receiverTeaches[1].title, status: "confirmed", confirmedAt: new Date(now - 2 * day) },
      { swapId: swap.id, teacherId: sara.id, learnerId: guest.id, skillId: swap.receiverSkillId, number: 3,
        topic: plan.receiverTeaches[2].title, status: "logged", notes: "Built the counter app together." },
    ]);
  }

  if (hamza) {
    await db.swaps().save(
      db.swaps().create({
        requesterId: hamza.id,
        receiverId: guest.id,
        requesterSkillId: ids.get("Python")!,
        receiverSkillId: ids.get("TypeScript")!,
        status: "pending",
        message: "Saw you teach TypeScript. I can take you from zero to scripts and APIs in Python.",
        matchScore: 81,
      }),
    );
  }

  if (ayesha) {
    const swap = await db.swaps().save(
      db.swaps().create({
        requesterId: guest.id,
        receiverId: ayesha.id,
        requesterSkillId: ids.get("Node.js")!,
        receiverSkillId: ids.get("Docker")!,
        status: "completed",
        message: "Node.js for Docker?",
        matchScore: 76,
        plan: { requesterTeaches: templatePlan("Node.js", 4), receiverTeaches: templatePlan("Docker", 4) },
        planSource: "template",
        requesterSignedAt: new Date(now - 30 * day),
        receiverSignedAt: new Date(now - 30 * day),
        completedAt: new Date(now - 9 * day),
      }),
    );
    const plan = swap.plan!;
    const rows = [];
    for (let i = 1; i <= 4; i++) {
      rows.push(
        { swapId: swap.id, teacherId: guest.id, learnerId: ayesha.id, skillId: swap.requesterSkillId, number: i,
          topic: plan.requesterTeaches[i - 1].title, status: "confirmed" as const, confirmedAt: new Date(now - (30 - i * 5) * day) },
        { swapId: swap.id, teacherId: ayesha.id, learnerId: guest.id, skillId: swap.receiverSkillId, number: i,
          topic: plan.receiverTeaches[i - 1].title, status: "confirmed" as const, confirmedAt: new Date(now - (29 - i * 5) * day) },
      );
    }
    await db.sessions().insert(rows);
    await db.reviews().insert([
      { swapId: swap.id, reviewerId: ayesha.id, revieweeId: guest.id, rating: 5,
        comment: "Explained Express middleware better than any course I paid for." },
      { swapId: swap.id, reviewerId: guest.id, revieweeId: ayesha.id, rating: 5,
        comment: "Docker finally makes sense. Very patient teacher." },
    ]);
  }

  return guest;
}
