"use client";
import { useRef, useState } from "react";
import { Check, Plus, Minus } from "lucide-react";
import { useDb } from "@/lib/hooks/use-db";
import { cn } from "@/lib/utils";
import type { Habit, HabitLog } from "@/lib/types";

/** Toggle (binary) or stepper (measurable) for one habit on one date. Writes a target snapshot on the log. */
export function HabitCheck({ habit, log, date, compact }: { habit: Habit; log?: HabitLog; date: string; compact?: boolean }) {
  const db = useDb();
  const [busy, setBusy] = useState(false);
  const target = Number(habit.target_value);
  const logTarget = log ? Number(log.target_value) : target;
  const serverValue = log ? Number(log.value) : 0;
  // Optimistic value: shown at once, kept until the refreshed server data matches it (cleared on error).
  const [shown, setShown] = useState<number | null>(null);
  if (shown !== null && !busy && shown === serverValue) setShown(null);
  const value = shown ?? serverValue;
  const done = shown !== null ? shown >= logTarget && shown > 0 : !!log?.completed;

  // Writes run one at a time. A click during a write is shown at once and applied right after it (last click wins),
  // so nothing is dropped and nothing is written twice.
  const wanted = useRef<number | null>(null);
  const running = useRef(false);
  async function write(v: number) {
    if (v <= 0) {
      // By key (not id) so it also clears a log created moments ago in this same burst of clicks.
      return db.run(() => db.supabase.from("habit_logs").delete().eq("habit_id", habit.id).eq("log_date", date), undefined);
    }
    // Keep the original target snapshot when editing an existing log — history is never rewritten.
    return db.run(
      () => db.supabase.from("habit_logs").upsert(
        { habit_id: habit.id, log_date: date, value: v, target_value: logTarget },
        { onConflict: "habit_id,log_date" },
      ),
      undefined,
    );
  }
  async function setValue(v: number) {
    const next = Math.max(0, v);
    setShown(next);
    wanted.current = next;
    if (running.current) return;
    running.current = true;
    setBusy(true);
    let written = serverValue;
    while (wanted.current !== null && wanted.current !== written) {
      const target = wanted.current;
      if (!(await write(target))) { wanted.current = null; setShown(null); break; } // revert; the error toast is shown
      written = target;
    }
    wanted.current = null;
    running.current = false;
    setBusy(false);
  }

  if (habit.kind === "binary") {
    return (
      <button
        aria-busy={busy || undefined}
        onClick={() => setValue(done ? 0 : target)}
        aria-label={done ? `Undo ${habit.name}` : `Complete ${habit.name}`}
        className={cn("grid size-8 shrink-0 place-items-center rounded-lg border-2 transition-colors", done ? "border-transparent text-white" : "border-border hover:border-primary")}
        style={done ? { background: habit.color } : undefined}
      >
        {done && <Check className="size-4" strokeWidth={3} />}
      </button>
    );
  }
  const step = target >= 20 ? Math.round(target / 10) : 1;
  return (
    <div className="flex shrink-0 items-center gap-1" aria-busy={busy || undefined}>
      <button className="grid size-7 place-items-center rounded-md border border-border hover:bg-muted" onClick={() => setValue(Math.max(0, value - step))} aria-label="Decrease"><Minus className="size-3.5" /></button>
      <span className={cn("min-w-14 text-center text-xs tabular-nums", done && "font-semibold text-success")}>
        {value}/{logTarget}{!compact && habit.unit ? ` ${habit.unit}` : ""}
      </span>
      <button className="grid size-7 place-items-center rounded-md border border-border hover:bg-muted" onClick={() => setValue(value + step)} aria-label="Increase"><Plus className="size-3.5" /></button>
    </div>
  );
}
