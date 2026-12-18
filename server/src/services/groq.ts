import { config } from "../config";

/*
 * Every Groq call goes through here. On the free plan each model has its own small daily
 * allowance (tokens and requests), and one busy day can use one model up. When a model says
 * "rate limited" (429) or fails on Groq's side (5xx), the same request moves to the next model,
 * so the AI features keep working on a heavy demo day instead of falling back to templates.
 */
const URL = "https://api.groq.com/openai/v1/chat/completions";

/** Models in the order they are tried. GROQ_FALLBACK_MODELS overrides the backups. */
function chain(search: boolean): string[] {
  const backups = (process.env.GROQ_FALLBACK_MODELS ?? "openai/gpt-oss-20b,qwen/qwen3.8-27b")
    .split(",")
    .map((m) => m.trim())
    .filter(Boolean);
  const all = [...new Set([config.groqModel, ...backups])];
  // Built-in web search only works on the gpt-oss models.
  return search ? all.filter(isGptOss) : all;
}

const isGptOss = (model: string) => model.startsWith("openai/gpt-oss");

/** A model that just ran out is skipped for a while, so a request doesn't waste time on it. */
const restingUntil = new Map<string, number>();
const REST_MS = 10 * 60 * 1000;

/**
 * Like fetch() to Groq's chat endpoint: give it the request body as an object. Returns the
 * first response that isn't a rate limit or a server error, or the last one if every model failed.
 */
export async function groqFetch(body: Record<string, unknown>, opts: { signal?: AbortSignal; search?: boolean } = {}): Promise<Response> {
  const models = chain(Boolean(opts.search));
  const awake = models.filter((m) => (restingUntil.get(m) ?? 0) <= Date.now());
  const order = awake.length ? awake : models; // everyone resting: try anyway, limits may have reset
  let last: Response | null = null;
  for (const [i, model] of order.entries()) {
    const payload: Record<string, unknown> = { ...body, model };
    if (!isGptOss(model)) delete payload.reasoning_effort; // only gpt-oss understands it
    const res = await fetch(URL, {
      method: "POST",
      signal: opts.signal,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${config.groqApiKey}` },
      body: JSON.stringify(payload),
    });
    const retry = res.status === 429 || res.status >= 500;
    if (!retry || i === order.length - 1) return res;
    if (res.status === 429) restingUntil.set(model, Date.now() + REST_MS);
    console.warn(`Groq ${model} answered ${res.status}; trying ${order[i + 1]}`);
    last = res;
  }
  return last!;
}
