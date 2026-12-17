import { Router } from "express";
import { In } from "typeorm";
import { z } from "zod";
import { db } from "../data-source";
import { asyncHandler, notFound, parse } from "../lib/http";
import { requireAuth, userId } from "../middleware/auth";
import { getLedger } from "../services/ledger";
import { getUserStats } from "../services/stats";
import { progress, swapView } from "../services/swaps";

export const dashboardRouter = Router();

dashboardRouter.get(
  "/ledger",
  requireAuth,
  asyncHandler(async (req, res) => {
    res.json(await getLedger(userId(req)));
  }),
);

/** Everything the home screen needs in one request. */
dashboardRouter.get(
  "/dashboard",
  requireAuth,
  asyncHandler(async (req, res) => {
    const me = userId(req);
    const user = await db.users().findOneByOrFail({ id: me });
    const active = await db.swaps().find({
      where: [
        { requesterId: me, status: In(["accepted", "active"]) },
        { receiverId: me, status: In(["accepted", "active"]) },
      ],
      relations: { requester: true, receiver: true },
      order: { createdAt: "DESC" },
    });
    const activeViews = [];
    for (const s of active) {
      const p = await progress(s);
      const iAmRequester = s.requesterId === me;
      activeViews.push({
        ...swapView(s, me),
        progress: {
          percent: p.percent,
          iGave: iAmRequester ? p.requesterGiven : p.receiverGiven,
          theyGave: iAmRequester ? p.receiverGiven : p.requesterGiven,
          sessionsEach: p.sessionsEach,
        },
        waitingForMe: p.sessions.filter((x) => x.learnerId === me && x.status === "logged").length,
      });
    }

    res.json({
      user: { id: user.id, name: user.name, isDemo: user.isDemo },
      stats: await getUserStats(me),
      ledger: await getLedger(me),
      activeSwaps: activeViews,
      incomingRequests: await db.swaps().countBy({ receiverId: me, status: "pending" }),
      sessionsToConfirm: await db.sessions().countBy({ learnerId: me, status: "logged" }),
    });
  }),
);

/** Public certificate page. No login, so it can be shared on LinkedIn. */
dashboardRouter.get(
  "/certificates/:id",
  asyncHandler(async (req, res) => {
    const { id } = parse(z.object({ id: z.string().uuid("Invalid certificate id") }), req.params);
    const swap = await db.swaps().findOne({ where: { id, status: "completed" }, relations: { requester: true, receiver: true } });
    if (!swap) throw notFound("Certificate");
    res.json({
      id: swap.id,
      completedAt: swap.completedAt,
      sessionsEach: swap.sessionsEach,
      people: [
        { name: swap.requester.name, taught: swap.requesterSkill.name, learned: swap.receiverSkill.name },
        { name: swap.receiver.name, taught: swap.receiverSkill.name, learned: swap.requesterSkill.name },
      ],
    });
  }),
);
