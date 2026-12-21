import { Router, type Request, type Response } from "express";
import { env } from "../config/env";
import { getServerFirebaseStatus } from "../config/firebase";

export const healthRouter = Router();

healthRouter.get("/", (_req: Request, res: Response) => {
  res.status(200).json({
    service: "tokentrims-server",
    status: "ok",
    environment: env.NODE_ENV,
    timestamp: new Date().toISOString(),
    firebase: getServerFirebaseStatus(),
  });
});
