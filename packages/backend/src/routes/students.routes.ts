import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { serializeStudent } from "../lib/serialize.js";

const router = Router();

router.get("/", async (_req, res) => {
  const students = await prisma.student.findMany({
    orderBy: [{ classGrade: "asc" }, { name: "asc" }],
  });
  res.json(students.map(serializeStudent));
});

router.get("/:id", async (req, res) => {
  const student = await prisma.student.findUnique({ where: { id: req.params.id } });
  if (!student) {
    res.status(404).json({ error: "Student not found" });
    return;
  }
  res.json(serializeStudent(student));
});

router.post("/", async (req, res) => {
  const { name, classGrade, parentName, contactNumber, dateOfJoining, status, quarterlyFeeAmount } =
    req.body;
  const student = await prisma.student.create({
    data: {
      name,
      classGrade,
      parentName,
      contactNumber,
      dateOfJoining: new Date(dateOfJoining),
      status,
      quarterlyFeeAmount,
    },
  });
  res.status(201).json(serializeStudent(student));
});

router.patch("/:id", async (req, res) => {
  const { name, classGrade, parentName, contactNumber, dateOfJoining, status, quarterlyFeeAmount } =
    req.body;
  const student = await prisma.student.update({
    where: { id: req.params.id },
    data: {
      name,
      classGrade,
      parentName,
      contactNumber,
      dateOfJoining: new Date(dateOfJoining),
      status,
      quarterlyFeeAmount,
    },
  });
  res.json(serializeStudent(student));
});

export default router;
