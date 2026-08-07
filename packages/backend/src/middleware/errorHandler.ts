import type { NextFunction, Request, Response } from "express";

// Express-recognized error middleware: the 4-argument signature is what marks this as an
// error handler rather than a normal route, and it must be registered last, after every
// route — Express routes uncaught errors (thrown or rejected) here instead of crashing.
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  console.error(err);
  const message = err instanceof Error ? err.message : "Unexpected server error";
  res.status(500).json({ error: message });
}
