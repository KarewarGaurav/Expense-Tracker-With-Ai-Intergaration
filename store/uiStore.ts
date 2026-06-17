import { create } from "zustand";
import type { AlertColor } from "@mui/material/Alert";

interface Toast {
  open: boolean;
  message: string;
  severity: AlertColor;
}

interface UiState {
  toast: Toast;
  sidebarOpen: boolean;
  /** Desktop mini (icon-only) sidebar mode. */
  sidebarCollapsed: boolean;
  notify: (message: string, severity?: AlertColor) => void;
  closeToast: () => void;
  toggleSidebar: () => void;
  setSidebar: (open: boolean) => void;
  toggleSidebarCollapsed: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
}

export const useUiStore = create<UiState>((set) => ({
  toast: { open: false, message: "", severity: "info" },
  sidebarOpen: false,
  sidebarCollapsed: false,
  notify: (message, severity = "success") =>
    set({ toast: { open: true, message, severity } }),
  closeToast: () =>
    set((s) => ({ toast: { ...s.toast, open: false } })),
  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
  setSidebar: (open) => set({ sidebarOpen: open }),
  toggleSidebarCollapsed: () =>
    set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
  setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),
}));
