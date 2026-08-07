import type {
  AttendanceRecord,
  FeeRecord,
  Payment,
  Quarter,
  Student,
} from "../types";

function id(): string {
  return crypto.randomUUID();
}

function isoDate(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString().slice(0, 10);
}

/** Simulated network latency so swapping to a real fetch later doesn't change perceived behavior. */
export function delay<T>(value: T, ms = 200): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(value), ms));
}

const FIRST_NAMES = [
  "Aarav", "Vivaan", "Aditya", "Vihaan", "Arjun", "Sai", "Reyansh", "Krishna",
  "Ishaan", "Rohan", "Ananya", "Diya", "Saanvi", "Aadhya", "Kiara", "Myra",
  "Anika", "Riya", "Pari", "Navya",
];
const LAST_NAMES = [
  "Sharma", "Verma", "Gupta", "Iyer", "Nair", "Reddy", "Patel", "Singh",
  "Das", "Mukherjee", "Rao", "Menon", "Joshi", "Kulkarni", "Chatterjee",
];

let studentSeq = 1;
function makeStudent(classGrade: number, status: Student["status"], daysAgoJoined: number): Student {
  const first = FIRST_NAMES[studentSeq % FIRST_NAMES.length];
  const last = LAST_NAMES[(studentSeq * 3) % LAST_NAMES.length];
  const parentFirst = FIRST_NAMES[(studentSeq * 5) % FIRST_NAMES.length];
  studentSeq++;
  return {
    id: id(),
    name: `${first} ${last}`,
    classGrade,
    parentName: `${parentFirst} ${last}`,
    contactNumber: `9${String(700000000 + studentSeq * 137).slice(0, 9)}`,
    dateOfJoining: isoDate(daysAgoJoined),
    status,
    quarterlyFeeAmount: [2500, 3000, 3500, 4000][classGrade % 4] ?? 3000,
    createdAt: isoDate(daysAgoJoined),
    updatedAt: isoDate(daysAgoJoined),
  };
}

export const students: Student[] = [
  ...[6, 6, 6, 7, 7, 7, 8, 8, 8, 9, 9, 9, 10, 10, 10].map((cls, i) =>
    makeStudent(cls, "ACTIVE", 200 - i * 3),
  ),
  makeStudent(7, "INACTIVE", 260),
  makeStudent(9, "INACTIVE", 300),
];

const now = new Date();
function quarterBounds(monthsAgoStart: number): { start: string; end: string; label: string } {
  const start = new Date(now.getFullYear(), now.getMonth() - monthsAgoStart, 1);
  const end = new Date(start.getFullYear(), start.getMonth() + 3, 0);
  const label = `${start.toLocaleString("en-US", { month: "short" })}–${end.toLocaleString("en-US", { month: "short" })} ${end.getFullYear()}`;
  return { start: start.toISOString().slice(0, 10), end: end.toISOString().slice(0, 10), label };
}

const prevQ = quarterBounds(3);
const activeQ = quarterBounds(0);

export const quarters: Quarter[] = [
  { id: id(), label: prevQ.label, startDate: prevQ.start, endDate: prevQ.end, isActive: false, createdAt: prevQ.start },
  { id: id(), label: activeQ.label, startDate: activeQ.start, endDate: activeQ.end, isActive: true, createdAt: activeQ.start },
];

export const feeRecords: FeeRecord[] = [];
export const payments: Payment[] = [];

const activeStudents = students.filter((s) => s.status === "ACTIVE");

for (const quarter of quarters) {
  activeStudents.forEach((student, i) => {
    const record: FeeRecord = {
      id: id(),
      studentId: student.id,
      quarterId: quarter.id,
      amountDue: student.quarterlyFeeAmount,
      amountPaidCache: 0,
      createdAt: quarter.createdAt,
      updatedAt: quarter.createdAt,
    };
    feeRecords.push(record);

    // Seed a realistic mix: fully paid, partially paid, pending.
    const bucket = i % 3;
    if (quarter.isActive) {
      if (bucket === 0) {
        const p: Payment = {
          id: id(),
          feeRecordId: record.id,
          amount: student.quarterlyFeeAmount,
          paymentDate: isoDate(10),
          method: "UPI",
          createdAt: isoDate(10),
        };
        payments.push(p);
        record.amountPaidCache = p.amount;
      } else if (bucket === 1) {
        const partial = Math.round(student.quarterlyFeeAmount / 2 / 50) * 50;
        const p: Payment = {
          id: id(),
          feeRecordId: record.id,
          amount: partial,
          paymentDate: isoDate(15),
          method: "Cash",
          note: "First installment",
          createdAt: isoDate(15),
        };
        payments.push(p);
        record.amountPaidCache = partial;
      }
      // bucket === 2 stays fully pending
    } else {
      // previous quarter: everyone paid in full (historical record)
      const p: Payment = {
        id: id(),
        feeRecordId: record.id,
        amount: student.quarterlyFeeAmount,
        paymentDate: isoDate(100),
        method: "Cash",
        createdAt: isoDate(100),
      };
      payments.push(p);
      record.amountPaidCache = p.amount;
    }
  });
}

export const attendanceRecords: AttendanceRecord[] = [];

// Seed the last 15 weekdays of attendance for active students.
function lastNWeekdays(n: number): string[] {
  const dates: string[] = [];
  const d = new Date();
  while (dates.length < n) {
    if (d.getDay() !== 0 && d.getDay() !== 6) {
      dates.push(d.toISOString().slice(0, 10));
    }
    d.setDate(d.getDate() - 1);
  }
  return dates.reverse();
}

const seedDates = lastNWeekdays(15);
activeStudents.forEach((student, i) => {
  seedDates.forEach((date, di) => {
    // Sprinkle in some absences/leaves so summaries look real.
    let status: AttendanceRecord["status"] = "PRESENT";
    if ((i + di) % 9 === 0) status = "ABSENT";
    else if ((i + di) % 13 === 0) status = "LEAVE";
    attendanceRecords.push({
      id: id(),
      studentId: student.id,
      date,
      status,
      createdAt: date,
      updatedAt: date,
    });
  });
});

export function recomputeAmountPaidCache(feeRecordId: string): void {
  const record = feeRecords.find((f) => f.id === feeRecordId);
  if (!record) return;
  record.amountPaidCache = payments
    .filter((p) => p.feeRecordId === feeRecordId)
    .reduce((sum, p) => sum + p.amount, 0);
  record.updatedAt = new Date().toISOString();
}
