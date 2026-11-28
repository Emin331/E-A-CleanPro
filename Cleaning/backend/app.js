// The API itself. Used in two places:
//   * server.js      — local / classic hosting (app.listen + serves the built frontend)
//   * ../api/index.js — Vercel serverless function (Vercel serves the frontend)

// Load .env BEFORE the other modules read process.env (imports run first).
import "dotenv/config";
import express from "express";
import cors from "cors";

import bookingsRouter from "./routes/bookings.js";
import contactRouter from "./routes/contact.js";
import { login } from "./utils/adminAuth.js";
import { storageEngine } from "./utils/store.js";

const app = express();

// Only these sites may call the API from a browser. Not set -> local dev
// frontend only (never "*"). On Vercel the site and API share one domain,
// so no extra origin is needed there.
const CORS_ORIGIN = process.env.CORS_ORIGIN
    ? process.env.CORS_ORIGIN.split(",").map((o) => o.trim()).filter(Boolean)
    : ["http://localhost:5173"];

app.use(cors({ origin: CORS_ORIGIN }));
app.use(express.json({ limit: "20kb" }));

// Behind a proxy (Vercel, Render, nginx…) the real visitor IP is in
// X-Forwarded-For; needed for the rate limits and the admin login limit.
if (process.env.VERCEL || process.env.TRUST_PROXY) app.set("trust proxy", 1);

app.get("/api/health", (_req, res) => {
    res.json({ status: "ok", storage: storageEngine, time: new Date().toISOString() });
});

app.use("/api/bookings", bookingsRouter);
app.use("/api/contact", contactRouter);
app.post("/api/admin/login", login);

// 404 handler for unknown API routes
app.use("/api", (_req, res) => {
    res.status(404).json({ success: false, message: "Route not found." });
});

// Central error handler
app.use("/api", (err, _req, res, _next) => {
    // invalid / too large JSON body -> 400/413 instead of 500
    if (err.type === "entity.parse.failed") {
        return res.status(400).json({ success: false, message: "Invalid JSON." });
    }
    if (err.type === "entity.too.large") {
        return res.status(413).json({ success: false, message: "Request is too large." });
    }
    console.error(err);
    if (err.expose) {
        return res.status(err.status || 500).json({ success: false, message: err.message });
    }
    res.status(500).json({ success: false, message: "Internal server error." });
});

export default app;
