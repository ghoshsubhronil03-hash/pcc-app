import { apiFetch } from "./httpClient";
import type { AttendanceRecord, AttendanceStatus, AttendanceSummary, Student } from "../types";

export interface RosterEntry {
  student: Student;
  status: AttendanceStatus | null;
}

export async function getRosterForDate(classGrade: number, date: string): Promise<RosterEntry[]> {
  return apiFetch<RosterEntry[]>(`/attendance/roster?classGrade=${classGrade}&date=${date}`);
}

export interface BulkAttendanceEntry {
  studentId: string;
  status: AttendanceStatus;
}

export async function markAttendanceBulk(date: string, records: BulkAttendanceEntry[]): Promise<void> {
  await apiFetch<void>("/attendance/bulk", {
    method: "POST",
    body: JSON.stringify({ date, records }),
  });
}

export async function getAttendanceByDate(
  date: string,
  classGrade?: number,
): Promise<(AttendanceRecord & { student: Student })[]> {
  const qs = classGrade ? `&classGrade=${classGrade}` : "";
  return apiFetch(`/attendance/by-date?date=${date}${qs}`);
}

export async function getAttendanceByMonth(
  year: number,
  month: number, // 1-12
  classGrade?: number,
): Promise<(AttendanceRecord & { student: Student })[]> {
  const qs = classGrade ? `&classGrade=${classGrade}` : "";
  return apiFetch(`/attendance/by-month?year=${year}&month=${month}${qs}`);
}

export async function getAttendanceByStudent(studentId: string): Promise<AttendanceRecord[]> {
  return apiFetch(`/attendance/by-student/${studentId}`);
}

// Pure math over already-fetched records — no backend call needed, unchanged from Phase 1.
export function computeAttendanceSummary(records: AttendanceRecord[]): AttendanceSummary {
  const present = records.filter((r) => r.status === "PRESENT").length;
  const absent = records.filter((r) => r.status === "ABSENT").length;
  const leave = records.filter((r) => r.status === "LEAVE").length;
  const denom = present + absent; // Leave excluded per confirmed business rule
  return {
    totalClasses: records.length,
    present,
    absent,
    leave,
    percentage: denom === 0 ? 0 : Math.round((present / denom) * 1000) / 10,
  };
}

export async function getAttendanceSummary(studentId: string): Promise<AttendanceSummary> {
  const records = await getAttendanceByStudent(studentId);
  return computeAttendanceSummary(records);
}
