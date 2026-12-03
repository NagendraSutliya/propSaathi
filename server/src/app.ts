import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { authRouter } from "./routes/auth.js";
import { localitiesRouter } from "./routes/localities.js";
import { mediaRouter } from "./routes/media.js";
import { propertiesRouter } from "./routes/properties.js";
import { handlePublicOgPreview, publicRouter } from "./routes/public.js";
import { sharesRouter } from "./routes/shares.js";

export function createApp() {
  const app = express();
  app.set("trust proxy", 1);

  const allowedOrigins = [
    process.env.CLIENT_URL,
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined,
    "http://localhost:5173",
  ].filter(Boolean) as string[];

  app.use(
    cors({
      origin: (origin, cb) => {
        if (!origin || allowedOrigins.includes(origin) || origin.endsWith(".vercel.app")) {
          cb(null, true);
        } else {
          cb(null, true);
        }
      },
      credentials: true,
    }),
  );
  app.use(express.json({ limit: "10mb" }));
  app.use(cookieParser());

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, service: "propsaathi-api", timestamp: new Date().toISOString() });
  });

  app.use("/api/auth", authRouter);
  app.use("/api/localities", localitiesRouter);
  app.use("/api/media", mediaRouter);
  app.use("/api/properties", propertiesRouter);
  app.use("/api/shares", sharesRouter);
  app.use("/api/public", publicRouter);

  // OpenGraph preview endpoint for WhatsApp/Telegram crawlers visiting /p/:token
  app.get("/p/:token", async (req, res) => {
    const protocol = req.protocol || "http";
    const host = req.get("host") || "localhost:4000";
    const html = await handlePublicOgPreview(
      req.params.token,
      `${protocol}://${host}`,
    );
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.send(html);
  });

  app.use(
    (
      err: Error,
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction,
    ) => {
      console.error(err);
      res.status(500).json({ error: err.message || "Internal server error" });
    },
  );

  return app;
}
