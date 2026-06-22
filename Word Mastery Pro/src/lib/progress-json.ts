import type { AppState } from "./types";

export const PROGRESS_FILE_NAME = "spell-master-progress.json";
export const PROGRESS_VERSION = 1;

export type ProgressSnapshot = {
  version: number;
  savedAt: string;
  state: AppState;
};

export function createSnapshot(state: AppState): ProgressSnapshot {
  return {
    version: PROGRESS_VERSION,
    savedAt: new Date().toISOString(),
    state,
  };
}

export function parseSnapshot(raw: string): ProgressSnapshot {
  const parsed = JSON.parse(raw) as Partial<ProgressSnapshot>;
  if (!parsed || typeof parsed !== "object") {
    throw new Error("Invalid backup file.");
  }
  if (!parsed.state || typeof parsed.state !== "object") {
    throw new Error("Backup file is missing progress data.");
  }
  const state = parsed.state as AppState;
  if (!Array.isArray(state.words) || !Array.isArray(state.decks) || !state.progress || !state.settings) {
    throw new Error("Backup file has an unexpected shape.");
  }
  return {
    version: typeof parsed.version === "number" ? parsed.version : PROGRESS_VERSION,
    savedAt: typeof parsed.savedAt === "string" ? parsed.savedAt : new Date(0).toISOString(),
    state,
  };
}

export function snapshotToJson(snapshot: ProgressSnapshot): string {
  return JSON.stringify(snapshot, null, 2);
}

export function downloadSnapshot(snapshot: ProgressSnapshot) {
  const blob = new Blob([snapshotToJson(snapshot)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = PROGRESS_FILE_NAME;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function isNewerSnapshot(a: ProgressSnapshot, b: ProgressSnapshot): boolean {
  return new Date(a.savedAt).getTime() > new Date(b.savedAt).getTime();
}
