import { prisma } from "../src/lib/prisma.js";

async function main() {
  // .create() with a nested "quarter: { connect: ... }" is Prisma's way of writing
  // a foreign key: instead of typing the raw quarterId string yourself, you point at
  // the related row and Prisma fills the FK column in for you.

  const quarter = await prisma.quarter.create({
    data: {
      label: "Aug–Oct 2026",
      startDate: new Date("2026-08-01"),
      endDate: new Date("2026-10-31"),
      isActive: true,
    },
  });

  const aditya = await prisma.student.create({
    data: {
      name: "Aditya Patel",
      classGrade: 6,
      parentName: "Ananya Patel",
      contactNumber: "9700000411",
      dateOfJoining: new Date("2026-01-22"),
      quarterlyFeeAmount: 3500,
    },
  });

  const diya = await prisma.student.create({
    data: {
      name: "Diya Iyer",
      classGrade: 9,
      parentName: "Rohan Iyer",
      contactNumber: "9700000512",
      dateOfJoining: new Date("2025-11-03"),
      quarterlyFeeAmount: 4000,
    },
  });

  // One fee record per student for the quarter we just created, mirroring what the
  // "create quarter" workflow will do automatically once we build the real API route.
  const adityaFee = await prisma.feeRecord.create({
    data: {
      studentId: aditya.id,
      quarterId: quarter.id,
      amountDue: aditya.quarterlyFeeAmount,
    },
  });

  await prisma.feeRecord.create({
    data: {
      studentId: diya.id,
      quarterId: quarter.id,
      amountDue: diya.quarterlyFeeAmount,
    },
  });

  // A partial payment against Aditya's fee record — this is the "installment ledger" idea.
  await prisma.payment.create({
    data: {
      feeRecordId: adityaFee.id,
      amount: 1750,
      method: "Cash",
      note: "First installment",
    },
  });

  await prisma.attendanceRecord.create({
    data: {
      studentId: aditya.id,
      date: new Date("2026-08-05"),
      status: "PRESENT",
    },
  });

  console.log("Seeded:", { quarter: quarter.label, students: [aditya.name, diya.name] });
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
