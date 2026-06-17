import { cache } from "react";
import { createClient } from "./server";

/** Deduplicated per-request auth — avoids multiple getUser() round trips per page. */
export const getAuthenticatedUser = cache(async () => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return { supabase, user };
});
