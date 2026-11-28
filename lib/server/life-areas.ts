import "server-only";
import { cache } from "react";
import { requireUser } from "@/lib/supabase/server";
import { inactiveAreaPages } from "@/lib/life-areas";

/** The user's life areas (navigation fields), read once per request and shared by layouts. */
export const getNavAreas = cache(async () => {
  const { supabase } = await requireUser();
  const { data } = await supabase.from("life_areas").select("id,key,name,is_active").order("sort_order");
  const areas = data ?? [];
  const inactivePages = inactiveAreaPages(areas);
  return { areas, inactivePages, hiddenHrefs: inactivePages.map((p) => p.href) };
});
