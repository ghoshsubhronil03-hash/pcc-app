import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { serializeFeeRecordWithDetails } from "../lib/serialize.js";

const router = Router();

const detailsInclude = {
  student: true,
  quarter: true,
  payments: { orderBy: { paymentDate: "desc" as const } },
};

// GET /api/fee-records?quarterId=xyz
// Deliberately no status/classGrade filtering here — status is a derived value (see
// computeFeeStatus on the frontend), not a real column, so filtering by it happens
// client-side on the fetched list, same as getStudents() does for its filters.
router.get("/", async (req, res) => {
  const quarterId = String(req.query.quarterId);
  const records = await prisma.feeRecord.findMany({
    where: { quarterId },
    include: detailsInclude,
  });
  res.json(records.map(serializeFeeRecordWithDetails));
});

router.get("/by-student/:studentId", async (req, res) => {
  const records = await prisma.feeRecord.findMany({
    where: { studentId: req.params.studentId },
    include: detailsInclude,
    orderBy: { quarter: { startDate: "desc" } },
  });
  res.json(records.map(serializeFeeRecordWithDetails));
});

router.get("/:id", async (req, res) => {
  const record = await prisma.feeRecord.findUnique({
    where: { id: req.params.id },
    include: detailsInclude,
  });
  if (!record) {
    res.status(404).json({ error: "Fee record not found" });
    return;
  }
  res.json(serializeFeeRecordWithDetails(record));
});

// POST /api/fee-records/:id/payments  { amount, paymentDate, method?, note? }
// Two writes, one transaction: insert the new Payment row, then recompute amountPaidCache
// from the full sum of payments for this fee record. Doing the recompute as a fresh SUM
// (rather than "amountPaidCache + amount") means it's always correct even if a payment
// was ever edited or deleted directly, not just append-only.
router.post("/:id/payments", async (req, res) => {
  const feeRecordId = req.params.id;
  const { amount, paymentDate, method, note } = req.body;

  const updated = await prisma.$transaction(async (tx) => {
    await tx.payment.create({
      data: { feeRecordId, amount, paymentDate: new Date(paymentDate), method, note },
    });

    const { _sum } = await tx.payment.aggregate({
      where: { feeRecordId },
      _sum: { amount: true },
    });

    return tx.feeRecord.update({
      where: { id: feeRecordId },
      data: { amountPaidCache: _sum.amount ?? 0 },
      include: detailsInclude,
    });
  });

  res.json(serializeFeeRecordWithDetails(updated));
});

export default router;
