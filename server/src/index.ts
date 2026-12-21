import cors from "cors";
import express from "express";
import { env } from "./config/env";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler";
import { apiRouter } from "./routes";

export function createApp() {
  const app = express();

  app.use(
    cors({
      origin: env.CLIENT_ORIGIN,
      credentials: true,
    })
  );
  app.use(express.json({ limit: "1mb" }));

  app.get("/", (_req, res) => {
    res.json({
      name: "TokenTrims API",
      status: "ok",
      docs: "Health check available at /api/health",
    });
  });

  app.use("/api", apiRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

const app = createApp();

app.listen(env.PORT, () => {
  console.log(
    `[TokenTrims Server] Listening on http://localhost:${env.PORT} (CORS: ${env.CLIENT_ORIGIN})`
  );
});
