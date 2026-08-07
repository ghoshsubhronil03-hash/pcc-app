import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useParams } from "react-router-dom";
import { createStudent, getStudent, updateStudent } from "../api/students";
import { useToast } from "../lib/toast";
import { CLASS_GRADES, type StudentInput, type StudentStatus } from "../types";

const emptyForm: StudentInput = {
  name: "",
  classGrade: 6,
  parentName: "",
  contactNumber: "",
  dateOfJoining: new Date().toISOString().slice(0, 10),
  status: "ACTIVE",
  quarterlyFeeAmount: 3000,
};

export function StudentFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const { data: existing } = useQuery({
    queryKey: ["students", id],
    queryFn: () => getStudent(id!),
    enabled: isEdit,
  });

  const [form, setForm] = useState<StudentInput>(emptyForm);

  useEffect(() => {
    if (existing) {
      const { id: _omit, createdAt, updatedAt, ...rest } = existing;
      setForm(rest);
    }
  }, [existing]);

  const mutation = useMutation({
    mutationFn: () => (isEdit ? updateStudent(id!, form) : createStudent(form)),
    onSuccess: (student) => {
      queryClient.invalidateQueries({ queryKey: ["students"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      showToast(isEdit ? "Student updated" : "Student added");
      navigate(`/students/${student.id}`);
    },
  });

  return (
    <div className="mx-auto max-w-lg space-y-4">
      <h1 className="text-xl font-semibold text-slate-900">{isEdit ? "Edit Student" : "Add Student"}</h1>

      <form
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-5"
        onSubmit={(e) => {
          e.preventDefault();
          mutation.mutate();
        }}
      >
        <div>
          <label className="block text-sm font-medium text-slate-700">Student Name</label>
          <input
            type="text"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-base focus:border-slate-500 focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium text-slate-700">Class</label>
            <select
              value={form.classGrade}
              onChange={(e) => setForm({ ...form, classGrade: Number(e.target.value) })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-base focus:border-slate-500 focus:outline-none"
            >
              {CLASS_GRADES.map((c) => (
                <option key={c} value={c}>
                  Class {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700">Status</label>
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value as StudentStatus })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-base focus:border-slate-500 focus:outline-none"
            >
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700">Parent / Guardian Name</label>
          <input
            type="text"
            required
            value={form.parentName}
            onChange={(e) => setForm({ ...form, parentName: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-base focus:border-slate-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700">Contact Number</label>
          <input
            type="tel"
            required
            value={form.contactNumber}
            onChange={(e) => setForm({ ...form, contactNumber: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-base focus:border-slate-500 focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium text-slate-700">Date of Joining</label>
            <input
              type="date"
              required
              value={form.dateOfJoining}
              onChange={(e) => setForm({ ...form, dateOfJoining: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-base focus:border-slate-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700">Quarterly Fee (₹)</label>
            <input
              type="number"
              min={0}
              required
              value={form.quarterlyFeeAmount}
              onChange={(e) => setForm({ ...form, quarterlyFeeAmount: Number(e.target.value) })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-base focus:border-slate-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex gap-2 pt-2">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="flex-1 rounded-lg border border-slate-300 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={mutation.isPending}
            className="flex-1 rounded-lg bg-slate-900 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
          >
            {mutation.isPending ? "Saving…" : isEdit ? "Save Changes" : "Add Student"}
          </button>
        </div>
      </form>
    </div>
  );
}
