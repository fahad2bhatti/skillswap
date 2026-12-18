import { Router } from "express";
import { In } from "typeorm";
import { z } from "zod";
import { AppDataSource, db } from "../data-source";
import { asyncHandler, notFound, parse } from "../lib/http";
import { requireAuth, userId } from "../middleware/auth";
import { getLedger } from "../services/ledger";
import { getUserStats } from "../services/stats";
import { advanceBots, progress, swapView } from "../services/swaps";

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
    await advanceBots(me);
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

    // Confirmed sessions per week (taught + learned) for the last 8 weeks, oldest first.
    const weekRows: { week: string; taught: string; learned: string }[] = await AppDataSource.query(
      `SELECT to_char(date_trunc('week', "confirmedAt" AT TIME ZONE 'UTC'), 'YYYY-MM-DD') AS week,
              COUNT(*) FILTER (WHERE "teacherId" = $1) AS taught,
              COUNT(*) FILTER (WHERE "learnerId" = $1) AS learned
         FROM sessions
        WHERE status = 'confirmed' AND $1 IN ("teacherId", "learnerId")
          AND "confirmedAt" AT TIME ZONE 'UTC' >= date_trunc('week', now() AT TIME ZONE 'UTC') - interval '7 weeks'
        GROUP BY 1`,
      [me],
    );
    const weekly = [];
    const monday = new Date();
    monday.setUTCHours(0, 0, 0, 0);
    monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7));
    for (let i = 7; i >= 0; i--) {
      const start = new Date(monday.getTime() - i * 7 * 86_400_000).toISOString().slice(0, 10);
      const row = weekRows.find((r) => r.week === start);
      weekly.push({ weekStart: start, taught: Number(row?.taught ?? 0), learned: Number(row?.learned ?? 0) });
    }

    res.json({
      user: { id: user.id, name: user.name, isDemo: user.isDemo },
      weekly,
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
