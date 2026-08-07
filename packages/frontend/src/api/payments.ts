import { apiFetch } from "./httpClient";
import { computeFeeStatus } from "./feeRecords";
import type { FeeRecordWithDetails } from "../types";

export interface RecordPaymentInput {
  amount: number;
  paymentDate: string;
  method?: string;
  note?: string;
}

export async function recordPayment(
  feeRecordId: string,
  input: RecordPaymentInput,
): Promise<FeeRecordWithDetails> {
  const raw = await apiFetch<Omit<FeeRecordWithDetails, "status">>(`/fee-records/${feeRecordId}/payments`, {
    method: "POST",
    body: JSON.stringify(input),
  });
  return { ...raw, status: computeFeeStatus(raw) };
}
