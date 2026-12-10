import { promises as fs } from "fs";
import path from "path";
import { normalizeHubState } from "@/lib/hub/browser-store";
import type { HubState } from "@/lib/hub/types";

/**
 * Historical server file store — ARCHIVE ONLY.
 * Formal Hub source of truth is browser localStorage (see browser-store.ts).
 * Do not write, reseed, or use this for Hub UI mutations.
 */
const DATA_DIR = path.join(process.cwd(), ".data");
const STORE_PATH = path.join(DATA_DIR, "chinasupply-hub.json");
const ARCHIVE_NOTE_PATH = path.join(DATA_DIR, "ARCHIVE-READONLY.txt");

export const HUB_DATA_ARCHIVE_PATH = STORE_PATH;

/** Idempotent marker file next to the archive JSON (local .data only). */
export async function ensureHubArchiveReadonlyNote() {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(
      ARCHIVE_NOTE_PATH,
      [
        "ChinaSupply Hub — .data archive (read-only)",
        "",
        "Formal internal Hub data source: browser localStorage key",
        "  chinasupply-hub-state-v1",
        "",
        "This directory's chinasupply-hub.json is a historical archive.",
        "Business code must NOT write or auto-reseed this file.",
        "Do not delete this file without an explicit operator decision.",
        "",
        `Noted at: ${new Date().toISOString()}`,
        "",
      ].join("\n"),
      "utf8",
    );
  } catch {
    /* ignore note write failures */
  }
}

/**
 * Read-only archive access. Never overwrites on corruption.
 */
export async function readHubArchiveState(): Promise<HubState> {
  await ensureHubArchiveReadonlyNote();
  const raw = await fs.readFile(STORE_PATH, "utf8");
  let parsed: HubState;
  try {
    parsed = JSON.parse(raw) as HubState;
  } catch {
    throw new Error(
      "归档文件 JSON 解析失败：未覆盖、未写入种子。请人工处理 .data/chinasupply-hub.json",
    );
  }
  if (parsed?.version !== 1) {
    throw new Error(
      `归档文件 version 无效（${String(parsed?.version)}）：未覆盖、未写入种子`,
    );
  }
  return normalizeHubState(parsed);
}

/** @deprecated Hub UI must use browser-store. Archive read alias. */
export async function readHubState(): Promise<HubState> {
  return readHubArchiveState();
}

/**
 * Writes disabled — archive is read-only under P0.5 scheme A.
 */
export async function updateHubState(): Promise<HubState> {
  throw new Error(
    "P0.5：.data/chinasupply-hub.json 为历史归档只读，禁止业务写入。正式数据源为 localStorage。",
  );
}
