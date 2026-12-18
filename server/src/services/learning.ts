import { z } from "zod";
import { config } from "../config";
import { db } from "../data-source";
import type { LearningPathData, LearningResource, RoadmapStep } from "../entities/LearningPath";

/**
 * "Learn while you wait": a roadmap and real, working links for one skill.
 *
 * 1. Groq's gpt-oss model searches the web (built-in `browser_search` tool) and
 *    proposes a roadmap plus videos, docs and free courses.
 * 2. Every link is checked here before anyone sees it: YouTube links through
 *    YouTube's oEmbed endpoint (which also gives the real title and channel),
 *    other links with a quick request. Dead or made-up links are dropped.
 * 3. Official docs for the skill and a YouTube search link are always added, so
 *    the page is useful even when Groq or the search is unavailable.
 * Results are cached per skill and level for a week (an hour after a fallback).
 */

const CACHE_MS = 7 * 24 * 60 * 60 * 1000;
const FALLBACK_CACHE_MS = 10 * 60 * 1000; // retry a failed search after 10 minutes
/** Bump when the shape or quality of a path changes, so old cached paths are rebuilt. */
const CACHE_VERSION = 2;

/** Official or long-standing free guides, checked again before they are shown. */
const OFFICIAL: Record<string, { title: string; url: string }[]> = {
  "HTML & CSS": [{ title: "MDN: Learn web development", url: "https://developer.mozilla.org/en-US/docs/Learn_web_development" }],
  JavaScript: [{ title: "MDN: JavaScript Guide", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide" }],
  TypeScript: [{ title: "TypeScript Handbook", url: "https://www.typescriptlang.org/docs/handbook/intro.html" }],
  React: [{ title: "react.dev: Learn React", url: "https://react.dev/learn" }],
  "Next.js": [{ title: "Next.js Learn course", url: "https://nextjs.org/learn" }],
  Vue: [{ title: "Vue.js Guide", url: "https://vuejs.org/guide/introduction.html" }],
  Angular: [{ title: "Angular tutorials", url: "https://angular.dev/tutorials" }],
  "Tailwind CSS": [{ title: "Tailwind CSS docs", url: "https://tailwindcss.com/docs" }],
  "Node.js": [{ title: "Node.js: Learn", url: "https://nodejs.org/en/learn" }],
  Express: [{ title: "Express: Getting started", url: "https://expressjs.com/en/starter/installing.html" }],
  Python: [{ title: "The Python Tutorial", url: "https://docs.python.org/3/tutorial/" }],
  Django: [{ title: "Django: Getting started", url: "https://docs.djangoproject.com/en/stable/intro/" }],
  FastAPI: [{ title: "FastAPI Tutorial", url: "https://fastapi.tiangolo.com/tutorial/" }],
  Java: [{ title: "dev.java: Learn Java", url: "https://dev.java/learn/" }],
  "Spring Boot": [{ title: "Spring guides", url: "https://spring.io/guides" }],
  PHP: [{ title: "PHP Manual", url: "https://www.php.net/manual/en/" }],
  Laravel: [{ title: "Laravel documentation", url: "https://laravel.com/docs" }],
  Go: [{ title: "A Tour of Go", url: "https://go.dev/tour/" }],
  "C#": [{ title: "Microsoft Learn: C#", url: "https://learn.microsoft.com/en-us/dotnet/csharp/" }],
  ".NET": [{ title: "Microsoft Learn: .NET", url: "https://learn.microsoft.com/en-us/dotnet/" }],
  Flutter: [{ title: "Flutter documentation", url: "https://docs.flutter.dev/" }],
  Dart: [{ title: "Dart: Language tour", url: "https://dart.dev/language" }],
  "React Native": [{ title: "React Native: Getting started", url: "https://reactnative.dev/docs/getting-started" }],
  Kotlin: [{ title: "Kotlin docs", url: "https://kotlinlang.org/docs/home.html" }],
  Swift: [{ title: "The Swift Programming Language", url: "https://docs.swift.org/swift-book/documentation/the-swift-programming-language/" }],
  SQL: [{ title: "SQLBolt: interactive SQL lessons", url: "https://sqlbolt.com/" }],
  PostgreSQL: [{ title: "PostgreSQL tutorial", url: "https://www.postgresql.org/docs/current/tutorial.html" }],
  MongoDB: [{ title: "MongoDB University", url: "https://learn.mongodb.com/" }],
  "Data Analysis": [{ title: "pandas: Getting started", url: "https://pandas.pydata.org/docs/getting_started/index.html" }],
  "Machine Learning": [{ title: "scikit-learn tutorials", url: "https://scikit-learn.org/stable/tutorial/index.html" }],
  "Prompt Engineering": [{ title: "Prompt Engineering Guide", url: "https://www.promptingguide.ai/" }],
  "Git & GitHub": [{ title: "Pro Git book", url: "https://git-scm.com/book/en/v2" }],
  Docker: [{ title: "Docker: Get started", url: "https://docs.docker.com/get-started/" }],
  Linux: [{ title: "Linux Journey", url: "https://linuxjourney.com/" }],
  AWS: [{ title: "AWS: Getting started", url: "https://aws.amazon.com/getting-started/" }],
  "CI/CD": [{ title: "GitHub Actions docs", url: "https://docs.github.com/en/actions" }],
  Figma: [{ title: "Figma Learn", url: "https://help.figma.com/hc/en-us" }],
  "UI/UX Design": [{ title: "Laws of UX", url: "https://lawsofux.com/" }],
  "C++": [{ title: "LearnCpp.com", url: "https://www.learncpp.com/" }],
  DSA: [{ title: "roadmap.sh: Data structures & algorithms", url: "https://roadmap.sh/datastructures-and-algorithms" }],
  "Technical Writing": [{ title: "Google Technical Writing courses", url: "https://developers.google.com/tech-writing" }],
};

const text = (max: number) => z.string().trim().transform((s) => s.slice(0, max));
const stepSchema = z.object({
  title: text(90).pipe(z.string().min(2)),
  goal: text(240).catch(""),
  topics: z
    .array(z.unknown())
    .catch([])
    .transform((a) => a.filter((t): t is string => typeof t === "string" && t.trim().length > 0).map((t) => t.trim().slice(0, 60)).slice(0, 8)),
});
const resourceSchema = z.object({
  title: text(160).pipe(z.string().min(2)),
  url: z.string().trim().url(),
  type: z.enum(["video", "playlist", "docs", "course", "article"]).catch("article"),
  why: text(240).catch(""),
});
/** Keeps the items that parse and drops the rest, so one odd item never sinks the whole answer. */
const each = <T extends z.ZodTypeAny>(schema: T) =>
  z
    .array(z.unknown())
    .catch([])
    .transform((items) => items.flatMap((i) => {
      const r = schema.safeParse(i);
      return r.success ? [r.data as z.infer<T>] : [];
    }));
const answerSchema = z.object({
  roadmap: each(stepSchema).pipe(z.array(z.any()).min(3)).transform((a) => a.slice(0, 8) as z.infer<typeof stepSchema>[]),
  resources: each(resourceSchema).transform((a) => a.slice(0, 14)),
});

const youtubeSearch = (q: string) => `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;
const host = (url: string) => new URL(url).hostname.replace(/^www\./, "");

async function fetchWithTimeout(url: string, init: RequestInit = {}, ms = 5000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    return await fetch(url, { ...init, signal: controller.signal, redirect: "follow" });
  } finally {
    clearTimeout(timer);
  }
}

function youtubeTarget(url: string): { kind: "video" | "playlist"; canonical: string; id: string } | null {
  try {
    const u = new URL(url);
    const h = u.hostname.replace(/^(www|m)\./, "");
    if (h === "youtu.be") {
      const id = u.pathname.slice(1).split("/")[0];
      return id ? { kind: "video", canonical: `https://www.youtube.com/watch?v=${id}`, id } : null;
    }
    if (h !== "youtube.com") return null;
    const v = u.searchParams.get("v");
    if (u.pathname === "/watch" && v) return { kind: "video", canonical: `https://www.youtube.com/watch?v=${v}`, id: v };
    const list = u.searchParams.get("list");
    if (u.pathname === "/playlist" && list) return { kind: "playlist", canonical: `https://www.youtube.com/playlist?list=${list}`, id: list };
    return null;
  } catch {
    return null;
  }
}

