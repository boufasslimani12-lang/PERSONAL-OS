# Analytics & progress rules

All formulas live in `lib/engine/*` and are covered by `tests/engine.test.ts`. Principles:
**no fake numbers**, **missing data is "No data", never 0%**, **in-progress periods never count against you**.
All day boundaries (today, weeks, months, "completed on") are computed in the profile time zone.

| Metric | Rule |
|---|---|
| Goal progress | Completed → 100. Cancelled → excluded. Manual → `manual_progress`. Auto → equal-weighted mean of child goals (recursive), milestones (0/100) and linked top-level non-cancelled tasks (0/100). Auto goal with no units → 0% with basis "empty" (shown explicitly). |
| Deadline state | done / overdue (target < today) / due soon (≤ 7 days) / on track / none. |
| Task completion rate | completions with occurrence date in window ÷ (those + open top-level tasks due in window before today). Each completion writes `task_completions`; recurring tasks count each occurrence. |
| Habit completed | `habit_logs.value >= habit_logs.target_value` (snapshot at log time). |
| Habit scheduling | daily = every day from `start_date`; custom = listed weekdays; weekly = `times_per_week` completions per week (excess capped). |
| Habit consistency | completed scheduled occurrences ÷ scheduled occurrences. Today (daily/custom) or the current week (weekly) is counted only once completed. Multi-habit = Σdone ÷ Σexpected. |
| Streak | consecutive completed scheduled periods ending today (or yesterday if today isn't done yet). |
| Life-area score | mean of available components: avg progress of the area's top-level goals; area task completion rate (30 d); area habit consistency (30 d). None → null. |
| Inactive life areas | Excluded from area scores and from the overall average (and its "n of N areas" total). Their records are kept and still count in global task/habit statistics. |
| Overall life progress | mean of non-null area scores, always displayed with coverage ("n of 10 areas"). |
| Finance | net = income − expenses; savings rate = net ÷ income (null if income = 0); budget utilisation = spent in budgeted categories ÷ their budgets. Only profile-currency transactions are summed (no invented FX). |
| Fitness | volume = Σ reps × weight of completed sets; e1RM (Epley) = w × (1 + reps/30); BMI = kg ÷ m². |
| Exercise progression | Per finished workout containing completed sets of the exercise: top set = heaviest completed set (reps at that weight, best of ties). Latest / previous = top set of the last two sessions; best = max top set; sessions = number of such workouts. Unfinished workouts and planned (unticked) sets never count. |
| Previous performance | The completed sets of the most recent finished workout with that exercise, in set order. New sessions prefill each set's weight from it (else the day's target weight) and reps from the target's first number. |
| Next training session | In the active program, the day after the one most recently finished (cycling); the first day if none finished. |
| Dashboard — tasks today | done = completions whose due/occurrence date is today (+ undated tasks completed today); total = done + open top-level tasks due today. Overdue tasks are counted separately. |
| Dashboard — daily focus | Up to 3: open tasks due today or overdue (priority, then date), then open critical/high tasks without a date, then tasks completed today. |
| Dashboard — habits today | Scheduled today (daily, matching weekday, or weekly habits still short of their weekly target); streak shown only when > 0. |
| Education | subject grade = Σ(score/max × scale × weight) ÷ Σweight over graded assessments; semester average = coefficient-weighted mean in %. |
| Skills | progress = current level ÷ target level. |
| Languages (scope) | Every figure is computed from ONE language's rows (`language_id`); nothing is summed across languages inside a language dashboard. Engine: `lib/engine/languages.ts`. |
| Languages — level & milestones | Level = the recorded `current_level` only (set by the user or by applying an "overall" assessment); practice time and word counts never change it. Milestones = CEFR levels A1…target; reached = levels ≤ current; next = the level after current (if ≤ target); progress = reached ÷ target levels. Pre-A1 (A0) reaches none. |
| Languages — week | Monday–Sunday in the profile time zone. Practice time = Σ session minutes; sessions = count; new words = vocabulary created that week; reviewed = words reviewed that week. Weekly goals: time, sessions, new words and an optional focus-skill time; unset goals are hidden, met when done ≥ target. |
| Languages — reviews | Due = words not marked learned with `next_review_on` ≤ today. Grading uses the Leitner steps 1, 3, 7, 14, 30, 60, 120 days (forgot → 1 day, repetitions reset). "Learned" removes a word from reviews; "Practise again" puts it back as due today. |
| Languages — skills | Level per skill = the latest assessment with a CEFR level; otherwise "Not assessed". Recent practice = minutes in the last 14 days. Needs attention when not practised for ≥ 14 days (or never), or when the latest assessed level is below the language's current level. |
| Languages — insights & next step | Rule-based, from recorded data only (max 4 insights): sessions this week; the skill whose minutes rose most vs last week (only when last week has data); time goal reached / ≥ 75 %; words due; a skill not practised for ≥ 14 days. Next step priority: review due words → log a first session → practise the most neglected skill → finish an unmet weekly goal → assess a never-assessed skill → on track. |
| Languages — trends | Last 8 weeks. Practice charts need sessions in ≥ 2 different weeks; vocabulary growth = cumulative words saved by week end. "Goal met in N of 8 weeks" uses the current goal (past goals are not stored). |
