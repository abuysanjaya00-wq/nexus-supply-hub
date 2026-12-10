type Bucket = { windowStart: number; count: number };

const buckets = new Map<string, Bucket>();

const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 8;

/** In-process cap so one signed-in user cannot burn the shared OpenAI key. */
export function assertAiQuota(key: string): void {
  const id = key.trim().toLowerCase() || "anonymous";
  const now = Date.now();
  const current = buckets.get(id);

  if (!current || now - current.windowStart >= WINDOW_MS) {
    buckets.set(id, { windowStart: now, count: 1 });
    return;
  }

  if (current.count >= MAX_PER_WINDOW) {
    throw new Error("AI 调用过于频繁，请稍后再试");
  }

  current.count += 1;
}
