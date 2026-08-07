import { Router } from "express";
import { Prisma } from "../generated/prisma/client.js";
import { prisma } from "../lib/prisma.js";
import { serializeQuarter } from "../lib/serialize.js";

const router = Router();

router.get("/", async (_req, res) => {
  const quarters = await prisma.quarter.findMany({ orderBy: { startDate: "desc" } });
  res.json(quarters.map(serializeQuarter));
});

// Creating a quarter is really three separate writes that must succeed or fail together:
// deactivate the old quarter, create the new one, and generate a pending FeeRecord for every
// active student. prisma.$transaction wraps them in a single database transaction — if step 3
// fails partway through, steps 1 and 2 are rolled back too, so we never end up with a "current
// quarter" that has no fee records, or two quarters both marked active.
router.post("/", async (req, res, next) => {
  const { label, startDate, endDate } = req.body;

  try {
    const result = await prisma.$transaction(async (tx) => {
      await tx.quarter.updateMany({ data: { isActive: false } });

      const quarter = await tx.quarter.create({
        data: { label, startDate: new Date(startDate), endDate: new Date(endDate), isActive: true },
      });

      const activeStudents = await tx.student.findMany({ where: { status: "ACTIVE" } });

      if (activeStudents.length > 0) {
        // createMany inserts every row in one statement instead of looping .create() —
        // one round trip to the database instead of N.
        await tx.feeRecord.createMany({
          data: activeStudents.map((s) => ({
            studentId: s.id,
            quarterId: quarter.id,
            amountDue: s.quarterlyFeeAmount,
            amountPaidCache: 0,
          })),
        });
      }

      return { quarter, generatedCount: activeStudents.length };
    });

    res.status(201).json({
      quarter: serializeQuarter(result.quarter),
      generatedCount: result.generatedCount,
    });
  } catch (err) {
    // P2002 is Prisma's error code for "a @@unique constraint was violated" — here, that
    // means a quarter with this exact label already exists. Translate it into a clean 409
    // instead of letting a raw 500 + stack trace reach the client.
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      res.status(409).json({ error: `A quarter labeled "${label}" already exists.` });
      return;
    }
    next(err);
  }
});

export default router;
