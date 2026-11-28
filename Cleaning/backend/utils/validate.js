// Small input helpers shared by the routes.
// Every value coming from a request is checked for type and length before it
// is used, so a wrong type (e.g. a number instead of text) can never crash
// the server.

export const LIMITS = {
    name: 100,
    address: 200,
    phone: 30,
    email: 200,
    message: 1000,
    service: 60
};

// Returns the trimmed string, "" for missing values, or null for a wrong type.
export function text(value) {
    if (value === undefined || value === null) return "";
    if (typeof value !== "string") return null;
    return value.trim();
}

export function tooLong(value, max) {
    return typeof value === "string" && value.length > max;
}

const PHONE_RE = /^\+?[\d\s()-]{6,20}$/;
export function isValidPhone(value) {
    return PHONE_RE.test(value) && (value.match(/\d/g) || []).length >= 6;
}

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// The business runs in one time zone — "today" and "now" are measured there,
// not in the server's zone (Vercel servers run in UTC).
export const TIME_ZONE = process.env.TIME_ZONE || "Europe/Warsaw";

function partsNow(timeZone = TIME_ZONE) {
    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23"
    }).formatToParts(new Date());
    const get = (type) => parts.find((p) => p.type === type).value;
    return { date: `${get("year")}-${get("month")}-${get("day")}`, minutes: Number(get("hour")) * 60 + Number(get("minute")) };
}

// Today's date (YYYY-MM-DD) in the business time zone.
export function today() {
    return partsNow().date;
}

// Minutes since midnight right now, in the business time zone.
export function nowMinutes() {
    return partsNow().minutes;
}

// "2026-12-30" + 5 days -> "2027-01-04"
export function addDays(date, days) {
    const d = new Date(`${date}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + days);
    return d.toISOString().slice(0, 10);
}

// Wraps an async route so any thrown error goes to the central error handler
// instead of crashing the process (Express 4 does not catch async errors).
export const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
