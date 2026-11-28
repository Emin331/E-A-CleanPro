import crypto from "crypto";
import { clear, hit, peek } from "./store.js";

// Admin login:
//   1. POST /api/admin/login with { username, password } (checked against
//      ADMIN_USERNAME / ADMIN_PASSWORD from the environment).
//   2. The server answers with a signed token that is valid for SESSION_HOURS.
//   3. The admin panel sends it as "Authorization: Bearer <token>".
// The password itself is never stored in the browser. Changing ADMIN_PASSWORD
// (or SESSION_SECRET) logs every open admin session out.
//
// Protection against password guessing: after MAX_FAILS wrong attempts from
// one IP address, that address is blocked for BLOCK_MINUTES.

const MAX_FAILS = 5;
const BLOCK_MINUTES = 15;
const SESSION_HOURS = 12;

function config() {
    const user = process.env.ADMIN_USERNAME;
    const pass = process.env.ADMIN_PASSWORD;
    if (!user || !pass) return null;
    const secret = process.env.SESSION_SECRET || `${user}:${pass}`;
    // derive a fixed-length signing key from the secret + current credentials
    const key = crypto.createHash("sha256").update(`cleanpro-admin:${secret}:${user}:${pass}`).digest();
    return { user, pass, key };
}

function notConfigured(res) {
    return res.status(500).json({
        success: false,
        message: "ADMIN_USERNAME / ADMIN_PASSWORD is not set on the server."
    });
}

// Constant-time comparison (does not leak how many characters matched).
function safeEqual(a, b) {
    const ha = crypto.createHash("sha256").update(String(a ?? "")).digest();
    const hb = crypto.createHash("sha256").update(String(b ?? "")).digest();
    return crypto.timingSafeEqual(ha, hb);
}

function sign(payload, key) {
    return crypto.createHmac("sha256", key).update(payload).digest("base64url");
}

function createToken(cfg) {
    const expiresAt = Date.now() + SESSION_HOURS * 3600 * 1000;
    const payload = Buffer.from(JSON.stringify({ u: cfg.user, exp: expiresAt })).toString("base64url");
    return { token: `${payload}.${sign(payload, cfg.key)}`, expiresAt };
}

function verifyToken(token, cfg) {
    const [payload, signature] = String(token || "").split(".");
    if (!payload || !signature || !safeEqual(signature, sign(payload, cfg.key))) return false;
    try {
        const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf-8"));
        return data.u === cfg.user && typeof data.exp === "number" && data.exp > Date.now();
    } catch {
        return false;
    }
}

// POST /api/admin/login
export async function login(req, res, next) {
    try {
        const cfg = config();
        if (!cfg) return notConfigured(res);

        const failKey = `loginfail:${req.ip || "unknown"}`;
        const { count, secondsLeft } = await peek(failKey);
        if (count >= MAX_FAILS) {
            return res.status(429).json({
                success: false,
                message: `Too many wrong attempts. Try again in ${Math.max(1, Math.ceil(secondsLeft / 60))} minute(s).`
            });
        }

        const body = req.body || {};
        const userOk = safeEqual(body.username, cfg.user);
        const passOk = safeEqual(body.password, cfg.pass);

        if (!userOk || !passOk) {
            await hit(failKey, BLOCK_MINUTES * 60);
            return res.status(401).json({ success: false, message: "Wrong username or password." });
        }

        await clear(failKey);
        res.json({ success: true, username: cfg.user, ...createToken(cfg) });
    } catch (err) {
        next(err);
    }
}

// Middleware for admin-only routes.
export function requireAdmin(req, res, next) {
    const cfg = config();
    if (!cfg) return notConfigured(res);

    const header = req.header("authorization") || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : "";

    if (!verifyToken(token, cfg)) {
        return res.status(401).json({
            success: false,
            message: "Your session has expired. Please log in again."
        });
    }
    next();
}
