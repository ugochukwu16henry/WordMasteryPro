import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";
import { useStore } from "@/lib/store";
import type { ChallengeDay } from "@/lib/types";

const TASKS: { key: keyof Omit<ChallengeDay, "date">; label: string }[] = [
  { key: "newWords", label: "Learn 10 new words" },
  { key: "readMinutes", label: "Read for 15 minutes" },
  { key: "writeFive", label: "Write each word 5 times" },
  { key: "sentence", label: "Use each word in a sentence" },
  { key: "bedtimeTest", label: "Self-test before bed" },
];

function todayStr() { return new Date().toISOString().slice(0, 10); }

export const Route = createFileRoute("/challenge")({
  head: () => ({
    meta: [
      { title: "30-Day Challenge — Spell Master" },
      { name: "description", content: "Build a 30-day spelling habit." },
    ],
  }),
  component: ChallengePage,
});

function ChallengePage() {
  const { state, markChallengeTask, startChallenge } = useStore();
  const start = state.progress.challengeStartDate;
  const today = todayStr();
  const todayEntry = state.progress.challenge.find((c) => c.date === today);

  const dayNumber = start
    ? Math.min(30, Math.floor((new Date(today).getTime() - new Date(start).getTime()) / 86400000) + 1)
    : 0;

  const days = Array.from({ length: 30 }, (_, i) => {
    if (!start) return null;
    const d = new Date(start);
    d.setDate(d.getDate() + i);
    return d.toISOString().slice(0, 10);
  });

  return (
    <AppShell>
      <h1 className="font-serif text-3xl font-semibold">30-Day Challenge</h1>
      <p className="text-muted-foreground">Build the spelling habit. Five small tasks every day.</p>

      {!start ? (
        <div className="mt-8 rounded-3xl border border-border bg-card p-8 text-center">
          <p className="text-muted-foreground">Ready to commit to 30 days?</p>
          <button
            onClick={startChallenge}
            className="mt-4 rounded-full bg-foreground px-5 py-2 text-sm font-medium text-background"
          >
            Start the challenge
          </button>
        </div>
      ) : (
        <>
          <section className="mt-6 rounded-3xl border border-border bg-card p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs uppercase tracking-widest text-muted-foreground">Today · Day {dayNumber}</p>
                <h2 className="mt-1 font-serif text-2xl">Daily tasks</h2>
              </div>
              <div className="text-3xl">🔥</div>
            </div>
            <ul className="mt-4 space-y-2">
              {TASKS.map(({ key, label }) => {
                const done = todayEntry?.[key] ?? false;
                return (
                  <li key={key}>
                    <button
                      onClick={() => markChallengeTask(key)}
                      className={`flex w-full items-center gap-3 rounded-2xl border p-4 text-left transition ${
                        done ? "border-success bg-success/10" : "border-border bg-background hover:bg-secondary"
                      }`}
                    >
                      <span className={`grid h-6 w-6 place-items-center rounded-full border-2 ${
                        done ? "border-success bg-success text-success-foreground" : "border-border"
                      }`}>
                        {done ? "✓" : ""}
                      </span>
                      <span className={done ? "line-through opacity-70" : ""}>{label}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="mt-6 rounded-3xl border border-border bg-card p-6">
            <h2 className="font-serif text-xl font-semibold">Calendar</h2>
            <div className="mt-4 grid grid-cols-7 gap-2 sm:grid-cols-10">
              {days.map((date, i) => {
                if (!date) return null;
                const entry = state.progress.challenge.find((c) => c.date === date);
                const completedTasks = entry ? TASKS.filter((t) => entry[t.key]).length : 0;
                const full = completedTasks === TASKS.length;
                const partial = completedTasks > 0 && !full;
                const isToday = date === today;
                return (
                  <div
                    key={date}
                    className={`aspect-square rounded-lg border text-center text-xs ${
                      full ? "border-success bg-success/20" :
                      partial ? "border-streak bg-streak/20" :
                      "border-border bg-background"
                    } ${isToday ? "ring-2 ring-foreground" : ""}`}
                    title={`Day ${i + 1} — ${completedTasks}/${TASKS.length}`}
                  >
                    <div className="pt-1 font-medium">{i + 1}</div>
                    <div className="text-[10px] text-muted-foreground">{completedTasks}/{TASKS.length}</div>
                  </div>
                );
              })}
            </div>
          </section>
        </>
      )}
    </AppShell>
  );
}
