import { requireUser } from "@/lib/supabase/server";
import { addDaysISO } from "@/lib/dates";
import { getDateContext } from "@/lib/server/date-context";
import { FitnessView } from "./fitness-view";

export const metadata = { title: "Fitness & Health" };

/** PostgREST/Postgres codes for "relation does not exist" (migration not applied yet). */
const MISSING_TABLE = new Set(["42P01", "PGRST205"]);

export default async function FitnessPage() {
  const { supabase } = await requireUser();
  const { today } = await getDateContext();
  const since = addDaysISO(today, -730);
  const [programs, exercises, days, dayExercises, workouts, metrics, setsJ] = await Promise.all([
    supabase.from("workout_programs").select("*").order("sort_order").order("created_at"),
    supabase.from("exercises").select("*").order("name"),
    supabase.from("workout_templates").select("*").order("sort_order").order("created_at"),
    supabase.from("workout_template_exercises").select("*").order("sort_order").order("created_at"),
    supabase.from("workouts").select("*").gte("started_at", since).order("started_at", { ascending: false }),
    supabase.from("body_metrics").select("*").order("measured_on"),
    // Same window as `workouts`, in the same round trip: sets are filtered through an inner join on their workout.
    supabase.from("workout_sets").select("*, workout:workouts!inner(started_at)").gte("workout.started_at", since).order("set_number").order("created_at"),
  ]);
  const programsAvailable = !programs.error || !MISSING_TABLE.has(programs.error.code ?? "");
  if (programs.error && programsAvailable) throw new Error(programs.error.message);
  for (const r of [exercises, days, dayExercises, workouts, metrics]) if (r.error) throw new Error(r.error.message);

  if (setsJ.error) throw new Error(setsJ.error.message);
  const sets = { data: setsJ.data.map(({ workout: _w, ...s }) => s) };

  return (
    <FitnessView
      programsAvailable={programsAvailable}
      programs={programs.data ?? []}
      exercises={exercises.data!}
      days={days.data!}
      dayExercises={dayExercises.data!}
      workouts={workouts.data!}
      sets={sets.data!}
      metrics={metrics.data!}
    />
  );
}
