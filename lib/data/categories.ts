import { getAuthenticatedUser } from "@/lib/supabase/auth";
import type { CategoryRow } from "@/lib/types";

/** Fetch all categories for the current user, ordered by name. */
export async function getCategories(): Promise<CategoryRow[]> {
  const { supabase, user } = await getAuthenticatedUser();
  if (!user) return [];

  const { data, error } = await supabase
    .from("categories")
    .select("*")
    .eq("user_id", user.id)
    .order("name", { ascending: true });

  if (error) throw new Error(error.message);
  return (data ?? []) as CategoryRow[];
}
