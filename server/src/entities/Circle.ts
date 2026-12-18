import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";
import type { PlanStep } from "./Swap";

/**
 * A swap circle: three people who can't swap in pairs, but can in a loop.
 * members[i] teaches members[(i + 1) % n]. Everyone gives as many sessions as they get,
 * so the circle's ledger always nets to zero, like a Splitwise group.
 *
 * proposed  → one member proposed it, waiting for everyone to sign
 * active    → all signed, sessions can be logged
 * completed → every leg delivered every session
 * declined  → someone said no before it started
 */
export type CircleStatus = "proposed" | "active" | "completed" | "declined";

export interface CircleMember {
  userId: string;
  name: string;
  isBot: boolean;
  /** Skill this member teaches the next member in the loop. */
  teachesSkillId: number;
  teachesSkill: string;
  signedAt: string | null;
}

@Entity("circles")
export class Circle {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  /** Same people as `members`, kept as an array column so "my circles" is one indexed query. */
  @Column({ type: "uuid", array: true })
  memberIds: string[];

  @Column({ type: "jsonb" })
  members: CircleMember[];

  @Column({ type: "varchar", length: 12, default: "proposed" })
  status: CircleStatus;

  @Column({ type: "int", default: 3 })
  sessionsEach: number;

  /** plan[i] is what members[i] teaches. */
  @Column({ type: "jsonb", nullable: true })
  plan: PlanStep[][] | null;

  @Column({ type: "varchar", length: 10, nullable: true })
  planSource: "ai" | "template" | null;

  @Column({ type: "uuid" })
  createdById: string;

  @Column({ type: "timestamptz", nullable: true })
  completedAt: Date | null;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updatedAt: Date;
}
