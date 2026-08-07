import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createQuarter, getQuarters } from "../api/quarters";
import { changePassword, logout } from "../api/auth";
import { useToast } from "../lib/toast";

function defaultQuarterDates(): { label: string; startDate: string; endDate: string } {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  const end = new Date(start.getFullYear(), start.getMonth() + 3, 0);
  const label = `${start.toLocaleString("en-US", { month: "short" })}–${end.toLocaleString("en-US", { month: "short" })} ${end.getFullYear()}`;
  return { label, startDate: start.toISOString().slice(0, 10), endDate: end.toISOString().slice(0, 10) };
}

export function SettingsPage() {
  const { data: quarters } = useQuery({ queryKey: ["quarters"], queryFn: getQuarters });
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const [form, setForm] = useState(defaultQuarterDates());
  const [showQuarterForm, setShowQuarterForm] = useState(false);

  const mutation = useMutation({
    mutationFn: () => createQuarter(form),
    onSuccess: ({ generatedCount }) => {
      queryClient.invalidateQueries({ queryKey: ["quarters"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["feeRecords"] });
      showToast(`Quarter created — generated ${generatedCount} fee records`);
      setShowQuarterForm(false);
      setForm(defaultQuarterDates());
    },
    onError: (error: Error) => {
      showToast(error.message);
    },
  });

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");

  const passwordMutation = useMutation({
    mutationFn: () => changePassword(currentPassword, newPassword),
    onSuccess: () => {
      showToast("Password updated");
      setCurrentPassword("");
      setNewPassword("");
    },
    onError: (error: Error) => {
      showToast(error.message);
    },
  });

  const logoutMutation = useMutation({
    mutationFn: logout,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["auth", "status"] });
    },
  });

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <h1 className="text-xl font-semibold text-slate-900">Settings</h1>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-700">Quarters</h2>
          <button
            onClick={() => setShowQuarterForm((v) => !v)}
            className="text-xs font-medium text-slate-500 underline hover:text-slate-800"
          >
            {showQuarterForm ? "Cancel" : "+ New Quarter"}
          </button>
        </div>

        {showQuarterForm && (
          <form
            className="mb-4 space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-3"
            onSubmit={(e) => {
              e.preventDefault();
              mutation.mutate();
            }}
          >
            <div>
              <label className="block text-xs font-medium text-slate-600">Label</label>
              <input
                type="text"
                required
                value={form.label}
                onChange={(e) => setForm({ ...form, label: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-slate-500 focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-medium text-slate-600">Start date</label>
                <input
                  type="date"
                  required
                  value={form.startDate}
                  onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-slate-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600">End date</label>
                <input
                  type="date"
                  required
                  value={form.endDate}
                  onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-slate-500 focus:outline-none"
                />
              </div>
            </div>
            <p className="text-xs text-slate-500">
              Creating a quarter generates a pending fee record for every active student, using their
              quarterly fee amount, and sets it as the current quarter.
            </p>
            <button
              type="submit"
              disabled={mutation.isPending}
              className="w-full rounded-lg bg-slate-900 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {mutation.isPending ? "Creating…" : "Create Quarter"}
            </button>
          </form>
        )}

        <ul className="divide-y divide-slate-100">
          {(quarters ?? []).map((q) => (
            <li key={q.id} className="flex items-center justify-between py-2 text-sm">
              <span className="text-slate-700">{q.label}</span>
              {q.isActive && (
                <span className="rounded-full bg-slate-900 px-2 py-0.5 text-[11px] font-medium text-white">
                  Current
                </span>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="mb-3 text-sm font-semibold text-slate-700">Admin Password</h2>
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            passwordMutation.mutate();
          }}
        >
          <input
            type="password"
            required
            minLength={4}
            placeholder="Current password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
          />
          <input
            type="password"
            required
            minLength={4}
            placeholder="New password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={passwordMutation.isPending}
            className="w-full rounded-lg bg-slate-900 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
          >
            {passwordMutation.isPending ? "Updating…" : "Update Password"}
          </button>
        </form>
      </section>

      <button
        onClick={() => logoutMutation.mutate()}
        disabled={logoutMutation.isPending}
        className="w-full rounded-lg border border-slate-300 bg-white py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
      >
        {logoutMutation.isPending ? "Logging out…" : "Log Out"}
      </button>
    </div>
  );
}
