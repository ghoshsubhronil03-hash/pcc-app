import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { getDashboardSummary } from "../api/dashboard";
import { StatCard } from "../components/StatCard";
import { FeeStatusBadge } from "../components/StatusBadge";

export function DashboardPage() {
  const { data, isLoading } = useQuery({ queryKey: ["dashboard"], queryFn: getDashboardSummary });

  if (isLoading || !data) {
    return <p className="text-sm text-slate-500">Loading dashboard…</p>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Dashboard</h1>
        {data.activeQuarter && (
          <p className="text-sm text-slate-500">Current quarter: {data.activeQuarter.label}</p>
        )}
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Link
          to="/attendance"
          className="flex-1 rounded-xl bg-slate-900 px-4 py-3 text-center text-sm font-semibold text-white hover:bg-slate-800"
        >
          Mark Today's Attendance
        </Link>
        <Link
          to="/fees"
          className="flex-1 rounded-xl border border-slate-300 bg-white px-4 py-3 text-center text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          Record a Payment
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        <StatCard label="Active Students" value={data.totalActiveStudents} to="/students" />
        <StatCard
          label="Fees Collected"
          value={`₹${data.feesCollectedThisQuarter.toLocaleString("en-IN")}`}
          sublabel="This quarter"
          to="/fees"
          tone="success"
        />
        <StatCard
          label="Fees Outstanding"
          value={`₹${data.feesOutstandingThisQuarter.toLocaleString("en-IN")}`}
          sublabel="This quarter"
          to="/fees"
          tone="warning"
        />
        <StatCard
          label="Students with Pending Fees"
          value={data.studentsWithPendingFees.length}
          to="/fees"
          tone={data.studentsWithPendingFees.length > 0 ? "warning" : "default"}
        />
        <StatCard
          label="Today's Attendance"
          value={`${data.todayAttendance.present}/${data.todayAttendance.total}`}
          sublabel={
            data.todayAttendance.notMarked > 0
              ? `${data.todayAttendance.notMarked} not marked yet`
              : "All marked"
          }
          to="/attendance"
        />
        <StatCard
          label="Overall Attendance %"
          value={`${data.overallAttendancePercentage}%`}
          to="/attendance/history"
        />
      </div>

      <div>
        <h2 className="mb-2 text-sm font-semibold text-slate-700">Students by Class</h2>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          {data.studentsByClass.map((c) => (
            <Link
              key={c.classGrade}
              to={`/students?classGrade=${c.classGrade}`}
              className="rounded-lg border border-slate-200 bg-white p-3 text-center hover:bg-slate-50"
            >
              <p className="text-xs text-slate-500">Class {c.classGrade}</p>
              <p className="text-lg font-semibold text-slate-900">{c.count}</p>
            </Link>
          ))}
        </div>
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-700">Students with Pending Fees</h2>
          <Link to="/fees" className="text-xs font-medium text-slate-500 hover:text-slate-800">
            View all →
          </Link>
        </div>
        {data.studentsWithPendingFees.length === 0 ? (
          <p className="rounded-lg border border-dashed border-slate-300 p-4 text-sm text-slate-500">
            Everyone's paid up for this quarter 🎉
          </p>
        ) : (
          <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
            {data.studentsWithPendingFees.slice(0, 6).map(({ student, feeRecord }) => (
              <Link
                key={student.id}
                to={`/students/${student.id}`}
                className="flex items-center justify-between px-4 py-3 hover:bg-slate-50"
              >
                <div>
                  <p className="text-sm font-medium text-slate-900">{student.name}</p>
                  <p className="text-xs text-slate-500">Class {student.classGrade}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm text-slate-600">
                    ₹{feeRecord.amountDue - feeRecord.amountPaidCache} due
                  </span>
                  <FeeStatusBadge status={feeRecord.status} />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
