"use client";

import { useEffect } from "react";
import { useForm, Controller } from "react-hook-form";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import Button from "@mui/material/Button";
import TextField from "@mui/material/TextField";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import Grid from "@mui/material/Grid2";
import InputAdornment from "@mui/material/InputAdornment";
import { useRouter } from "next/navigation";
import { useUiStore } from "@/store/uiStore";
import { PAYMENT_METHODS, SOURCE_TYPES } from "@/lib/constants/options";
import { createTransaction, updateTransaction } from "@/app/(dashboard)/transactions/actions";
import type {
  CategoryRow,
  TransactionFormValues,
  TransactionWithCategory,
} from "@/lib/types";

interface Props {
  open: boolean;
  onClose: () => void;
  categories: CategoryRow[];
  /** Existing transaction when editing. */
  transaction?: TransactionWithCategory | null;
  /** Prefilled values (e.g. from AI extraction) when creating. */
  defaults?: Partial<TransactionFormValues> | null;
}

function emptyValues(): TransactionFormValues {
  return {
    amount: 0,
    type: "expense",
    merchantName: "",
    txnDate: new Date().toISOString().slice(0, 10),
    categoryId: null,
    notes: "",
    paymentMethod: "other",
    sourceType: "manual",
    invoiceNumber: "",
  };
}

export function TransactionDialog({
  open,
  onClose,
  categories,
  transaction,
  defaults,
}: Props) {
  const router = useRouter();
  const notify = useUiStore((s) => s.notify);
  const isEdit = Boolean(transaction);

  const {
    control,
    handleSubmit,
    reset,
    formState: { isSubmitting, errors },
  } = useForm<TransactionFormValues>({ defaultValues: emptyValues() });

  useEffect(() => {
    if (!open) return;
    if (transaction) {
      reset({
        amount: transaction.amount,
        type: transaction.type,
        merchantName: transaction.merchant_name ?? "",
        txnDate: transaction.txn_date,
        categoryId: transaction.category_id,
        notes: transaction.notes ?? "",
        paymentMethod: transaction.payment_method,
        sourceType: transaction.source_type,
        invoiceNumber: transaction.invoice_number ?? "",
      });
    } else {
      reset({ ...emptyValues(), ...defaults });
    }
  }, [open, transaction, defaults, reset]);

  async function onSubmit(values: TransactionFormValues) {
    const payload = { ...values, amount: Number(values.amount) };
    const result = transaction
      ? await updateTransaction(transaction.id, payload)
      : await createTransaction(payload);

    if (result.error) {
      notify(result.error, "error");
      return;
    }
    notify(isEdit ? "Transaction updated" : "Transaction added", "success");
    onClose();
    router.refresh();
  }

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>{isEdit ? "Edit Transaction" : "Add Transaction"}</DialogTitle>
      <form onSubmit={handleSubmit(onSubmit)}>
        <DialogContent dividers>
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <Controller
                name="amount"
                control={control}
                rules={{ required: "Required", min: { value: 0, message: "Must be ≥ 0" } }}
                render={({ field }) => (
                  <TextField
                    {...field}
                    label="Amount"
                    type="number"
                    inputProps={{ step: "0.01" }}
                    error={!!errors.amount}
                    helperText={errors.amount?.message}
                    InputProps={{
                      startAdornment: <InputAdornment position="start">₹</InputAdornment>,
                    }}
                  />
                )}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <Controller
                name="type"
                control={control}
                render={({ field }) => (
                  <TextField {...field} select label="Type">
                    <MenuItem value="expense">Expense</MenuItem>
                    <MenuItem value="income">Income</MenuItem>
                  </TextField>
                )}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <Controller
                name="merchantName"
                control={control}
                render={({ field }) => <TextField {...field} label="Merchant name" />}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <Controller
                name="txnDate"
                control={control}
                rules={{ required: "Required" }}
                render={({ field }) => (
                  <TextField
                    {...field}
                    label="Date"
                    type="date"
                    InputLabelProps={{ shrink: true }}
                    error={!!errors.txnDate}
                    helperText={errors.txnDate?.message}
                  />
                )}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <Controller
                name="categoryId"
                control={control}
                render={({ field }) => (
                  <TextField
                    {...field}
                    value={field.value ?? ""}
                    select
                    label="Category"
                  >
                    <MenuItem value="">Uncategorized</MenuItem>
                    {categories.map((c) => (
                      <MenuItem key={c.id} value={c.id}>
                        {c.name}
                      </MenuItem>
                    ))}
                  </TextField>
                )}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <Controller
                name="paymentMethod"
                control={control}
                render={({ field }) => (
                  <TextField {...field} select label="Payment method">
                    {PAYMENT_METHODS.map((p) => (
                      <MenuItem key={p.value} value={p.value}>
                        {p.label}
                      </MenuItem>
                    ))}
                  </TextField>
                )}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <Controller
                name="sourceType"
                control={control}
                render={({ field }) => (
                  <TextField {...field} select label="Source">
                    {SOURCE_TYPES.map((s) => (
                      <MenuItem key={s.value} value={s.value}>
                        {s.label}
                      </MenuItem>
                    ))}
                  </TextField>
                )}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <Controller
                name="invoiceNumber"
                control={control}
                render={({ field }) => <TextField {...field} label="Invoice number" />}
              />
            </Grid>
            <Grid size={{ xs: 12 }}>
              <Controller
                name="notes"
                control={control}
                render={({ field }) => (
                  <TextField {...field} label="Notes" multiline minRows={2} />
                )}
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={isSubmitting}>
            {isSubmitting ? "Saving..." : isEdit ? "Save changes" : "Add transaction"}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
