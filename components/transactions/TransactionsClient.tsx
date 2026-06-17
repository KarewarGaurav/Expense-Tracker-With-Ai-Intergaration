"use client";

import { useCallback, useEffect, useState } from "react";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Card from "@mui/material/Card";
import Box from "@mui/material/Box";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import TablePagination from "@mui/material/TablePagination";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";
import Chip from "@mui/material/Chip";
import LinearProgress from "@mui/material/LinearProgress";
import Tooltip from "@mui/material/Tooltip";
import Add from "@mui/icons-material/Add";
import CloudUpload from "@mui/icons-material/CloudUpload";
import Mic from "@mui/icons-material/Mic";
import Edit from "@mui/icons-material/Edit";
import Delete from "@mui/icons-material/Delete";
import { PageHeader } from "@/components/common/PageHeader";
import { CategoryBadge } from "@/components/common/CategoryBadge";
import { FilterBar } from "./FilterBar";
import { TransactionDialog } from "./TransactionDialog";
import { UploadDialog } from "./UploadDialog";
import { VoiceTransactionDialog } from "./VoiceTransactionDialog";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { createClient } from "@/lib/supabase/client";
import { queryTransactions } from "@/lib/data/queries";
import { deleteTransaction } from "@/app/(dashboard)/transactions/actions";
import { useUiStore } from "@/store/uiStore";
import { formatCurrency, formatDate } from "@/lib/utils/format";
import { extractedToFormValues } from "@/lib/utils/receipt";
import { DEFAULT_PAGE_SIZE } from "@/lib/constants/options";
import type {
  CategoryRow,
  ExtractedReceipt,
  SourceType,
  TransactionFilters,
  TransactionFormValues,
  TransactionWithCategory,
} from "@/lib/types";

interface Props {
  userId: string;
  categories: CategoryRow[];
  initialRows: TransactionWithCategory[];
  initialCount: number;
}

const EMPTY_FILTERS: TransactionFilters = {
  page: 0,
  pageSize: DEFAULT_PAGE_SIZE,
  paymentMethod: "all",
};

