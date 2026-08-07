import { apiFetch } from "./httpClient";
import type { Quarter } from "../types";

export async function getQuarters(): Promise<Quarter[]> {
  return apiFetch<Quarter[]>("/quarters");
}

export interface CreateQuarterInput {
  label: string;
  startDate: string;
  endDate: string;
}

export async function createQuarter(
  input: CreateQuarterInput,
): Promise<{ quarter: Quarter; generatedCount: number }> {
  return apiFetch("/quarters", {
    method: "POST",
    body: JSON.stringify(input),
  });
}
