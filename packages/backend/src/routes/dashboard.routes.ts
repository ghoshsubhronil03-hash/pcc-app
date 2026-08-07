import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { serializeQuarter, serializeStudent } from "../lib/serialize.js";
import { computeFeeStatus } from "../lib/feeStatus.js";

const router = Router();

const CLASS_GRADES = [6, 7, 8, 9, 10];

function todayAsDate(): Date {
  return new Date(new Date().toISOString().slice(0, 10));
}

router.get("/", async (_req, res) => {
  const activeStudents = await prisma.student.findMany({ where: { status: "ACTIVE" } });

  // GROUP BY classGrade — one query returns per-class counts instead of five separate ones.
  const classCounts = await prisma.student.groupBy({
    by: ["classGrade"],
    where: { status: "ACTIVE" },
    _count: true,
  });
  const countByGrade = new Map(classCounts.map((c) => [c.classGrade, c._count]));
  const studentsByClass = CLASS_GRADES.map((classGrade) => ({
    classGrade,
    count: countByGrade.get(classGrade) ?? 0,
  }));

  const activeQuarter = await prisma.quarter.findFirst({ where: { isActive: true } });

  let feesCollectedThisQuarter = 0;
  let feesDueThisQuarterTotal = 0;
  let studentsWithPendingFees: {
    student: ReturnType<typeof serializeStudent>;
    feeRecord: Record<string, unknown>;
  }[] = [];

  if (activeQuarter) {
    const quarterRecords = await prisma.feeRecord.findMany({
      where: { quarterId: activeQuarter.id },
      include: { student: true },
    });

    for (const r of quarterRecords) {
      feesDueThisQuarterTotal += Number(r.amountDue);
      feesCollectedThisQuarter += Number(r.amountPaidCache);
    }

    studentsWithPendingFees = quarterRecords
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
  }

  const feesOutstandingThisQuarter = feesDueThisQuarterTotal - feesCollectedThisQuarter;

  const today = todayAsDate();
  const activeStudentIds = activeStudents.map((s) => s.id);
  const todayRecords = await prisma.attendanceRecord.findMany({
    where: { date: today, studentId: { in: activeStudentIds } },
  });
  const present = todayRecords.filter((a) => a.status === "PRESENT").length;
  const absent = todayRecords.filter((a) => a.status === "ABSENT").length;
  const leave = todayRecords.filter((a) => a.status === "LEAVE").length;
  const notMarked = Math.max(activeStudents.length - todayRecords.length, 0);

  // Overall % is Present / (Present + Absent) across every attendance record ever taken,
  // not just today or this quarter — two simple counts rather than fetching every row.
  const [totalPresent, totalAbsent] = await Promise.all([
    prisma.attendanceRecord.count({ where: { status: "PRESENT" } }),
    prisma.attendanceRecord.count({ where: { status: "ABSENT" } }),
  ]);
  const denom = totalPresent + totalAbsent;
  const overallAttendancePercentage = denom === 0 ? 0 : Math.round((totalPresent / denom) * 1000) / 10;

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
