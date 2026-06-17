import type { PaymentMethod, SourceType } from "@/lib/types";

export const PAYMENT_METHODS: { value: PaymentMethod; label: string }[] = [
  { value: "cash", label: "Cash" },
  { value: "card", label: "Card" },
  { value: "upi", label: "UPI" },
  { value: "netbanking", label: "Net Banking" },
  { value: "wallet", label: "Wallet" },
  { value: "other", label: "Other" },
];

export const SOURCE_TYPES: { value: SourceType; label: string }[] = [
  { value: "manual", label: "Manual" },
  { value: "receipt", label: "Receipt" },
  { value: "invoice", label: "Invoice" },
  { value: "bill", label: "Bill" },
  { value: "upi_screenshot", label: "UPI Screenshot" },
  { value: "other", label: "Other" },
];

export const DEFAULT_PAGE_SIZE = 10;
