// Form configs for the Languages module (client-only: some fields use showIf predicates).
import type { Field } from "@/components/forms/entity-form";
import { CEFR_LEVELS, SKILLS, skillLabel } from "@/lib/engine/languages";

export const LEVEL_OPTIONS = [{ value: "A0", label: "Pre-A1 (beginner)" }, ...CEFR_LEVELS.map((c) => ({ value: c, label: c }))];
export const TARGET_OPTIONS = CEFR_LEVELS.map((c) => ({ value: c, label: c }));
export const SKILL_OPTIONS = SKILLS.map((s) => ({ value: s, label: skillLabel(s) }));

export const ACTIVITIES = [
  { value: "grammar_exercises", label: "Grammar exercises" },
  { value: "listening_practice", label: "Listening practice" },
  { value: "speaking_practice", label: "Speaking practice" },
  { value: "reading", label: "Reading" },
  { value: "writing", label: "Writing" },
  { value: "vocabulary_review", label: "Vocabulary review" },
  { value: "general_practice", label: "General language practice" },
] as const;
export const activityLabel = (a: string | null | undefined) => ACTIVITIES.find((x) => x.value === a)?.label ?? null;

export const WORD_STATUS = [
  { value: "new", label: "New" },
  { value: "learning", label: "Learning" },
  { value: "learned", label: "Learned" },
] as const;
export const DIFFICULTY = [
  { value: "easy", label: "Easy" },
  { value: "medium", label: "Medium" },
  { value: "hard", label: "Hard" },
] as const;

export const languageFields: Field[] = [
  { name: "name", label: "Language", required: true, placeholder: "e.g. English" },
  { name: "weekly_goal_minutes", label: "Weekly practice goal (minutes)", type: "number", min: 0, max: 10080, required: true, help: "0 = no time goal" },
  { name: "current_level", label: "Current level", type: "select", required: true, options: LEVEL_OPTIONS, help: "Changes only when you change it here or apply an assessment." },
  { name: "target_level", label: "Target level", type: "select", required: true, options: TARGET_OPTIONS },
  { name: "target_date", advanced: true, label: "Target date", type: "date" },
  { name: "notes", advanced: true, label: "Notes", type: "textarea" },
];

export const goalFields: Field[] = [
  { name: "weekly_goal_minutes", label: "Practice time (minutes / week)", type: "number", min: 0, max: 10080, required: true, help: "0 = no time goal" },
  { name: "weekly_goal_sessions", label: "Sessions / week", type: "number", min: 1, max: 100, step: 1 },
  { name: "weekly_goal_words", label: "New words / week", type: "number", min: 1, max: 1000, step: 1 },
  { name: "focus_skill", label: "Focus skill (optional)", type: "select", options: SKILL_OPTIONS },
  { name: "focus_skill_minutes", label: "Focus skill minutes / week", type: "number", min: 1, max: 10080, step: 1, showIf: (v) => Boolean(v.focus_skill) },
];

export function sessionFields(languages: { id: string; name: string }[]): Field[] {
  return [
    { name: "language_id", label: "Language", type: "select", required: true, options: languages.map((l) => ({ value: l.id, label: l.name })) },
    { name: "session_date", label: "Date", type: "date", required: true },
    { name: "duration_minutes", label: "Duration (minutes)", type: "number", min: 1, max: 1440, step: 1, required: true },
    { name: "skill", label: "Main skill practised", type: "select", required: true, options: SKILL_OPTIONS },
    { name: "activity", label: "Activity", type: "select", options: ACTIVITIES },
    { name: "source", advanced: true, label: "Learning source", placeholder: "App, book, podcast, teacher…" },
    { name: "notes", advanced: true, label: "Notes", type: "textarea" },
  ];
}

export const wordFields: Field[] = [
  { name: "term", label: "Word or phrase", required: true },
  { name: "translation", label: "Meaning / translation" },
  { name: "example", label: "Example sentence", type: "textarea" },
  { name: "category", advanced: true, label: "Category / topic", placeholder: "e.g. Travel" },
  { name: "difficulty", advanced: true, label: "Difficulty", type: "select", options: DIFFICULTY },
  { name: "status", advanced: true, label: "Review status", type: "select", required: true, options: WORD_STATUS },
  { name: "next_review_on", advanced: true, label: "Next review", type: "date", required: true },
];

export const assessmentFields: Field[] = [
  { name: "skill", label: "Skill", type: "select", required: true, options: [{ value: "overall", label: "Overall level" }, ...SKILL_OPTIONS] },
  { name: "assessed_on", label: "Assessment date", type: "date", required: true },
  { name: "level", label: "Assessed level", type: "select", options: TARGET_OPTIONS },
  { name: "score", label: "Score", type: "number", min: 0 },
  { name: "max_score", label: "Out of", type: "number", min: 0.01, showIf: (v) => v.score !== "" && v.score !== null && v.score !== undefined },
  { name: "apply_level", label: "Set this as my current level", type: "checkbox", full: true, showIf: (v) => v.skill === "overall" && Boolean(v.level) },
  { name: "notes", advanced: true, label: "Notes", type: "textarea" },
];

/** Assessments need a level or a score; a score can't exceed its maximum. */
export function validateAssessment(v: Record<string, unknown>): Record<string, string> | null {
  const errs: Record<string, string> = {};
  if (!v.level && (v.score === null || v.score === undefined)) errs.level = "Enter a level or a score";
  if (typeof v.score === "number" && typeof v.max_score === "number" && v.score > v.max_score) errs.score = "Score can't be higher than the maximum";
  return Object.keys(errs).length ? errs : null;
}
