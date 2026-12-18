import { z } from "zod";
import { config } from "../config";
import type { PlanStep, SwapPlan } from "../entities/Swap";

const stepSchema = z.object({
  title: z.string().trim().min(3).max(80),
  goal: z.string().trim().min(5).max(220),
});

interface PlanInput {
  requesterName: string;
  receiverName: string;
  requesterSkill: string;
  receiverSkill: string;
  requesterLevelInReceiverSkill: string;
  receiverLevelInRequesterSkill: string;
  sessions: number;
}

/** Works without any API: a sensible default plan for any skill. */
export function templatePlan(skill: string, sessions: number): PlanStep[] {
  const base: PlanStep[] = [
    { title: `${skill} foundations`, goal: `Set up the tools and cover the core ideas of ${skill}.` },
    { title: "Core concepts in practice", goal: `Work through the most-used parts of ${skill} with small exercises.` },
    { title: "Build something small", goal: `Build a mini project together that uses what was covered so far.` },
    { title: "Review and next steps", goal: `Fix gaps from the mini project and agree on what to learn next.` },
  ];
  const steps = base.slice(0, Math.min(sessions, base.length));
  while (steps.length < sessions) {
    steps.splice(steps.length - 1, 0, {
      title: `Practice session ${steps.length}`,
      goal: `Go deeper on the hardest part of ${skill} so far.`,
    });
  }
  return steps;
}

async function askGroq(input: PlanInput): Promise<SwapPlan> {
  const prompt = `Two developers are swapping skills. Write a ${input.sessions}-session teaching plan for each side.
${input.requesterName} teaches ${input.requesterSkill} to ${input.receiverName} (${input.receiverName}'s current level: ${input.receiverLevelInRequesterSkill}).
${input.receiverName} teaches ${input.receiverSkill} to ${input.requesterName} (${input.requesterName}'s current level: ${input.requesterLevelInReceiverSkill}).
Each session is about 60 minutes, online, and should build toward a small working project.
Reply with JSON only, exactly this shape:
{"requesterTeaches":[{"title":"...","goal":"..."}],"receiverTeaches":[{"title":"...","goal":"..."}]}
Each list has exactly ${input.sessions} items. Titles under 60 characters, goals one concrete sentence under 180 characters. No emoji.`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15_000);
  try {
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      signal: controller.signal,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${config.groqApiKey}` },
      body: JSON.stringify({
        model: config.groqModel,
        temperature: 0.4,
        response_format: { type: "json_object" },
        // gpt-oss models think before answering; a short think keeps the plan under the timeout.
        ...(config.groqModel.startsWith("openai/gpt-oss") ? { reasoning_effort: "low" } : {}),
        messages: [
          { role: "system", content: "You write short, practical session plans for peer mentoring. Output valid JSON only." },
          { role: "user", content: prompt },
        ],
      }),
    });
    if (!res.ok) throw new Error(`Groq responded ${res.status}`);
    const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    const raw = JSON.parse(data.choices?.[0]?.message?.content ?? "{}");
    const n = input.sessions;
    const schema = z.object({
      requesterTeaches: z.array(stepSchema).length(n),
      receiverTeaches: z.array(stepSchema).length(n),
    });
    return schema.parse(raw);
  } finally {
    clearTimeout(timer);
  }
}

/** AI plan when Groq is configured and answers well; template plan otherwise. */
export async function generatePlan(input: PlanInput): Promise<{ plan: SwapPlan; source: "ai" | "template" }> {
  if (config.groqApiKey) {
    try {
      return { plan: await askGroq(input), source: "ai" };
    } catch (err) {
      console.warn("Groq plan failed, using template:", (err as Error).message);
    }
  }
  return {
    plan: {
      requesterTeaches: templatePlan(input.requesterSkill, input.sessions),
      receiverTeaches: templatePlan(input.receiverSkill, input.sessions),
    },
    source: "template",
  };
}

export interface CircleLeg {
  teacher: string;
  learner: string;
  skill: string;
  learnerLevel: string;
}

/** One Groq call plans every leg of a swap circle; plan[i] is what leg i's teacher covers. */
export async function generateCirclePlan(legs: CircleLeg[], sessions: number): Promise<{ plan: PlanStep[][]; source: "ai" | "template" }> {
  if (config.groqApiKey) {
    const prompt = `${legs.length} developers swap skills in a circle: each one teaches the next.
${legs.map((l, i) => `Leg ${i + 1}: ${l.teacher} teaches ${l.skill} to ${l.learner} (${l.learner}'s current level: ${l.learnerLevel}).`).join("\n")}
Write a ${sessions}-session plan for every leg. Each session is about 60 minutes, online, and builds toward a small working project.
Reply with JSON only, exactly this shape: {"legs":[[{"title":"...","goal":"..."}]]}
"legs" has ${legs.length} lists in the order above, each with exactly ${sessions} items. Titles under 60 characters, goals one concrete sentence under 180 characters. No emoji.`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20_000);
    try {
      const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        signal: controller.signal,
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${config.groqApiKey}` },
        body: JSON.stringify({
          model: config.groqModel,
          temperature: 0.4,
          response_format: { type: "json_object" },
          ...(config.groqModel.startsWith("openai/gpt-oss") ? { reasoning_effort: "low" } : {}),
          messages: [
            { role: "system", content: "You write short, practical session plans for peer mentoring. Output valid JSON only." },
            { role: "user", content: prompt },
          ],
        }),
      });
      if (!res.ok) throw new Error(`Groq responded ${res.status}`);
      const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
      const raw = JSON.parse(data.choices?.[0]?.message?.content ?? "{}");
      const schema = z.object({ legs: z.array(z.array(stepSchema).length(sessions)).length(legs.length) });
      return { plan: schema.parse(raw).legs, source: "ai" };
    } catch (err) {
      console.warn("Groq circle plan failed, using template:", (err as Error).message);
    } finally {
      clearTimeout(timer);
    }
  }
  return { plan: legs.map((l) => templatePlan(l.skill, sessions)), source: "template" };
}
