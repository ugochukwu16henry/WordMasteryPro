import type { ProgressSnapshot } from "./progress-json";
import { PROGRESS_FILE_NAME, snapshotToJson, parseSnapshot } from "./progress-json";

const GITHUB_TOKEN_KEY = "spell-master-github-token";
const GIST_FILENAME = PROGRESS_FILE_NAME;

type GistFile = { content?: string };
type GistResponse = {
  id: string;
  files: Record<string, GistFile>;
  updated_at: string;
};

export function getGithubToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(GITHUB_TOKEN_KEY);
}

export function setGithubToken(token: string | null) {
  if (typeof window === "undefined") return;
  if (token?.trim()) window.localStorage.setItem(GITHUB_TOKEN_KEY, token.trim());
  else window.localStorage.removeItem(GITHUB_TOKEN_KEY);
}

async function githubRequest<T>(path: string, token: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`https://api.github.com${path}`, {
    ...init,
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${token}`,
      "X-GitHub-Api-Version": "2022-11-28",
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(body.includes("Bad credentials") ? "Invalid GitHub token." : `GitHub error (${res.status}).`);
  }
  return res.json() as Promise<T>;
}

function readSnapshotFromGist(gist: GistResponse): ProgressSnapshot | null {
  const file = gist.files[GIST_FILENAME] ?? Object.values(gist.files)[0];
  if (!file?.content) return null;
  return parseSnapshot(file.content);
}

export async function createGithubGist(token: string, snapshot: ProgressSnapshot): Promise<string> {
  const gist = await githubRequest<GistResponse>("/gists", token, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      description: "Spell Master learning progress",
      public: false,
      files: {
        [GIST_FILENAME]: { content: snapshotToJson(snapshot) },
      },
    }),
  });
  return gist.id;
}

export async function saveSnapshotToGist(token: string, gistId: string, snapshot: ProgressSnapshot): Promise<void> {
  await githubRequest<GistResponse>(`/gists/${gistId}`, token, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      files: {
        [GIST_FILENAME]: { content: snapshotToJson(snapshot) },
      },
    }),
  });
}

export async function loadSnapshotFromGist(token: string, gistId: string): Promise<ProgressSnapshot | null> {
  const gist = await githubRequest<GistResponse>(`/gists/${gistId}`, token);
  return readSnapshotFromGist(gist);
}
