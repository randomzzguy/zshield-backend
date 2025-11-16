import express from "express";
import cors from "cors";
import * as Sentry from "@sentry/node";
import dotenv from "dotenv";
import { LIGHTWALLETD_URL } from "./config";
import transactionRoutes from "./routes/transaction.routes";
import analysisRoutes from "./routes/analysis.routes";

dotenv.config();
Sentry.init({ dsn: process.env.SENTRY_DSN, environment: process.env.NODE_ENV });

const app = express();
const corsOrigin = process.env.CORS_ORIGIN;
app.use(cors(corsOrigin ? { origin: corsOrigin } : {}));
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ status: "ok", lightwalletdUrl: LIGHTWALLETD_URL });
});

app.use("/api/transactions", transactionRoutes);
app.use("/api/analysis", analysisRoutes);

export default app;