export function TransactionsClient({
  userId,
  categories,
  initialRows,
  initialCount,
}: Props) {
  const notify = useUiStore((s) => s.notify);
  const supabase = createClient();

  const [filters, setFilters] = useState<TransactionFilters>(EMPTY_FILTERS);
  const [rows, setRows] = useState<TransactionWithCategory[]>(initialRows);
  const [count, setCount] = useState(initialCount);
  const [loading, setLoading] = useState(false);
  const [firstLoad, setFirstLoad] = useState(true);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [editing, setEditing] = useState<TransactionWithCategory | null>(null);
  const [defaults, setDefaults] = useState<Partial<TransactionFormValues> | null>(null);
  const [toDelete, setToDelete] = useState<TransactionWithCategory | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { rows, count } = await queryTransactions(supabase, userId, filters);
      setRows(rows);
      setCount(count);
    } catch (e) {
      notify(e instanceof Error ? e.message : "Failed to load transactions", "error");
    } finally {
      setLoading(false);
    }
  }, [supabase, userId, filters, notify]);

  useEffect(() => {
    if (firstLoad) {
      setFirstLoad(false);
      return;
    }
    const t = setTimeout(load, 300);
    return () => clearTimeout(t);
  }, [filters, load, firstLoad]);

  function openAdd() {
    setEditing(null);
    setDefaults(null);
    setDialogOpen(true);
  }

  function openEdit(txn: TransactionWithCategory) {
    setEditing(txn);
    setDefaults(null);
    setDialogOpen(true);
  }

  function handleExtracted(data: ExtractedReceipt, sourceType: SourceType) {
    setEditing(null);
    setDefaults(extractedToFormValues(data, sourceType, categories));
    setDialogOpen(true);
    if (data.lowConfidenceFields.length) {
      notify(
        `Review these fields: ${data.lowConfidenceFields.join(", ")}`,
        "warning",
      );
    } else {
      notify("Receipt extracted — please verify the details", "info");
    }
  }

  async function confirmDelete() {
    if (!toDelete) return;
    const result = await deleteTransaction(toDelete.id);
    if (result.error) {
      notify(result.error, "error");
    } else {
      notify("Transaction deleted", "success");
      load();
    }
    setToDelete(null);
  }

  function afterMutate() {
    setDialogOpen(false);
    load();
  }

  return (
    <>
      <PageHeader
        title="Transactions"
        subtitle="Add, scan, edit and manage your expenses."
        action={
          <Stack direction="row" spacing={1.5}>
            <Button
              variant="outlined"
              startIcon={<Mic />}
              onClick={() => setVoiceOpen(true)}
            >
              Speak
            </Button>
            <Button
              variant="outlined"
              startIcon={<CloudUpload />}
              onClick={() => setUploadOpen(true)}
            >
              Scan receipt
            </Button>
            <Button variant="contained" startIcon={<Add />} onClick={openAdd}>
              Add
            </Button>
          </Stack>
        }
      />

      <FilterBar
        categories={categories}
        value={filters}
        onChange={setFilters}
        onReset={() => setFilters(EMPTY_FILTERS)}
      />

      <Card>
        <Box sx={{ height: 4 }}>{loading && <LinearProgress />}</Box>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Merchant</TableCell>
                <TableCell>Category</TableCell>
                <TableCell>Date</TableCell>
                <TableCell>Payment</TableCell>
                <TableCell align="right">Amount</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6}>
                    <Box sx={{ py: 5, textAlign: "center" }}>
                      <Typography color="text.secondary">
                        No transactions found.
                      </Typography>
                    </Box>
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((t) => (
                  <TableRow key={t.id} hover>
                    <TableCell>
                      <Stack>
                        <Typography variant="body2" fontWeight={600}>
                          {t.merchant_name || "—"}
                        </Typography>
                        {t.needs_review && (
                          <Chip
                            label="Needs review"
                            size="small"
                            color="warning"
                            variant="outlined"
                            sx={{ width: "fit-content", mt: 0.5 }}
                          />
                        )}
                      </Stack>
                    </TableCell>
                    <TableCell>
                      {t.category ? (
                        <CategoryBadge
                          name={t.category.name}
                          icon={t.category.icon}
                          color={t.category.color}
                          size={28}
                        />
                      ) : (
                        <Typography variant="body2" color="text.secondary">
                          Uncategorized
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell>{formatDate(t.txn_date)}</TableCell>
                    <TableCell>
                      <Chip
                        label={t.payment_method.toUpperCase()}
                        size="small"
                        variant="outlined"
                      />
                    </TableCell>
                    <TableCell align="right">
                      <Typography
                        variant="body2"
                        fontWeight={700}
                        color={t.type === "income" ? "success.main" : "text.primary"}
                      >
                        {t.type === "income" ? "+" : "-"}
                        {formatCurrency(t.amount)}
                      </Typography>
                    </TableCell>
                    <TableCell align="right">
                      <Tooltip title="Edit">
                        <IconButton size="small" onClick={() => openEdit(t)}>
                          <Edit fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Delete">
                        <IconButton size="small" onClick={() => setToDelete(t)}>
                          <Delete fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
        <TablePagination
          component="div"
          count={count}
          page={filters.page ?? 0}
          onPageChange={(_, page) => setFilters((f) => ({ ...f, page }))}
          rowsPerPage={filters.pageSize ?? DEFAULT_PAGE_SIZE}
          onRowsPerPageChange={(e) =>
            setFilters((f) => ({ ...f, pageSize: Number(e.target.value), page: 0 }))
          }
          rowsPerPageOptions={[10, 25, 50]}
        />
      </Card>

      <TransactionDialog
        open={dialogOpen}
        onClose={afterMutate}
        categories={categories}
        transaction={editing}
        defaults={defaults}
      />
      <UploadDialog
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        categories={categories}
        onExtracted={handleExtracted}
        onBatchComplete={load}
      />
      <VoiceTransactionDialog
        open={voiceOpen}
        onClose={() => setVoiceOpen(false)}
        categories={categories}
        onSaved={load}
        onEditInForm={(d) => {
          setVoiceOpen(false);
          setEditing(null);
          setDefaults(d);
          setDialogOpen(true);
        }}
      />
      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete transaction?"
        message="This action cannot be undone."
        confirmLabel="Delete"
        onConfirm={confirmDelete}
        onClose={() => setToDelete(null)}
      />
    </>
  );
}
