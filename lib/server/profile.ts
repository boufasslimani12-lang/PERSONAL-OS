import "server-only";
import { cache } from "react";
import { requireUser } from "@/lib/supabase/server";

/** The signed-in user's profile row, read once per request and shared by the layout, date context and pages. */
export const getProfile = cache(async () => {
  const { supabase, user } = await requireUser();
  const { data, error } = await supabase.from("profiles").select("*").eq("user_id", user.id).maybeSingle();
  if (error) throw new Error(error.message);
  return data;
});
