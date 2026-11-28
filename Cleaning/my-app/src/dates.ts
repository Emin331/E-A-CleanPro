import { BUSINESS, MAX_DAYS_AHEAD } from "./config";

// Today's date (YYYY-MM-DD) in the business time zone — not the visitor's,
// so the date picker matches what the server accepts.
export function todayInBusinessZone(): string {
    return new Intl.DateTimeFormat("en-CA", {
        timeZone: BUSINESS.timeZone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).format(new Date());
}

export function addDays(date: string, days: number): string {
    const d = new Date(`${date}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + days);
    return d.toISOString().slice(0, 10);
}

export function bookableRange() {
    const minDate = todayInBusinessZone();
    return { minDate, maxDate: addDays(minDate, MAX_DAYS_AHEAD) };
}
