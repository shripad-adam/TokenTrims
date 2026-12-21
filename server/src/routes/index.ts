import { Router } from "express";
import { healthRouter } from "./health";

export const apiRouter = Router();

apiRouter.use("/health", healthRouter);

// Planned API modules for upcoming development days:
// - /api/extract   (Day 2: AI-powered plain-English workload extraction)
// - /api/analyze   (Day 3: Verified pricing & cost optimization engine)
// - /api/reports   (Day 4+: Saved reports & sharing via Firestore)
// - /api/leads     (Day 5+: Lead capture)
