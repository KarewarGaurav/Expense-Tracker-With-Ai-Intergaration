/**
 * Database row types mirroring the Supabase schema in supabase/schema.sql.
 * Keep in sync with the SQL migration.
 */

export type PaymentMethod =
  | "cash"
  | "card"
  | "upi"
  | "netbanking"
  | "wallet"
  | "other";

export type SourceType =
  | "manual"
  | "receipt"
  | "invoice"
  | "bill"
  | "upi_screenshot"
  | "other";

export type TransactionType = "expense" | "income";

export interface ProfileRow {
  id: string;
  email: string | null;
  full_name: string | null;
  currency: string;
  created_at: string;
  updated_at: string;
}

export interface CategoryRow {
  id: string;
  user_id: string;
  name: string;
  icon: string;
  color: string;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export interface TransactionRow {
  id: string;
  user_id: string;
  category_id: string | null;
  amount: number;
  type: TransactionType;
  merchant_name: string | null;
  txn_date: string;
  notes: string | null;
  payment_method: PaymentMethod;
  source_type: SourceType;
  invoice_number: string | null;
  receipt_upload_id: string | null;
  ai_suggested_category: string | null;
  ai_confidence: number | null;
  needs_review: boolean;
  created_at: string;
  updated_at: string;
}

export interface ReceiptUploadRow {
  id: string;
  user_id: string;
  transaction_id: string | null;
  storage_path: string | null;
  file_name: string | null;
  mime_type: string | null;
  source_type: SourceType;
  extracted_data: Record<string, unknown> | null;
  status: string;
  created_at: string;
}

export interface AiInsightRow {
  id: string;
  user_id: string;
  period: string;
  title: string;
  body: string;
  severity: string;
  metric: Record<string, unknown> | null;
  created_at: string;
}

export interface ChatHistoryRow {
  id: string;
  user_id: string;
  role: "user" | "assistant";
  content: string;
  context: Record<string, unknown> | null;
  created_at: string;
}

/** Transaction joined with its category (used in list/detail views). */
export interface TransactionWithCategory extends TransactionRow {
  category: Pick<CategoryRow, "id" | "name" | "icon" | "color"> | null;
}
