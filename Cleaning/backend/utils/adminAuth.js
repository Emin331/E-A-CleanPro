import crypto from "crypto";

// Simple username + password protection for the admin views.
// The frontend sends them on every request as headers "x-admin-user" and
// "x-admin-key"; they are compared to ADMIN_USERNAME / ADMIN_PASSWORD from .env.
//
// Protection against password guessing: after MAX_FAILS wrong attempts from
// one IP address, that address is blocked for BLOCK_MINUTES.

const MAX_FAILS = 5;
const BLOCK_MINUTES = 15;
const failures = new Map(); // ip -> { count, until }

// Constant-time comparison (does not leak how many characters matched).
function safeEqual(a, b) {
    const ha = crypto.createHash("sha256").update(String(a ?? "")).digest();
    const hb = crypto.createHash("sha256").update(String(b ?? "")).digest();
    return crypto.timingSafeEqual(ha, hb);
}

export function requireAdmin(req, res, next) {
    const expectedUser = process.env.ADMIN_USERNAME;
    const expectedPass = process.env.ADMIN_PASSWORD;

    if (!expectedUser || !expectedPass) {
        return res.status(500).json({
            success: false,
            message: "ADMIN_USERNAME / ADMIN_PASSWORD is not set on the server (.env)."
        });
    }

    const ip = req.ip || "unknown";
    const now = Date.now();
    const entry = failures.get(ip);

    if (entry && entry.until > now) {
        const minutes = Math.ceil((entry.until - now) / 60000);
        return res.status(429).json({
            success: false,
            message: `Too many wrong attempts. Try again in ${minutes} minute(s).`
        });
    }

    const userOk = safeEqual(req.header("x-admin-user"), expectedUser);
    const passOk = safeEqual(req.header("x-admin-key"), expectedPass);

    if (!userOk || !passOk) {
        const count = (entry && entry.until <= now && entry.count >= MAX_FAILS ? 0 : entry?.count || 0) + 1;
        failures.set(ip, {
            count,
            until: count >= MAX_FAILS ? now + BLOCK_MINUTES * 60000 : 0
        });
        return res.status(401).json({ success: false, message: "Wrong username or password." });
    }

    failures.delete(ip);
    next();
}
