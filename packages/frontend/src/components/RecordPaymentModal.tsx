import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Modal } from "./Modal";
import { recordPayment } from "../api/payments";
import { useToast } from "../lib/toast";
import type { FeeRecordWithDetails } from "../types";

interface RecordPaymentModalProps {
  feeRecord: FeeRecordWithDetails;
  onClose: () => void;
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function RecordPaymentModal({ feeRecord, onClose }: RecordPaymentModalProps) {
  const remaining = Math.max(feeRecord.amountDue - feeRecord.amountPaidCache, 0);
  const [amount, setAmount] = useState(String(remaining));
  const [paymentDate, setPaymentDate] = useState(todayIso());
  const [method, setMethod] = useState("Cash");
  const [note, setNote] = useState("");

  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const mutation = useMutation({
    mutationFn: () =>
      recordPayment(feeRecord.id, {
        amount: Number(amount),
        paymentDate,
        method,
        note: note.trim() || undefined,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["feeRecords"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["students", feeRecord.studentId, "feeRecords"] });
      showToast(`Payment of ₹${amount} recorded for ${feeRecord.student.name}`);
      onClose();
    },
  });

  return (
    <Modal title={`Record Payment — ${feeRecord.student.name}`} onClose={onClose}>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (!amount || Number(amount) <= 0) return;
          mutation.mutate();
        }}
      >
        <p className="text-sm text-slate-500">
          Due ₹{feeRecord.amountDue} · Paid so far ₹{feeRecord.amountPaidCache} · Remaining{" "}
          <span className="font-semibold text-slate-700">₹{remaining}</span>
        </p>

        <div>
          <label className="block text-sm font-medium text-slate-700">Amount (₹)</label>
          <input
            type="number"
            min={1}
            step="1"
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-base focus:border-slate-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700">Payment date</label>
          <input
            type="date"
            required
            value={paymentDate}
            onChange={(e) => setPaymentDate(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-base focus:border-slate-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700">Method</label>
          <select
            value={method}
            onChange={(e) => setMethod(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-base focus:border-slate-500 focus:outline-none"
          >
            <option>Cash</option>
            <option>UPI</option>
            <option>Bank Transfer</option>
            <option>Other</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700">Note (optional)</label>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. installment 2 of 3"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-base focus:border-slate-500 focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={mutation.isPending}
          className="w-full rounded-lg bg-slate-900 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
        >
          {mutation.isPending ? "Saving…" : "Save Payment"}
        </button>
      </form>
    </Modal>
  );
}
