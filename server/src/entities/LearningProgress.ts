import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn, Unique, UpdateDateColumn } from "typeorm";
import type { LearningResource, RoadmapStep } from "./LearningPath";

/**
 * Someone working through an AI learning path. The roadmap and resources are copied in when
 * they start, so their path doesn't change under them when the shared path is rebuilt.
 */
@Entity("learning_progress")
@Unique(["userId", "skillId"])
@Index(["userId", "updatedAt"])
export class LearningProgress {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ type: "uuid" })
  userId: string;

  @Column({ type: "int" })
  skillId: number;

  @Column({ type: "varchar", length: 15 })
  level: string;

  @Column({ type: "jsonb" })
  roadmap: RoadmapStep[];

  @Column({ type: "jsonb" })
  resources: LearningResource[];

  /** Whether the copied path came from a web search (true) or official guides only. */
  @Column({ type: "boolean", default: false })
  searched: boolean;

  /** Indexes of roadmap steps marked done. */
  @Column({ type: "jsonb", default: () => "'[]'" })
  doneSteps: number[];

  /** URLs of resources marked watched or read. */
  @Column({ type: "jsonb", default: () => "'[]'" })
  watched: string[];

  @Column({ type: "timestamptz", nullable: true })
  completedAt: Date | null;

  @CreateDateColumn({ type: "timestamptz" })
  startedAt: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updatedAt: Date;
}
