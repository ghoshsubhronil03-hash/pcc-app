import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { serializeQuarter, serializeStudent } from "../lib/serialize.js";
import { computeFeeStatus } from "../lib/feeStatus.js";

const router = Router();

const CLASS_GRADES = [5, 6, 7, 8, 9, 10];

function todayAsDate(): Date {
  return new Date(new Date().toISOString().slice(0, 10));
}

router.get("/", async (_req, res) => {
  const today = todayAsDate();

  // Wave 1: these five queries don't depend on each other's results at all, so awaiting
  // them one at a time would just be paying five sequential network round-trips for no
  // reason. Against a remote database (unlike local SQLite, where every query was
  // effectively free) that difference is real — Promise.all runs them concurrently instead.
  const [activeStudents, classCounts, activeQuarter, totalPresent, totalAbsent] = await Promise.all([
    prisma.student.findMany({ where: { status: "ACTIVE" } }),
    prisma.student.groupBy({ by: ["classGrade"], where: { status: "ACTIVE" }, _count: true }),
    prisma.quarter.findFirst({ where: { isActive: true } }),
    prisma.attendanceRecord.count({ where: { status: "PRESENT" } }),
    prisma.attendanceRecord.count({ where: { status: "ABSENT" } }),
  ]);

  const countByGrade = new Map(classCounts.map((c) => [c.classGrade, c._count]));
  const studentsByClass = CLASS_GRADES.map((classGrade) => ({
    classGrade,
    count: countByGrade.get(classGrade) ?? 0,
  }));

  const denom = totalPresent + totalAbsent;
  const overallAttendancePercentage = denom === 0 ? 0 : Math.round((totalPresent / denom) * 1000) / 10;

  // Wave 2: these two DO depend on Wave 1's results (activeQuarter.id, activeStudent ids),
  // but not on each other — still parallel, just one wave later.
  const activeStudentIds = activeStudents.map((s) => s.id);
  const [quarterRecords, todayRecords] = await Promise.all([
    activeQuarter
      ? prisma.feeRecord.findMany({ where: { quarterId: activeQuarter.id }, include: { student: true } })
      : Promise.resolve([]),
    prisma.attendanceRecord.findMany({ where: { date: today, studentId: { in: activeStudentIds } } }),
  ]);

  let feesCollectedThisQuarter = 0;
  let feesDueThisQuarterTotal = 0;
  for (const r of quarterRecords) {
    feesDueThisQuarterTotal += Number(r.amountDue);
    feesCollectedThisQuarter += Number(r.amountPaidCache);
  }
  const feesOutstandingThisQuarter = feesDueThisQuarterTotal - feesCollectedThisQuarter;

  const studentsWithPendingFees = quarterRecords
    .filter((r) => Number(r.amountPaidCache) < Number(r.amountDue))
    .map((r) => {
      const { student, ...record } = r;
      const amountDue = Number(record.amountDue);
      const amountPaidCache = Number(record.amountPaidCache);
      return {
        student: serializeStudent(student),
        feeRecord: {
          ...record,
          amountDue,
          amountPaidCache,
          status: computeFeeStatus(amountDue, amountPaidCache),
        },
      };
    })
    .sort((a, b) => a.student.name.localeCompare(b.student.name));

  const present = todayRecords.filter((a) => a.status === "PRESENT").length;
  const absent = todayRecords.filter((a) => a.status === "ABSENT").length;
  const leave = todayRecords.filter((a) => a.status === "LEAVE").length;
  const notMarked = Math.max(activeStudents.length - todayRecords.length, 0);

  res.json({
    totalActiveStudents: activeStudents.length,
    studentsByClass,
    feesCollectedThisQuarter,
    feesOutstandingThisQuarter,
    feesDueThisQuarterTotal,
    studentsWithPendingFees,
    todayAttendance: { present, absent, leave, notMarked, total: activeStudents.length },
    overallAttendancePercentage,
    activeQuarter: activeQuarter ? serializeQuarter(activeQuarter) : null,
  });
});

export default router;
