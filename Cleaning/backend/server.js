// Local / classic hosting entry point: runs the API with app.listen and,
// after `npm run build`, serves the built frontend from the same port.
// (On Vercel this file is not used — see ../api/index.js.)

import path from "path";
import fs from "fs";
import express from "express";
import { fileURLToPath } from "url";

import app from "./app.js";
import { storageEngine } from "./utils/store.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 5000;
const FRONTEND_DIST = path.join(__dirname, "..", "my-app", "dist");

if (fs.existsSync(FRONTEND_DIST)) {
    app.use(express.static(FRONTEND_DIST));
} else {
    app.get("/", (_req, res) => {
        res.send(
            "Frontend build not found. Run 'npm run build', or run the frontend " +
            "separately with 'npm run dev' on http://localhost:5173."
        );
    });
}

app.listen(PORT, () => {
    console.log(`CleanPro server running at http://localhost:${PORT} (storage: ${storageEngine})`);
});
