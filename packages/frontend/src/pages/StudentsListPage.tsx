import { useQuery } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import { getStudents } from "../api/students";
import { StudentStatusBadge } from "../components/StatusBadge";
import { CLASS_GRADES } from "../types";

export function StudentsListPage() {
  const [params, setParams] = useSearchParams();
  const search = params.get("search") ?? "";
  const classGrade = params.get("classGrade") ? Number(params.get("classGrade")) : undefined;
  const status = (params.get("status") as "ACTIVE" | "INACTIVE" | null) ?? undefined;

  const { data, isLoading } = useQuery({
    queryKey: ["students", { search, classGrade, status }],
    queryFn: () => getStudents({ search, classGrade, status }),
  });

  function updateParam(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-slate-900">Students</h1>
        <Link
          to="/students/new"
          className="rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white hover:bg-slate-800"
        >
          + Add Student
        </Link>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          type="text"
          placeholder="Search by name, parent, or phone…"
          defaultValue={search}
          onChange={(e) => updateParam("search", e.target.value)}
          className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
        />
        <select
          value={classGrade ?? ""}
          onChange={(e) => updateParam("classGrade", e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
        >
          <option value="">All Classes</option>
          {CLASS_GRADES.map((c) => (
            <option key={c} value={c}>
              Class {c}
            </option>
          ))}
        </select>
        <select
          value={status ?? ""}
          onChange={(e) => updateParam("status", e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
        >
          <option value="">All Statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Inactive</option>
        </select>
      </div>

      {isLoading ? (
        <p className="text-sm text-slate-500">Loading…</p>
      ) : !data || data.length === 0 ? (
        <p className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
          No students found.
        </p>
      ) : (
        <div className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white">
          {data.map((student) => (
            <Link
              key={student.id}
              to={`/students/${student.id}`}
              className="flex items-center justify-between px-4 py-3 hover:bg-slate-50"
            >
              <div>
                <p className="text-sm font-medium text-slate-900">{student.name}</p>
                <p className="text-xs text-slate-500">
                  Class {student.classGrade} · Parent: {student.parentName}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="hidden text-sm text-slate-500 sm:inline">{student.contactNumber}</span>
                <StudentStatusBadge status={student.status} />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
