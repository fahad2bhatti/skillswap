import "reflect-metadata";
import { DataSource } from "typeorm";
import { config } from "./config";
import { Circle } from "./entities/Circle";
import { SkillQuiz, SkillVerification } from "./entities/SkillQuiz";
import { LearningPath } from "./entities/LearningPath";
import { LearningProgress } from "./entities/LearningProgress";
import { Review } from "./entities/Review";
import { Session } from "./entities/Session";
import { Skill } from "./entities/Skill";
import { Swap } from "./entities/Swap";
import { User } from "./entities/User";
import { UserSkill } from "./entities/UserSkill";

export const AppDataSource = new DataSource({
  type: "postgres",
  url: config.databaseUrl,
  ssl: config.dbSsl ? { rejectUnauthorized: false } : false,
  synchronize: config.dbSync,
  logging: false,
  // Serverless instances each open their own pool; keep it small so Neon's limit holds.
  extra: { max: Number(process.env.DB_POOL_MAX ?? 5), connectionTimeoutMillis: 10_000, idleTimeoutMillis: 10_000 },
  entities: [User, Skill, UserSkill, Swap, Session, Review, LearningPath, Circle, SkillQuiz, SkillVerification, LearningProgress],
});

export const db = {
  users: () => AppDataSource.getRepository(User),
  skills: () => AppDataSource.getRepository(Skill),
  userSkills: () => AppDataSource.getRepository(UserSkill),
  swaps: () => AppDataSource.getRepository(Swap),
  sessions: () => AppDataSource.getRepository(Session),
  reviews: () => AppDataSource.getRepository(Review),
  learningPaths: () => AppDataSource.getRepository(LearningPath),
  learningProgress: () => AppDataSource.getRepository(LearningProgress),
  circles: () => AppDataSource.getRepository(Circle),
  skillQuizzes: () => AppDataSource.getRepository(SkillQuiz),
  skillVerifications: () => AppDataSource.getRepository(SkillVerification),
};
