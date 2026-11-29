import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createServerClient } from "@supabase/ssr";
import type { Database } from "./database.types";
import { missingSupabaseEnv, SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from "./config";

export async function getSupabaseServer() {
  const cookieStore = await cookies();
  return createServerClient<Database>(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (toSet) => {
          try {
            toSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
          } catch {
            // Called from a Server Component: the proxy refreshes the session instead.
          }
        },
      },
    },
  );
}

export interface AuthUser { id: string; email: string | null }

/**
 * Returns an authenticated client + user, redirecting to /login when signed out. Cached per request.
 * getClaims() verifies the session JWT's signature locally against the project's published signing keys
 * (asymmetric ES256; the key set is cached per server process), so this costs no round trip to Supabase Auth.
 * With a legacy symmetric key it falls back to asking Auth. Row Level Security still checks the same JWT on every query.
 */
export const requireUser = cache(async (): Promise<{ supabase: Awaited<ReturnType<typeof getSupabaseServer>>; user: AuthUser }> => {
  // Misconfigured deployment: /login renders a "Configuration required" screen instead of crashing.
  if (missingSupabaseEnv().length) redirect("/login");
  const supabase = await getSupabaseServer();
  const { data, error } = await supabase.auth.getClaims();
  const sub = data?.claims?.sub;
  if (error || !sub) redirect("/login");
  return { supabase, user: { id: sub, email: typeof data.claims.email === "string" ? data.claims.email : null } };
});
