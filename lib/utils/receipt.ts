import type {
  CategoryRow,
  ExtractedReceipt,
  SourceType,
  TransactionFormValues,
} from "@/lib/types";

/** MIME types accepted for AI receipt extraction (images + PDF). */
export const ACCEPTED_RECEIPT_TYPES = ["image/", "application/pdf"];

/** HTML file input accept attribute for receipt uploads. */
export const RECEIPT_ACCEPT = "image/*,application/pdf";

/** Whether a file is an accepted receipt document (image or PDF). */
export function isAcceptedReceiptFile(type: string): boolean {
  return ACCEPTED_RECEIPT_TYPES.some((t) => type.startsWith(t));
}

export function isPdf(type: string): boolean {
  return type === "application/pdf";
}

/** Map an AI-extracted receipt to transaction form values, resolving category by name. */
export function extractedToFormValues(
  data: ExtractedReceipt,
  sourceType: SourceType,
  categories: CategoryRow[],
): TransactionFormValues {
  const matched = data.categorySuggestion
    ? categories.find(
        (c) => c.name.toLowerCase() === data.categorySuggestion!.toLowerCase(),
      )
    : undefined;

  return {
    amount: data.amount ?? 0,
    type: "expense",
    merchantName: data.merchantName ?? "",
    txnDate: data.date ?? new Date().toISOString().slice(0, 10),
    categoryId: matched?.id ?? null,
    notes: data.description ?? "",
    paymentMethod: data.paymentMethod ?? "other",
    sourceType,
    invoiceNumber: data.invoiceNumber ?? "",
  };
}

/** Whether an extracted receipt should be flagged for manual review. */
export function receiptNeedsReview(data: ExtractedReceipt): boolean {
  return (
    data.amount == null ||
    data.confidence < 0.6 ||
    (data.lowConfidenceFields?.length ?? 0) > 0
  );
}
