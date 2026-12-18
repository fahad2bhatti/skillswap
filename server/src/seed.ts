/**
 * Fills the database with realistic demo data.
 * WARNING: wipes every table first. Run it on purpose only:  npm run seed
 */
import "reflect-metadata";
import bcrypt from "bcryptjs";
import { AppDataSource, db } from "./data-source";
import type { SkillLevel, SkillType } from "./entities/UserSkill";
import { SKILL_CATALOG } from "./services/catalog";
import { addSkills, DEMO_PARTNERS } from "./services/demo";
import { templatePlan } from "./services/plan";

// Small seeded random generator so every run gives the same data.
let state = 42;
const rand = () => ((state = (state * 1664525 + 1013904223) % 2 ** 32) / 2 ** 32);
const pick = <T>(arr: T[]) => arr[Math.floor(rand() * arr.length)];

type SeedUser = {
  name: string;
  email?: string;
  university: string;
  city: string;
  bio: string;
  isBot?: boolean;
  skills: [string, SkillType, SkillLevel][];
};

const PEOPLE: SeedUser[] = [
  // Demo partners: they answer requests automatically.
  { name: "Sara Ahmed", email: DEMO_PARTNERS.sara, university: "LUMS", city: "Lahore", isBot: true,
    bio: "Flutter developer, two apps on the Play Store. Want to get good at React for web work.",
    skills: [["Flutter", "teach", "advanced"], ["Dart", "teach", "advanced"], ["Figma", "teach", "intermediate"],
             ["React", "learn", "beginner"], ["TypeScript", "learn", "beginner"]] },
  { name: "Hamza Khan", email: DEMO_PARTNERS.hamza, university: "NUST", city: "Islamabad", isBot: true,
    bio: "Python and ML. Final year project on Urdu text classification.",
    skills: [["Python", "teach", "advanced"], ["Machine Learning", "teach", "intermediate"], ["Data Analysis", "teach", "advanced"],
             ["TypeScript", "learn", "beginner"], ["React", "learn", "beginner"]] },
  { name: "Ayesha Malik", email: DEMO_PARTNERS.ayesha, university: "FAST NUCES", city: "Lahore", isBot: true,
    bio: "DevOps intern. I break servers so you don't have to.",
    skills: [["Docker", "teach", "advanced"], ["Linux", "teach", "advanced"], ["CI/CD", "teach", "intermediate"],
             ["Node.js", "learn", "beginner"], ["Express", "learn", "beginner"]] },
  { name: "Bilal Raza", email: "bilal.raza@skillswap.pk", university: "COMSATS", city: "Islamabad", isBot: true,
    bio: "Laravel freelancer on Fiverr. Want to move to Node.",
    skills: [["PHP", "teach", "advanced"], ["Laravel", "teach", "advanced"], ["Freelancing", "teach", "advanced"],
             ["Node.js", "learn", "beginner"], ["Docker", "learn", "beginner"]] },
  { name: "Mehwish Iqbal", email: DEMO_PARTNERS.mehwish, university: "PUCIT", city: "Lahore", isBot: true,
    bio: "Android developer at a fintech startup. Kotlin all day, want to design my own screens.",
    skills: [["Kotlin", "teach", "advanced"], ["Swift", "teach", "intermediate"],
             ["Figma", "learn", "beginner"], ["UI/UX Design", "learn", "beginner"]] },
  { name: "Zainab Hussain", email: "zainab.hussain@skillswap.pk", university: "IBA", city: "Karachi", isBot: true,
    bio: "Product designer. Learning to code what I design.",
    skills: [["UI/UX Design", "teach", "advanced"], ["Figma", "teach", "advanced"],
             ["HTML & CSS", "learn", "beginner"], ["React", "learn", "beginner"]] },
  { name: "Usman Tariq", email: "usman.tariq@skillswap.pk", university: "UET Lahore", city: "Lahore", isBot: true,
    bio: "Competitive programmer. Codeforces Expert.",
    skills: [["DSA", "teach", "advanced"], ["C++", "teach", "advanced"],
             ["React", "learn", "beginner"], ["Git & GitHub", "learn", "beginner"]] },
];

