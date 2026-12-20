import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import { authenticateRequest } from "@/integrations/supabase/auth-factory.server";
import type { Database } from "@/integrations/supabase/types";

export type UserDb = { supabase: SupabaseClient<Database>; userId: string; email: string | null };

/** A database client that acts as the signed-in shopper, or null when nobody is signed in. */
export async function userDb(request: Request): Promise<UserDb | null> {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) throw new Error("The store's data is not configured");

  let auth: Awaited<ReturnType<typeof authenticateRequest>>;
  try {
    auth = await authenticateRequest(request);
  } catch {
    return null;
  }
  if (!auth) return null;

  const supabase = createClient<Database>(url, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: {
      headers: { Authorization: `Bearer ${auth.accessToken}` },
      // Publishable keys are opaque: they travel as apikey, never as a bearer token.
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
    },
  });
  const email = auth.claims["email"];
  return { supabase, userId: auth.userId, email: typeof email === "string" ? email : null };
}
