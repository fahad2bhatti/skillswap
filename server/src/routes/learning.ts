import { Router } from "express";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { asyncHandler, notFound, parse } from "../lib/http";
import { requireAuth } from "../middleware/auth";
import { getLearningPath } from "../services/learning";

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
    const path = await getLearningPath(skillId, level);
    if (!path) throw notFound("Skill");
    res.json(path);
  }),
);
