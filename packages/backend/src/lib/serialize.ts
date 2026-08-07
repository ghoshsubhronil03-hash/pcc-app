import type { FeeRecord, Payment, Quarter, Student } from "../generated/prisma/client.js";

// Shared helpers for converting Prisma's wire format (Decimal -> string, DateTime -> full
// ISO timestamp) into the plain numbers / YYYY-MM-DD date strings the frontend types expect.

export function toDateOnly(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function serializeStudent(student: Student) {
  return {
    ...student,
    dateOfJoining: toDateOnly(student.dateOfJoining),
    quarterlyFeeAmount: Number(student.quarterlyFeeAmount),
  };
}

export function serializeQuarter(quarter: Quarter) {
  return {
    ...quarter,
    startDate: toDateOnly(quarter.startDate),
    endDate: toDateOnly(quarter.endDate),
  };
}

export function serializePayment(payment: Payment) {
  return {
    ...payment,
    amount: Number(payment.amount),
    paymentDate: toDateOnly(payment.paymentDate),
  };
}

type FeeRecordWithDetails = FeeRecord & { student: Student; quarter: Quarter; payments: Payment[] };

export function serializeFeeRecordWithDetails(record: FeeRecordWithDetails) {
  return {
    ...record,
    amountDue: Number(record.amountDue),
    amountPaidCache: Number(record.amountPaidCache),
    student: serializeStudent(record.student),
    quarter: serializeQuarter(record.quarter),
    payments: record.payments.map(serializePayment),
  };
}
