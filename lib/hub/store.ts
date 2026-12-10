import { promises as fs } from "fs";
import path from "path";
import { normalizeHubState } from "@/lib/hub/browser-store";
import { createSeedState } from "@/lib/hub/seed";
import type { AuditLog, HubState } from "@/lib/hub/types";
import { appendAudit } from "@/lib/hub/audit";
import { newId } from "@/lib/hub/ids";

export { appendAudit, newId };

const DATA_DIR = path.join(process.cwd(), ".data");
const STORE_PATH = path.join(DATA_DIR, "chinasupply-hub.json");

let writeChain: Promise<unknown> = Promise.resolve();

async function ensureStore(): Promise<HubState> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    const raw = await fs.readFile(STORE_PATH, "utf8");
    const parsed = JSON.parse(raw) as HubState;
    if (parsed?.version !== 1) {
      const seed = normalizeHubState(createSeedState());
      await fs.writeFile(STORE_PATH, JSON.stringify(seed, null, 2), "utf8");
      return seed;
    }
    return normalizeHubState(parsed);
  } catch {
    const seed = normalizeHubState(createSeedState());
    await fs.writeFile(STORE_PATH, JSON.stringify(seed, null, 2), "utf8");
    return seed;
  }
}

/** Server/file fallback. Browser UI should use lib/hub/browser-store.ts (localStorage). */
export async function readHubState(): Promise<HubState> {
  return ensureStore();
}

export async function updateHubState(
  mutator: (state: HubState) => HubState | void,
  audit?: Omit<AuditLog, "id" | "at">,
): Promise<HubState> {
  const run = writeChain.then(async () => {
    const current = await ensureStore();
    const draft = structuredClone(current);
    const maybeNext = mutator(draft);
    const next = maybeNext ?? draft;
    if (audit) {
      next.audit = [
        {
          id: newId("aud"),
          at: new Date().toISOString(),
          ...audit,
        },
        ...next.audit,
      ].slice(0, 200);
    }
    await fs.writeFile(STORE_PATH, JSON.stringify(next, null, 2), "utf8");
    return next;
  });
  writeChain = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

