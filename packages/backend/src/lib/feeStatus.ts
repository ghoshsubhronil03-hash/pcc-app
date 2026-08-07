export type FeeStatus = "PAID" | "PARTIALLY_PAID" | "PENDING";

// Same logic as computeFeeStatus() on the frontend. Worth naming explicitly here rather
// than inlining it, since the dashboard route (unlike the other fee-record routes) computes
// status server-side — the frontend just displays the pre-built summary rather than deriving
// it itself. A small, known duplication across the client/server boundary, acceptable at this
// scale; a bigger app might centralize it in a shared package instead.
export function computeFeeStatus(amountDue: number, amountPaidCache: number): FeeStatus {
  if (amountPaidCache <= 0) return "PENDING";
  if (amountPaidCache >= amountDue) return "PAID";
  return "PARTIALLY_PAID";
}
