import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { serializeStudent, toDateOnly } from "../lib/serialize.js";
import type { AttendanceStatus } from "../generated/prisma/enums.js";

const router = Router();

// GET /api/attendance/roster?classGrade=8&date=2026-08-07
// Every ACTIVE student in the class, with today's status if marked, or null if not yet.
router.get("/roster", async (req, res) => {
  const classGrade = Number(req.query.classGrade);
  const date = new Date(String(req.query.date));

  const students = await prisma.student.findMany({
    where: { classGrade, status: "ACTIVE" },
    orderBy: { name: "asc" },
  });

  const records = await prisma.attendanceRecord.findMany({
    where: { date, studentId: { in: students.map((s) => s.id) } },
  });
  const statusByStudent = new Map(records.map((r) => [r.studentId, r.status]));

  res.json(
    students.map((student) => ({
      student: serializeStudent(student),
      status: statusByStudent.get(student.id) ?? null,
    })),
  );
});

// POST /api/attendance/bulk  { date, records: [{ studentId, status }] }
// Upsert = "update if a row for this (studentId, date) already exists, else create it" —
// makes re-saving the same day safe instead of creating duplicate rows.
router.post("/bulk", async (req, res) => {
  const date = new Date(String(req.body.date));
  const records: { studentId: string; status: AttendanceStatus }[] = req.body.records;

  await Promise.all(
    records.map(({ studentId, status }) =>
      prisma.attendanceRecord.upsert({
        where: { studentId_date: { studentId, date } },
        update: { status },
        create: { studentId, date, status },
      }),
    ),
  );

  res.status(204).end();
});

// GET /api/attendance/by-date?date=2026-08-07&classGrade=8(optional)
router.get("/by-date", async (req, res) => {
  const date = new Date(String(req.query.date));
  const classGrade = req.query.classGrade ? Number(req.query.classGrade) : undefined;

  const records = await prisma.attendanceRecord.findMany({
    where: { date, student: classGrade ? { classGrade } : undefined },
    include: { student: true },
    orderBy: { student: { name: "asc" } },
  });

  res.json(records.map((r) => ({ ...r, date: toDateOnly(r.date), student: serializeStudent(r.student) })));
});

// GET /api/attendance/by-month?year=2026&month=8&classGrade=8(optional)
router.get("/by-month", async (req, res) => {
  const year = Number(req.query.year);
  const month = Number(req.query.month); // 1-12
  const classGrade = req.query.classGrade ? Number(req.query.classGrade) : undefined;

  const start = new Date(Date.UTC(year, month - 1, 1));
  const end = new Date(Date.UTC(year, month, 1)); // first day of the following month (exclusive)

  const records = await prisma.attendanceRecord.findMany({
    where: { date: { gte: start, lt: end }, student: classGrade ? { classGrade } : undefined },
    include: { student: true },
  });

  res.json(records.map((r) => ({ ...r, date: toDateOnly(r.date), student: serializeStudent(r.student) })));
});

// GET /api/attendance/by-student/:studentId
router.get("/by-student/:studentId", async (req, res) => {
  const records = await prisma.attendanceRecord.findMany({
    where: { studentId: req.params.studentId },
    orderBy: { date: "desc" },
  });
  res.json(records.map((r) => ({ ...r, date: toDateOnly(r.date) })));
});

export default router;
