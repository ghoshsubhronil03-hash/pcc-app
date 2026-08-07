import { apiFetch } from "./httpClient";
import type { FeeRecord, FeeRecordWithDetails, FeeStatus } from "../types";

export function computeFeeStatus(record: FeeRecord): FeeStatus {
  if (record.amountPaidCache <= 0) return "PENDING";
  if (record.amountPaidCache >= record.amountDue) return "PAID";
  return "PARTIALLY_PAID";
}

// The backend returns the raw fee record + nested student/quarter/payments, but not a
// "status" field — same reasoning as computeAttendanceSummary: status is pure derived
// math over fields we already have, so there's no need for the server to compute it too.
function attachStatus(record: Omit<FeeRecordWithDetails, "status">): FeeRecordWithDetails {
  return { ...record, status: computeFeeStatus(record) };
}

export interface FeeRecordFilters {
  status?: FeeStatus;
  classGrade?: number;
}

export async function getFeeRecordsByQuarter(
  quarterId: string,
  filters: FeeRecordFilters = {},
): Promise<FeeRecordWithDetails[]> {
  const raw = await apiFetch<Omit<FeeRecordWithDetails, "status">[]>(
    `/fee-records?quarterId=${quarterId}`,
  );
  let result = raw.map(attachStatus);
  if (filters.status) {
    result = result.filter((r) => r.status === filters.status);
  }
  if (filters.classGrade) {
    result = result.filter((r) => r.student.classGrade === filters.classGrade);
  }
  result.sort(
    (a, b) => a.student.classGrade - b.student.classGrade || a.student.name.localeCompare(b.student.name),
  );
  return result;
}

export async function getFeeRecordsByStudent(studentId: string): Promise<FeeRecordWithDetails[]> {
  const raw = await apiFetch<Omit<FeeRecordWithDetails, "status">[]>(
    `/fee-records/by-student/${studentId}`,
  );
  return raw.map(attachStatus);
}

export async function getFeeRecord(feeRecordId: string): Promise<FeeRecordWithDetails | undefined> {
  try {
    const raw = await apiFetch<Omit<FeeRecordWithDetails, "status">>(`/fee-records/${feeRecordId}`);
    return attachStatus(raw);
  } catch {
    return undefined;
  }
}
