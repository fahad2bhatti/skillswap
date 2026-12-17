import { In } from "typeorm";
import { db } from "../data-source";
import { badRequest } from "../lib/http";
import { GITHUB_LANGUAGE_MAP } from "./catalog";

/**
 * Reads a user's public repos and suggests "Can teach" skills from the
 * languages they use most. Nothing is saved: the user confirms first.
 */
export async function suggestSkillsFromGithub(username: string) {
  if (!/^[a-zA-Z0-9-]{1,39}$/.test(username)) throw badRequest("That doesn't look like a GitHub username.");

  const res = await fetch(`https://api.github.com/users/${username}/repos?per_page=100&sort=pushed`, {
    headers: { Accept: "application/vnd.github+json", "User-Agent": "SkillSwap" },
  });
  if (res.status === 404) throw badRequest(`No GitHub user called ${username}.`);
  if (!res.ok) throw badRequest("GitHub isn't answering right now. Add your skills by hand for now.");

  const repos = (await res.json()) as { language: string | null; fork: boolean }[];
  const counts = new Map<string, number>();
  for (const repo of repos) {
    if (repo.fork || !repo.language) continue;
    counts.set(repo.language, (counts.get(repo.language) ?? 0) + 1);
  }

  const skillRepoCount = new Map<string, number>();
  for (const [lang, n] of counts) {
    for (const skill of GITHUB_LANGUAGE_MAP[lang] ?? []) {
      skillRepoCount.set(skill, (skillRepoCount.get(skill) ?? 0) + n);
    }
  }
  if (skillRepoCount.size === 0) return { repos: repos.length, suggestions: [] };

  const skills = await db.skills().findBy({ name: In([...skillRepoCount.keys()]) });
  const suggestions = skills
    .map((s) => {
      const n = skillRepoCount.get(s.name) ?? 0;
      return {
        skillId: s.id,
        name: s.name,
        repos: n,
        level: n >= 8 ? "advanced" : n >= 3 ? "intermediate" : "beginner",
      };
    })
    .sort((a, b) => b.repos - a.repos);

  return { repos: repos.length, suggestions };
}
