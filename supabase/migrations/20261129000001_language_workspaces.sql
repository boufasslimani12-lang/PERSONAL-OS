-- BFS Organisation — independent language workspaces (additive, non-destructive)
-- Adds per-language weekly objectives, session details, vocabulary review status and manual skill assessments.
-- No existing column is changed or dropped; the only write to existing rows fills the new vocabulary.status column.

-- Weekly objectives per language (weekly_goal_minutes already exists). All optional.
alter table public.languages
  add column weekly_goal_sessions int check (weekly_goal_sessions between 1 and 100),
  add column weekly_goal_words int check (weekly_goal_words between 1 and 1000),
  add column focus_skill text check (focus_skill in ('vocabulary','grammar','listening','speaking','reading','writing')),
  add column focus_skill_minutes int check (focus_skill_minutes between 1 and 10080);

-- Optional session details. `skill` stays the required main skill practised.
alter table public.language_sessions
  add column activity text check (activity in ('grammar_exercises','listening_practice','speaking_practice','reading','writing','vocabulary_review','general_practice')),
  add column source text check (char_length(source) <= 200);

-- Vocabulary details and review status.
alter table public.vocabulary
  add column category text check (char_length(category) <= 60),
  add column difficulty text check (difficulty in ('easy','medium','hard')),
  add column status text not null default 'new' check (status in ('new','learning','learned')),
  add column last_reviewed_at timestamptz;

-- Words that were already reviewed at least once are "learning", not "new".
update public.vocabulary set status = 'learning' where repetitions > 0;

-- Manual assessments: one row per assessment of a skill (or the overall level) of one language.
-- Proficiency is never derived from practice time; it only comes from these rows or the user's own level choice.
create table public.language_assessments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  language_id uuid not null references public.languages(id) on delete cascade,
  skill text not null check (skill in ('overall','vocabulary','grammar','listening','speaking','reading','writing')),
  assessed_on date not null default current_date,
  level text check (level in ('A1','A2','B1','B2','C1','C2')),
  score numeric check (score >= 0),
  max_score numeric check (max_score > 0),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint language_assessments_has_result check (level is not null or score is not null),
  constraint language_assessments_score_range check (score is null or max_score is null or score <= max_score)
);

-- Owner-only RLS (select/insert/update/delete where auth.uid() = user_id), updated_at trigger, user_id index.
select public.pos_secure_table('language_assessments');

create index language_assessments_lang_idx on public.language_assessments (language_id, skill, assessed_on);
create index vocabulary_lang_status_idx on public.vocabulary (language_id, status);
