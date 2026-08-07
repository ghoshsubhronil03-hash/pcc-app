import type { ReactNode } from "react";
import { Link } from "react-router-dom";

interface StatCardProps {
  label: string;
  value: ReactNode;
  sublabel?: string;
  to?: string;
  tone?: "default" | "warning" | "success";
}

const toneClasses: Record<NonNullable<StatCardProps["tone"]>, string> = {
  default: "border-slate-200",
  warning: "border-amber-300 bg-amber-50",
  success: "border-emerald-300 bg-emerald-50",
};

export function StatCard({ label, value, sublabel, to, tone = "default" }: StatCardProps) {
  const content = (
    <div
      className={`flex h-full min-h-[112px] flex-col justify-between rounded-xl border bg-white p-4 shadow-sm ${toneClasses[tone]}`}
    >
      <div>
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <p className="mt-1 text-2xl font-semibold text-slate-900">{value}</p>
      </div>
      <p className="mt-0.5 text-xs text-slate-500">{sublabel || " "}</p>
    </div>
  );

  if (to) {
    return (
      <Link to={to} className="block h-full transition hover:-translate-y-0.5 hover:shadow-md">
        {content}
      </Link>
    );
  }
  return content;
}
