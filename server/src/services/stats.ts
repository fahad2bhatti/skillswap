import { AppDataSource } from "../data-source";

export interface UserStats {
  /** Swaps where both people signed the contract. */
  started: number;
  completed: number;
  /** 0–100. Smoothed so one swap can't push anyone to 0% or 100%. */
  trustScore: number;
  /** 50 per completed swap + 5 per review star received. */
  reputation: number;
  avgRating: number | null;
  reviewCount: number;
}

/** trust = (completed + 2) / (started + 4): a new user starts at 50%. */
export function trustScore(completed: number, started: number): number {
  return Math.round((100 * (completed + 2)) / (started + 4));
}

export async function getStats(userIds: string[]): Promise<Map<string, UserStats>> {
  const out = new Map<string, UserStats>();
  for (const id of userIds) {
    out.set(id, { started: 0, completed: 0, trustScore: 50, reputation: 0, avgRating: null, reviewCount: 0 });
  }
  if (userIds.length === 0) return out;

  // Swaps and reviews with "Try Demo" guests only count for the guest,
  // so judges clicking around never change real people's scores.
  const swapRows: { userId: string; started: string; completed: string }[] = await AppDataSource.query(
    `SELECT t.u AS "userId",
            COUNT(*) AS started,
            COUNT(*) FILTER (WHERE t.status = 'completed') AS completed
       FROM (
         SELECT s."requesterId" AS u, s.status, me."isDemo" AS "meDemo", other."isDemo" AS "otherDemo"
           FROM swaps s
           JOIN users me ON me.id = s."requesterId"
           JOIN users other ON other.id = s."receiverId"
          WHERE s."requesterSignedAt" IS NOT NULL AND s."receiverSignedAt" IS NOT NULL
         UNION ALL
         SELECT s."receiverId" AS u, s.status, me."isDemo", other."isDemo"
           FROM swaps s
           JOIN users me ON me.id = s."receiverId"
           JOIN users other ON other.id = s."requesterId"
          WHERE s."requesterSignedAt" IS NOT NULL AND s."receiverSignedAt" IS NOT NULL
       ) t
      WHERE t.u = ANY($1::uuid[]) AND (t."meDemo" OR NOT t."otherDemo")
      GROUP BY t.u`,
    [userIds],
  );

  const reviewRows: { userId: string; avg: string; count: string; sum: string }[] = await AppDataSource.query(
    `SELECT r."revieweeId" AS "userId", AVG(r.rating) AS avg, COUNT(*) AS count, SUM(r.rating) AS sum
       FROM reviews r
       JOIN users reviewer ON reviewer.id = r."reviewerId"
       JOIN users reviewee ON reviewee.id = r."revieweeId"
      WHERE r."revieweeId" = ANY($1::uuid[]) AND (reviewee."isDemo" OR NOT reviewer."isDemo")
      GROUP BY r."revieweeId"`,
    [userIds],
  );

  for (const row of swapRows) {
    const s = out.get(row.userId)!;
    s.started = Number(row.started);
    s.completed = Number(row.completed);
  }
  for (const row of reviewRows) {
    const s = out.get(row.userId)!;
    s.avgRating = Math.round(Number(row.avg) * 10) / 10;
    s.reviewCount = Number(row.count);
    s.reputation += Number(row.sum) * 5;
  }
  for (const s of out.values()) {
    s.trustScore = trustScore(s.completed, s.started);
    s.reputation += s.completed * 50;
  }
  return out;
}

export async function getUserStats(userId: string): Promise<UserStats> {
  return (await getStats([userId])).get(userId)!;
}
