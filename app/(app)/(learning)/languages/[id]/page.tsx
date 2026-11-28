import { notFound } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";
import { LanguageDashboard } from "./language-dashboard";

/** PostgREST/Postgres codes for "relation does not exist" (migration not applied yet). */
const MISSING_TABLE = new Set(["42P01", "PGRST205"]);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  if (!UUID.test(id)) return { title: "Languages" };
  const { supabase } = await requireUser();
  const { data } = await supabase.from("languages").select("name").eq("id", id).maybeSingle();
  return { title: data?.name ?? "Languages" };
}

/** One language's independent workspace: every query below is scoped to this language id (and RLS to the user). */
export default async function LanguagePage({ params }: Props) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const { supabase } = await requireUser();
  const [language, all, sessions, vocab, assessments, resources] = await Promise.all([
    supabase.from("languages").select("*").eq("id", id).maybeSingle(),
    supabase.from("languages").select("id,name").is("archived_at", null).order("created_at"),
    supabase.from("language_sessions").select("*").eq("language_id", id).order("session_date", { ascending: false }).order("created_at", { ascending: false }),
    supabase.from("vocabulary").select("*").eq("language_id", id).order("created_at", { ascending: false }),
    supabase.from("language_assessments").select("*").eq("language_id", id).order("assessed_on", { ascending: false }).order("created_at", { ascending: false }),
    supabase.from("resources").select("*").eq("language_id", id).order("created_at"),
  ]);
  for (const r of [language, all, sessions, vocab, resources]) if (r.error) throw new Error(r.error.message);
  const assessmentsReady = !assessments.error || !MISSING_TABLE.has(assessments.error.code ?? "");
  if (assessments.error && assessmentsReady) throw new Error(assessments.error.message);
  if (!language.data) notFound();

  return (
    <LanguageDashboard
      language={language.data}
      languages={all.data!}
      sessions={sessions.data!}
      vocab={vocab.data!}
      assessments={assessments.data ?? []}
      assessmentsReady={assessmentsReady}
      resources={resources.data!}
    />
  );
}
