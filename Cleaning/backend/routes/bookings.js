import { Router } from "express";
import { appendOne, readAll, updateOne } from "../utils/jsonStore.js";
import { requireAdmin } from "../utils/adminAuth.js";
import {
    FREE_HOURS_BETWEEN,
    MAX_BOOKINGS_PER_DAY,
    getSlotStates,
    isValidDate,
    reasonMessage
} from "../utils/schedule.js";
import { LIMITS, asyncHandler, isValidPhone, text, today, tooLong } from "../utils/validate.js";

const router = Router();
const FILE = "bookings.json";


function validateBooking(b) {
    const errors = [];

    if (Object.values(b).some((v) => v === null)) {
        errors.push("All fields must be text.");
        return errors;
    }

    if (!b.name) errors.push("Name is required.");
    else if (tooLong(b.name, LIMITS.name)) errors.push(`Name must be at most ${LIMITS.name} characters.`);

    if (!b.address) errors.push("Address is required.");
    else if (tooLong(b.address, LIMITS.address)) errors.push(`Address must be at most ${LIMITS.address} characters.`);

    if (!b.phone) errors.push("Phone number is required.");
    else if (tooLong(b.phone, LIMITS.phone) || !isValidPhone(b.phone)) errors.push("Please enter a valid phone number.");

    if (!b.date) {
        errors.push("Date is required.");
    } else if (!isValidDate(b.date)) {
        errors.push("Date must be in YYYY-MM-DD format.");
    } else if (b.date < today()) {
        errors.push("Please choose today or a future date.");
    }

    if (!b.time) errors.push("Time is required.");

    if (tooLong(b.service, LIMITS.service)) errors.push(`Service must be at most ${LIMITS.service} characters.`);
    if (tooLong(b.message, LIMITS.message)) errors.push(`Message must be at most ${LIMITS.message} characters.`);

    return errors;
}

// Booking check + save must happen one at a time, otherwise two customers
// sending the same slot at the same moment could both get through.
let queue = Promise.resolve();
function runExclusive(task) {
    const run = queue.then(task);
    queue = run.catch(() => {});
    return run;
}

// GET /api/bookings/availability?date=YYYY-MM-DD — which times are free
// (public; returns NO customer details, only slot states)
router.get("/availability", asyncHandler(async (req, res) => {
    const date = text(req.query.date);

    if (!date || !isValidDate(date)) {
        return res.status(400).json({
            success: false,
            message: "Query parameter 'date' is required (YYYY-MM-DD)."
        });
    }

    const bookings = await readAll(FILE);
    const slots = getSlotStates(bookings, date);

    res.json({
        success: true,
        date,
        maxPerDay: MAX_BOOKINGS_PER_DAY,
        freeHoursBetween: FREE_HOURS_BETWEEN,
        fullyBooked: slots.every((s) => !s.available),
        slots
    });
}));

// POST /api/bookings — create a new booking (public, customers use this)
router.post("/", asyncHandler(async (req, res) => {
    const body = req.body || {};
    const input = {
        name: text(body.name),
        address: text(body.address),
        phone: text(body.phone),
        date: text(body.date),
        time: text(body.time),
        service: text(body.service),
        message: text(body.message)
    };

    const errors = validateBooking(input);
    if (errors.length > 0) {
        return res.status(400).json({ success: false, errors });
    }

    const { name, address, phone, date, time, service, message } = input;

    const outcome = await runExclusive(async () => {
        const bookings = await readAll(FILE);
        const slot = getSlotStates(bookings, date).find((s) => s.time === time);

        if (!slot) {
            return { status: 400, body: { success: false, errors: ["Please choose one of the listed times."] } };
        }

        if (!slot.available) {
            return { status: 409, body: { success: false, reason: slot.reason, message: reasonMessage(slot.reason) } };
        }

        const booking = await appendOne(FILE, {
            name,
            address,
            phone,
            date,
            time,
            service: service || "House Cleaning",
            message,
            status: "pending"
        });

        return {
            status: 201,
            body: {
                success: true,
                message: `Booking received! ${booking.name} is scheduled for ${booking.date} at ${booking.time}.`,
                booking
            }
        };
    });

    return res.status(outcome.status).json(outcome.body);
}));

// GET /api/bookings — list all bookings (admin only)
router.get("/", requireAdmin, asyncHandler(async (_req, res) => {
    const bookings = await readAll(FILE);
    bookings.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    res.json({ success: true, count: bookings.length, bookings });
}));

// PATCH /api/bookings/:id — update a booking's status (admin only)
router.patch("/:id", requireAdmin, asyncHandler(async (req, res) => {
    const status = text((req.body || {}).status);
    const allowed = ["pending", "confirmed", "done", "cancelled"];

    if (!allowed.includes(status)) {
        return res.status(400).json({
            success: false,
            message: `Status must be one of: ${allowed.join(", ")}`
        });
    }

    const updated = await updateOne(FILE, req.params.id, { status });

    if (!updated) {
        return res.status(404).json({ success: false, message: "Booking not found." });
    }

    res.json({ success: true, booking: updated });
}));

export default router;
