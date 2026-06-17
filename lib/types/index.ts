import type { PaymentMethod, SourceType, TransactionType } from "./database.types";

export * from "./database.types";

/** Result of Gemini receipt extraction. */
export interface ExtractedReceipt {
  amount: number | null;
  merchantName: string | null;
  date: string | null; // ISO yyyy-mm-dd
  invoiceNumber: string | null;
  paymentMethod: PaymentMethod | null;
  description: string | null;
  categorySuggestion: string | null;
  confidence: number; // 0..1
  lowConfidenceFields: string[];
}

/** Result of parsing a spoken sentence into a transaction (voice entry). */
export interface ParsedVoiceTransaction {
  amount: number | null;
  type: TransactionType;
  merchantName: string | null;
  category: string | null; // resolved to an allowed category name, or null
  date: string | null; // ISO yyyy-mm-dd
  paymentMethod: PaymentMethod | null;
  notes: string | null;
  /** Required fields still missing — any of: "amount", "category", "date". */
  missing: string[];
  /** A short, friendly spoken question asking for the missing info. */
  followUpQuestion: string | null;
}

/** Payload used by transaction create/update forms. */
export interface TransactionFormValues {
  amount: number;
  type: TransactionType;
  merchantName: string;
  txnDate: string;
  categoryId: string | null;
  notes: string;
  paymentMethod: PaymentMethod;
  sourceType: SourceType;
  invoiceNumber: string;
}

export interface DashboardStats {
  total: number;
  monthTotal: number;
  todayTotal: number;
  prevMonthTotal: number;
  transactionCount: number;
}

export interface CategoryBreakdown {
  categoryId: string | null;
  name: string;
  color: string;
  icon: string;
  total: number;
  count: number;
  percentage: number;
}

export interface MerchantBreakdown {
  merchant: string;
  total: number;
  count: number;
}

export interface TrendPoint {
  label: string; // e.g. "Jun" or "2026-06-01"
  total: number;
}

export interface TransactionFilters {
  search?: string;
  categoryId?: string | null;
  merchant?: string;
  paymentMethod?: PaymentMethod | "all";
  from?: string;
  to?: string;
  minAmount?: number;
  maxAmount?: number;
  page?: number;
  pageSize?: number;
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

/** A ChatGPT-style conversation thread shown in the assistant sidebar. */
export interface Conversation {
  id: string;
  title: string;
  updated_at: string;
}

export interface ApiResult<T> {
  data?: T;
  error?: string;
}
