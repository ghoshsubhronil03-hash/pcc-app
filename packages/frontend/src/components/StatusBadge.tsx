import type { AttendanceStatus, FeeStatus, StudentStatus } from "../types";

const feeStyles: Record<FeeStatus, string> = {
  PAID: "bg-emerald-100 text-emerald-800",
  PARTIALLY_PAID: "bg-amber-100 text-amber-800",
  PENDING: "bg-rose-100 text-rose-800",
};

const feeLabels: Record<FeeStatus, string> = {
  PAID: "Paid",
  PARTIALLY_PAID: "Partially Paid",
  PENDING: "Pending",
};

export function FeeStatusBadge({ status }: { status: FeeStatus }) {
  return (
    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${feeStyles[status]}`}>
      {feeLabels[status]}
    </span>
  );
}

const attendanceStyles: Record<AttendanceStatus, string> = {
  PRESENT: "bg-emerald-100 text-emerald-800",
  ABSENT: "bg-rose-100 text-rose-800",
  LEAVE: "bg-sky-100 text-sky-800",
};

const attendanceLabels: Record<AttendanceStatus, string> = {
  PRESENT: "Present",
  ABSENT: "Absent",
  LEAVE: "Leave",
};

export function AttendanceStatusBadge({ status }: { status: AttendanceStatus }) {
  return (
    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${attendanceStyles[status]}`}>
      {attendanceLabels[status]}
    </span>
  );
}

const studentStatusStyles: Record<StudentStatus, string> = {
  ACTIVE: "bg-emerald-100 text-emerald-800",
  INACTIVE: "bg-slate-200 text-slate-600",
};

export function StudentStatusBadge({ status }: { status: StudentStatus }) {
  return (
    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${studentStatusStyles[status]}`}>
      {status === "ACTIVE" ? "Active" : "Inactive"}
    </span>
  );
}
