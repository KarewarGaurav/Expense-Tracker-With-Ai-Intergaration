"use client";

import { useState } from "react";
import Button from "@mui/material/Button";
import Grid from "@mui/material/Grid2";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import IconButton from "@mui/material/IconButton";
import Chip from "@mui/material/Chip";
import Box from "@mui/material/Box";
import Add from "@mui/icons-material/Add";
import Edit from "@mui/icons-material/Edit";
import Delete from "@mui/icons-material/Delete";
import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/common/PageHeader";
import { CategoryBadge } from "@/components/common/CategoryBadge";
import { CategoryDialog } from "./CategoryDialog";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { deleteCategory } from "@/app/(dashboard)/categories/actions";
import { useUiStore } from "@/store/uiStore";
import type { CategoryRow } from "@/lib/types";

interface Props {
  categories: CategoryRow[];
}

export function CategoriesClient({ categories }: Props) {
  const router = useRouter();
  const notify = useUiStore((s) => s.notify);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<CategoryRow | null>(null);
  const [toDelete, setToDelete] = useState<CategoryRow | null>(null);

  function openAdd() {
    setEditing(null);
    setDialogOpen(true);
  }

  function openEdit(category: CategoryRow) {
    setEditing(category);
    setDialogOpen(true);
  }

  async function confirmDelete() {
    if (!toDelete) return;
    const result = await deleteCategory(toDelete.id);
    if (result.error) notify(result.error, "error");
    else {
      notify("Category deleted", "success");
      router.refresh();
    }
    setToDelete(null);
  }

  return (
    <>
      <PageHeader
        title="Categories"
        subtitle="Organize spending with custom categories, icons and colors."
        action={
          <Button variant="contained" startIcon={<Add />} onClick={openAdd}>
            New category
          </Button>
        }
      />

      <Grid container spacing={2}>
        {categories.map((c) => (
          <Grid key={c.id} size={{ xs: 12, sm: 6, md: 4, lg: 3 }}>
            <Card>
              <CardContent>
                <Stack
                  direction="row"
                  justifyContent="space-between"
                  alignItems="flex-start"
                >
                  <CategoryBadge name={c.name} icon={c.icon} color={c.color} size={40} />
                  <Box>
                    <IconButton size="small" onClick={() => openEdit(c)}>
                      <Edit fontSize="small" />
                    </IconButton>
                    <IconButton size="small" onClick={() => setToDelete(c)}>
                      <Delete fontSize="small" />
                    </IconButton>
                  </Box>
                </Stack>
                {c.is_default && (
                  <Chip label="Default" size="small" sx={{ mt: 1.5 }} variant="outlined" />
                )}
              </CardContent>
            </Card>
          </Grid>
        ))}
        {categories.length === 0 && (
          <Grid size={{ xs: 12 }}>
            <Card>
              <CardContent sx={{ textAlign: "center", py: 6 }}>
                <Typography color="text.secondary">
                  No categories yet. Create your first one.
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        )}
      </Grid>

      <CategoryDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        category={editing}
      />
      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete category?"
        message="Transactions in this category will become uncategorized."
        confirmLabel="Delete"
        onConfirm={confirmDelete}
        onClose={() => setToDelete(null)}
      />
    </>
  );
}
