// Language workspaces — pure calculations for one language at a time.
// Every function receives rows that already belong to ONE language; callers filter by language_id.
// Proficiency only ever comes from recorded assessments or the user's own level choice — never from practice time.
import { addDaysISO, daysBetween, formatMinutes as fmtMin, startOfWeekISO, type ISODate } from "../dates.ts";

export const CEFR_LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;
export type Cefr = (typeof CEFR_LEVELS)[number];
export const SKILLS = ["speaking", "listening", "reading", "writing", "grammar", "vocabulary"] as const;
export type Skill = (typeof SKILLS)[number];
/** A skill counts as neglected when it has not been practised for this many days. */
export const STALE_DAYS = 14;

export interface SessionLike { session_date: ISODate; duration_minutes: number; skill: string }
export interface WordLike { status: string; next_review_on: ISODate; repetitions: number; added_on: ISODate; reviewed_on: ISODate | null }
export interface AssessmentLike { skill: string; assessed_on: ISODate; level: string | null; score: number | null; max_score: number | null; created_at?: string }
export interface GoalsLike {
  weekly_goal_minutes: number; weekly_goal_sessions: number | null; weekly_goal_words: number | null;
  focus_skill: string | null; focus_skill_minutes: number | null;
}

export const skillLabel = (s: string) => (s === "overall" ? "Overall" : s[0].toUpperCase() + s.slice(1));

/** Index of a CEFR level: A1 = 1 … C2 = 6; "A0" (pre-A1) or unknown = 0. */
export function cefrIndex(level: string | null | undefined): number {
  return level ? CEFR_LEVELS.indexOf(level as Cefr) + 1 : 0;
}

/**
 * CEFR milestones between the recorded current level and the target.
 * reached = levels at or below the current level; next = the level after the current one (if not past the target).
 * pct is the share of the target's levels reached (null when the target is not set).
 */
export function levelLadder(current: string, target: string) {
  const cur = cefrIndex(current);
  const tgt = cefrIndex(target);
  const reached = CEFR_LEVELS.slice(0, cur) as Cefr[];
  const next = cur < 6 ? CEFR_LEVELS[cur] : null;
  return {
    reached,
    next: tgt > cur ? next : null,
    toGo: Math.max(0, tgt - cur),
    stepsDone: Math.min(cur, tgt),
    stepsTotal: tgt,
    pct: tgt ? Math.min(100, (Math.min(cur, tgt) / tgt) * 100) : null,
    targetReached: tgt > 0 && cur >= tgt,
  };
}

export function inRange(d: ISODate, from: ISODate, to: ISODate) {
  return d >= from && d <= to;
}

/** Practice totals for the week (Mon–Sun) containing `today`. */
export function weekTotals(sessions: SessionLike[], words: WordLike[], today: ISODate, offsetWeeks = 0) {
  const from = addDaysISO(startOfWeekISO(today), offsetWeeks * 7);
  const to = addDaysISO(from, 6);
  const wk = sessions.filter((s) => inRange(s.session_date, from, to));
  const bySkill = Object.fromEntries(SKILLS.map((k) => [k, 0])) as Record<Skill, number>;
  for (const s of wk) if (s.skill in bySkill) bySkill[s.skill as Skill] += s.duration_minutes;
  return {
    from, to,
    minutes: wk.reduce((a, s) => a + s.duration_minutes, 0),
    sessions: wk.length,
    wordsAdded: words.filter((w) => inRange(w.added_on, from, to)).length,
    wordsReviewed: words.filter((w) => w.reviewed_on && inRange(w.reviewed_on, from, to)).length,
    bySkill,
  };
}

export interface GoalProgress { key: "minutes" | "sessions" | "words" | "focus"; label: string; done: number; target: number; unit: "min" | "count"; met: boolean; pct: number }

/** The weekly objectives the user has set, with this week's progress. Objectives that are not set are omitted. */
export function weeklyGoals(goals: GoalsLike, week: ReturnType<typeof weekTotals>): GoalProgress[] {
  const out: GoalProgress[] = [];
  const add = (key: GoalProgress["key"], label: string, done: number, target: number | null, unit: GoalProgress["unit"]) => {
    if (!target || target <= 0) return;
    out.push({ key, label, done, target, unit, met: done >= target, pct: Math.min(100, (done / target) * 100) });
  };
  add("minutes", "Practice time", week.minutes, goals.weekly_goal_minutes, "min");
  add("sessions", "Sessions", week.sessions, goals.weekly_goal_sessions, "count");
  add("words", "New words", week.wordsAdded, goals.weekly_goal_words, "count");
  if (goals.focus_skill && goals.focus_skill in week.bySkill) {
    add("focus", `${skillLabel(goals.focus_skill)} practice`, week.bySkill[goals.focus_skill as Skill], goals.focus_skill_minutes, "min");
  }
  return out;
}

