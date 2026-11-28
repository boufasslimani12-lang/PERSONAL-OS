"use client";
import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle, ArrowLeft, BookA, Check, CheckCircle2, ClipboardCheck, Clock, Flag, Lightbulb, ListChecks, Pencil, Plus, Repeat, Search, Sparkles, Target, X,
} from "lucide-react";
import { Badge, EmptyState, Progress, Tabs } from "@/components/ui/misc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Input, Select } from "@/components/ui/form";
import { EntityForm, useFormState } from "@/components/forms/entity-form";
import { ResourceList } from "@/components/shared/resources";
import { BarSeriesChart, BreakdownBars, LineSeriesChart, SERIES } from "@/components/charts";
import { addDaysISO, formatDate, formatMinutes, todayISO } from "@/lib/dates";
import { scheduleReview } from "@/lib/engine/vocabulary";
import {
  SKILLS, dueWords, formatResult, insights as buildInsights, levelLadder, nextStep as buildNextStep, skillLabel, skillStatus,
  vocabularyGrowth, weekTotals, weeklyGoals, weeklySeries, type GoalProgress, type NextStep, type SkillStatus,
} from "@/lib/engine/languages";
import { useDb } from "@/lib/hooks/use-db";
import type { Row } from "@/lib/types";
import {
  SKILL_OPTIONS, WORD_STATUS, activityLabel, assessmentFields, goalFields, languageFields, sessionFields, validateAssessment, wordFields,
} from "../language-fields";
import { CefrLadder, LevelMeter, levelName, toWord, type Word } from "../language-ui";

type Tab = "history" | "vocabulary" | "assessments" | "trends";

