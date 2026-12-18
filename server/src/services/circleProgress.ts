import { db } from "../data-source";
import type { Circle } from "../entities/Circle";

/** Confirmed sessions per member (as teacher) and the whole circle's percent done. */
export async function circleProgress(circle: Circle) {
  const sessions = await db.sessions().find({ where: { circleId: circle.id }, order: { createdAt: "ASC" } });
  const given = circle.members.map(
    (m) => sessions.filter((s) => s.teacherId === m.userId && s.status === "confirmed").length,
  );
  const total = circle.sessionsEach * circle.members.length;
  const done = given.reduce((a, b) => a + b, 0);
  return { sessions, given, percent: total ? Math.round((100 * done) / total) : 0 };
}

export async function checkCircleCompletion(circleId: string) {
  const circle = await db.circles().findOneBy({ id: circleId });
  if (!circle || circle.status !== "active") return;
  const { given } = await circleProgress(circle);
  if (given.every((g) => g >= circle.sessionsEach)) {
    circle.status = "completed";
    circle.completedAt = new Date();
    await db.circles().save(circle);
  }
}
