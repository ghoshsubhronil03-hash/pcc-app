import { apiFetch } from "./httpClient";
import type { Student, StudentInput } from "../types";

export interface StudentFilters {
  search?: string;
  classGrade?: number;
  status?: Student["status"];
}

// The backend doesn't support filtering via query params yet, so we fetch the
// full list and filter client-side — identical logic to the old mock version,
// just applied to real data now instead of the in-memory array.
export async function getStudents(filters: StudentFilters = {}): Promise<Student[]> {
  const all = await apiFetch<Student[]>("/students");
  let result = all;
  if (filters.classGrade) {
    result = result.filter((s) => s.classGrade === filters.classGrade);
  }
  if (filters.status) {
    result = result.filter((s) => s.status === filters.status);
  }
  if (filters.search) {
    const q = filters.search.trim().toLowerCase();
    result = result.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.parentName.toLowerCase().includes(q) ||
        s.contactNumber.includes(q),
    );
  }
  return result;
}

export async function getStudent(studentId: string): Promise<Student | undefined> {
  try {
    return await apiFetch<Student>(`/students/${studentId}`);
  } catch {
    // Note: this swallows any failure (404, network error, server down), not just
    // "not found" — fine for now since the pages only care about the undefined case,
    // but worth knowing it's a simplification if requests start failing silently.
    return undefined;
  }
}

export async function createStudent(input: StudentInput): Promise<Student> {
  return apiFetch<Student>("/students", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function updateStudent(studentId: string, input: StudentInput): Promise<Student> {
  return apiFetch<Student>(`/students/${studentId}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}