export function LanguageDashboard({ language: l, languages, sessions, vocab, assessments, assessmentsReady, resources }: {
  language: Row<"languages">;
  languages: { id: string; name: string }[];
  sessions: Row<"language_sessions">[];
  vocab: Row<"vocabulary">[];
  assessments: Row<"language_assessments">[];
  assessmentsReady: boolean;
  resources: Row<"resources">[];
}) {
  const router = useRouter();
  const db = useDb();
  const today = todayISO();
  const [tab, setTab] = useState<Tab>("history");
  const [reviewing, setReviewing] = useState(false);
  const langForm = useFormState<Row<"languages">>();
  const goalForm = useFormState<Row<"languages">>();
  const sessForm = useFormState<Row<"language_sessions">>();
  const wordForm = useFormState<Row<"vocabulary">>();
  const assessForm = useFormState<Row<"language_assessments">>();
  const applyLevel = useRef<string | null>(null);

  // Defensive: the server already scopes every query to this language id.
  const own = useMemo(() => ({
    sessions: sessions.filter((s) => s.language_id === l.id),
    words: vocab.filter((v) => v.language_id === l.id).map(toWord),
    assessments: assessments.filter((a) => a.language_id === l.id),
  }), [sessions, vocab, assessments, l.id]);

  const week = weekTotals(own.sessions, own.words, today);
  const goals = weeklyGoals(l, week);
  const due = dueWords(own.words, today);
  const skills = SKILLS.map((k) => skillStatus(k, own.sessions, own.assessments, l.current_level, today));
  const input = { sessions: own.sessions, words: own.words, goals: l, today, skills };
  const insightList = buildInsights(input);
  const step = buildNextStep(input);
  const ladder = levelLadder(l.current_level, l.target_level);
  const timeGoal = goals.find((g) => g.key === "minutes");
  const learned = own.words.filter((w) => w.status === "learned").length;
  const reviewedOnce = own.words.filter((w) => w.repetitions > 0 || w.status === "learned").length;

  const logSession = (skill: string = step.skill ?? "speaking") =>
    sessForm.create({ language_id: l.id, session_date: today, duration_minutes: 30, skill });
  const assess = (skill: string = "overall") => assessForm.create({ skill, assessed_on: today, level: skill === "overall" ? (l.current_level === "A0" ? "" : l.current_level) : "" });
  const onStep = (s: NextStep) => {
    if (s.kind === "review") setReviewing(true);
    else if (s.kind === "assess") assess(s.skill);
    else if (s.kind === "practice" || s.kind === "session") logSession(s.skill);
  };

  return (
    <div className="space-y-6">
      {/* A. Header */}
      <header className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link href="/languages" className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground">
            <ArrowLeft className="size-3.5" aria-hidden /> All languages
          </Link>
          {languages.length > 1 && (
            <label className="flex items-center gap-2 text-xs text-muted-foreground">
              <span>Switch</span>
              <Select aria-label="Switch language" value={l.id} onChange={(e) => router.push(`/languages/${e.target.value}`)} className="h-8 w-auto py-0 text-xs">
                {languages.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
              </Select>
            </label>
          )}
        </div>
        <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
          <div className="min-w-0">
            <h1 className="text-[22px] font-semibold tracking-tight sm:text-2xl">{l.name}</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Current <span className="font-medium text-foreground">{levelName(l.current_level)}</span> · Target <span className="font-medium text-foreground">{l.target_level}</span>
              {l.target_date && <> by {formatDate(l.target_date, { month: "short", year: "numeric" })}</>}
              {" · "}{ladder.targetReached ? "target reached" : `${ladder.toGo} level${ladder.toGo === 1 ? "" : "s"} to go`}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" aria-label={`Edit ${l.name}`} onClick={() => langForm.edit(l)}><Pencil /></Button>
            <Button onClick={() => logSession()}><Clock /> Log session</Button>
          </div>
        </div>
        <div className="max-w-md"><CefrLadder current={l.current_level} target={l.target_level} compact /></div>
      </header>

      {!assessmentsReady && (
        <p role="status" className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-300">
          Skill assessments need a database update that hasn&apos;t been applied yet. Everything else works.
        </p>
      )}

      {/* B. KPIs */}
      <section aria-label={`${l.name} this week`} className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi icon={Clock} label="Practice time" value={formatMinutes(week.minutes)}
          hint={timeGoal ? `of ${formatMinutes(timeGoal.target)} weekly goal` : "this week · no goal set"} progress={timeGoal?.pct} />
        <Kpi icon={ListChecks} label="Sessions" value={String(week.sessions)} hint={`this week · ${own.sessions.length} total`} />
        <Kpi icon={BookA} label="Vocabulary" value={String(own.words.length)}
          hint={own.words.length ? `${reviewedOnce} reviewed · ${learned} learned` : "no words saved yet"} />
        <Kpi icon={Repeat} label="Reviews due" value={due.length ? String(due.length) : "0"}
          hint={due.length ? "words to review today" : own.words.length ? "All caught up" : "add words to start"}
          action={due.length ? <Button size="sm" variant="outline" className="mt-2 w-full" onClick={() => setReviewing(true)}>Review now</Button> : undefined} />
      </section>

      {/* Next step + insights */}
      <div className="grid gap-4 lg:grid-cols-3">
        <NextStepCard step={step} onAction={onStep} />
        <Card className="lg:col-span-2">
          <CardHeader><div><CardTitle className="flex items-center gap-2"><Lightbulb className="size-4 text-primary" aria-hidden /> Learning insights</CardTitle><CardDescription>From your recorded {l.name} data only</CardDescription></div></CardHeader>
          <CardContent>
            {insightList.length ? (
              <ul className="space-y-2">
                {insightList.map((it) => (
                  <li key={it.text} className="flex items-start gap-2 text-sm">
                    {it.tone === "warn" ? <AlertCircle className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden />
                      : it.tone === "good" ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                      : <Sparkles className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />}
                    <span>{it.text}</span>
                  </li>
                ))}
              </ul>
            ) : <p className="text-sm text-muted-foreground">Insights appear once you log sessions or save vocabulary.</p>}
          </CardContent>
        </Card>
      </div>

      {/* C. Overall progress + weekly goals */}
      <div className="grid gap-4 lg:grid-cols-2">
        <OverallProgress language={l} ladder={ladder} overall={own.assessments.filter((a) => a.skill === "overall")} onAssess={assessmentsReady ? () => assess("overall") : undefined} />
        <GoalsCard goals={goals} onEdit={() => goalForm.edit(l)} />
      </div>

      {/* Skills */}
      <SkillsProgress skills={skills} onAssess={assessmentsReady ? assess : undefined} onPractice={logSession} />

      {/* History / vocabulary / assessments / trends */}
      <section aria-label={`${l.name} records`} className="space-y-4">
        <Tabs value={tab} onChange={setTab} items={[
          { value: "history", label: "Sessions", count: own.sessions.length },
          { value: "vocabulary", label: "Vocabulary", count: own.words.length },
          { value: "assessments", label: "Assessments", count: own.assessments.length },
          { value: "trends", label: "Trends" },
        ]} />
        {tab === "history" && <History sessions={own.sessions} onEdit={sessForm.edit} onLog={() => logSession()} resources={resources} languageId={l.id} />}
        {tab === "vocabulary" && <Vocabulary words={own.words} due={due.length} today={today} onAdd={() => wordForm.create({ next_review_on: today, status: "new" })} onEdit={wordForm.edit} onReview={() => setReviewing(true)} />}
        {tab === "assessments" && <Assessments rows={own.assessments} ready={assessmentsReady} onAdd={() => assess()} onEdit={assessForm.edit} />}
        {tab === "trends" && <Trends sessions={own.sessions} words={own.words} today={today} timeGoal={l.weekly_goal_minutes} />}
      </section>

      {reviewing && <VocabReview words={due} onClose={() => setReviewing(false)} />}

      <EntityForm table="languages" title={`Edit ${l.name}`} fields={languageFields} open={langForm.open} onClose={langForm.close} record={langForm.record}
        onDeleted={() => router.replace("/languages")} />
      <EntityForm table="languages" title="Weekly goals" description={`Only for ${l.name}. Leave a goal empty to skip it.`} fields={goalFields} open={goalForm.open} onClose={goalForm.close} record={goalForm.record} allowDelete={false}
        transform={(v) => ({ ...v, focus_skill_minutes: v.focus_skill ? v.focus_skill_minutes : null })} />
      <EntityForm table="language_sessions" title={sessForm.record ? "Edit session" : "Log learning session"} fields={sessionFields(languages)} open={sessForm.open} onClose={sessForm.close} record={sessForm.record} defaults={sessForm.defaults} />
      <EntityForm table="vocabulary" title={wordForm.record ? "Edit word" : `New ${l.name} word`} fields={wordFields} open={wordForm.open} onClose={wordForm.close} record={wordForm.record} defaults={wordForm.defaults}
        extra={wordForm.record ? undefined : { language_id: l.id }} />
      <EntityForm table="language_assessments" title={assessForm.record ? "Edit assessment" : "Record assessment"} description="A test result or your own self-assessment."
        fields={assessmentFields} open={assessForm.open} onClose={assessForm.close} record={assessForm.record} defaults={assessForm.defaults} validate={validateAssessment}
        extra={assessForm.record ? undefined : { language_id: l.id }}
        transform={(v) => {
          const { apply_level, ...rest } = v;
          applyLevel.current = apply_level && rest.skill === "overall" && rest.level ? String(rest.level) : null;
          return { ...rest, max_score: rest.score === null ? null : rest.max_score };
        }}
        onSaved={() => {
          const lv = applyLevel.current;
          applyLevel.current = null;
          if (lv && lv !== l.current_level) void db.update("languages", l.id, { current_level: lv }, `Current level set to ${lv}`);
        }} />
    </div>
  );
}

function Kpi({ icon: Icon, label, value, hint, progress, action }: { icon: typeof Clock; label: string; value: string; hint: string; progress?: number; action?: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col rounded-xl border border-border bg-card p-3 sm:p-4">
      <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground"><span className="truncate">{label}</span><Icon className="size-4 shrink-0" aria-hidden /></div>
      <div className="mt-1.5 text-lg font-semibold tabular-nums tracking-tight sm:text-2xl">{value}</div>
      <div className="mt-0.5 text-xs text-muted-foreground">{hint}</div>
      {progress !== undefined && <Progress value={progress} className="mt-2" />}
      {action}
    </div>
  );
}

function NextStepCard({ step, onAction }: { step: NextStep; onAction: (s: NextStep) => void }) {
  const label = { review: "Start review", practice: "Log practice", session: "Log session", assess: "Record assessment", done: "" }[step.kind];
  return (
    <Card className="flex flex-col border-primary/25 bg-accent/40" role="region" aria-label="Next learning step">
      <CardHeader><div><CardDescription className="flex items-center gap-1.5 font-medium uppercase tracking-wide"><Flag className="size-3.5 text-primary" aria-hidden /> Next learning step</CardDescription></div></CardHeader>
      <CardContent className="flex flex-1 flex-col gap-3">
        <div>
          <p className="text-base font-semibold">{step.title}</p>
          <p className="mt-0.5 text-sm text-muted-foreground">{step.detail}</p>
        </div>
        {step.kind !== "done" && <Button className="mt-auto self-start" size="sm" onClick={() => onAction(step)}>{label}</Button>}
      </CardContent>
    </Card>
  );
}

function OverallProgress({ language: l, ladder, overall, onAssess }: { language: Row<"languages">; ladder: ReturnType<typeof levelLadder>; overall: Row<"language_assessments">[]; onAssess?: () => void }) {
  const last = overall[0];
  return (
    <Card>
      <CardHeader>
        <div><CardTitle className="flex items-center gap-2"><Target className="size-4 text-primary" aria-hidden /> Overall progress</CardTitle><CardDescription>CEFR milestones from your recorded level</CardDescription></div>
        {onAssess && <Button size="sm" variant="ghost" onClick={onAssess}><ClipboardCheck /> Assess level</Button>}
      </CardHeader>
      <CardContent className="space-y-4">
        <CefrLadder current={l.current_level} target={l.target_level} />
        <dl className="grid grid-cols-3 gap-3 text-sm">
          <div><dt className="text-xs text-muted-foreground">Milestones</dt><dd className="font-semibold tabular-nums">{ladder.stepsDone} of {ladder.stepsTotal}</dd></div>
          <div><dt className="text-xs text-muted-foreground">Next milestone</dt><dd className="font-semibold">{ladder.next ?? (ladder.targetReached ? "Target reached" : "—")}</dd></div>
          <div><dt className="text-xs text-muted-foreground">Last assessed</dt><dd className="font-semibold">{last ? `${formatResult(last)}` : "Not assessed"}</dd>{last && <dd className="text-[11px] text-muted-foreground">{formatDate(last.assessed_on, { month: "short", day: "numeric", year: "numeric" })}</dd>}</div>
        </dl>
        <p className="text-[11px] text-muted-foreground">Your level only changes when you apply an assessment or edit it yourself — practice time never promotes you automatically.</p>
      </CardContent>
    </Card>
  );
}

function GoalsCard({ goals, onEdit }: { goals: GoalProgress[]; onEdit: () => void }) {
  const fmt = (g: GoalProgress, n: number) => (g.unit === "min" ? formatMinutes(n) : String(n));
  return (
    <Card>
      <CardHeader>
        <div><CardTitle className="flex items-center gap-2"><Flag className="size-4 text-primary" aria-hidden /> Weekly goals</CardTitle><CardDescription>{goals.length ? `${goals.filter((g) => g.met).length} of ${goals.length} met this week` : "No goals set"}</CardDescription></div>
        <Button size="sm" variant="ghost" onClick={onEdit}><Pencil /> Edit goals</Button>
      </CardHeader>
      <CardContent>
        {goals.length ? (
          <ul className="space-y-3.5">
            {goals.map((g) => (
              <li key={g.key}>
                <div className="mb-1 flex items-center justify-between gap-2 text-sm">
                  <span className="flex items-center gap-1.5">{g.met && <Check className="size-3.5 text-primary" aria-label="met" />}{g.label}</span>
                  <span className="tabular-nums text-muted-foreground"><span className="font-medium text-foreground">{fmt(g, g.done)}</span> / {fmt(g, g.target)}</span>
                </div>
                <Progress value={g.pct} />
              </li>
            ))}
          </ul>
        ) : <p className="text-sm text-muted-foreground">Set a weekly time, session or vocabulary target for this language.</p>}
      </CardContent>
    </Card>
  );
}

function SkillsProgress({ skills, onAssess, onPractice }: { skills: SkillStatus[]; onAssess?: (skill: string) => void; onPractice: (skill: string) => void }) {
  return (
    <Card>
      <CardHeader><div><CardTitle>Skills progress</CardTitle><CardDescription>Levels come from your assessments; practice shows the last 14 days</CardDescription></div></CardHeader>
      <CardContent>
        <ul className="grid gap-x-6 gap-y-1 md:grid-cols-2" aria-label="Skills">
          {skills.map((s) => {
            const levels = s.history.filter((a) => a.level).slice(0, 4).reverse();
            return (
              <li key={s.skill} className="border-b border-border py-3 last:border-0 md:[&:nth-last-child(2)]:border-0">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-medium">{skillLabel(s.skill)}</h3>
                  <div className="flex items-center gap-1.5">
                    {s.needsAttention && <Badge tone="warning">Needs attention</Badge>}
                    <Badge tone={s.level ? "primary" : "default"}>{s.latest ? formatResult(s.latest) : "Not assessed"}</Badge>
                  </div>
                </div>
                <div className="mt-2"><LevelMeter level={s.level} /></div>
                <div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                  <span>
                    {s.recentMinutes ? `${formatMinutes(s.recentMinutes)} practised` : "No practice"} in 14 days
                    {s.latest && ` · assessed ${formatDate(s.latest.assessed_on)}`}
                    {levels.length > 1 && ` · ${levels.map((a) => a.level).join(" → ")}`}
                  </span>
                  <span className="flex gap-2">
                    <button className="font-medium text-primary hover:underline" onClick={() => onPractice(s.skill)}>Log practice</button>
                    {onAssess && <button className="font-medium text-primary hover:underline" onClick={() => onAssess(s.skill)}>Assess</button>}
                  </span>
                </div>
                {s.reason && <p className="mt-1 text-[11px] text-amber-700 dark:text-amber-400">{s.reason}</p>}
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}

const PAGE = 12;
/** The activity, unless it only repeats the main skill ("Listening · Listening practice"). */
const extraActivity = (s: Row<"language_sessions">) => {
  const a = activityLabel(s.activity);
  return a && !a.toLowerCase().startsWith(s.skill) ? a : null;
};

function History({ sessions, onEdit, onLog, resources, languageId }: { sessions: Row<"language_sessions">[]; onEdit: (s: Row<"language_sessions">) => void; onLog: () => void; resources: Row<"resources">[]; languageId: string }) {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [skill, setSkill] = useState("");
  const [showAll, setShowAll] = useState(false);
  const list = sessions.filter((s) => (!from || s.session_date >= from) && (!to || s.session_date <= to) && (!skill || s.skill === skill));
  const total = list.reduce((a, s) => a + s.duration_minutes, 0);
  return (
    <div className="space-y-4">
      {!sessions.length ? (
        <EmptyState icon={Clock} title="No sessions yet" description="Log what you practised and for how long. Only this language's statistics update." action={<Button onClick={onLog}><Clock /> Log session</Button>} />
      ) : (
        <>
          <div className="flex flex-wrap items-end gap-2" role="group" aria-label="Filter sessions">
            <label className="space-y-1 text-[11px] text-muted-foreground">From<Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="h-8 text-xs" /></label>
            <label className="space-y-1 text-[11px] text-muted-foreground">To<Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="h-8 text-xs" /></label>
            <label className="space-y-1 text-[11px] text-muted-foreground">Skill
              <Select value={skill} onChange={(e) => setSkill(e.target.value)} className="h-8 text-xs">
                <option value="">All skills</option>
                {SKILL_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </Select>
            </label>
            {(from || to || skill) && <Button size="sm" variant="ghost" onClick={() => { setFrom(""); setTo(""); setSkill(""); }}>Clear</Button>}
            <p className="ml-auto text-xs text-muted-foreground tabular-nums">{list.length} session{list.length === 1 ? "" : "s"} · {formatMinutes(total)}</p>
          </div>
          {list.length ? (
            <ul className="divide-y divide-border rounded-xl border border-border bg-card">
              {(showAll ? list : list.slice(0, PAGE)).map((s) => (
                <li key={s.id}>
                  <button onClick={() => onEdit(s)} className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left hover:bg-muted/40">
                    <span className="min-w-0">
                      <span className="flex items-center gap-2 text-sm font-medium">{skillLabel(s.skill)}{extraActivity(s) && <span className="font-normal text-muted-foreground">· {extraActivity(s)}</span>}</span>
                      {(s.source || s.notes) && <span className="block truncate text-xs text-muted-foreground">{[s.source, s.notes].filter(Boolean).join(" · ")}</span>}
                    </span>
                    <span className="shrink-0 text-right text-xs text-muted-foreground tabular-nums">{formatDate(s.session_date, { weekday: "short", month: "short", day: "numeric" })}<span className="block font-medium text-foreground">{formatMinutes(s.duration_minutes)}</span></span>
                  </button>
                </li>
              ))}
            </ul>
          ) : <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">No sessions match these filters.</p>}
          {!showAll && list.length > PAGE && <Button variant="ghost" size="sm" className="w-full" onClick={() => setShowAll(true)}>Show all {list.length} sessions</Button>}
        </>
      )}
      <ResourceList resources={resources} link={{ language_id: languageId }} />
    </div>
  );
}

function Vocabulary({ words, due, today, onAdd, onEdit, onReview }: { words: Word[]; due: number; today: string; onAdd: () => void; onEdit: (w: Row<"vocabulary">) => void; onReview: () => void }) {
  const db = useDb();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [category, setCategory] = useState("");
  const categories = [...new Set(words.map((w) => w.category).filter((c): c is string => Boolean(c)))].sort();
  const needle = q.trim().toLowerCase();
  const list = words.filter((w) =>
    (!needle || w.term.toLowerCase().includes(needle) || (w.translation ?? "").toLowerCase().includes(needle)) &&
    (!status || (status === "due" ? w.status !== "learned" && w.next_review_on <= today : w.status === status)) &&
    (!category || w.category === category));

  if (!words.length) {
    return <EmptyState icon={BookA} title="No vocabulary yet" description="Save words and phrases with their meaning; they're scheduled for spaced-repetition review." action={<Button onClick={onAdd}><Plus /> Add word</Button>} />;
  }
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-40 flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input aria-label="Search vocabulary" placeholder="Search words or meanings…" value={q} onChange={(e) => setQ(e.target.value)} className="h-8 pl-8 text-xs" />
        </div>
        <Select aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)} className="h-8 w-auto text-xs">
          <option value="">All words</option>
          <option value="due">Due for review</option>
          {WORD_STATUS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </Select>
        {categories.length > 0 && (
          <Select aria-label="Filter by category" value={category} onChange={(e) => setCategory(e.target.value)} className="h-8 w-auto text-xs">
            <option value="">All topics</option>
            {categories.map((c) => <option key={c} value={c}>{c}</option>)}
          </Select>
        )}
        <Button size="sm" variant="outline" onClick={onAdd}><Plus /> Add word</Button>
        <Button size="sm" onClick={onReview} disabled={!due}><Repeat /> {due ? `Review ${due}` : "Nothing due"}</Button>
      </div>
      {list.length ? (
        <ul className="divide-y divide-border rounded-xl border border-border bg-card">
          {list.map((w) => {
            const isDue = w.status !== "learned" && w.next_review_on <= today;
            return (
              <li key={w.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                <button onClick={() => onEdit(w)} className="min-w-0 flex-1 text-left">
                  <span className="block truncate text-sm"><span className="font-medium">{w.term}</span>{w.translation && <span className="text-muted-foreground"> — {w.translation}</span>}</span>
                  <span className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
                    <Badge tone={w.status === "learned" ? "success" : w.status === "learning" ? "primary" : "default"}>{WORD_STATUS.find((s) => s.value === w.status)?.label}</Badge>
                    {w.category && <span>{w.category}</span>}
                    {w.difficulty && <span className="capitalize">· {w.difficulty}</span>}
                    {w.status !== "learned" && <span>· {isDue ? "due now" : `review ${formatDate(w.next_review_on)}`}</span>}
                  </span>
                </button>
                <div className="flex shrink-0 gap-1">
                  {w.status !== "learned" ? (
                    <Button size="sm" variant="ghost" aria-label={`Mark ${w.term} as learned`} onClick={() => db.update("vocabulary", w.id, { status: "learned" }, `${w.term} marked as learned`)}><Check /> <span className="hidden sm:inline">Learned</span></Button>
                  ) : (
                    <Button size="sm" variant="ghost" aria-label={`Practise ${w.term} again`} onClick={() => db.update("vocabulary", w.id, { status: "learning", repetitions: 0, interval_days: 0, next_review_on: today }, `${w.term} is back in your reviews`)}><Repeat /> <span className="hidden sm:inline">Practise again</span></Button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      ) : <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">No words match.</p>}
    </div>
  );
}

function Assessments({ rows, ready, onAdd, onEdit }: { rows: Row<"language_assessments">[]; ready: boolean; onAdd: () => void; onEdit: (a: Row<"language_assessments">) => void }) {
  if (!ready) return <EmptyState icon={ClipboardCheck} title="Assessments aren't available yet" description="The database update for skill assessments hasn't been applied." />;
  if (!rows.length) {
    return <EmptyState icon={ClipboardCheck} title="No assessments yet" description="Record a test result or self-assessment for your overall level or a single skill. Until then, skills show “Not assessed”." action={<Button onClick={onAdd}><ClipboardCheck /> Record assessment</Button>} />;
  }
  return (
    <div className="space-y-3">
      <div className="flex justify-end"><Button size="sm" onClick={onAdd}><ClipboardCheck /> Record assessment</Button></div>
      <ul className="divide-y divide-border rounded-xl border border-border bg-card">
        {rows.map((a) => (
          <li key={a.id}>
            <button onClick={() => onEdit(a)} className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left hover:bg-muted/40">
              <span className="min-w-0">
                <span className="block text-sm font-medium">{skillLabel(a.skill)}</span>
                {a.notes && <span className="block truncate text-xs text-muted-foreground">{a.notes}</span>}
              </span>
              <span className="shrink-0 text-right">
                <Badge tone="primary">{formatResult(a)}</Badge>
                <span className="mt-0.5 block text-[11px] text-muted-foreground">{formatDate(a.assessed_on, { month: "short", day: "numeric", year: "numeric" })}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Trends({ sessions, words, today, timeGoal }: { sessions: Row<"language_sessions">[]; words: Word[]; today: string; timeGoal: number }) {
  const series = weeklySeries(sessions, today, 8).map((w) => ({ ...w, week: formatDate(w.from, { month: "short", day: "numeric" }) }));
  const activeWeeks = series.filter((w) => w.sessions > 0).length;
  const since = addDaysISO(today, -55);
  const recent = sessions.filter((s) => s.session_date >= since);
  const bySkill = SKILLS.map((k, i) => ({ label: skillLabel(k), value: recent.filter((s) => s.skill === k).reduce((a, s) => a + s.duration_minutes, 0), color: SERIES[i] })).filter((b) => b.value > 0);
  const growth = vocabularyGrowth(words, today, 8).map((w) => ({ ...w, week: formatDate(w.from, { month: "short", day: "numeric" }) }));
  const metWeeks = timeGoal > 0 ? series.filter((w) => w.minutes >= timeGoal).length : null;

  if (activeWeeks < 2 && words.length === 0) {
    return <EmptyState icon={Sparkles} title="Not enough data for trends yet" description="Trends appear after sessions in at least two different weeks, or once you save vocabulary." />;
  }
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {activeWeeks >= 2 ? (
        <>
          <Card>
            <CardHeader><div><CardTitle>Practice time per week</CardTitle><CardDescription>Last 8 weeks{metWeeks !== null && ` · goal of ${formatMinutes(timeGoal)} met in ${metWeeks} of 8 weeks (current goal)`}</CardDescription></div></CardHeader>
            <CardContent><BarSeriesChart data={series} xKey="week" series={[{ key: "minutes", label: "Practice" }]} format={(v) => formatMinutes(v)} unit="m" /></CardContent>
          </Card>
          <Card>
            <CardHeader><div><CardTitle>Sessions per week</CardTitle><CardDescription>Completed learning sessions, last 8 weeks</CardDescription></div></CardHeader>
            <CardContent><BarSeriesChart data={series} xKey="week" series={[{ key: "sessions", label: "Sessions", color: SERIES[2] }]} /></CardContent>
          </Card>
          <Card>
            <CardHeader><div><CardTitle>Practice by skill</CardTitle><CardDescription>Minutes per main skill, last 8 weeks</CardDescription></div></CardHeader>
            <CardContent><BreakdownBars items={bySkill} format={(v) => formatMinutes(v)} /></CardContent>
          </Card>
        </>
      ) : (
        <Card><CardContent className="p-6 text-sm text-muted-foreground">Practice charts appear after sessions in at least two different weeks.</CardContent></Card>
      )}
      {words.length > 0 && (
        <Card>
          <CardHeader><div><CardTitle>Vocabulary growth</CardTitle><CardDescription>Words saved, cumulative, last 8 weeks</CardDescription></div></CardHeader>
          <CardContent><LineSeriesChart data={growth} xKey="week" series={[{ key: "words", label: "Words" }]} area /></CardContent>
        </Card>
      )}
    </div>
  );
}

function VocabReview({ words, onClose }: { words: Word[]; onClose: () => void }) {
  const db = useDb();
  const [queue] = useState(() => [...words].sort((a, b) => a.next_review_on.localeCompare(b.next_review_on)));
  const [i, setI] = useState(0);
  const [reveal, setReveal] = useState(false);
  const [remembered, setRemembered] = useState(0);
  const w = queue[i];
  async function grade(ok: boolean) {
    const next = scheduleReview(w.repetitions, ok);
    const saved = await db.update("vocabulary", w.id, {
      repetitions: next.repetitions, interval_days: next.interval, next_review_on: addDaysISO(todayISO(), next.interval),
      status: w.status === "new" ? "learning" : w.status, last_reviewed_at: new Date().toISOString(),
    }, undefined);
    if (!saved) return;
    const score = remembered + (ok ? 1 : 0);
    setRemembered(score);
    setReveal(false);
    if (i + 1 >= queue.length) { db.toast(`Review complete — ${score} of ${queue.length} remembered`); onClose(); } else setI(i + 1);
  }
  if (!w) return null;
  return (
    <Dialog open onClose={onClose} title="Vocabulary review" description={`${i + 1} of ${queue.length}`}>
      <div className="space-y-6 py-4 text-center">
        <p className="text-2xl font-semibold">{w.term}</p>
        {reveal ? (
          <div className="space-y-1"><p className="text-lg">{w.translation || "—"}</p>{w.example && <p className="text-sm italic text-muted-foreground">{w.example}</p>}</div>
        ) : <Button variant="outline" onClick={() => setReveal(true)}>Show answer</Button>}
        {reveal && (
          <div className="flex justify-center gap-2">
            <Button variant="outline" onClick={() => grade(false)} loading={db.pending}><X /> Forgot</Button>
            <Button onClick={() => grade(true)} loading={db.pending}><Check /> Remembered</Button>
          </div>
        )}
      </div>
    </Dialog>
  );
}

