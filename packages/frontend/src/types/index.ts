export type StudentStatus = "ACTIVE" | "INACTIVE";

export type AttendanceStatus = "PRESENT" | "ABSENT" | "LEAVE";

export type FeeStatus = "PAID" | "PARTIALLY_PAID" | "PENDING";

export interface Student {
  id: string;
  name: string;
  classGrade: number; // 6-10
  parentName: string;
  contactNumber: string;
  dateOfJoining: string; // ISO date
  status: StudentStatus;
  quarterlyFeeAmount: number;
  createdAt: string;
  updatedAt: string;
}

export type StudentInput = Omit<Student, "id" | "createdAt" | "updatedAt">;

export interface Quarter {
  id: string;
  label: string;
  startDate: string; // ISO date
  endDate: string; // ISO date
  isActive: boolean;
  createdAt: string;
}

export interface Payment {
  id: string;
  feeRecordId: string;
  amount: number;
  paymentDate: string; // ISO date
  method?: string;
  note?: string;
  createdAt: string;
}

export interface FeeRecord {
  id: string;
  studentId: string;
  quarterId: string;
  amountDue: number;
  amountPaidCache: number;
  createdAt: string;
  updatedAt: string;
}

export interface FeeRecordWithDetails extends FeeRecord {
  status: FeeStatus;
  student: Student;
  quarter: Quarter;
  payments: Payment[];
}

export interface AttendanceRecord {
  id: string;
  studentId: string;
  date: string; // ISO date, YYYY-MM-DD
  status: AttendanceStatus;
  createdAt: string;
  updatedAt: string;
}

export interface AttendanceSummary {
  totalClasses: number;
  present: number;
  absent: number;
  leave: number;
  percentage: number; // Present / (Present + Absent), Leave excluded
}

export interface DashboardSummary {
  totalActiveStudents: number;
  studentsByClass: { classGrade: number; count: number }[];
  feesCollectedThisQuarter: number;
  feesOutstandingThisQuarter: number;
  feesDueThisQuarterTotal: number;
  studentsWithPendingFees: { student: Student; feeRecord: FeeRecord & { status: FeeStatus } }[];
  todayAttendance: {
    present: number;
    absent: number;
    leave: number;
    notMarked: number;
    total: number;
  };
  overallAttendancePercentage: number;
  activeQuarter: Quarter | null;
}

export const CLASS_GRADES = [5, 6, 7, 8, 9, 10] as const;