/** Words waiting for review today: not marked learned and scheduled on or before today. */
export function dueWords<T extends WordLike>(words: T[], today: ISODate): T[] {
  return words.filter((w) => w.status !== "learned" && w.next_review_on <= today);
}

/** Assessments of one skill, newest first (same-day ties by creation time). */
export function assessmentsFor<T extends AssessmentLike>(rows: T[], skill: string): T[] {
  return rows
    .filter((a) => a.skill === skill)
    .sort((a, b) => (a.assessed_on === b.assessed_on ? (b.created_at ?? "").localeCompare(a.created_at ?? "") : b.assessed_on.localeCompare(a.assessed_on)));
}

export function formatResult(a: Pick<AssessmentLike, "level" | "score" | "max_score">): string {
  const score = a.score === null ? null : a.max_score ? `${trim(a.score)}/${trim(a.max_score)}` : trim(a.score);
  return [a.level, score].filter(Boolean).join(" · ") || "—";
}
const trim = (n: number) => String(Math.round(n * 10) / 10);

export interface SkillStatus {
  skill: Skill;
  latest: AssessmentLike | null;
  history: AssessmentLike[];
  level: Cefr | null;
  recentMinutes: number;
  lastPracticed: ISODate | null;
  needsAttention: boolean;
  reason: string | null;
}

/**
 * One skill's status. Needs attention when (a) it has not been practised in the last STALE_DAYS days, or
 * (b) its latest assessed CEFR level is below the language's current level. A never-assessed skill is "Not assessed",
 * which on its own is not a weakness.
 */
export function skillStatus(skill: Skill, sessions: SessionLike[], assessments: AssessmentLike[], currentLevel: string, today: ISODate): SkillStatus {
  const own = sessions.filter((s) => s.skill === skill);
  const lastPracticed = own.reduce<ISODate | null>((m, s) => (!m || s.session_date > m ? s.session_date : m), null);
  const since = addDaysISO(today, -(STALE_DAYS - 1));
  const recentMinutes = own.filter((s) => inRange(s.session_date, since, today)).reduce((a, s) => a + s.duration_minutes, 0);
  const history = assessmentsFor(assessments, skill);
  const latest = history[0] ?? null;
  const latestLevel = history.find((a) => a.level)?.level ?? null;
  let reason: string | null = null;
  if (!lastPracticed) reason = "Not practised yet";
  else if (daysBetween(lastPracticed, today) >= STALE_DAYS) reason = `Not practised for ${daysBetween(lastPracticed, today)} days`;
  else if (latestLevel && cefrIndex(currentLevel) > 0 && cefrIndex(latestLevel) < cefrIndex(currentLevel)) reason = `Assessed at ${latestLevel}, below your ${currentLevel} level`;
  return { skill, latest, history, level: (latestLevel as Cefr) ?? null, recentMinutes, lastPracticed, needsAttention: reason !== null, reason };
}

export interface Insight { tone: "good" | "info" | "warn"; text: string }

/** Rule-based observations from recorded data only (max 4). */
export function insights(input: { sessions: SessionLike[]; words: WordLike[]; goals: GoalsLike; today: ISODate; skills: SkillStatus[] }): Insight[] {
  const { sessions, words, goals, today, skills } = input;
  if (!sessions.length && !words.length) return [];
  const out: Insight[] = [];
  const wk = weekTotals(sessions, words, today);
  const prev = weekTotals(sessions, words, today, -1);

  if (wk.sessions > 0) out.push({ tone: "good", text: `You completed ${wk.sessions} learning session${wk.sessions === 1 ? "" : "s"} this week (${fmtMin(wk.minutes)}).` });
  else if (sessions.length) out.push({ tone: "info", text: "No learning sessions recorded yet this week." });

  const rises = SKILLS.map((k) => ({ k, d: wk.bySkill[k] - prev.bySkill[k] })).filter((x) => x.d > 0).sort((a, b) => b.d - a.d);
  if (rises[0] && prev.minutes > 0) {
    const k = rises[0].k;
    out.push({ tone: "good", text: `${skillLabel(k)} practice increased to ${fmtMin(wk.bySkill[k])}, from ${prev.bySkill[k] ? fmtMin(prev.bySkill[k]) : "none"} last week.` });
  }

  const g = weeklyGoals(goals, wk).find((x) => x.key === "minutes");
  if (g?.met) out.push({ tone: "good", text: `Weekly practice goal reached: ${fmtMin(g.done)} of ${fmtMin(g.target)}.` });
  else if (g && g.pct >= 75) out.push({ tone: "info", text: `Weekly practice goal is almost complete: ${fmtMin(g.done)} of ${fmtMin(g.target)}.` });

  const due = dueWords(words, today).length;
  if (due) out.push({ tone: "warn", text: `${due} vocabulary item${due === 1 ? " is" : "s are"} due for review.` });

  if (sessions.length) {
    const stale = skills.filter((s) => s.lastPracticed && daysBetween(s.lastPracticed, today) >= STALE_DAYS);
    if (stale[0]) out.push({ tone: "warn", text: `${skillLabel(stale[0].skill)} has not been practised for ${daysBetween(stale[0].lastPracticed!, today)} days.` });
  }
  return out.slice(0, 4);
}

