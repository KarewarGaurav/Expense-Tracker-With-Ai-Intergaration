"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { extractReceipt } from "@/lib/gemini/extract";
import { parseVoiceTransaction } from "@/lib/gemini/voice";
import { isAcceptedReceiptFile } from "@/lib/utils/receipt";
import type {
  ApiResult,
  ExtractedReceipt,
  ParsedVoiceTransaction,
  SourceType,
  TransactionFormValues,
} from "@/lib/types";

async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");
  return { supabase, userId: user.id };
}

function toRow(values: TransactionFormValues, userId: string) {
  return {
    user_id: userId,
    amount: values.amount,
    type: values.type,
    merchant_name: values.merchantName || null,
    txn_date: values.txnDate,
    category_id: values.categoryId || null,
    notes: values.notes || null,
    payment_method: values.paymentMethod,
    source_type: values.sourceType,
    invoice_number: values.invoiceNumber || null,
  };
}

export async function createTransaction(
  values: TransactionFormValues,
  options?: { needsReview?: boolean },
): Promise<ApiResult<{ id: string }>> {
  try {
    const { supabase, userId } = await requireUser();
    const { data, error } = await supabase
      .from("transactions")
      .insert({ ...toRow(values, userId), needs_review: options?.needsReview ?? false })
      .select("id")
      .single();
    if (error) return { error: error.message };
    revalidatePath("/transactions");
    revalidatePath("/dashboard");
    return { data: { id: data.id } };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Failed to create transaction" };
  }
}

export async function updateTransaction(
  id: string,
  values: TransactionFormValues,
): Promise<ApiResult<null>> {
  try {
    const { supabase, userId } = await requireUser();
    const { error } = await supabase
      .from("transactions")
      .update({ ...toRow(values, userId), needs_review: false })
      .eq("id", id)
      .eq("user_id", userId);
    if (error) return { error: error.message };
    revalidatePath("/transactions");
    revalidatePath("/dashboard");
    return { data: null };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Failed to update transaction" };
  }
}

export async function deleteTransaction(id: string): Promise<ApiResult<null>> {
  try {
    const { supabase, userId } = await requireUser();
    const { error } = await supabase
      .from("transactions")
      .delete()
      .eq("id", id)
      .eq("user_id", userId);
    if (error) return { error: error.message };
    revalidatePath("/transactions");
    revalidatePath("/dashboard");
    return { data: null };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Failed to delete transaction" };
  }
}

/**
 * Parse a spoken sentence into a transaction. The client sends the accumulated
 * speech so far; Gemini extracts the fields and reports which required fields
 * (amount, category, date) are still missing so the UI can ask for them.
 */
export async function parseVoiceTransactionAction(
  text: string,
): Promise<ApiResult<ParsedVoiceTransaction>> {
  try {
    const { supabase, userId } = await requireUser();
    if (!text?.trim()) return { error: "I didn't catch that. Please try again." };

    const { data: categories } = await supabase
      .from("categories")
      .select("name")
      .eq("user_id", userId);
    const categoryNames = (categories ?? []).map((c) => c.name as string);

    const today = new Date().toISOString().slice(0, 10);
    const parsed = await parseVoiceTransaction(text, categoryNames, today);
    return { data: parsed };
  } catch (e) {
    return {
      error: e instanceof Error ? e.message : "Could not understand the request.",
    };
  }
}

/**
 * Extract transaction data from an uploaded image using Gemini Vision.
 * Accepts a FormData with `file` and optional `sourceType`.
 */
export async function extractReceiptAction(
  formData: FormData,
): Promise<ApiResult<ExtractedReceipt>> {
  try {
    const { supabase, userId } = await requireUser();
    const file = formData.get("file") as File | null;
    if (!file) return { error: "No file provided." };
    if (file.size > 8 * 1024 * 1024) {
      return { error: "File is too large (max 8MB)." };
    }
    if (!isAcceptedReceiptFile(file.type)) {
      return { error: "Please upload an image or PDF file." };
    }

    const { data: categories } = await supabase
      .from("categories")
      .select("name")
      .eq("user_id", userId);
    const categoryNames = (categories ?? []).map((c) => c.name as string);

    const buffer = Buffer.from(await file.arrayBuffer());
    const base64 = buffer.toString("base64");

    const extracted = await extractReceipt(base64, file.type, categoryNames);

    // Persist a record of the upload for auditability.
    const sourceType = (formData.get("sourceType") as SourceType) || "receipt";
    await supabase.from("receipt_uploads").insert({
      user_id: userId,
      file_name: file.name,
      mime_type: file.type,
      source_type: sourceType,
      extracted_data: extracted as unknown as Record<string, unknown>,
      status: "processed",
    });

    return { data: extracted };
  } catch (e) {
    return {
      error:
        e instanceof Error
          ? `Extraction failed: ${e.message}`
          : "Extraction failed. Please enter details manually.",
    };
  }
}
