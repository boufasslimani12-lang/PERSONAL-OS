import "server-only";
import { requireUser } from "@/lib/supabase/server";
import { addDaysISO } from "@/lib/dates";
import { getDateContext } from "@/lib/server/date-context";
import { getLifeAreas } from "@/lib/server/life-areas";

export async function loadHabits(module: "habits" | "religion") {
  const { supabase } = await requireUser();
  const { today, weekStartsOn } = await getDateContext();
  const from = addDaysISO(today, -400);
  // One round trip: logs are filtered by their habit's module with an inner join (RLS applies to both tables).
  const [habits, areas, logsJ] = await Promise.all([
    supabase.from("habits").select("*").eq("module", module).order("sort_order").order("created_at"),
    getLifeAreas(),
    supabase.from("habit_logs").select("*, habit:habits!inner(module)").eq("habit.module", module).gte("log_date", from).order("log_date"),
  ]);
  for (const r of [habits, logsJ]) if (r.error) throw new Error(r.error.message);
  const logs = logsJ.data!.map(({ habit: _h, ...l }) => l);
  return { habits: habits.data!, logs, areas, weekStartsOn };
}
