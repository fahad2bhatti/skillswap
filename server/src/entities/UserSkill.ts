import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, Unique } from "typeorm";
import { Skill } from "./Skill";
import { User } from "./User";

export type SkillType = "teach" | "learn";
export type SkillLevel = "beginner" | "intermediate" | "advanced";
export const LEVELS: SkillLevel[] = ["beginner", "intermediate", "advanced"];

@Entity("user_skills")
@Unique(["userId", "skillId", "type"])
export class UserSkill {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: "uuid" })
  userId: string;

  @ManyToOne(() => User, (u) => u.skills, { onDelete: "CASCADE" })
  @JoinColumn({ name: "userId" })
  user: User;

  @Column({ type: "int" })
  skillId: number;

  @ManyToOne(() => Skill, { eager: true, onDelete: "CASCADE" })
  @JoinColumn({ name: "skillId" })
  skill: Skill;

  @Column({ type: "varchar", length: 10 })
  type: SkillType;

  /** For "teach": how well they know it. For "learn": where they are starting from. */
  @Column({ type: "varchar", length: 15, default: "beginner" })
  level: SkillLevel;
}
