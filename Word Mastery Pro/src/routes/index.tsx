import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";
import { getDueWords, useStore } from "@/lib/store";
import { GraduationCap, Library, Plus, ArrowRight, Flame, Target, BookOpenCheck, CalendarDays, Cloud } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Today — Spell Master" },
      { name: "description", content: "Your daily spelling training: streak, due reviews, and new words." },
    ],
  }),
  component: Home,
});

function Home() {
  const { state } = useStore();
  const due = getDueWords(state.words);
  const newToday = state.words.filter((w) => w.box === 1 && w.history.length === 0).slice(0, state.settings.dailyGoal);
  const learnedCount = state.words.filter((w) => w.box >= 3).length;
  const streak = state.progress.streak;

  return (
    <AppShell>
      <section className="rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-10">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="text-sm uppercase tracking-widest text-muted-foreground">Today</p>
            <h1 className="mt-2 font-serif text-4xl font-semibold leading-tight sm:text-5xl">
              Spell with confidence,<br />
              <span className="italic text-muted-foreground">one word at a time.</span>
            </h1>
            <p className="mt-3 max-w-xl text-muted-foreground">
              Learn 10 new words today, review {due.length} due word{due.length === 1 ? "" : "s"},
              and lock spelling into long-term memory.
            </p>
          </div>
          <Link
            to="/daily"
            className="inline-flex items-center gap-2 rounded-full bg-foreground px-5 py-3 text-base font-medium text-background transition hover:opacity-90"
          >
            Start today's 10 words <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat icon={<Flame className="h-4 w-4" />} label="Streak" value={`${streak}d`} tint="streak" />
          <Stat icon={<Target className="h-4 w-4" />} label="Due now" value={due.length} />
          <Stat icon={<Plus className="h-4 w-4" />} label="New today" value={newToday.length} />
          <Stat icon={<BookOpenCheck className="h-4 w-4" />} label="Learned" value={learnedCount} tint="success" />
        </div>
      </section>

      <section className="mt-8 grid gap-4 md:grid-cols-2">
        <ActionCard
          to="/daily"
          icon={<CalendarDays className="h-5 w-5" />}
          title="Today's 10 Words"
          desc="20,000-word bank · 10 fresh words a day"
        />
        <ActionCard
          to="/learn"
          icon={<GraduationCap className="h-5 w-5" />}
          title="Review Session"
          desc={`${due.length} due · ${newToday.length} new`}
        />
        <ActionCard
          to="/learned"
          icon={<BookOpenCheck className="h-5 w-5" />}
          title="Learned Words"
          desc={`${learnedCount} mastered · see your vocabulary`}
        />
        <ActionCard
          to="/library"
          icon={<Library className="h-5 w-5" />}
          title="Word Library"
          desc={`${state.decks.length} decks · ${state.words.length} words`}
        />
        <ActionCard
          to="/challenge"
          icon={<Flame className="h-5 w-5" />}
          title="30-Day Challenge"
          desc={state.progress.challengeStartDate ? "In progress" : "Start your 30-day streak"}
        />
        <ActionCard
          to="/add"
          icon={<Plus className="h-5 w-5" />}
          title="Add a Word"
          desc="Dictionary lookup fills meaning, chunks, sentence"
        />
        <ActionCard
          to="/settings"
          icon={<Cloud className="h-5 w-5" />}
          title="Backup & Sync"
          desc="Save progress to JSON or GitHub"
        />
      </section>

      <section className="mt-8 rounded-2xl border border-border bg-secondary/40 p-6">
        <h2 className="font-serif text-xl font-semibold">The 7-step word method</h2>
        <ol className="mt-3 grid gap-2 text-sm text-muted-foreground sm:grid-cols-2">
          <li>1. Read it aloud</li>
          <li>2. Understand its meaning</li>
          <li>3. Break it into chunks</li>
          <li>4. Write it five times</li>
          <li>5. Cover it</li>
          <li>6. Spell from memory</li>
          <li>7. Use it in a sentence</li>
        </ol>
      </section>
    </AppShell>
  );
}

function Stat({ icon, label, value, tint }: { icon: React.ReactNode; label: string; value: React.ReactNode; tint?: "streak" | "success" }) {
  const tintCls = tint === "streak" ? "bg-streak/15 text-streak-foreground" : tint === "success" ? "bg-success/15 text-success" : "bg-muted text-foreground";
  return (
    <div className="rounded-2xl border border-border bg-background p-4">
      <div className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] uppercase tracking-wider ${tintCls}`}>
        {icon}{label}
      </div>
      <div className="mt-2 font-serif text-3xl font-semibold">{value}</div>
    </div>
  );
}

function ActionCard({ to, icon, title, desc }: { to: string; icon: React.ReactNode; title: string; desc: string }) {
  return (
    <Link
      to={to}
      className="group flex items-center justify-between rounded-2xl border border-border bg-card p-5 transition hover:border-foreground/30 hover:shadow-sm"
    >
      <div className="flex items-center gap-4">
        <span className="grid h-11 w-11 place-items-center rounded-xl bg-secondary text-foreground">{icon}</span>
        <div>
          <div className="font-medium">{title}</div>
          <div className="text-sm text-muted-foreground">{desc}</div>
        </div>
      </div>
      <ArrowRight className="h-4 w-4 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:text-foreground" />
    </Link>
  );
}
