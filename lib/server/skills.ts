import "server-only";
import { requireUser } from "@/lib/supabase/server";

export async function loadSkills(kind: "hard" | "soft") {
  const { supabase } = await requireUser();
  // One round trip: related rows are filtered by their skill's kind with an inner join (RLS applies to both tables).
  const SKILL = "skill:skills!inner(kind)";
  const [skills, sessions, assessments, milestones, resources] = await Promise.all([
    supabase.from("skills").select("*").eq("kind", kind).order("created_at"),
    supabase.from("skill_sessions").select(`*, ${SKILL}`).eq("skill.kind", kind).order("session_date", { ascending: false }),
    supabase.from("skill_assessments").select(`*, ${SKILL}`).eq("skill.kind", kind).order("assessed_on"),
    supabase.from("milestones").select(`*, ${SKILL}`).eq("skill.kind", kind).order("sort_order").order("created_at"),
    supabase.from("resources").select(`*, ${SKILL}`).eq("skill.kind", kind).order("created_at"),
  ]);
  for (const r of [skills, sessions, assessments, milestones, resources]) if (r.error) throw new Error(r.error.message);
  const strip = <T extends { skill: unknown }>(rows: T[]) => rows.map(({ skill: _s, ...r }) => r);
  return { skills: skills.data!, sessions: strip(sessions.data!), assessments: strip(assessments.data!), milestones: strip(milestones.data!), resources: strip(resources.data!) };
}
