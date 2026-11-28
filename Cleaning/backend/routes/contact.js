import { Router } from "express";
import { appendOne, readAll } from "../utils/store.js";
import { requireAdmin } from "../utils/adminAuth.js";
import { rateLimit } from "../utils/rateLimit.js";
import { EMAIL_RE, LIMITS, asyncHandler, text, tooLong } from "../utils/validate.js";

const router = Router();
const COLLECTION = "contacts";

// POST /api/contact — a visitor sends a message (public)
router.post("/", rateLimit({ name: "contact", max: 5, windowMinutes: 60 }), asyncHandler(async (req, res) => {
    const body = req.body || {};
    const name = text(body.name);
    const email = text(body.email);
    const message = text(body.message);
    const errors = [];

    if (name === null || email === null || message === null) {
        return res.status(400).json({ success: false, errors: ["All fields must be text."] });
    }

    if (!name) errors.push("Name is required.");
    else if (tooLong(name, LIMITS.name)) errors.push(`Name must be at most ${LIMITS.name} characters.`);

    if (!email || !EMAIL_RE.test(email)) errors.push("A valid email is required.");
    else if (tooLong(email, LIMITS.email)) errors.push(`Email must be at most ${LIMITS.email} characters.`);

    if (!message) errors.push("Message is required.");
    else if (tooLong(message, LIMITS.message)) errors.push(`Message must be at most ${LIMITS.message} characters.`);

    if (errors.length > 0) {
        return res.status(400).json({ success: false, errors });
    }

    await appendOne(COLLECTION, { name, email, message });

    return res.status(201).json({
        success: true,
        message: "Thanks for reaching out! We'll get back to you shortly."
    });
}));

// GET /api/contact — list all messages (admin only)
router.get("/", requireAdmin, asyncHandler(async (_req, res) => {
    const contacts = await readAll(COLLECTION);
    contacts.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    res.json({ success: true, count: contacts.length, contacts });
}));

export default router;