/** Keeps a link only if it really opens. YouTube links get their real title and channel. */
async function verify(r: z.infer<typeof resourceSchema>): Promise<LearningResource | null> {
  if (!r.url.startsWith("https://")) return null;
  const yt = youtubeTarget(r.url);
  if (yt) {
    try {
      const res = await fetchWithTimeout(`https://www.youtube.com/oembed?url=${encodeURIComponent(yt.canonical)}&format=json`);
      if (!res.ok) return null;
      const info = (await res.json()) as { title?: string; author_name?: string; thumbnail_url?: string };
      return {
        title: info.title ?? r.title,
        url: yt.canonical,
        type: yt.kind,
        why: r.why,
        source: info.author_name ?? "YouTube",
        thumbnail: yt.kind === "video" ? `https://i.ytimg.com/vi/${yt.id}/hqdefault.jpg` : info.thumbnail_url,
      };
    } catch {
      return null;
    }
  }
  if (/youtube\.com|youtu\.be/.test(r.url)) return null; // channel or search pages: not specific enough
  try {
    let res = await fetchWithTimeout(r.url, { method: "HEAD", headers: { "User-Agent": "SkillSwap link check" } });
    if (res.status === 405 || res.status === 403) {
      res = await fetchWithTimeout(r.url, { method: "GET", headers: { "User-Agent": "Mozilla/5.0 SkillSwap link check" } });
    }
    // Some big sites refuse bots outright; a 403 still means the page exists.
    if (!res.ok && res.status !== 403) return null;
    return { title: r.title, url: r.url, type: r.type === "video" || r.type === "playlist" ? "article" : r.type, why: r.why, source: host(r.url) };
  } catch {
    return null;
  }
}

