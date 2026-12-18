import { Router } from "express";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { asyncHandler, conflict, forbidden, parse } from "../lib/http";
import { requireAuth, userId } from "../middleware/auth";
import {
  advanceCircleBots,
  circleView,
  declineCircle,
  loadCircleFor,
  logCircleSession,
  myCircles,
  proposeCircle,
  signCircle,
  suggestCircles,
} from "../services/circles";

export const circlesRouter = Router();
circlesRouter.use(requireAuth);

const idParam = z.object({ id: z.string().uuid("Invalid id") });
const aiLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => req.userId ?? req.ip ?? "anon",
  message: { error: "Too many circle proposals. Try again in an hour." },
});

circlesRouter.get(
  "/circles/suggestions",
  asyncHandler(async (req, res) => {
    res.json(await suggestCircles(userId(req)));
  }),
);

circlesRouter.get(
  "/circles",
  asyncHandler(async (req, res) => {
    const me = userId(req);
    await advanceCircleBots(me);
    const out = [];
    for (const c of await myCircles(me)) {
      const v = await circleView(c, me);
      out.push({ ...v, sessions: undefined, waitingForMe: v.sessions.filter((s) => s.canConfirm).length });
    }
    res.json(out);
  }),
);

const proposeSchema = z.object({
  members: z
    .array(z.object({ userId: z.string().uuid(), teachesSkillId: z.number().int().positive() }))
    .length(3, "A circle has three people"),
  sessionsEach: z.number().int().min(2).max(6).default(3),
});

circlesRouter.post(
  "/circles",
  aiLimiter,
  asyncHandler(async (req, res) => {
    const me = userId(req);
    const input = parse(proposeSchema, req.body);
    const circle = await proposeCircle(me, input.members, input.sessionsEach);
    res.status(201).json(await circleView(circle, me));
  }),
);

circlesRouter.get(
  "/circles/:id",
  asyncHandler(async (req, res) => {
    const me = userId(req);
    const { id } = parse(idParam, req.params);
    await advanceCircleBots(me);
    res.json(await circleView(await loadCircleFor(me, id), me));
  }),
);

circlesRouter.post(
  "/circles/:id/sign",
  asyncHandler(async (req, res) => {
    const me = userId(req);
    const circle = await signCircle(await loadCircleFor(me, parse(idParam, req.params).id), me);
    res.json(await circleView(circle, me));
  }),
);

circlesRouter.post(
  "/circles/:id/decline",
  asyncHandler(async (req, res) => {
    const me = userId(req);
    const circle = await loadCircleFor(me, parse(idParam, req.params).id);
    if (!circle.memberIds.includes(me)) throw forbidden();
    res.json(await circleView(await declineCircle(circle), me));
  }),
);

const sessionSchema = z.object({
  topic: z.string().trim().max(160).optional(),
  notes: z.string().trim().max(1000).optional(),
});

circlesRouter.post(
  "/circles/:id/sessions",
  asyncHandler(async (req, res) => {
    const me = userId(req);
    const input = parse(sessionSchema, req.body);
    const circle = await loadCircleFor(me, parse(idParam, req.params).id);
    if (circle.status !== "active") throw conflict("Sessions can be logged only on an active circle.");
    await logCircleSession(circle, me, input);
    res.status(201).json(await circleView(await loadCircleFor(me, circle.id), me));
  }),
);
