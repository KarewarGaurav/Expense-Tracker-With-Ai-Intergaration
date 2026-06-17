"use client";

import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Grid from "@mui/material/Grid2";
import TextField from "@mui/material/TextField";
import MenuItem from "@mui/material/MenuItem";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import { PAYMENT_METHODS } from "@/lib/constants/options";
import type { CategoryRow, TransactionFilters } from "@/lib/types";

interface Props {
  categories: CategoryRow[];
  value: TransactionFilters;
  onChange: (next: TransactionFilters) => void;
  onReset: () => void;
}

export function FilterBar({ categories, value, onChange, onReset }: Props) {
  const set = (patch: Partial<TransactionFilters>) =>
    onChange({ ...value, ...patch, page: 0 });

  return (
    <Card sx={{ mb: 2.5 }}>
      <CardContent>
        <Grid container spacing={2} alignItems="center">
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <TextField
              label="Search merchant / notes"
              value={value.search ?? ""}
              onChange={(e) => set({ search: e.target.value })}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 2 }}>
            <TextField
              select
              label="Category"
              value={value.categoryId ?? ""}
              onChange={(e) => set({ categoryId: e.target.value || null })}
            >
              <MenuItem value="">All</MenuItem>
              {categories.map((c) => (
                <MenuItem key={c.id} value={c.id}>
                  {c.name}
                </MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 2 }}>
            <TextField
              select
              label="Payment"
              value={value.paymentMethod ?? "all"}
              onChange={(e) =>
                set({ paymentMethod: e.target.value as TransactionFilters["paymentMethod"] })
              }
            >
              <MenuItem value="all">All</MenuItem>
              {PAYMENT_METHODS.map((p) => (
                <MenuItem key={p.value} value={p.value}>
                  {p.label}
                </MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid size={{ xs: 6, sm: 3, md: 2 }}>
            <TextField
              type="date"
              label="From"
              InputLabelProps={{ shrink: true }}
              value={value.from ?? ""}
              onChange={(e) => set({ from: e.target.value || undefined })}
            />
          </Grid>
          <Grid size={{ xs: 6, sm: 3, md: 2 }}>
            <TextField
              type="date"
              label="To"
              InputLabelProps={{ shrink: true }}
              value={value.to ?? ""}
              onChange={(e) => set({ to: e.target.value || undefined })}
            />
          </Grid>
          <Grid size={{ xs: 6, sm: 3, md: 2 }}>
            <TextField
              type="number"
              label="Min ₹"
              value={value.minAmount ?? ""}
              onChange={(e) =>
                set({ minAmount: e.target.value ? Number(e.target.value) : undefined })
              }
            />
          </Grid>
          <Grid size={{ xs: 6, sm: 3, md: 2 }}>
            <TextField
              type="number"
              label="Max ₹"
              value={value.maxAmount ?? ""}
              onChange={(e) =>
                set({ maxAmount: e.target.value ? Number(e.target.value) : undefined })
              }
            />
          </Grid>
          <Grid size={{ xs: 12, md: 2 }}>
            <Stack direction="row" justifyContent="flex-end">
              <Button onClick={onReset}>Reset</Button>
            </Stack>
          </Grid>
        </Grid>
      </CardContent>
    </Card>
  );
}
