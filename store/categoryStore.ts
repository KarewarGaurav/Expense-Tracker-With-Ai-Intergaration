import { create } from "zustand";
import type { CategoryRow } from "@/lib/types";

interface CategoryState {
  categories: CategoryRow[];
  loaded: boolean;
  setCategories: (categories: CategoryRow[]) => void;
  upsert: (category: CategoryRow) => void;
  remove: (id: string) => void;
}

/** Client cache of the user's categories, shared across pages. */
export const useCategoryStore = create<CategoryState>((set) => ({
  categories: [],
  loaded: false,
  setCategories: (categories) => set({ categories, loaded: true }),
  upsert: (category) =>
    set((s) => {
      const idx = s.categories.findIndex((c) => c.id === category.id);
      if (idx === -1) return { categories: [...s.categories, category] };
      const next = [...s.categories];
      next[idx] = category;
      return { categories: next };
    }),
  remove: (id) =>
    set((s) => ({ categories: s.categories.filter((c) => c.id !== id) })),
}));
