import { Router } from "express";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { db } from "../data-source";
import { asyncHandler, conflict, forbidden, parse } from "../lib/http";
import { requireAuth, userId } from "../middleware/auth";
import { findMatches, scoreFor } from "../services/matching";
import {
  acceptSwap,
  assertCanRequest,
  confirmSession,
  loadSwapFor,
  logSession,
  onAccepted,
  onRequestCreated,
  progress,
  regeneratePlan,
  signSwap,
  swapView,
} from "../services/swaps";

export const swapsRouter = Router();
swapsRouter.use(requireAuth);

const uuidParam = z.object({ id: z.string().uuid("Invalid id") });
const aiLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 15,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => req.userId ?? req.ip ?? "anon",
  message: { error: "Too many plan requests. Try again in an hour." },
});

swapsRouter.get(
  "/matches",
  asyncHandler(async (req, res) => {
    res.json(await findMatches(userId(req)));
  }),
);

swapsRouter.get(
  "/swaps",
  asyncHandler(async (req, res) => {
    const me = userId(req);
    const swaps = await db.swaps().find({
      where: [{ requesterId: me }, { receiverId: me }],
      relations: { requester: true, receiver: true },
      order: { createdAt: "DESC" },
    });
    const out = [];
    for (const s of swaps) {
      const p = await progress(s);
      out.push({ ...swapView(s, me), progress: { percent: p.percent, iGave: s.requesterId === me ? p.requesterGiven : p.receiverGiven, theyGave: s.requesterId === me ? p.receiverGiven : p.requesterGiven } });
    }
    res.json(out);
  }),
);

const requestSchema = z.object({
  receiverId: z.string().uuid("Pick who to swap with"),
  iTeachSkillId: z.number().int().positive(),
  theyTeachSkillId: z.number().int().positive(),
  message: z.string().trim().max(500).default(""),
  sessionsEach: z.number().int().min(2).max(8).default(4),
});

swapsRouter.post(
  "/swaps",
  asyncHandler(async (req, res) => {
    const me = userId(req);
    const input = parse(requestSchema, req.body);
    await assertCanRequest(me, input.receiverId, input.iTeachSkillId, input.theyTeachSkillId);
    const saved = await db.swaps().save(
      db.swaps().create({
        requesterId: me,
        receiverId: input.receiverId,
        requesterSkillId: input.iTeachSkillId,
        receiverSkillId: input.theyTeachSkillId,
        message: input.message,
        sessionsEach: input.sessionsEach,
        matchScore: await scoreFor(me, input.receiverId),
      }),
    );
    const swap = await loadSwapFor(me, saved.id);
    void onRequestCreated(swap);
    res.status(201).json(swapView(swap, me));
  }),
);

swapsRouter.get(
  "/swaps/:id",
  asyncHandler(async (req, res) => {
    const me = userId(req);
    const { id } = parse(uuidParam, req.params);
    const swap = await loadSwapFor(me, id);
    const p = await progress(swap);
    const iAmRequester = swap.requesterId === me;
    const review = await db.reviews().findOneBy({ swapId: swap.id, reviewerId: me });
    res.json({
      ...swapView(swap, me),
      progress: {
        percent: p.percent,
        iGave: iAmRequester ? p.requesterGiven : p.receiverGiven,
        theyGave: iAmRequester ? p.receiverGiven : p.requesterGiven,
        sessionsEach: p.sessionsEach,
      },
      sessions: p.sessions.map((s) => ({
        id: s.id,
        number: s.number,
        topic: s.topic,
        notes: s.notes,
        scheduledAt: s.scheduledAt,
        status: s.status,
        confirmedAt: s.confirmedAt,
        iTaught: s.teacherId === me,
        canConfirm: s.learnerId === me && s.status === "logged",
      })),
      myReview: review ? { rating: review.rating, comment: review.comment } : null,
    });
  }),
);

swapsRouter.post(
  "/swaps/:id/accept",
  aiLimiter,
  asyncHandler(async (req, res) => {
    const me = userId(req);
    const swap = await loadSwapFor(me, parse(uuidParam, req.params).id);
    if (swap.receiverId !== me) throw forbidden("Only the person who received the request can accept it.");
    const accepted = await acceptSwap(swap);
    void onAccepted(accepted);
    res.json(swapView(accepted, me));
  }),
);

swapsRouter.post(
  "/swaps/:id/decline",
  asyncHandler(async (req, res) => {
    const me = userId(req);
    const swap = await loadSwapFor(me, parse(uuidParam, req.params).id);
    if (swap.receiverId !== me) throw forbidden("Only the person who received the request can decline it.");
    if (swap.status !== "pending") throw conflict("This request has already been answered.");
    swap.status = "declined";
    await db.swaps().save(swap);
    res.json(swapView(swap, me));
  }),
);

/** Either side can back out before the contract is active. Active swaps can't be cancelled: that's skill debt. */
swapsRouter.post(
  "/swaps/:id/cancel",
  asyncHandler(async (req, res) => {
    const me = userId(req);
    const swap = await loadSwapFor(me, parse(uuidParam, req.params).id);
    if (!["pending", "accepted"].includes(swap.status)) {
      throw conflict("Only swaps that haven't started can be cancelled.");
    }
    swap.status = "cancelled";
    await db.swaps().save(swap);
    res.json(swapView(swap, me));
  }),
);

swapsRouter.post(
  "/swaps/:id/regenerate-plan",
  aiLimiter,
  asyncHandler(async (req, res) => {
    const me = userId(req);
    const swap = await regeneratePlan(await loadSwapFor(me, parse(uuidParam, req.params).id));
    void onAccepted(swap);
    res.json(swapView(swap, me));
  }),
);

swapsRouter.post(
  "/swaps/:id/sign",
  asyncHandler(async (req, res) => {
    const me = userId(req);
    const swap = await signSwap(await loadSwapFor(me, parse(uuidParam, req.params).id), me);
    res.json(swapView(swap, me));
  }),
);

const sessionSchema = z.object({
  topic: z.string().trim().max(160).optional(),
  notes: z.string().trim().max(1000).optional(),
  scheduledAt: z.coerce.date().nullable().optional(),
});

swapsRouter.post(
  "/swaps/:id/sessions",
  asyncHandler(async (req, res) => {
    const me = userId(req);
    const input = parse(sessionSchema, req.body);
    const swap = await loadSwapFor(me, parse(uuidParam, req.params).id);
    res.status(201).json(await logSession(swap, me, input));
  }),
);

swapsRouter.post(
  "/sessions/:id/confirm",
  asyncHandler(async (req, res) => {
    const me = userId(req);
    res.json(await confirmSession(parse(uuidParam, req.params).id, me));
  }),
);

const reviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(500).default(""),
});

swapsRouter.post(
  "/swaps/:id/review",
  asyncHandler(async (req, res) => {
    const me = userId(req);
    const input = parse(reviewSchema, req.body);
    const swap = await loadSwapFor(me, parse(uuidParam, req.params).id);
    if (swap.status !== "completed") throw conflict("You can review once the swap is completed.");
    if (await db.reviews().existsBy({ swapId: swap.id, reviewerId: me })) {
      throw conflict("You already reviewed this swap.");
    }
    const revieweeId = swap.requesterId === me ? swap.receiverId : swap.requesterId;
    const review = await db.reviews().save(
      db.reviews().create({ swapId: swap.id, reviewerId: me, revieweeId, ...input }),
    );
    res.status(201).json({ id: review.id, rating: review.rating, comment: review.comment });
  }),
);
