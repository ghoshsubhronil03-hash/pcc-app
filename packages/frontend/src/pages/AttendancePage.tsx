import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getRosterForDate, markAttendanceBulk } from "../api/attendance";
import { AttendanceStatusBadge } from "../components/StatusBadge";
import { useToast } from "../lib/toast";
import { CLASS_GRADES, type AttendanceStatus } from "../types";

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

const CYCLE: AttendanceStatus[] = ["PRESENT", "ABSENT", "LEAVE"];

export function AttendancePage() {
  const [classGrade, setClassGrade] = useState<number>(CLASS_GRADES[0]);
  const [date, setDate] = useState<string>(todayIso());
  const [draft, setDraft] = useState<Record<string, AttendanceStatus>>({});
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const { data: roster, isLoading } = useQuery({
    queryKey: ["attendance", "roster", classGrade, date],
    queryFn: () => getRosterForDate(classGrade, date),
  });

  useEffect(() => {
    if (roster) {
      const initial: Record<string, AttendanceStatus> = {};
      roster.forEach((entry) => {
        initial[entry.student.id] = entry.status ?? "PRESENT";
      });
      setDraft(initial);
    }
  }, [roster]);

  const mutation = useMutation({
    mutationFn: () =>
      markAttendanceBulk(
        date,
        Object.entries(draft).map(([studentId, status]) => ({ studentId, status })),
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["attendance"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["students"] });
      showToast(`Attendance saved for Class ${classGrade} on ${date}`);
    },
  });

  function cycleStatus(studentId: string) {
    setDraft((prev) => {
      const current = prev[studentId] ?? "PRESENT";
      const next = CYCLE[(CYCLE.indexOf(current) + 1) % CYCLE.length];
      return { ...prev, [studentId]: next };
    });
  }

  const presentCount = Object.values(draft).filter((s) => s === "PRESENT").length;

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold text-slate-900">Mark Attendance</h1>

      <div className="flex flex-col gap-2 sm:flex-row">
        <select
          value={classGrade}
          onChange={(e) => setClassGrade(Number(e.target.value))}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
        >
          {CLASS_GRADES.map((c) => (
            <option key={c} value={c}>
              Class {c}
            </option>
          ))}
        </select>
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
        />
      </div>

      <p className="text-xs text-slate-500">Tap a student to cycle Present → Absent → Leave. Defaults to Present.</p>

      {isLoading ? (
        <p className="text-sm text-slate-500">Loading roster…</p>
      ) : !roster || roster.length === 0 ? (
        <p className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
          No active students in Class {classGrade}.
        </p>
      ) : (
        <div className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white">
          {roster.map(({ student }) => {
            const status = draft[student.id] ?? "PRESENT";
            return (
              <button
                key={student.id}
                onClick={() => cycleStatus(student.id)}
                className="flex w-full items-center justify-between px-4 py-3.5 text-left hover:bg-slate-50 active:bg-slate-100"
              >
                <span className="text-sm font-medium text-slate-900">{student.name}</span>
                <AttendanceStatusBadge status={status} />
              </button>
            );
          })}
        </div>
      )}

      {roster && roster.length > 0 && (
        <div className="sticky bottom-16 flex items-center justify-between rounded-xl border border-slate-200 bg-white p-3 shadow-sm md:bottom-2">
          <span className="text-sm text-slate-600">
            {presentCount}/{roster.length} present
          </span>
          <button
            onClick={() => mutation.mutate()}
            disabled={mutation.isPending}
            className="rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
          >
            {mutation.isPending ? "Saving…" : "Save Attendance"}
          </button>
        </div>
      )}
    </div>
  );
}
