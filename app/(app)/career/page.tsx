import { requireUser } from "@/lib/supabase/server";
import { CareerView } from "./career-view";
import { getLifeAreas } from "@/lib/server/life-areas";

export const metadata = { title: "Career & Business" };

const KINDS = ["career_objective", "business_idea", "business_project"];

export default async function CareerPage() {
  const { supabase } = await requireUser();
  // One round trip: related rows are filtered by their project's kind with an inner join (RLS applies to both tables).
  const [projects, tasksJ, milestonesJ, resourcesJ, goals, areas] = await Promise.all([
    supabase.from("projects").select("*").in("kind", KINDS).order("created_at"),
    supabase.from("tasks").select("*, project:projects!inner(kind)").in("project.kind", KINDS).is("parent_task_id", null).order("due_date", { nullsFirst: false }),
    supabase.from("milestones").select("*, project:projects!inner(kind)").in("project.kind", KINDS).order("sort_order").order("created_at"),
    supabase.from("resources").select("*, project:projects!inner(kind)").in("project.kind", KINDS),
    supabase.from("goals").select("id,title").is("archived_at", null).not("status", "in", "(completed,cancelled)"),
    getLifeAreas().then((data) => ({ data, error: null })),
  ]);
  for (const r of [projects, tasksJ, milestonesJ, resourcesJ, goals, areas]) if (r.error) throw new Error(r.error.message);
  const tasks = { data: tasksJ.data!.map(({ project: _p, ...t }) => t) };
  const milestones = { data: milestonesJ.data!.map(({ project: _p, ...m }) => m) };
  const resources = { data: resourcesJ.data!.map(({ project: _p, ...r }) => r) };
  const careerArea = areas.data!.find((a) => a.key === "career")?.id ?? null;
  return <CareerView projects={projects.data!} tasks={tasks.data!} milestones={milestones.data!} resources={resources.data!} goals={goals.data!} careerArea={careerArea} />;
}
