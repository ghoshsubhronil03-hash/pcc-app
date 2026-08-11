import "dotenv/config";
import express from "express";
import cors from "cors";
import authRouter from "./routes/auth.routes.js";
import studentsRouter from "./routes/students.routes.js";
import attendanceRouter from "./routes/attendance.routes.js";
import quartersRouter from "./routes/quarters.routes.js";
import feeRecordsRouter from "./routes/feeRecords.routes.js";
import dashboardRouter from "./routes/dashboard.routes.js";
import { requireAuth } from "./middleware/requireAuth.js";
import { errorHandler } from "./middleware/errorHandler.js";

const app = express();

// CORS_ORIGIN is the deployed frontend's URL in production (Render), and defaults to the
// Vite dev server locally. No `credentials: true` needed anymore — auth now travels as an
// Authorization header the frontend attaches itself, not a cookie the browser manages, so
// there's nothing cookie-related for CORS to allow.
const corsOrigin = process.env.CORS_ORIGIN ?? "http://localhost:5173";
app.use(cors({ origin: corsOrigin }));
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

// Public: no token required to check status, set up the password the first time, or log in.
app.use("/api/auth", authRouter);

// Everything registered after this line requires a valid Authorization header — requireAuth
// runs first for every one of these routes and short-circuits with 401 if it's missing/invalid.
app.use(requireAuth);

app.use("/api/students", studentsRouter);
app.use("/api/attendance", attendanceRouter);
app.use("/api/quarters", quartersRouter);
app.use("/api/fee-records", feeRecordsRouter);
app.use("/api/dashboard", dashboardRouter);

// Must be registered after every route — this is what actually catches errors thrown
// or rejected inside them.
app.use(errorHandler);

// Render (and most hosts) assign the port dynamically via $PORT — the app must listen on
// whatever it's given, not a hardcoded value, or the platform can't route traffic to it.
const PORT = process.env.PORT ? Number(process.env.PORT) : 4000;
app.listen(PORT, () => {
  console.log(`Backend listening on port ${PORT}`);
});
