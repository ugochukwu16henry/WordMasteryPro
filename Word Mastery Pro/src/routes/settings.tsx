import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AppShell } from "@/components/AppShell";
import { useStore } from "@/lib/store";
import { getGithubToken } from "@/lib/github-sync";
import { CloudUpload, Download, Github, Upload } from "lucide-react";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Backup & Sync — Spell Master" },
      { name: "description", content: "Export progress to JSON and back up to GitHub." },
    ],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  const {
    state,
    lastSyncedAt,
    syncStatus,
    syncError,
    exportProgressFile,
    importProgressFile,
    saveGithubToken,
    createGithubBackup,
    syncToGithub,
    loadFromGithub,
    setAutoSyncGithub,
    resetAll,
  } = useStore();

  const [token, setToken] = useState(() => getGithubToken() ?? "");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  async function run(action: string, fn: () => Promise<void>) {
    setBusy(action);
    setMessage(null);
    setError(null);
    try {
      await fn();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <AppShell>
      <h1 className="font-serif text-3xl font-semibold">Backup & sync</h1>
      <p className="mt-2 max-w-2xl text-muted-foreground">
        Your progress is saved in this browser. Export a JSON file for safekeeping, or back up to a private GitHub gist
        so you can restore it on another device.
      </p>

      <section className="mt-8 rounded-3xl border border-border bg-card p-6">
        <h2 className="font-serif text-xl font-semibold">JSON file</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Download <code className="rounded bg-secondary px-1">spell-master-progress.json</code> or restore from a
          saved copy.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => exportProgressFile()}
            className="inline-flex items-center gap-2 rounded-full bg-foreground px-4 py-2 text-sm font-medium text-background"
          >
            <Download className="h-4 w-4" /> Download JSON
          </button>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-border px-4 py-2 text-sm font-medium">
            <Upload className="h-4 w-4" /> Import JSON
            <input
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                void run("import", async () => {
                  await importProgressFile(file);
                  setMessage("Progress restored from JSON file.");
                });
                e.target.value = "";
              }}
            />
          </label>
        </div>
      </section>

      <section className="mt-6 rounded-3xl border border-border bg-card p-6">
        <h2 className="flex items-center gap-2 font-serif text-xl font-semibold">
          <Github className="h-5 w-5" /> GitHub storage
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Create a private gist that stores your JSON backup. You need a GitHub personal access token with{" "}
          <strong>gist</strong> permission. The token stays in this browser only.
        </p>

        <div className="mt-4 space-y-3">
          <div>
            <label className="text-xs uppercase tracking-widest text-muted-foreground">GitHub token</label>
            <input
              type="password"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="ghp_..."
              className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 outline-none focus:border-foreground"
            />
          </div>

          {state.settings.githubGistId && (
            <p className="text-sm text-muted-foreground">
              Gist ID: <code className="rounded bg-secondary px-1">{state.settings.githubGistId}</code>
            </p>
          )}

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={state.settings.autoSyncGithub}
              onChange={(e) => setAutoSyncGithub(e.target.checked)}
            />
            Auto-sync to GitHub after each change
          </label>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              disabled={!!busy}
              onClick={() =>
                void run("connect", async () => {
                  saveGithubToken(token);
                  if (!state.settings.githubGistId) {
                    const gistId = await createGithubBackup();
                    setMessage(`Created GitHub backup gist: ${gistId}`);
                  } else {
                    await syncToGithub();
                    setMessage("Saved progress to GitHub.");
                  }
                })
              }
              className="inline-flex items-center gap-2 rounded-full bg-foreground px-4 py-2 text-sm font-medium text-background disabled:opacity-50"
            >
              <CloudUpload className="h-4 w-4" />
              {busy === "connect" ? "Saving…" : state.settings.githubGistId ? "Save to GitHub" : "Create GitHub backup"}
            </button>
            <button
              type="button"
              disabled={!!busy || !state.settings.githubGistId}
              onClick={() =>
                void run("restore", async () => {
                  saveGithubToken(token);
                  await loadFromGithub();
                  setMessage("Restored progress from GitHub.");
                })
              }
              className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm font-medium disabled:opacity-50"
            >
              {busy === "restore" ? "Loading…" : "Load from GitHub"}
            </button>
          </div>
        </div>

        {(lastSyncedAt || syncStatus !== "idle") && (
          <p className="mt-4 text-xs text-muted-foreground">
            {syncStatus === "syncing" && "Syncing to GitHub…"}
            {syncStatus === "idle" && lastSyncedAt && `Last GitHub sync: ${new Date(lastSyncedAt).toLocaleString()}`}
            {syncStatus === "error" && syncError}
          </p>
        )}

        <p className="mt-4 rounded-xl bg-secondary/60 px-3 py-2 text-xs text-muted-foreground">
          Deploying on Vercel? You can also set <code className="rounded bg-background px-1">GITHUB_TOKEN</code> and{" "}
          <code className="rounded bg-background px-1">GITHUB_REPO</code> (e.g.{" "}
          <code className="rounded bg-background px-1">ugochukwu16henry/WordMasteryPro</code>) in your Vercel project
          to auto-save progress to{" "}
          <code className="rounded bg-background px-1">data/spell-master-progress.json</code> in the repo.
        </p>
      </section>

      <section className="mt-6 rounded-3xl border border-destructive/30 bg-destructive/5 p-6">
        <h2 className="font-serif text-xl font-semibold text-destructive">Reset progress</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Clears local progress in this browser. Export a JSON backup first if you want to keep your data.
        </p>
        <button
          type="button"
          onClick={() => {
            if (window.confirm("Reset all local progress? This cannot be undone without a backup.")) {
              resetAll();
              setMessage("Local progress reset.");
            }
          }}
          className="mt-4 rounded-full border border-destructive px-4 py-2 text-sm font-medium text-destructive"
        >
          Reset all progress
        </button>
      </section>

      {message && <p className="mt-4 rounded-xl bg-success/10 px-3 py-2 text-sm text-success">{message}</p>}
      {error && <p className="mt-4 rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}
    </AppShell>
  );
}