const FIRST = ["Ali", "Fatima", "Ahmed", "Maryam", "Hassan", "Hira", "Omar", "Aiman", "Saad", "Noor", "Daniyal",
  "Mahnoor", "Talha", "Iqra", "Faizan", "Areeba", "Hamid", "Sana", "Rehan", "Laiba", "Shahzaib", "Komal", "Waqas", "Esha"];
const LAST = ["Shah", "Qureshi", "Chaudhry", "Butt", "Siddiqui", "Mirza", "Abbasi", "Javed", "Iqbal", "Sheikh", "Anwar", "Rana"];
const PLACES: [string, string][] = [
  ["FAST NUCES", "Lahore"], ["FAST NUCES", "Islamabad"], ["NUST", "Islamabad"], ["LUMS", "Lahore"],
  ["COMSATS", "Islamabad"], ["PUCIT", "Lahore"], ["UET Lahore", "Lahore"], ["GIKI", "Topi"],
  ["NED University", "Karachi"], ["IBA", "Karachi"], ["Air University", "Islamabad"], ["UMT", "Lahore"],
];
const BIOS = [
  "Building side projects every weekend.",
  "Final year CS student, looking for a study partner.",
  "Junior developer at a software house.",
  "Freelancer trying to add one more skill to my profile.",
  "I learn best by building things with someone.",
  "Self-taught developer. Happy to help beginners.",
];
const LEVELS: SkillLevel[] = ["beginner", "intermediate", "advanced"];

function randomPerson(i: number): SeedUser {
  const first = FIRST[i % FIRST.length];
  const last = pick(LAST);
  const [university, city] = pick(PLACES);
  const names = SKILL_CATALOG.map((s) => s.name);
  const chosen = new Set<string>();
  const skills: SeedUser["skills"] = [];
  const teachCount = 2 + Math.floor(rand() * 3);
  const learnCount = 2 + Math.floor(rand() * 2);
  while (skills.length < teachCount) {
    const n = pick(names);
    if (chosen.has(n)) continue;
    chosen.add(n);
    skills.push([n, "teach", rand() < 0.5 ? "advanced" : "intermediate"]);
  }
  while (skills.length < teachCount + learnCount) {
    const n = pick(names);
    if (chosen.has(n)) continue;
    chosen.add(n);
    skills.push([n, "learn", rand() < 0.7 ? "beginner" : pick(LEVELS)]);
  }
  return {
    name: `${first} ${last}`,
    email: `${first}.${last}.${i}@skillswap.pk`.toLowerCase(),
    university,
    city,
    bio: pick(BIOS),
    skills,
  };
}

