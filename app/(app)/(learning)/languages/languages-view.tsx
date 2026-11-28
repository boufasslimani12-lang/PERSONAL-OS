"use client";
import Link from "next/link";
import { ArrowRight, Languages, Plus } from "lucide-react";
import { PageHeader, EmptyState, Badge, Progress } from "@/components/ui/misc";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EntityForm, useFormState } from "@/components/forms/entity-form";
import { formatMinutes, todayISO } from "@/lib/dates";
import { dueWords, levelLadder, weekTotals, weeklyGoals } from "@/lib/engine/languages";
import type { Row } from "@/lib/types";
import { languageFields } from "./language-fields";
import { CefrLadder, levelName, toWord, NEW_LANGUAGE } from "./language-ui";

type SessionLite = Pick<Row<"language_sessions">, "language_id" | "session_date" | "duration_minutes" | "skill">;

export function LanguagesView({ languages, sessions, vocab }: { languages: Row<"languages">[]; sessions: SessionLite[]; vocab: Row<"vocabulary">[] }) {
  const today = todayISO();
  const form = useFormState<Row<"languages">>();
  const words = vocab.map(toWord);

  return (
    <div>
      <PageHeader title="Languages" icon={Languages} description="One workspace per language: level, practice, skills and vocabulary."
        actions={languages.length > 0 && <Button variant="outline" onClick={() => form.create(NEW_LANGUAGE)}><Plus /> Add language</Button>} />

      {!languages.length ? (
        <EmptyState icon={Languages} title="Add a language you're learning"
          description="Each language gets its own dashboard with its level, weekly goals, sessions, skills and vocabulary."
          action={<Button onClick={() => form.create(NEW_LANGUAGE)}><Plus /> Add language</Button>} />
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3" aria-label="Your languages">
          {languages.map((l) => {
            // Strictly this language's rows.
            const ls = sessions.filter((s) => s.language_id === l.id);
            const lw = words.filter((w) => w.language_id === l.id);
            const wk = weekTotals(ls, lw, today);
            const goals = weeklyGoals(l, wk);
            const time = goals.find((g) => g.key === "minutes");
            const ladder = levelLadder(l.current_level, l.target_level);
            const due = dueWords(lw, today).length;
            return (
              <li key={l.id}>
                <Card className="flex h-full flex-col gap-4 p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="truncate text-lg font-semibold tracking-tight">{l.name}</h2>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        <span className="font-medium text-foreground">{levelName(l.current_level)}</span> now · target <span className="font-medium text-foreground">{l.target_level}</span>
                      </p>
                    </div>
                    {ladder.targetReached ? <Badge tone="success">Target reached</Badge> : <Badge tone="primary">{ladder.toGo} level{ladder.toGo === 1 ? "" : "s"} to go</Badge>}
                  </div>

                  <CefrLadder current={l.current_level} target={l.target_level} compact />

                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>This week</span>
                      <span className="tabular-nums text-foreground">{formatMinutes(wk.minutes)}{time && <span className="text-muted-foreground"> / {formatMinutes(time.target)}</span>}</span>
                    </div>
                    {time ? <Progress value={time.pct} /> : <p className="text-[11px] text-muted-foreground">No weekly time goal set</p>}
                  </div>

                  <dl className="grid grid-cols-3 gap-2 border-t border-border pt-3 text-center">
                    <div><dt className="text-[11px] text-muted-foreground">Goals met</dt><dd className="text-sm font-semibold tabular-nums">{goals.length ? `${goals.filter((g) => g.met).length}/${goals.length}` : "—"}</dd></div>
                    <div><dt className="text-[11px] text-muted-foreground">Vocabulary</dt><dd className="text-sm font-semibold tabular-nums">{lw.length}</dd></div>
                    <div><dt className="text-[11px] text-muted-foreground">Reviews due</dt><dd className={due ? "text-sm font-semibold tabular-nums text-primary" : "text-sm font-semibold tabular-nums"}>{due}</dd></div>
                  </dl>

                  <Link href={`/languages/${l.id}`} className="mt-auto inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground shadow-sm transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                    Open {l.name} <ArrowRight className="size-4" aria-hidden />
                  </Link>
                </Card>
              </li>
            );
          })}
        </ul>
      )}

      <EntityForm table="languages" title="New language" description="A separate workspace is created for it." fields={languageFields} open={form.open} onClose={form.close} record={form.record} defaults={form.defaults} />
    </div>
  );
}