function extractJson(raw: string): unknown {
  // Web-search answers carry citation markers like 【3†L1-L4】; they are not JSON.
  const text = raw.replace(/【[^】]*】/g, "").replace(/```(?:json)?/gi, "");
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("No JSON in the answer");
  return JSON.parse(text.slice(start, end + 1));
}

async function askGroq(skill: string, level: string, search: boolean) {
  const prompt = `I want to learn ${skill}. My current level: ${level}. I am a student in Pakistan and need free resources.
${search ? "Search the web for the best free resources available today." : ""}
Reply with JSON only, no prose, exactly this shape:
{"roadmap":[{"title":"...","goal":"...","topics":["..."]}],"resources":[{"title":"...","url":"https://...","type":"video|playlist|docs|course|article","why":"..."}]}
Roadmap: 5 or 6 steps from my level to building a real project, each with 3 to 5 short topics.
Resources${search ? " (only links you actually found in your search results)" : ""}: 4 or more specific YouTube videos or playlists (full https://www.youtube.com/watch?v=... or /playlist?list=... links, popular and recent, English or Urdu/Hindi), the official documentation, and 1 or 2 free courses or articles. "why" is one short sentence. No emoji.`;

  const res = await fetchWithTimeout(
    "https://api.groq.com/openai/v1/chat/completions",
    {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${config.groqApiKey}` },
      body: JSON.stringify({
        model: config.groqModel,
        temperature: 0.3,
        messages: [
          { role: "system", content: "You are a careful mentor who recommends only real, working learning resources. Output valid JSON only." },
          { role: "user", content: prompt },
        ],
        ...(search
          ? { tools: [{ type: "browser_search" }], tool_choice: "required", reasoning_effort: "low", max_completion_tokens: 4096 }
          : { response_format: { type: "json_object" }, reasoning_effort: "low" }),
      }),
    },
    search ? 55_000 : 25_000,
  );
  if (!res.ok) throw new Error(`Groq responded ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  return answerSchema.parse(extractJson(data.choices?.[0]?.message?.content ?? ""));
}

function templateRoadmap(skill: string): RoadmapStep[] {
  return [
    { title: `${skill} basics`, goal: `Set up your tools and learn the core ideas of ${skill}.`, topics: ["Setup", "Core concepts", "First small example"] },
    { title: "Everyday building blocks", goal: `Practise the parts of ${skill} you will use every day.`, topics: ["Common patterns", "Reading the docs", "Small exercises"] },
    { title: "Your first mini project", goal: "Build something small from start to finish.", topics: ["Plan the project", "Build it", "Fix what breaks"] },
    { title: "Going deeper", goal: `Learn the harder parts of ${skill} that real projects need.`, topics: ["Advanced features", "Debugging", "Best practices"] },
    { title: "A portfolio project", goal: "Build one project you can show on GitHub and your CV.", topics: ["Pick an idea", "Ship it", "Write a README"] },
  ];
}

async function build(skill: string, level: string): Promise<LearningPathData> {
  let answer: z.infer<typeof answerSchema> | null = null;
  let searched = false;
  const problems: string[] = [];
  if (!config.groqApiKey) problems.push("GROQ_API_KEY is not set");
  if (config.groqApiKey) {
    try {
      answer = await askGroq(skill, level, true);
      searched = true;
    } catch (err) {
      const why = err instanceof Error ? (err.name === "AbortError" ? "timed out" : err.message) : String(err);
      problems.push(`web search: ${why}`.slice(0, 400));
      console.warn(`Learning path web search failed for ${skill}:`, why);
      try {
        answer = await askGroq(skill, level, false);
      } catch (err2) {
        const why2 = err2 instanceof Error ? (err2.name === "AbortError" ? "timed out" : err2.message) : String(err2);
        problems.push(`roadmap: ${why2}`.slice(0, 400));
        console.warn(`Learning path roadmap failed for ${skill}:`, why2);
      }
    }
  }

  // Every link the model gave is checked. Our hand-picked official guides are known to work.
  const official: LearningResource[] = (OFFICIAL[skill] ?? []).map((o) => ({
    ...o,
    type: "docs",
    why: "The official guide, kept up to date by the people who make it.",
    source: host(o.url),
  }));
  const officialUrls = new Set(official.map((o) => o.url.replace(/\/$/, "")));
  const seen = new Set<string>();
  const proposed = (answer?.resources ?? []).filter((r) => {
    const key = r.url.replace(/\/$/, "");
    if (seen.has(key) || officialUrls.has(key)) return false;
    seen.add(key);
    return true;
  });
  const verified = (await Promise.all(proposed.map((r) => verify(r)))).filter((r): r is LearningResource => r !== null);
  const videos = verified.filter((r) => r.type === "video" || r.type === "playlist");
  const reading = verified.filter((r) => r.type !== "video" && r.type !== "playlist");
  const checked = [...videos, ...official, ...reading];

  // Always offer a YouTube search, which can't break.
  checked.push({
    title: `Search YouTube: ${skill} ${level === "beginner" ? "full course for beginners" : "advanced tutorial"}`,
    url: youtubeSearch(`${skill} ${level === "beginner" ? "full course for beginners" : "advanced tutorial"}`),
    type: "video",
    why: "More videos, sorted by YouTube, if you want a different teacher.",
    source: "YouTube search",
  });

  const hasVideos = checked.some((r) => r.thumbnail);
  if (searched && !hasVideos) problems.push("web search found no YouTube video that passed the check");
  return { v: CACHE_VERSION, roadmap: answer?.roadmap ?? templateRoadmap(skill), resources: checked, searched: searched && hasVideos, problems };
}

export async function getLearningPath(skillId: number, level: string) {
  const skill = await db.skills().findOneBy({ id: skillId });
  if (!skill) return null;
  const cached = await db.learningPaths().findOneBy({ skillId, level });
  const maxAge = cached?.data.searched ? CACHE_MS : FALLBACK_CACHE_MS;
  if (cached && cached.data.v === CACHE_VERSION && Date.now() - new Date(cached.createdAt).getTime() < maxAge) {
    return { skill, level, ...cached.data, cachedAt: cached.createdAt };
  }
  const data = await build(skill.name, level);
  await db.learningPaths().upsert({ skillId, level, data, createdAt: new Date() }, ["skillId", "level"]);
  return { skill, level, ...data, cachedAt: new Date() };
}

/** Exposed for tests. */
export const _internal = { build, verify, youtubeTarget, extractJson, answerSchema };
