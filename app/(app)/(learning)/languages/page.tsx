import { requireUser } from "@/lib/supabase/server";
import { getDateContext } from "@/lib/server/date-context";
import { addDaysISO, startOfWeekISO } from "@/lib/dates";
import { LanguagesView } from "./languages-view";

export const metadata = { title: "Languages" };

/** Overview: one card per language. Each language's full workspace lives at /languages/[id]. */
export default async function LanguagesPage() {
  const { supabase } = await requireUser();
  const { today } = await getDateContext();
  // Only this week's sessions are needed for the cards (with one day of margin for time-zone edges).
  const since = addDaysISO(startOfWeekISO(today), -1);
  const [languages, sessions, vocab] = await Promise.all([
    supabase.from("languages").select("*").is("archived_at", null).order("created_at"),
    supabase.from("language_sessions").select("language_id,session_date,duration_minutes,skill").gte("session_date", since),
    supabase.from("vocabulary").select("*"),
  ]);
  for (const r of [languages, sessions, vocab]) if (r.error) throw new Error(r.error.message);
  return <LanguagesView languages={languages.data!} sessions={sessions.data!} vocab={vocab.data!} />;
}