async function main() {
  await AppDataSource.initialize();
  console.log("Wiping tables…");
  await AppDataSource.query(`TRUNCATE learning_progress, skill_verifications, skill_quizzes, circles, learning_paths, reviews, sessions, swaps, user_skills, users, skills RESTART IDENTITY CASCADE`);
  await db.skills().insert(SKILL_CATALOG);

  const passwordHash = await bcrypt.hash("skillswap123", 10);
  const people = [...PEOPLE, ...Array.from({ length: 24 }, (_, i) => randomPerson(i))];
  const day = 86_400_000;
  const users = [];

  for (const p of people) {
    const user = await db.users().save(
      db.users().create({
        name: p.name,
        email: p.email!,
        passwordHash,
        bio: p.bio,
        university: p.university,
        city: p.city,
        isBot: Boolean(p.isBot),
        lastActiveAt: new Date(Date.now() - Math.floor(rand() * 40) * day),
      }),
    );
    await addSkills(user.id, p.skills);
    users.push({ user, seed: p });
  }

  // Demo partners already passed an AI Skill Check in their main skill.
  const verifiedSeed: [string, string][] = [
    [DEMO_PARTNERS.sara, "Flutter"], [DEMO_PARTNERS.hamza, "Python"], [DEMO_PARTNERS.ayesha, "Docker"],
    [DEMO_PARTNERS.mehwish, "Kotlin"], ["zainab.hussain@skillswap.pk", "Figma"],
  ];
  for (const [email, skillName] of verifiedSeed) {
    const u = users.find((x) => x.user.email === email)?.user;
    const sk = await db.skills().findOneBy({ name: skillName });
    if (u && sk) await db.skillVerifications().save(db.skillVerifications().create({ userId: u.id, skillId: sk.id, score: 5, total: 5, level: "advanced" }));
  }

  // Past swaps between seeded people so trust scores and reviews differ.
  const comments = [
    "Super clear explanations, and always on time.",
    "We built a real project together. Highly recommend.",
    "Patient and well prepared.",
    "Good sessions, though we had to reschedule a couple.",
    "Helped me land my first freelance gig.",
  ];
  let swaps = 0;
  for (let i = 0; i < users.length && swaps < 14; i++) {
    for (let j = i + 1; j < users.length && swaps < 14; j++) {
      const a = users[i];
      const b = users[j];
      const aTeach = a.seed.skills.find(([n, t]) => t === "teach" && b.seed.skills.some(([m, u]) => u === "learn" && m === n));
      const bTeach = b.seed.skills.find(([n, t]) => t === "teach" && a.seed.skills.some(([m, u]) => u === "learn" && m === n));
      if (!aTeach || !bTeach || rand() < 0.4) continue;

      const [aSkill, bSkill] = await Promise.all([
        db.skills().findOneByOrFail({ name: aTeach[0] }),
        db.skills().findOneByOrFail({ name: bTeach[0] }),
      ]);
      const finished = rand() < 0.7;
      const started = new Date(Date.now() - (20 + Math.floor(rand() * 40)) * day);
      const swap = await db.swaps().save(
        db.swaps().create({
          requesterId: a.user.id,
          receiverId: b.user.id,
          requesterSkillId: aSkill.id,
          receiverSkillId: bSkill.id,
          status: finished ? "completed" : "active",
          matchScore: 60 + Math.floor(rand() * 35),
          plan: { requesterTeaches: templatePlan(aSkill.name, 4), receiverTeaches: templatePlan(bSkill.name, 4) },
          planSource: "template",
          requesterSignedAt: started,
          receiverSignedAt: started,
          completedAt: finished ? new Date(started.getTime() + 14 * day) : null,
        }),
      );
      const each = finished ? 4 : 1 + Math.floor(rand() * 3);
      const rows = [];
      for (let n = 1; n <= each; n++) {
        rows.push(
          { swapId: swap.id, teacherId: a.user.id, learnerId: b.user.id, skillId: aSkill.id, number: n,
            topic: swap.plan!.requesterTeaches[n - 1].title, status: "confirmed" as const, confirmedAt: new Date(started.getTime() + n * 3 * day) },
          { swapId: swap.id, teacherId: b.user.id, learnerId: a.user.id, skillId: bSkill.id, number: n,
            topic: swap.plan!.receiverTeaches[n - 1].title, status: "confirmed" as const, confirmedAt: new Date(started.getTime() + n * 3 * day + day) },
        );
      }
      await db.sessions().insert(rows);
      if (finished) {
        await db.reviews().insert([
          { swapId: swap.id, reviewerId: a.user.id, revieweeId: b.user.id, rating: rand() < 0.75 ? 5 : 4, comment: pick(comments) },
          { swapId: swap.id, reviewerId: b.user.id, revieweeId: a.user.id, rating: rand() < 0.75 ? 5 : 4, comment: pick(comments) },
        ]);
      }
      swaps++;
    }
  }

  console.log(`Seeded ${SKILL_CATALOG.length} skills, ${users.length} people (${PEOPLE.length} demo partners), ${swaps} past swaps.`);
  console.log(`Every seeded account uses the password: skillswap123`);
  await AppDataSource.destroy();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
