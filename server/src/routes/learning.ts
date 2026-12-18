import { Router } from "express";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { asyncHandler, notFound, parse } from "../lib/http";
import { requireAuth, userId } from "../middleware/auth";
import { learningJourney, pathFor, setStep, setWatched, startPath, stopPath } from "../services/learningProgress";

export const learningRouter = Router();

// A fresh path costs a web search; cached ones are cheap, but keep any one user from hammering it.
const limiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 40,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => req.userId ?? req.ip ?? "anon",
  message: { error: "Too many learning paths in an hour. Try again a little later." },
});

learningRouter.get(
  "/learning-path/:skillId",
  requireAuth,
  limiter,
  asyncHandler(async (req, res) => {
    const { skillId } = parse(z.object({ skillId: z.coerce.number().int().positive("Invalid skill") }), req.params);
    const { level } = parse(z.object({ level: z.enum(["beginner", "intermediate", "advanced"]).default("beginner") }), req.query);
    // Once started, the learner gets their saved copy and their progress.
    const path = await pathFor(userId(req), skillId, level);
    if (!path) throw notFound("Skill");
    res.json(path);
  }),
);

const skillParam = z.object({ skillId: z.coerce.number().int().positive("Invalid skill") });

learningRouter.get(
  "/learning",
  requireAuth,
  asyncHandler(async (req, res) => {
    res.json(await learningJourney(userId(req)));
  }),
);

learningRouter.post(
  "/learning-path/:skillId/start",
  requireAuth,
  limiter,
  asyncHandler(async (req, res) => {
    const { skillId } = parse(skillParam, req.params);
    const { level, restart } = parse(
      z.object({ level: z.enum(["beginner", "intermediate", "advanced"]).default("beginner"), restart: z.boolean().default(false) }),
      req.body ?? {},
    );
    res.status(201).json(await startPath(userId(req), skillId, level, restart));
  }),
);

learningRouter.put(
  "/learning-path/:skillId/steps/:index",
  requireAuth,
  asyncHandler(async (req, res) => {
    const { skillId, index } = parse(skillParam.extend({ index: z.coerce.number().int().min(0).max(20) }), req.params);
    const { done } = parse(z.object({ done: z.boolean() }), req.body);
    res.json(await setStep(userId(req), skillId, index, done));
  }),
);

learningRouter.put(
  "/learning-path/:skillId/resources",
  requireAuth,
  asyncHandler(async (req, res) => {
    const { skillId } = parse(skillParam, req.params);
    const { url, watched } = parse(z.object({ url: z.string().url().max(500), watched: z.boolean() }), req.body);
    res.json(await setWatched(userId(req), skillId, url, watched));
  }),
);

learningRouter.delete(
  "/learning-path/:skillId/progress",
  requireAuth,
  asyncHandler(async (req, res) => {
    const { skillId } = parse(skillParam, req.params);
    await stopPath(userId(req), skillId);
    res.status(204).end();
  }),
);
