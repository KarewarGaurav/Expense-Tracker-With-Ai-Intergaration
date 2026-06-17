"use client";

import { useState, useRef } from "react";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import Button from "@mui/material/Button";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import MenuItem from "@mui/material/MenuItem";
import TextField from "@mui/material/TextField";
import Alert from "@mui/material/Alert";
import LinearProgress from "@mui/material/LinearProgress";
import Chip from "@mui/material/Chip";
import IconButton from "@mui/material/IconButton";
import CloudUpload from "@mui/icons-material/CloudUpload";
import Close from "@mui/icons-material/Close";
import CheckCircle from "@mui/icons-material/CheckCircle";
import ErrorOutline from "@mui/icons-material/ErrorOutline";
import PictureAsPdf from "@mui/icons-material/PictureAsPdf";
import { SOURCE_TYPES } from "@/lib/constants/options";
import { extractReceiptAction } from "@/app/(dashboard)/transactions/actions";
import { createTransaction } from "@/app/(dashboard)/transactions/actions";
import {
  extractedToFormValues,
  receiptNeedsReview,
  isAcceptedReceiptFile,
  isPdf,
  RECEIPT_ACCEPT,
} from "@/lib/utils/receipt";
import { useUiStore } from "@/store/uiStore";
import type {
  CategoryRow,
  ExtractedReceipt,
  SourceType,
} from "@/lib/types";

type ItemStatus = "pending" | "processing" | "done" | "review" | "error";

interface UploadItem {
  id: string;
  file: File;
  preview: string | null; // object URL for images; null for PDFs
  isPdf: boolean;
  status: ItemStatus;
  message?: string;
}

interface Props {
  open: boolean;
  onClose: () => void;
  categories: CategoryRow[];
  /** Single-file path: open the edit dialog prefilled for review. */
  onExtracted: (data: ExtractedReceipt, sourceType: SourceType) => void;
  /** Batch path: called after multiple receipts are imported. */
  onBatchComplete: () => void;
}

const MAX_FILES = 10;
const MAX_SIZE = 8 * 1024 * 1024;

/**
 * Upload one or many receipt/invoice/UPI images.
 * - 1 image  → AI extraction, then open the editor for review.
 * - 2+ images → batch extraction + auto-import (flagged for review where needed).
 */
