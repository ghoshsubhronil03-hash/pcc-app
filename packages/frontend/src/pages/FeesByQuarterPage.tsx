import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { getQuarters } from "../api/quarters";
import { getFeeRecordsByQuarter } from "../api/feeRecords";
import { FeeStatusBadge } from "../components/StatusBadge";
import { RecordPaymentModal } from "../components/RecordPaymentModal";
import { CLASS_GRADES, type FeeRecordWithDetails, type FeeStatus } from "../types";

type StatusFilter = FeeStatus | "OUTSTANDING" | "";

export function FeesByQuarterPage() {
  const { data: quarters } = useQuery({ queryKey: ["quarters"], queryFn: getQuarters });
  const [quarterId, setQuarterId] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("");
  const [classFilter, setClassFilter] = useState<number | "">("");
  const [paymentTarget, setPaymentTarget] = useState<FeeRecordWithDetails | null>(null);

  useEffect(() => {
    if (!quarterId && quarters && quarters.length > 0) {
      setQuarterId(quarters.find((q) => q.isActive)?.id ?? quarters[0].id);
    }
  }, [quarters, quarterId]);

  const { data: records, isLoading } = useQuery({
    queryKey: ["feeRecords", "quarter", quarterId, classFilter],
    queryFn: () =>
      getFeeRecordsByQuarter(quarterId, { classGrade: classFilter ? Number(classFilter) : undefined }),
    enabled: Boolean(quarterId),
  });

  const filtered = (records ?? []).filter((r) => {
    if (statusFilter === "OUTSTANDING") return r.status !== "PAID";
    if (statusFilter) return r.status === statusFilter;
    return true;
  });

  const totalCollected = (records ?? []).reduce((sum, r) => sum + r.amountPaidCache, 0);
  const totalOutstanding = (records ?? []).reduce((sum, r) => sum + (r.amountDue - r.amountPaidCache), 0);

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold text-slate-900">Fees</h1>

      <div className="flex flex-col gap-2 sm:flex-row">
        <select
          value={quarterId}
          onChange={(e) => setQuarterId(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
        >
          {(quarters ?? []).map((q) => (
            <option key={q.id} value={q.id}>
              {q.label} {q.isActive ? "(current)" : ""}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
        >
          <option value="">All Statuses</option>
          <option value="OUTSTANDING">Pending or Partial</option>
          <option value="PAID">Paid</option>
          <option value="PARTIALLY_PAID">Partially Paid</option>
          <option value="PENDING">Pending</option>
        </select>
        <select
          value={classFilter}
          onChange={(e) => setClassFilter(e.target.value ? Number(e.target.value) : "")}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
        >
          <option value="">All Classes</option>
          {CLASS_GRADES.map((c) => (
            <option key={c} value={c}>
              Class {c}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
          <p className="text-xs text-emerald-700">Collected</p>
          <p className="text-lg font-semibold text-emerald-900">₹{totalCollected.toLocaleString("en-IN")}</p>
        </div>
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
          <p className="text-xs text-amber-700">Outstanding</p>
          <p className="text-lg font-semibold text-amber-900">₹{totalOutstanding.toLocaleString("en-IN")}</p>
        </div>
      </div>

      {isLoading ? (
        <p className="text-sm text-slate-500">Loading…</p>
      ) : filtered.length === 0 ? (
        <p className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
          No fee records match these filters.
        </p>
      ) : (
        <div className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white">
          {filtered.map((record) => (
            <div key={record.id} className="flex items-center justify-between px-4 py-3">
              <Link to={`/students/${record.student.id}`} className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-slate-900">{record.student.name}</p>
                <p className="text-xs text-slate-500">
                  Class {record.student.classGrade} · ₹{record.amountPaidCache} / ₹{record.amountDue}
                </p>
              </Link>
              <div className="flex items-center gap-3">
                <FeeStatusBadge status={record.status} />
                {record.status !== "PAID" && (
                  <button
                    onClick={() => setPaymentTarget(record)}
                    className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Record Payment
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {paymentTarget && (
        <RecordPaymentModal feeRecord={paymentTarget} onClose={() => setPaymentTarget(null)} />
      )}
    </div>
  );
}
