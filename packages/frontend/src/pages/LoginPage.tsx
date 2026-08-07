import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { login, setupPassword } from "../api/auth";

export function LoginPage({ isSetUp }: { isSetUp: boolean }) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: () => (isSetUp ? login(password) : setupPassword(password)),
    onSuccess: () => {
      // App.tsx re-renders based on this query — invalidating it is what flips the app
      // from the Login screen to the real routes, no manual navigation needed.
      queryClient.invalidateQueries({ queryKey: ["auth", "status"] });
    },
  });

  return (
    <div className="flex min-h-dvh items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-6 flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-sm font-bold text-white">
            PC
          </div>
          <span className="text-lg font-semibold text-slate-900">PCC App</span>
        </div>

        <h1 className="mb-1 text-lg font-semibold text-slate-900">
          {isSetUp ? "Log in" : "Set up admin password"}
        </h1>
        <p className="mb-4 text-sm text-slate-500">
          {isSetUp
            ? "Enter the admin password to continue."
            : "One-time setup — choose a password to protect this app."}
        </p>

        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            setFormError(null);
            if (!isSetUp && password !== confirm) {
              setFormError("Passwords don't match.");
              return;
            }
            mutation.mutate();
          }}
        >
          <input
            type="password"
            required
            minLength={4}
            autoFocus
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-base focus:border-slate-500 focus:outline-none"
          />
          {!isSetUp && (
            <input
              type="password"
              required
              minLength={4}
              placeholder="Confirm password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-base focus:border-slate-500 focus:outline-none"
            />
          )}

          {(formError || mutation.error) && (
            <p className="text-sm text-rose-600">{formError ?? (mutation.error as Error).message}</p>
          )}

          <button
            type="submit"
            disabled={mutation.isPending}
            className="w-full rounded-lg bg-slate-900 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
          >
            {mutation.isPending ? "Please wait…" : isSetUp ? "Log In" : "Set Password"}
          </button>
        </form>
      </div>
    </div>
  );
}
