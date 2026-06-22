import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { parseSnapshot, snapshotToJson, type ProgressSnapshot } from "./progress-json";

const SnapshotSchema = z.object({
  version: z.number(),
  savedAt: z.string(),
  state: z.object({
    decks: z.array(z.unknown()),
    words: z.array(z.unknown()),
    progress: z.unknown(),
    settings: z.unknown(),
  }),
});

function repoConfig() {
  const token = process.env.GITHUB_TOKEN;
  const repo = process.env.GITHUB_REPO;
  const path = process.env.GITHUB_PROGRESS_PATH ?? "Word Mastery Pro/data/spell-master-progress.json";
  if (!token || !repo) return null;
  const [owner, name] = repo.split("/");
  if (!owner || !name) return null;
  return { token, owner, name, path };
}

async function githubRepoRequest<T>(url: string, token: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${token}`,
      "X-GitHub-Api-Version": "2022-11-28",
      ...(init?.headers ?? {}),
    },
  });
  if (res.status === 404) return null as T;
  if (!res.ok) throw new Error(`GitHub repo sync failed (${res.status}).`);
  return res.json() as Promise<T>;
}

export const loadProgressFromRepo = createServerFn({ method: "GET" }).handler(async () => {
  const cfg = repoConfig();
  if (!cfg) return { enabled: false as const, snapshot: null };

  const meta = await githubRepoRequest<{ content: string; sha: string }>(
    `https://api.github.com/repos/${cfg.owner}/${cfg.name}/contents/${encodeURIComponent(cfg.path)}`,
    cfg.token,
  );
  if (!meta?.content) return { enabled: true as const, snapshot: null };

  const decoded = Buffer.from(meta.content, "base64").toString("utf8");
  const snapshot = parseSnapshot(decoded);
  return { enabled: true as const, snapshot };
});

export const saveProgressToRepo = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => SnapshotSchema.parse(data))
  .handler(async ({ data }) => {
    const cfg = repoConfig();
    if (!cfg) return { enabled: false as const, saved: false };

    const snapshot = data as ProgressSnapshot;
    const url = `https://api.github.com/repos/${cfg.owner}/${cfg.name}/contents/${encodeURIComponent(cfg.path)}`;
    const existing = await githubRepoRequest<{ sha: string } | null>(url, cfg.token);

    const res = await fetch(url, {
      method: "PUT",
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${cfg.token}`,
        "X-GitHub-Api-Version": "2022-11-28",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        message: "Update Spell Master progress",
        content: Buffer.from(snapshotToJson(snapshot), "utf8").toString("base64"),
        sha: existing?.sha,
      }),
    });

    if (!res.ok) throw new Error(`GitHub repo save failed (${res.status}).`);
    return { enabled: true as const, saved: true };
  });
