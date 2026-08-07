import { useMemo, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  computeAttendanceSummary,
  getAttendanceByDate,
  getAttendanceByMonth,
  getAttendanceByStudent,
} from "../api/attendance";
import { getStudents } from "../api/students";
import { AttendanceStatusBadge } from "../components/StatusBadge";
import { CLASS_GRADES } from "../types";
import type { AttendanceRecord, Student } from "../types";

type Tab = "day" | "month" | "student";

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function AttendanceHistoryPage() {
  const [tab, setTab] = useState<Tab>("day");

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold text-slate-900">Attendance History</h1>

      <div className="flex gap-1 rounded-lg bg-slate-100 p-1">
        {(["day", "month", "student"] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`flex-1 rounded-md py-1.5 text-sm font-medium capitalize transition ${
              tab === t ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"
            }`}
          >
            By {t}
          </button>
        ))}
      </div>

      {tab === "day" && <ByDayView />}
      {tab === "month" && <ByMonthView />}
      {tab === "student" && <ByStudentView />}
    </div>
  );
}

function ByDayView() {
  const [date, setDate] = useState(todayIso());
  const [classGrade, setClassGrade] = useState<number | "">("");

  const { data, isLoading } = useQuery({
    queryKey: ["attendance", "day", date, classGrade],
    queryFn: () => getAttendanceByDate(date, classGrade ? Number(classGrade) : undefined),
  });

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
        />
        <ClassSelect value={classGrade} onChange={setClassGrade} />
      </div>
      {isLoading ? (
        <p className="text-sm text-slate-500">Loading…</p>
      ) : !data || data.length === 0 ? (
        <p className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
          No attendance recorded for this date.
        </p>
      ) : (
        <div className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white">
          {data.map((a) => (
            <div key={a.id} className="flex items-center justify-between px-4 py-3">
              <span className="text-sm font-medium text-slate-900">
                {a.student.name} <span className="text-xs text-slate-400">Class {a.student.classGrade}</span>
              </span>
              <AttendanceStatusBadge status={a.status} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ByMonthView() {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [classGrade, setClassGrade] = useState<number | "">("");

  const { data, isLoading } = useQuery({
    queryKey: ["attendance", "month", year, month, classGrade],
    queryFn: () => getAttendanceByMonth(year, month, classGrade ? Number(classGrade) : undefined),
  });

  const perStudent = useMemo(() => {
    if (!data) return [];
    const grouped = new Map<string, { student: Student; records: AttendanceRecord[] }>();
    for (const record of data) {
      if (!grouped.has(record.studentId)) {
        grouped.set(record.studentId, { student: record.student, records: [] });
      }
      grouped.get(record.studentId)!.records.push(record);
    }
    return [...grouped.values()]
      .map(({ student, records }) => ({ student, summary: computeAttendanceSummary(records) }))
      .sort((a, b) => a.student.name.localeCompare(b.student.name));
  }, [data]);

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row">
        <select
          value={month}
          onChange={(e) => setMonth(Number(e.target.value))}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
        >
          {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
            <option key={m} value={m}>
              {new Date(2000, m - 1, 1).toLocaleString("en-US", { month: "long" })}
            </option>
          ))}
        </select>
        <select
          value={year}
          onChange={(e) => setYear(Number(e.target.value))}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
        >
          {[now.getFullYear() - 1, now.getFullYear()].map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>
        <ClassSelect value={classGrade} onChange={setClassGrade} />
      </div>

      {isLoading ? (
        <p className="text-sm text-slate-500">Loading…</p>
      ) : perStudent.length === 0 ? (
        <p className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
          No attendance recorded for this month.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-2">Student</th>
                <th className="px-4 py-2">Present</th>
                <th className="px-4 py-2">Absent</th>
                <th className="px-4 py-2">Leave</th>
                <th className="px-4 py-2">%</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {perStudent.map(({ student, summary }) => (
                <tr key={student.id}>
                  <td className="px-4 py-2 font-medium text-slate-900">{student.name}</td>
                  <td className="px-4 py-2">{summary.present}</td>
                  <td className="px-4 py-2">{summary.absent}</td>
                  <td className="px-4 py-2">{summary.leave}</td>
                  <td className="px-4 py-2">{summary.percentage}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function ByStudentView() {
  const [studentId, setStudentId] = useState<string>("");
  const { data: students } = useQuery({ queryKey: ["students", "all"], queryFn: () => getStudents() });
  const { data: records } = useQuery({
    queryKey: ["attendance", "student", studentId],
    queryFn: () => getAttendanceByStudent(studentId),
    enabled: Boolean(studentId),
  });

  const summary = records ? computeAttendanceSummary(records) : null;

  return (
    <div className="space-y-3">
      <select
        value={studentId}
        onChange={(e) => setStudentId(e.target.value)}
        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
      >
        <option value="">Select a student…</option>
        {(students ?? []).map((s) => (
          <option key={s.id} value={s.id}>
            {s.name} (Class {s.classGrade})
          </option>
        ))}
      </select>

      {summary && (
        <div className="grid grid-cols-4 gap-2 rounded-xl border border-slate-200 bg-white p-4 text-center">
          <MiniStat label="Total" value={summary.totalClasses} />
          <MiniStat label="Present" value={summary.present} />
          <MiniStat label="Absent" value={summary.absent} />
          <MiniStat label="%" value={`${summary.percentage}%`} />
        </div>
      )}

      {records && records.length > 0 && (
        <div className="max-h-96 divide-y divide-slate-200 overflow-y-auto rounded-xl border border-slate-200 bg-white">
          {records.map((r) => (
            <div key={r.id} className="flex items-center justify-between px-4 py-2.5">
              <span className="text-sm text-slate-600">{r.date}</span>
              <AttendanceStatusBadge status={r.status} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ClassSelect({ value, onChange }: { value: number | ""; onChange: (v: number | "") => void }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value ? Number(e.target.value) : "")}
      className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
    >
      <option value="">All Classes</option>
      {CLASS_GRADES.map((c) => (
        <option key={c} value={c}>
          Class {c}
        </option>
      ))}
    </select>
  );
}

function MiniStat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div>
      <p className="text-base font-semibold text-slate-900">{value}</p>
      <p className="text-[11px] text-slate-500">{label}</p>
    </div>
  );
}
