import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  OneToMany,
  PrimaryGeneratedColumn,
} from "typeorm";
import { UserSkill } from "./UserSkill";

@Entity("users")
export class User {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ type: "varchar", length: 80 })
  name: string;

  @Index({ unique: true })
  @Column({ type: "varchar", length: 160 })
  email: string;

  @Column({ type: "varchar", select: false })
  passwordHash: string;

  @Column({ type: "text", default: "" })
  bio: string;

  @Column({ type: "varchar", length: 120, default: "" })
  university: string;

  @Column({ type: "varchar", length: 80, default: "" })
  city: string;

  @Column({ type: "varchar", length: 60, nullable: true })
  githubUsername: string | null;

  /** Guest accounts created by "Try Demo". Deleted after 24 hours. */
  @Column({ type: "boolean", default: false })
  isDemo: boolean;

  /** Demo partners that answer automatically so judges can finish a swap alone. */
  @Column({ type: "boolean", default: false })
  isBot: boolean;

  @Column({ type: "timestamptz", default: () => "now()" })
  lastActiveAt: Date;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt: Date;

  @OneToMany(() => UserSkill, (us) => us.user)
  skills: UserSkill[];
}
