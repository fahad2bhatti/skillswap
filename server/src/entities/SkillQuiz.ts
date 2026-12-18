import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn, Unique } from "typeorm";

export interface QuizQuestion {
  question: string;
  options: string[];
  /** Index into options. Never sent to the browser before the quiz is submitted. */
  answer: number;
  explanation: string;
}

/** One AI Skill Check attempt. Answers stay on the server until it is submitted. */
@Entity("skill_quizzes")
@Index(["userId", "submittedAt"])
export class SkillQuiz {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ type: "uuid" })
  userId: string;

  @Column({ type: "int" })
  skillId: number;

  @Column({ type: "varchar", length: 15 })
  level: string;

  @Column({ type: "jsonb" })
  questions: QuizQuestion[];

  @Column({ type: "varchar", length: 8, default: "ai" })
  source: "ai" | "bank";

  @Column({ type: "int", nullable: true })
  score: number | null;

  @Column({ type: "jsonb", nullable: true })
  answers: number[] | null;

  @Column({ type: "timestamptz", nullable: true })
  submittedAt: Date | null;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt: Date;
}

/**
 * "Verified by AI": the user passed a Skill Check for a skill they teach.
 * Kept apart from user_skills, so editing your skill lists doesn't wipe it.
 */
@Entity("skill_verifications")
@Unique(["userId", "skillId"])
export class SkillVerification {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: "uuid" })
  userId: string;

  @Column({ type: "int" })
  skillId: number;

  @Column({ type: "int" })
  score: number;

  @Column({ type: "int", default: 5 })
  total: number;

  @Column({ type: "varchar", length: 15 })
  level: string;

  @CreateDateColumn({ type: "timestamptz" })
  verifiedAt: Date;
}
