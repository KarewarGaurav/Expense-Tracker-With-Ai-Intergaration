"use client";

import Snackbar from "@mui/material/Snackbar";
import Alert from "@mui/material/Alert";
import { useUiStore } from "@/store/uiStore";

/** App-wide toast notifications driven by the UI store. */
export function Toaster() {
  const { toast, closeToast } = useUiStore();
  return (
    <Snackbar
      open={toast.open}
      autoHideDuration={4000}
      onClose={closeToast}
      anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
    >
      <Alert
        onClose={closeToast}
        severity={toast.severity}
        variant="filled"
        sx={{ width: "100%" }}
      >
        {toast.message}
      </Alert>
    </Snackbar>
  );
}
