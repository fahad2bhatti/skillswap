import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";
import { Skill } from "./Skill";
import { User } from "./User";

/**
 * pending   → request sent, waiting for the receiver
 * accepted  → receiver said yes, plan ready, waiting for both signatures
 * active    → both signed the swap contract, sessions can be logged
 * completed → both sides delivered every promised session
 * declined / cancelled → closed without a swap
 */
export type SwapStatus = "pending" | "accepted" | "active" | "completed" | "declined" | "cancelled";

export interface PlanStep {
  title: string;
  goal: string;
}

export interface SwapPlan {
  requesterTeaches: PlanStep[];
  receiverTeaches: PlanStep[];
}

@Entity("swaps")
export class Swap {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ type: "uuid" })
  requesterId: string;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "requesterId" })
  requester: User;

  @Column({ type: "uuid" })
  receiverId: string;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "receiverId" })
  receiver: User;

  /** Skill the requester teaches the receiver. */
  @Column({ type: "int" })
  requesterSkillId: number;

  @ManyToOne(() => Skill, { eager: true, onDelete: "CASCADE" })
  @JoinColumn({ name: "requesterSkillId" })
  requesterSkill: Skill;

  /** Skill the receiver teaches the requester. */
  @Column({ type: "int" })
  receiverSkillId: number;

  @ManyToOne(() => Skill, { eager: true, onDelete: "CASCADE" })
  @JoinColumn({ name: "receiverSkillId" })
  receiverSkill: Skill;

  @Column({ type: "varchar", length: 12, default: "pending" })
  status: SwapStatus;

  @Column({ type: "text", default: "" })
  message: string;

  @Column({ type: "int", default: 0 })
  matchScore: number;

  /** Sessions each side promises to teach. */
  @Column({ type: "int", default: 4 })
  sessionsEach: number;

  @Column({ type: "jsonb", nullable: true })
  plan: SwapPlan | null;

  @Column({ type: "varchar", length: 10, nullable: true })
  planSource: "ai" | "template" | null;

  @Column({ type: "timestamptz", nullable: true })
  requesterSignedAt: Date | null;

  @Column({ type: "timestamptz", nullable: true })
  receiverSignedAt: Date | null;

  @Column({ type: "timestamptz", nullable: true })
  completedAt: Date | null;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt: Date;

  /** Last status or signature change; demo partners wait a moment after it. */
  @UpdateDateColumn({ type: "timestamptz" })
  updatedAt: Date;
}
