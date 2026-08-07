import { useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { getStudent, updateStudent } from "../api/students";
import { getFeeRecordsByStudent } from "../api/feeRecords";
import { getAttendanceByStudent, computeAttendanceSummary } from "../api/attendance";
import { FeeStatusBadge, AttendanceStatusBadge, StudentStatusBadge } from "../components/StatusBadge";
import { RecordPaymentModal } from "../components/RecordPaymentModal";
import { useToast } from "../lib/toast";
import type { FeeRecordWithDetails } from "../types";

export function StudentDetailPage() {
  const { id = "" } = useParams();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const [paymentTarget, setPaymentTarget] = useState<FeeRecordWithDetails | null>(null);

  const { data: student, isLoading: studentLoading } = useQuery({
    queryKey: ["students", id],
    queryFn: () => getStudent(id),
  });

  const statusMutation = useMutation({
    mutationFn: () => {
      const { id: _omit, createdAt, updatedAt, ...rest } = student!;
      const nextStatus = student!.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
      return updateStudent(id, { ...rest, status: nextStatus });
    },
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ["students"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      showToast(
        updated.status === "INACTIVE"
          ? `${updated.name} marked Inactive — no longer counted for new fees or attendance`
          : `${updated.name} marked Active again`,
      );
    },
  });

  const { data: feeRecords } = useQuery({
    queryKey: ["students", id, "feeRecords"],
    queryFn: () => getFeeRecordsByStudent(id),
  });

  const { data: attendance } = useQuery({
    queryKey: ["students", id, "attendance"],
    queryFn: () => getAttendanceByStudent(id),
  });

  if (studentLoading || !student) {
    return <p className="text-sm text-slate-500">Loading…</p>;
  }

  const summary = attendance ? computeAttendanceSummary(attendance) : null;
  const outstandingRecord = feeRecords?.find((r) => r.status !== "PAID");
  const totalOutstanding = (feeRecords ?? [])
    .filter((r) => r.status !== "PAID")
    .reduce((sum, r) => sum + (r.amountDue - r.amountPaidCache), 0);

  function copyReminder() {
    if (!outstandingRecord) return;
    const message = `Dear parent, a fee of ₹${totalOutstanding} is pending for ${student!.name} for ${outstandingRecord.quarter.label}. Kindly clear at your earliest convenience.`;
    navigator.clipboard.writeText(message);
    showToast("Reminder message copied to clipboard");
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">{student.name}</h1>
          <p className="text-sm text-slate-500">
            Class {student.classGrade} · Joined {student.dateOfJoining}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => statusMutation.mutate()}
            disabled={statusMutation.isPending}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            {statusMutation.isPending
              ? "Updating…"
              : student.status === "ACTIVE"
                ? "Mark Inactive"
                : "Mark Active"}
          </button>
          <Link
            to={`/students/${id}/edit`}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Edit
          </Link>
        </div>
      </div>

      {student.status === "INACTIVE" && (
        <p className="rounded-lg border border-slate-200 bg-slate-100 px-3 py-2 text-xs text-slate-600">
          This student is marked Inactive — excluded from new quarter fee generation and attendance
          rosters, but their fee and attendance history below stays fully visible.
        </p>
      )}

      <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2 md:grid-cols-4">
        <Field label="Status">
          <StudentStatusBadge status={student.status} />
        </Field>
        <Field label="Parent / Guardian">{student.parentName}</Field>
        <Field label="Contact">{student.contactNumber}</Field>
        <Field label="Quarterly Fee">₹{student.quarterlyFeeAmount.toLocaleString("en-IN")}</Field>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        {outstandingRecord && (
          <button
            onClick={() => setPaymentTarget(outstandingRecord)}
            className="flex-1 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
          >
            Record Payment
          </button>
        )}
        {outstandingRecord && (
          <button
            onClick={copyReminder}
            className="flex-1 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Copy Reminder Message
          </button>
        )}
      </div>

      <section>
        <h2 className="mb-2 text-sm font-semibold text-slate-700">Fee History</h2>
        <div className="space-y-3">
          {(feeRecords ?? []).map((record) => (
            <div key={record.id} className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-900">{record.quarter.label}</p>
                  <p className="text-xs text-slate-500">
                    ₹{record.amountPaidCache} of ₹{record.amountDue} paid
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <FeeStatusBadge status={record.status} />
                  {record.status !== "PAID" && (
                    <button
                      onClick={() => setPaymentTarget(record)}
                      className="text-xs font-medium text-slate-500 underline hover:text-slate-800"
                    >
                      Add payment
                    </button>
                  )}
                </div>
              </div>
              {record.payments.length > 0 && (
                <ul className="mt-3 space-y-1 border-t border-slate-100 pt-3">
                  {record.payments.map((p) => (
                    <li key={p.id} className="flex justify-between text-xs text-slate-500">
                      <span>
                        {p.paymentDate} · {p.method}
                        {p.note ? ` · ${p.note}` : ""}
                      </span>
                      <span className="font-medium text-slate-700">₹{p.amount}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-2 text-sm font-semibold text-slate-700">Attendance</h2>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          {summary && (
            <div className="mb-3 grid grid-cols-4 gap-3 text-center">
              <MiniStat label="Total" value={summary.totalClasses} />
              <MiniStat label="Present" value={summary.present} />
              <MiniStat label="Absent" value={summary.absent} />
              <MiniStat label="%" value={`${summary.percentage}%`} />
            </div>
          )}
          <ul className="max-h-64 space-y-1 overflow-y-auto border-t border-slate-100 pt-3">
            {(attendance ?? []).slice(0, 20).map((a) => (
              <li key={a.id} className="flex items-center justify-between text-xs">
                <span className="text-slate-500">{a.date}</span>
                <AttendanceStatusBadge status={a.status} />
              </li>
            ))}
          </ul>
        </div>
      </section>

      {paymentTarget && (
        <RecordPaymentModal feeRecord={paymentTarget} onClose={() => setPaymentTarget(null)} />
      )}
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <p className="text-xs font-medium text-slate-400">{label}</p>
      <p className="mt-0.5 text-sm text-slate-800">{children}</p>
    </div>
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
