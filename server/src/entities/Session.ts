import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from "typeorm";
import { Swap } from "./Swap";

/**
 * The teacher logs a session; only the learner can confirm it.
 * Only confirmed sessions count in the ledger, so nobody can pay off
 * their own skill debt by logging sessions alone.
 */
@Entity("sessions")
export class Session {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ type: "uuid" })
  swapId: string;

  @ManyToOne(() => Swap, { onDelete: "CASCADE" })
  @JoinColumn({ name: "swapId" })
  swap: Swap;

  @Column({ type: "uuid" })
  teacherId: string;

  @Column({ type: "uuid" })
  learnerId: string;

  @Column({ type: "int" })
  skillId: number;

  /** 1-based position in the teacher's plan. */
  @Column({ type: "int" })
  number: number;

  @Column({ type: "varchar", length: 160 })
  topic: string;

  @Column({ type: "text", default: "" })
  notes: string;

  @Column({ type: "timestamptz", nullable: true })
  scheduledAt: Date | null;

  @Column({ type: "varchar", length: 10, default: "logged" })
  status: "logged" | "confirmed";

  @Column({ type: "timestamptz", nullable: true })
  confirmedAt: Date | null;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt: Date;
}
