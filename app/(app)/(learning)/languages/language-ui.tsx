"use client";
import { Check } from "lucide-react";
import { isoFromTimestamp } from "@/lib/dates";
import { CEFR_LEVELS, cefrIndex, type WordLike } from "@/lib/engine/languages";
import type { Row } from "@/lib/types";
import { cn } from "@/lib/utils";

export const NEW_LANGUAGE = { current_level: "A1", target_level: "B2", weekly_goal_minutes: 180 };

export const levelName = (l: string | null | undefined) => (!l ? "—" : l === "A0" ? "Pre-A1" : l);

export type Word = Row<"vocabulary"> & WordLike;
/** Vocabulary row + the calendar days (profile time zone) the engine needs. */
export const toWord = (v: Row<"vocabulary">): Word => ({
  ...v,
  status: v.status ?? (v.repetitions > 0 ? "learning" : "new"),
  added_on: isoFromTimestamp(v.created_at),
  reviewed_on: v.last_reviewed_at ? isoFromTimestamp(v.last_reviewed_at) : null,
});

/**
 * A1 … C2 as six milestones: reached (filled), next (outlined), target (marked), beyond target (faded).
 * Based only on the recorded current level — never on practice time.
 */
export function CefrLadder({ current, target, compact }: { current: string; target: string; compact?: boolean }) {
  const cur = cefrIndex(current);
  const tgt = cefrIndex(target);
  return (
    <ol className="flex gap-1" aria-label={`CEFR level ${levelName(current)}, target ${target}`}>
      {CEFR_LEVELS.map((lv, i) => {
        const n = i + 1;
        const reached = n <= cur;
        const isTarget = n === tgt;
        const isNext = n === cur + 1 && n <= tgt;
        return (
          <li key={lv} className="flex-1" aria-current={n === cur ? "step" : undefined}>
            <div className={cn("rounded-full", compact ? "h-1.5" : "h-2",
              reached ? "bg-primary" : isNext ? "bg-primary/25" : n <= tgt ? "bg-muted" : "bg-muted/50")} />
            {!compact && (
              <div className={cn("mt-1.5 flex items-center justify-center gap-0.5 text-[11px] tabular-nums",
                reached ? "font-medium text-foreground" : n > tgt ? "text-muted-foreground/60" : "text-muted-foreground")}>
                {reached && <Check className="size-3 text-primary" aria-hidden />}
                {lv}
                {isTarget && <span className="sr-only"> (target)</span>}
                {isTarget && <span aria-hidden className="ml-0.5 size-1.5 rounded-full bg-foreground/70" />}
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}

/** Six-segment level meter for one skill; empty when not assessed. */
export function LevelMeter({ level }: { level: string | null }) {
  const n = cefrIndex(level);
  return (
    <div className="flex gap-0.5" aria-hidden>
      {CEFR_LEVELS.map((lv, i) => <span key={lv} className={cn("h-1.5 flex-1 rounded-full", i < n ? "bg-primary" : "bg-muted")} />)}
    </div>
  );
}
