"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { ApiResult, CategoryRow } from "@/lib/types";

async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");
  return { supabase, userId: user.id };
}

export interface CategoryInput {
  name: string;
  icon: string;
  color: string;
}

export async function createCategory(
  input: CategoryInput,
): Promise<ApiResult<CategoryRow>> {
  try {
    const { supabase, userId } = await requireUser();
    if (!input.name.trim()) return { error: "Name is required." };

    const { data, error } = await supabase
      .from("categories")
      .insert({
        user_id: userId,
        name: input.name.trim(),
        icon: input.icon,
        color: input.color,
        is_default: false,
      })
      .select("*")
      .single();

    if (error) {
      return {
        error: error.code === "23505" ? "A category with this name already exists." : error.message,
      };
    }
    revalidatePath("/categories");
    return { data: data as CategoryRow };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Failed to create category" };
  }
}

export async function updateCategory(
  id: string,
  input: CategoryInput,
): Promise<ApiResult<CategoryRow>> {
  try {
    const { supabase, userId } = await requireUser();
    const { data, error } = await supabase
      .from("categories")
      .update({ name: input.name.trim(), icon: input.icon, color: input.color })
      .eq("id", id)
      .eq("user_id", userId)
      .select("*")
      .single();

    if (error) {
      return {
        error: error.code === "23505" ? "A category with this name already exists." : error.message,
      };
    }
    revalidatePath("/categories");
    return { data: data as CategoryRow };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Failed to update category" };
  }
}

export async function deleteCategory(id: string): Promise<ApiResult<null>> {
  try {
    const { supabase, userId } = await requireUser();
    const { error } = await supabase
      .from("categories")
      .delete()
      .eq("id", id)
      .eq("user_id", userId);
    if (error) return { error: error.message };
    revalidatePath("/categories");
    return { data: null };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Failed to delete category" };
  }
}
