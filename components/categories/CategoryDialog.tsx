"use client";

import { useEffect, useState } from "react";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import Button from "@mui/material/Button";
import TextField from "@mui/material/TextField";
import Stack from "@mui/material/Stack";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { useRouter } from "next/navigation";
import {
  CATEGORY_ICONS,
  ICON_NAMES,
  CATEGORY_COLORS,
  getCategoryIcon,
} from "@/lib/constants/categories";
import { createCategory, updateCategory } from "@/app/(dashboard)/categories/actions";
import { useUiStore } from "@/store/uiStore";
import type { CategoryRow } from "@/lib/types";

interface Props {
  open: boolean;
  onClose: () => void;
  category?: CategoryRow | null;
}

export function CategoryDialog({ open, onClose, category }: Props) {
  const router = useRouter();
  const notify = useUiStore((s) => s.notify);
  const isEdit = Boolean(category);

  const [name, setName] = useState("");
  const [icon, setIcon] = useState("Category");
  const [color, setColor] = useState(CATEGORY_COLORS[0]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName(category?.name ?? "");
    setIcon(category?.icon ?? "Category");
    setColor(category?.color ?? CATEGORY_COLORS[0]);
  }, [open, category]);

  async function handleSave() {
    if (!name.trim()) {
      notify("Please enter a category name", "warning");
      return;
    }
    setBusy(true);
    const input = { name, icon, color };
    const result = category
      ? await updateCategory(category.id, input)
      : await createCategory(input);
    setBusy(false);

    if (result.error) {
      notify(result.error, "error");
      return;
    }
    notify(isEdit ? "Category updated" : "Category created", "success");
    onClose();
    router.refresh();
  }

  const Preview = getCategoryIcon(icon);

  return (
    <Dialog open={open} onClose={busy ? undefined : onClose} maxWidth="sm" fullWidth>
      <DialogTitle>{isEdit ? "Edit Category" : "New Category"}</DialogTitle>
      <DialogContent dividers>
        <Stack spacing={3}>
          <Stack direction="row" spacing={2} alignItems="center">
            <Box
              sx={{
                width: 48,
                height: 48,
                borderRadius: 2,
                display: "grid",
                placeItems: "center",
                bgcolor: `${color}1A`,
                color,
              }}
            >
              <Preview />
            </Box>
            <TextField
              label="Category name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoFocus
            />
          </Stack>

          <Box>
            <Typography variant="subtitle2" sx={{ mb: 1 }}>
              Icon
            </Typography>
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(44px, 1fr))",
                gap: 1,
                maxHeight: 180,
                overflowY: "auto",
              }}
            >
              {ICON_NAMES.map((iconName) => {
                const Icon = CATEGORY_ICONS[iconName];
                const selected = iconName === icon;
                return (
                  <Box
                    key={iconName}
                    onClick={() => setIcon(iconName)}
                    sx={{
                      height: 44,
                      borderRadius: 2,
                      display: "grid",
                      placeItems: "center",
                      cursor: "pointer",
                      border: "1px solid",
                      borderColor: selected ? "primary.main" : "divider",
                      bgcolor: selected ? "primary.main" : "transparent",
                      color: selected ? "primary.contrastText" : "text.secondary",
                    }}
                  >
                    <Icon fontSize="small" />
                  </Box>
                );
              })}
            </Box>
          </Box>

          <Box>
            <Typography variant="subtitle2" sx={{ mb: 1 }}>
              Color
            </Typography>
            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
              {CATEGORY_COLORS.map((c) => (
                <Box
                  key={c}
                  onClick={() => setColor(c)}
                  sx={{
                    width: 30,
                    height: 30,
                    borderRadius: "50%",
                    bgcolor: c,
                    cursor: "pointer",
                    outline: color === c ? "3px solid" : "none",
                    outlineColor: "primary.light",
                    outlineOffset: 2,
                  }}
                />
              ))}
            </Stack>
          </Box>
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={onClose} disabled={busy}>
          Cancel
        </Button>
        <Button variant="contained" onClick={handleSave} disabled={busy}>
          {busy ? "Saving..." : isEdit ? "Save" : "Create"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
