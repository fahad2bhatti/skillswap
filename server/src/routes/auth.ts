import bcrypt from "bcryptjs";
import { Router } from "express";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { db } from "../data-source";
import { asyncHandler, conflict, HttpError, parse } from "../lib/http";
import { requireAuth, signToken, userId } from "../middleware/auth";
import { createDemoGuest } from "../services/demo";
import { getUserStats } from "../services/stats";

export const authRouter = Router();

const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false });
const demoLimiter = rateLimit({ windowMs: 60 * 60 * 1000, limit: 20, standardHeaders: true, legacyHeaders: false });

const registerSchema = z.object({
  name: z.string().trim().min(2, "Name is too short").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  password: z.string().min(8, "Use at least 8 characters").max(100),
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  password: z.string().min(1, "Enter your password"),
});

export async function meView(id: string) {
  const user = await db.users().findOneOrFail({ where: { id }, relations: { skills: true } });
  return {
    id: user.id,
    name: user.name,
    email: user.isDemo ? null : user.email,
    bio: user.bio,
    university: user.university,
    city: user.city,
    githubUsername: user.githubUsername,
    isDemo: user.isDemo,
    skills: user.skills.map((s) => ({ skillId: s.skillId, name: s.skill.name, category: s.skill.category, type: s.type, level: s.level })),
    stats: await getUserStats(user.id),
  };
}

authRouter.post(
  "/register",
  authLimiter,
  asyncHandler(async (req, res) => {
    const input = parse(registerSchema, req.body);
    if (await db.users().existsBy({ email: input.email })) throw conflict("An account with this email already exists.");
    const user = await db.users().save(
      db.users().create({ name: input.name, email: input.email, passwordHash: await bcrypt.hash(input.password, 10) }),
    );
    res.status(201).json({ token: signToken(user.id), user: await meView(user.id) });
  }),
);

authRouter.post(
  "/login",
  authLimiter,
  asyncHandler(async (req, res) => {
    const input = parse(loginSchema, req.body);
    const user = await db.users()
      .createQueryBuilder("u")
      .addSelect("u.passwordHash")
      .where("u.email = :email", { email: input.email })
      .getOne();
    const ok = user && !user.isDemo && (await bcrypt.compare(input.password, user.passwordHash));
    if (!ok) throw new HttpError(401, "Email or password is incorrect.");
    await db.users().update(user.id, { lastActiveAt: new Date() });
    res.json({ token: signToken(user.id), user: await meView(user.id) });
  }),
);

authRouter.post(
  "/demo",
  demoLimiter,
  asyncHandler(async (_req, res) => {
    const guest = await createDemoGuest();
    res.status(201).json({ token: signToken(guest.id, true), user: await meView(guest.id) });
  }),
);

authRouter.get(
  "/me",
  requireAuth,
  asyncHandler(async (req, res) => {
    const id = userId(req);
    if (!(await db.users().existsBy({ id }))) throw new HttpError(401, "Your account no longer exists. Please log in again.");
    await db.users().update(id, { lastActiveAt: new Date() });
    res.json(await meView(id));
  }),
);