export interface NextStep { kind: "review" | "practice" | "session" | "assess" | "done"; skill?: Skill; title: string; detail: string }

/**
 * One practical next action, in priority order:
 * 1. review due vocabulary; 2. log a first session; 3. practise the most neglected skill (never or longest ago);
 * 4. finish an unmet weekly objective; 5. assess a skill that was never assessed; otherwise nothing is pending.
 */
export function nextStep(input: { sessions: SessionLike[]; words: WordLike[]; goals: GoalsLike; today: ISODate; skills: SkillStatus[] }): NextStep {
  const { sessions, words, goals, today, skills } = input;
  const due = dueWords(words, today).length;
  if (due) return { kind: "review", title: `Review ${due} word${due === 1 ? "" : "s"}`, detail: "Due today in your spaced-repetition schedule." };
  if (!sessions.length) return { kind: "session", title: "Log your first session", detail: "Record what you practised and for how long." };
  const neglected = skills
    .filter((s) => !s.lastPracticed || daysBetween(s.lastPracticed, today) >= STALE_DAYS)
    .sort((a, b) => (a.lastPracticed ?? "").localeCompare(b.lastPracticed ?? ""))[0];
  if (neglected) {
    return { kind: "practice", skill: neglected.skill, title: `Practise ${skillLabel(neglected.skill)}`, detail: neglected.lastPracticed ? `Last practised ${daysBetween(neglected.lastPracticed, today)} days ago.` : "You haven't practised this skill yet." };
  }
  const unmet = weeklyGoals(goals, weekTotals(sessions, words, today)).find((g) => !g.met);
  if (unmet) {
    const left = unmet.target - unmet.done;
    return { kind: "session", skill: unmet.key === "focus" ? (goals.focus_skill as Skill) : undefined, title: "Complete this week's goal", detail: `${unmet.label}: ${unmet.unit === "min" ? fmtMin(left) : left} left.` };
  }
  const unassessed = skills.find((s) => !s.latest);
  if (unassessed) return { kind: "assess", skill: unassessed.skill, title: `Assess ${skillLabel(unassessed.skill)}`, detail: "Record a test result or self-assessment to track this skill's level." };
  return { kind: "done", title: "You're on track", detail: "Weekly goals met and no reviews due." };
}

/** Practice minutes and sessions per week for the last `weeks` weeks (oldest first). */
export function weeklySeries(sessions: SessionLike[], today: ISODate, weeks = 8) {
  const start = startOfWeekISO(today);
  return Array.from({ length: weeks }, (_, i) => {
    const from = addDaysISO(start, -(weeks - 1 - i) * 7);
    const to = addDaysISO(from, 6);
    const wk = sessions.filter((s) => inRange(s.session_date, from, to));
    return { from, minutes: wk.reduce((a, s) => a + s.duration_minutes, 0), sessions: wk.length };
  });
}

/** Cumulative vocabulary size at the end of each of the last `weeks` weeks (oldest first). */
export function vocabularyGrowth(words: Pick<WordLike, "added_on">[], today: ISODate, weeks = 8) {
  const start = startOfWeekISO(today);
  return Array.from({ length: weeks }, (_, i) => {
    const from = addDaysISO(start, -(weeks - 1 - i) * 7);
    const end = addDaysISO(from, 6);
    return { from, words: words.filter((w) => w.added_on <= end).length };
  });
}
