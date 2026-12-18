import { AppDataSource } from "../data-source";
import { circleLedger } from "./circles";

export interface LedgerEntry {
  partnerId: string;
  partnerName: string;
  /** Confirmed sessions I taught this partner. */
  given: number;
  /** Confirmed sessions this partner taught me. */
  received: number;
  /** given - received. Negative means I owe them sessions. */
  balance: number;
  /** A swap circle: the balance is with the group, not one person. */
  circle?: boolean;
}

export interface Ledger {
  entries: LedgerEntry[];
  totalGiven: number;
  totalReceived: number;
  /** Sessions I still owe across all partners. */
  youOwe: number;
  /** Sessions others still owe me. */
  owedToYou: number;
}

/**
 * Splitwise for skills: every confirmed session moves one "session"
 * from the learner's side of the ledger to the teacher's side.
 */
export async function getLedger(userId: string): Promise<Ledger> {
  const rows: { partnerId: string; partnerName: string; given: string; received: string }[] =
    await AppDataSource.query(
      `SELECT p.id AS "partnerId", p.name AS "partnerName",
              COUNT(*) FILTER (WHERE s."teacherId" = $1) AS given,
              COUNT(*) FILTER (WHERE s."learnerId" = $1) AS received
         FROM sessions s
         JOIN users p ON p.id = CASE WHEN s."teacherId" = $1 THEN s."learnerId" ELSE s."teacherId" END
        WHERE s.status = 'confirmed' AND s."circleId" IS NULL AND ($1 IN (s."teacherId", s."learnerId"))
        GROUP BY p.id, p.name
        ORDER BY p.name`,
      [userId],
    );

  const entries: LedgerEntry[] = rows.map((r) => {
    const given = Number(r.given);
    const received = Number(r.received);
    return { partnerId: r.partnerId, partnerName: r.partnerName, given, received, balance: given - received };
  });
  entries.push(...(await circleLedger(userId)));

  return {
    entries,
    totalGiven: entries.reduce((n, e) => n + e.given, 0),
    totalReceived: entries.reduce((n, e) => n + e.received, 0),
    youOwe: entries.reduce((n, e) => n + Math.max(0, -e.balance), 0),
    owedToYou: entries.reduce((n, e) => n + Math.max(0, e.balance), 0),
  };
}
