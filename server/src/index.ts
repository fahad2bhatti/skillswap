import "reflect-metadata";
import cors from "cors";
import express from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import morgan from "morgan";
import { config } from "./config";
import { AppDataSource } from "./data-source";
import { errorHandler } from "./lib/http";
import { authRouter } from "./routes/auth";
import { dashboardRouter } from "./routes/dashboard";
import { profileRouter } from "./routes/profile";
import { swapsRouter } from "./routes/swaps";
import { ensureCatalog } from "./services/demo";

const app = express();

app.set("trust proxy", 1); // Render / Railway sit behind a proxy
app.use(helmet());
app.use(
  cors({
    origin(origin, cb) {
      // Allow same-origin tools (curl, health checks) and listed frontends.
      // Unknown sites get no CORS headers, so the browser blocks them (no 500).
      cb(null, !origin || config.clientOrigins.includes(origin));
    },
  }),
);
app.use(express.json({ limit: "100kb" }));
app.use(morgan(config.isProd ? "combined" : "dev"));
app.use("/api", rateLimit({ windowMs: 15 * 60 * 1000, limit: 600, standardHeaders: true, legacyHeaders: false }));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, ai: Boolean(config.groqApiKey) });
});

app.use("/api/auth", authRouter);
app.use("/api", profileRouter);
app.use("/api", dashboardRouter);
app.use("/api", swapsRouter);

app.use("/api", (_req, res) => {
  res.status(404).json({ error: "This API route doesn't exist." });
});
app.use(errorHandler);

AppDataSource.initialize()
  .then(async () => {
    await ensureCatalog();
    app.listen(config.port, () => {
      console.log(`SkillSwap API on http://localhost:${config.port} (AI plans: ${config.groqApiKey ? "Groq" : "templates"})`);
    });
  })
  .catch((err) => {
    console.error("Could not connect to the database:", err.message);
    process.exit(1);
  });
