import "server-only";
import { cache } from "react";
import { requireUser } from "@/lib/supabase/server";
import { inactiveAreaPages } from "@/lib/life-areas";

/** All of the user's life areas, read once per request and shared by layouts and pages. */
export const getLifeAreas = cache(async () => {
  const { supabase } = await requireUser();
  const { data, error } = await supabase.from("life_areas").select("*").order("sort_order");
  if (error) throw new Error(error.message);
  return data;
});

/** Navigation fields derived from the life areas (same request-cached read). */
export const getNavAreas = cache(async () => {
  const areas = await getLifeAreas();
  const inactivePages = inactiveAreaPages(areas);
  return { areas, inactivePages, hiddenHrefs: inactivePages.map((p) => p.href) };
});