export function UploadDialog({
  open,
  onClose,
  categories,
  onExtracted,
  onBatchComplete,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const notify = useUiStore((s) => s.notify);
  const [items, setItems] = useState<UploadItem[]>([]);
  const [sourceType, setSourceType] = useState<SourceType>("receipt");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  function addFiles(fileList: FileList | File[] | null) {
    setError(null);
    if (!fileList) return;
    const incoming = Array.from(fileList);
    const valid: UploadItem[] = [];

    for (const file of incoming) {
      if (!isAcceptedReceiptFile(file.type)) {
        setError("Only image or PDF files are allowed.");
        continue;
      }
      if (file.size > MAX_SIZE) {
        setError(`"${file.name}" is larger than 8MB and was skipped.`);
        continue;
      }
      const pdf = isPdf(file.type);
      valid.push({
        id: `${file.name}-${file.size}-${crypto.randomUUID()}`,
        file,
        preview: pdf ? null : URL.createObjectURL(file),
        isPdf: pdf,
        status: "pending",
      });
    }

    setItems((prev) => [...prev, ...valid].slice(0, MAX_FILES));
  }

  function removeItem(id: string) {
    setItems((prev) => prev.filter((i) => i.id !== id));
  }

  function setItemStatus(id: string, status: ItemStatus, message?: string) {
    setItems((prev) =>
      prev.map((i) => (i.id === id ? { ...i, status, message } : i)),
    );
  }

  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragging(false);
    if (loading) return;
    addFiles(e.dataTransfer.files);
  }

  function handleDragOver(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    if (!loading) setDragging(true);
  }

  function handleClose() {
    setItems([]);
    setError(null);
    setLoading(false);
    setDragging(false);
    onClose();
  }

  async function runExtraction(file: File): Promise<ExtractedReceipt | null> {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("sourceType", sourceType);
    const result = await extractReceiptAction(formData);
    if (result.error || !result.data) {
      throw new Error(result.error ?? "Extraction failed");
    }
    return result.data;
  }

  async function handleProcess() {
    if (items.length === 0) return;
    setError(null);

    // Single image → extract then hand off to the editor for review.
    if (items.length === 1) {
      setLoading(true);
      try {
        const data = await runExtraction(items[0].file);
        if (data) {
          onExtracted(data, sourceType);
          handleClose();
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : "Extraction failed.");
      } finally {
        setLoading(false);
      }
      return;
    }

    // Multiple images → batch extract + auto-import sequentially.
    setLoading(true);
    let imported = 0;
    let flagged = 0;
    let failed = 0;

    for (const item of items) {
      if (item.status === "done" || item.status === "review") continue;
      setItemStatus(item.id, "processing");
      try {
        const data = await runExtraction(item.file);
        if (!data) throw new Error("No data extracted");

        const values = extractedToFormValues(data, sourceType, categories);
        const needsReview = receiptNeedsReview(data);
        const res = await createTransaction(values, { needsReview });
        if (res.error) throw new Error(res.error);

        imported += 1;
        if (needsReview) {
          flagged += 1;
          setItemStatus(item.id, "review", "Saved — needs review");
        } else {
          setItemStatus(item.id, "done", "Saved");
        }
      } catch (e) {
        failed += 1;
        setItemStatus(item.id, "error", e instanceof Error ? e.message : "Failed");
      }
    }

    setLoading(false);
    notify(
      `Imported ${imported} receipt${imported === 1 ? "" : "s"}` +
        (flagged ? ` (${flagged} need review)` : "") +
        (failed ? ` · ${failed} failed` : ""),
      failed && !imported ? "error" : "success",
    );

    if (imported > 0) {
      onBatchComplete();
      // Keep the dialog open only if some failed, so the user can retry.
      if (!failed) handleClose();
    }
  }

  const isBatch = items.length > 1;

  return (
    <Dialog open={open} onClose={loading ? undefined : handleClose} maxWidth="sm" fullWidth>
      <DialogTitle>Scan receipts with AI</DialogTitle>
      <DialogContent dividers>
        <Stack spacing={2}>
          {error && <Alert severity="warning">{error}</Alert>}

          <TextField
            select
            label="Document type"
            value={sourceType}
            onChange={(e) => setSourceType(e.target.value as SourceType)}
            disabled={loading}
          >
            {SOURCE_TYPES.filter((s) => s.value !== "manual").map((s) => (
              <MenuItem key={s.value} value={s.value}>
                {s.label}
              </MenuItem>
            ))}
          </TextField>

          <input
            ref={inputRef}
            type="file"
            accept={RECEIPT_ACCEPT}
            multiple
            hidden
            onChange={(e) => addFiles(e.target.files)}
          />

          <Box
            onClick={() => !loading && inputRef.current?.click()}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragEnter={handleDragOver}
            onDragLeave={() => setDragging(false)}
            sx={{
              border: "2px dashed",
              borderColor: dragging ? "primary.main" : "divider",
              borderRadius: 2,
              p: 3,
              textAlign: "center",
              cursor: loading ? "default" : "pointer",
              bgcolor: dragging ? "action.hover" : "background.default",
              transition: "border-color 0.15s, background-color 0.15s",
            }}
          >
            <Stack spacing={1} alignItems="center">
              <CloudUpload
                color={dragging ? "primary" : "action"}
                sx={{ fontSize: 40 }}
              />
              <Typography variant="body2" color="text.secondary">
                {dragging
                  ? "Drop files here"
                  : "Drag & drop images or PDFs here, or click to browse"}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                JPG / PNG / PDF · up to {MAX_FILES} files · max 8MB each
              </Typography>
            </Stack>
          </Box>

          {items.length > 0 && (
            <Stack spacing={1}>
              <Typography variant="caption" color="text.secondary">
                {items.length} file{items.length === 1 ? "" : "s"} selected
              </Typography>
              {items.map((item) => (
                <Stack
                  key={item.id}
                  direction="row"
                  spacing={1.5}
                  alignItems="center"
                  sx={{
                    border: "1px solid",
                    borderColor: "divider",
                    borderRadius: 1.5,
                    p: 1,
                  }}
                >
                  {item.isPdf || !item.preview ? (
                    <Box
                      sx={{
                        width: 44,
                        height: 44,
                        borderRadius: 1,
                        display: "grid",
                        placeItems: "center",
                        bgcolor: "error.light",
                        color: "error.contrastText",
                      }}
                    >
                      <PictureAsPdf />
                    </Box>
                  ) : (
                    <Box
                      component="img"
                      src={item.preview}
                      alt={item.file.name}
                      sx={{ width: 44, height: 44, objectFit: "cover", borderRadius: 1 }}
                    />
                  )}
                  <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                    <Typography variant="body2" noWrap>
                      {item.file.name}
                    </Typography>
                    <StatusChip status={item.status} message={item.message} />
                  </Box>
                  {!loading && item.status === "pending" && (
                    <IconButton size="small" onClick={() => removeItem(item.id)}>
                      <Close fontSize="small" />
                    </IconButton>
                  )}
                </Stack>
              ))}
            </Stack>
          )}

          {loading && (
            <Box>
              <LinearProgress />
              <Typography variant="caption" color="text.secondary">
                {isBatch
                  ? "Reading receipts with Gemini Vision…"
                  : "Reading your document with Gemini Vision…"}
              </Typography>
            </Box>
          )}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={handleClose} disabled={loading}>
          {items.some((i) => i.status === "done" || i.status === "review")
            ? "Done"
            : "Cancel"}
        </Button>
        <Button
          variant="contained"
          onClick={handleProcess}
          disabled={items.length === 0 || loading}
        >
          {loading
            ? "Processing…"
            : isBatch
              ? `Extract & Save ${items.length} receipts`
              : "Extract data"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

function StatusChip({ status, message }: { status: ItemStatus; message?: string }) {
  switch (status) {
    case "processing":
      return <Chip size="small" label="Processing…" color="info" variant="outlined" />;
    case "done":
      return (
        <Chip
          size="small"
          icon={<CheckCircle />}
          label={message ?? "Saved"}
          color="success"
          variant="outlined"
        />
      );
    case "review":
      return <Chip size="small" label={message ?? "Needs review"} color="warning" variant="outlined" />;
    case "error":
      return (
        <Chip
          size="small"
          icon={<ErrorOutline />}
          label={message ?? "Failed"}
          color="error"
          variant="outlined"
        />
      );
    default:
      return (
        <Typography variant="caption" color="text.secondary">
          Ready
        </Typography>
      );
  }
}
