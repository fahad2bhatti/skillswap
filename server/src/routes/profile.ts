import { Router } from "express";
import { learningJourney } from "../services/learningProgress";
import { skillsWithVerification } from "../services/skillCheck";
import rateLimit from "express-rate-limit";
import { In } from "typeorm";
import { z } from "zod";
import { AppDataSource, db } from "../data-source";
import { UserSkill } from "../entities/UserSkill";
import { asyncHandler, badRequest, notFound, parse } from "../lib/http";
import { requireAuth, userId } from "../middleware/auth";
import { suggestSkillsFromGithub } from "../services/github";
import { getUserStats } from "../services/stats";
import { meView } from "./auth";

export const profileRouter = Router();

profileRouter.get(
  "/skills",
  asyncHandler(async (_req, res) => {
    res.json(await db.skills().find({ order: { category: "ASC", name: "ASC" } }));
  }),
);

const profileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  bio: z.string().trim().max(400).optional(),
  university: z.string().trim().max(120).optional(),
  city: z.string().trim().max(80).optional(),
  githubUsername: z.string().trim().max(39).nullable().optional(),
});

profileRouter.put(
  "/profile",
  requireAuth,
  asyncHandler(async (req, res) => {
    const input = parse(profileSchema, req.body);
    await db.users().update(userId(req), input);
    res.json(await meView(userId(req)));
  }),
);

const level = z.enum(["beginner", "intermediate", "advanced"]);
const skillList = z
  .array(z.object({ skillId: z.number().int().positive(), level }))
  .max(15, "Pick at most 15 skills per list");
const skillsSchema = z.object({ teach: skillList, learn: skillList });

/** Replaces both skill lists in one go. */
profileRouter.put(
  "/profile/skills",
  requireAuth,
  asyncHandler(async (req, res) => {
    const { teach, learn } = parse(skillsSchema, req.body);
    const teachIds = new Set(teach.map((s) => s.skillId));
    if (teachIds.size !== teach.length || new Set(learn.map((s) => s.skillId)).size !== learn.length) {
      throw badRequest("Each skill can appear only once per list.");
    }
    if (learn.some((s) => teachIds.has(s.skillId))) {
      throw badRequest("A skill can't be in both 'Can teach' and 'Want to learn'.");
    }
    const allIds = [...teachIds, ...learn.map((s) => s.skillId)];
    const known = await db.skills().countBy({ id: In(allIds) });
    if (known !== new Set(allIds).size) throw badRequest("One of the skills doesn't exist.");

    const id = userId(req);
    await AppDataSource.transaction(async (tx) => {
      await tx.delete(UserSkill, { userId: id });
      const rows = [
        ...teach.map((s) => ({ userId: id, skillId: s.skillId, level: s.level, type: "teach" as const })),
        ...learn.map((s) => ({ userId: id, skillId: s.skillId, level: s.level, type: "learn" as const })),
      ];
      if (rows.length) await tx.insert(UserSkill, rows);
    });
    res.json(await meView(id));
  }),
);

const githubLimiter = rateLimit({ windowMs: 60 * 60 * 1000, limit: 20, standardHeaders: true, legacyHeaders: false });

profileRouter.post(
  "/profile/github-import",
  requireAuth,
  githubLimiter,
  asyncHandler(async (req, res) => {
    const { username } = parse(z.object({ username: z.string().trim().min(1, "Enter a GitHub username") }), req.body);
    res.json(await suggestSkillsFromGithub(username));
  }),
);

/** Public profile: anyone logged in can view it. */
profileRouter.get(
  "/users/:id",
  requireAuth,
  asyncHandler(async (req, res) => {
    const { id } = parse(z.object({ id: z.string().uuid("Invalid user id") }), req.params);
    const user = await db.users().findOne({ where: { id }, relations: { skills: true } });
    if (!user || (user.isDemo && user.id !== userId(req))) throw notFound("User");

    const reviews = await db.reviews().find({
      where: { revieweeId: id },
      relations: { reviewer: true },
      order: { createdAt: "DESC" },
      take: 20,
    });
    const completed = await db.swaps().find({
      where: [
        { requesterId: id, status: "completed" },
        { receiverId: id, status: "completed" },
      ],
      relations: { requester: true, receiver: true },
      order: { completedAt: "DESC" },
    });

    // Hide "Try Demo" guests from real people's profiles.
    const visibleReviews = reviews.filter((r) => user.isDemo || !r.reviewer.isDemo);
    const visibleCompleted = completed.filter((s) => user.isDemo || !(s.requesterId === id ? s.receiver : s.requester).isDemo);

    res.json({
      id: user.id,
      name: user.name,
      bio: user.bio,
      university: user.university,
      city: user.city,
      githubUsername: user.githubUsername,
      isBot: user.isBot,
      memberSince: user.createdAt,
      skills: await skillsWithVerification(user.id, user.skills),
      stats: await getUserStats(id),
      learning: await learningJourney(id),
      reviews: visibleReviews.map((r) => ({
        id: r.id,
        rating: r.rating,
        comment: r.comment,
        reviewer: { id: r.reviewer.id, name: r.reviewer.name },
        createdAt: r.createdAt,
      })),
      certificates: visibleCompleted.map((s) => {
        const iAmRequester = s.requesterId === id;
        return {
          swapId: s.id,
          taught: (iAmRequester ? s.requesterSkill : s.receiverSkill).name,
          learned: (iAmRequester ? s.receiverSkill : s.requesterSkill).name,
          partner: (iAmRequester ? s.receiver : s.requester).name,
          completedAt: s.completedAt,
        };
      }),
    });
  }),
);
