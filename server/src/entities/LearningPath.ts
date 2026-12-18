import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn, Unique } from "typeorm";

export interface RoadmapStep {
  title: string;
  goal: string;
  topics: string[];
}

export type ResourceType = "video" | "playlist" | "docs" | "course" | "article";

export interface LearningResource {
  title: string;
  url: string;
  type: ResourceType;
  /** Why this one: a short reason written by the model, or by us for curated links. */
  why: string;
  /** Domain or YouTube channel. */
  source: string;
  thumbnail?: string;
}

export interface LearningPathData {
  roadmap: RoadmapStep[];
  resources: LearningResource[];
  /** True when Groq searched the web; false when we fell back to curated links. */
  searched: boolean;
  /** Cache format version. */
  v?: number;
  /** Why web search or the roadmap fell back, for debugging. */
  problems?: string[];
}

/** One cached learning path per skill and starting level. */
@Entity("learning_paths")
@Unique(["skillId", "level"])
export class LearningPath {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ type: "int" })
  skillId: number;

  @Column({ type: "varchar", length: 15 })
  level: string;

  @Column({ type: "jsonb" })
  data: LearningPathData;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt: Date;
}
