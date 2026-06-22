import { Link, useRouterState } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { BookOpen, CalendarDays, Library, Plus, Sparkles, ClipboardCheck, BookOpenCheck } from "lucide-react";
import { useStore } from "@/lib/store";

const NAV = [
  { to: "/", label: "Today", icon: Sparkles },
  { to: "/daily", label: "Daily 10", icon: CalendarDays },
  { to: "/library", label: "Library", icon: Library },
  { to: "/learned", label: "Learned", icon: BookOpenCheck },
  { to: "/test", label: "Test", icon: ClipboardCheck },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { state } = useStore();

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b border-border/60 bg-background/80 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <Link to="/" className="flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-foreground text-background">
              <BookOpen className="h-5 w-5" />
            </span>
            <div className="leading-tight">
              <div className="font-serif text-lg font-semibold">Spell Master</div>
              <div className="text-[11px] uppercase tracking-wider text-muted-foreground">
                Look · Cover · Write · Check
              </div>
            </div>
          </Link>
          <div className="flex items-center gap-3">
            <div
              className="hidden items-center gap-1 rounded-full bg-streak/20 px-3 py-1 text-sm font-medium text-streak-foreground sm:flex"
              title="Daily streak"
            >
              <span>🔥</span>
              <span>{state.progress.streak} day{state.progress.streak === 1 ? "" : "s"}</span>
            </div>
            <Link
              to="/add"
              className="inline-flex items-center gap-1 rounded-full bg-foreground px-3 py-1.5 text-sm font-medium text-background transition hover:opacity-90"
            >
              <Plus className="h-4 w-4" /> Add word
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 pb-28 pt-6">{children}</main>

      <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-border bg-background/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-around px-2 py-2">
          {NAV.map(({ to, label, icon: Icon }) => {
            const active = to === "/" ? pathname === "/" : pathname.startsWith(to);
            return (
              <Link
                key={to}
                to={to}
                className={`flex flex-1 flex-col items-center gap-0.5 rounded-lg px-2 py-1.5 text-xs transition ${
                  active ? "text-foreground" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Icon className={`h-5 w-5 ${active ? "" : "opacity-70"}`} />
                <span className="text-[11px] font-medium">{label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
