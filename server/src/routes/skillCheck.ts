import { Router } from "express";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { asyncHandler, parse } from "../lib/http";
import { requireAuth, userId } from "../middleware/auth";
import { quizAttempt, quizHistory, startQuiz, submitQuiz } from "../services/skillCheck";

export const skillCheckRouter = Router();
skillCheckRouter.use(requireAuth);

const quizLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 12,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => req.userId ?? req.ip ?? "anon",
  message: { error: "Too many Skill Checks. Try again in an hour." },
});

skillCheckRouter.post(
  "/skill-checks",
  quizLimiter,
  asyncHandler(async (req, res) => {
    const { skillId, level } = parse(
      z.object({ skillId: z.number().int().positive(), level: z.enum(["beginner", "intermediate", "advanced"]).optional() }),
      req.body,
    );
    res.status(201).json(await startQuiz(userId(req), skillId, level));
  }),
);

skillCheckRouter.post(
  "/skill-checks/:id/submit",
  asyncHandler(async (req, res) => {
    const { id } = parse(z.object({ id: z.string().uuid("Invalid id") }), req.params);
    const { answers } = parse(z.object({ answers: z.array(z.number().int().min(-1).max(3)).min(1).max(10) }), req.body);
    res.json(await submitQuiz(userId(req), id, answers));
  }),
);

skillCheckRouter.get(
  "/skill-checks",
  asyncHandler(async (req, res) => {
    res.json(await quizHistory(userId(req)));
  }),
);

skillCheckRouter.get(
  "/skill-checks/:id",
  asyncHandler(async (req, res) => {
    const { id } = parse(z.object({ id: z.string().uuid("Invalid id") }), req.params);
    res.json(await quizAttempt(userId(req), id));
  }),
);
