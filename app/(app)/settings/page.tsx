import { requireUser } from "@/lib/supabase/server";
import { SettingsView } from "./settings-view";
import { getLifeAreas } from "@/lib/server/life-areas";
import { getProfile } from "@/lib/server/profile";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const { user } = await requireUser();
  // Both come from the request cache (already read by the app layout).
  const [profile, areas] = await Promise.all([getProfile(), getLifeAreas()]);
  return <SettingsView email={user.email ?? ""} profile={profile} areas={areas} />;
}
