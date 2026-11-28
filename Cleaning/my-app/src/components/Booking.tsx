import { useEffect, useState, type FormEvent } from "react";
import { createBooking, fetchAvailability, type Availability } from "../api";
import { BUSINESS } from "../config";
import { bookableRange } from "../dates";

const REASON_LABEL = {
    past: "not available",
    booked: "booked",
    too_close: "not available",
    day_full: "fully booked"
} as const;

const PHONE_RE = /^\+?[\d\s()-]{6,20}$/;

// Result of loading the free times for one date (key = date + reload counter).
type TimesState = { key: string; data: Availability | null; error: string };

function validate(fields: { name: string; address: string; phone: string; date: string; time: string }) {
    const errors: string[] = [];
    if (!fields.name.trim()) errors.push("Please enter your name.");
    if (!fields.address.trim()) errors.push("Please enter your address.");
    const phone = fields.phone.trim();
    if (!phone) errors.push("Please enter your phone number.");
    else if (!PHONE_RE.test(phone) || (phone.match(/\d/g) || []).length < 6)
        errors.push("Please enter a valid phone number.");
    if (!fields.date) errors.push("Please choose a date.");
    else if (!fields.time) errors.push("Please choose a time.");
    return errors;
}

function Booking() {
    const [name, setName] = useState("");
    const [address, setAddress] = useState("");
    const [phone, setPhone] = useState("");
    const [date, setDate] = useState("");
    const [chosenTime, setChosenTime] = useState("");
    const [message, setMessage] = useState("");

    const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
    const [feedback, setFeedback] = useState<string[]>([]);

    // calculated once per visit, in the business time zone
    const [range] = useState(bookableRange);

    // free times for the chosen date
    const [times, setTimes] = useState<TimesState | null>(null);
    const [reloadCount, setReloadCount] = useState(0);
    const timesKey = date ? `${date}#${reloadCount}` : "";

    useEffect(() => {
        if (!timesKey) return;
        let cancelled = false;
        fetchAvailability(date)
            .then((data) => {
                if (!cancelled) setTimes({ key: timesKey, data, error: "" });
            })
            .catch((err: unknown) => {
                if (!cancelled)
                    setTimes({
                        key: timesKey,
                        data: null,
                        error: err instanceof Error ? err.message : "Could not load available times."
                    });
            });
        return () => {
            cancelled = true;
        };
    }, [date, timesKey]);

    const current = times && times.key === timesKey ? times : null;
    const loadingTimes = Boolean(timesKey) && !current;
    const availability = current?.data ?? null;
    const timesError = current?.error ?? "";
    const noTimesLeft = availability ? availability.slots.every((s) => !s.available) : false;
    const allPast = availability ? availability.slots.every((s) => s.reason === "past") : false;

    // a time that became unavailable (e.g. after a reload) is dropped automatically
    const time = availability?.slots.some((s) => s.time === chosenTime && s.available) ? chosenTime : "";

    async function handleSubmit(e: FormEvent) {
        e.preventDefault();

        const errors = validate({ name, address, phone, date, time });
        if (errors.length > 0) {
            setStatus("error");
            setFeedback(errors);
            return;
        }

        setStatus("loading");
        setFeedback([]);

        try {
            const result = await createBooking({
                name,
                address,
                phone,
                date,
                time,
                service: "House Cleaning",
                message
            });

            setStatus("success");
            setFeedback([result.message || "Booking received!"]);

            // reset form after a successful booking
            setName("");
            setAddress("");
            setPhone("");
            setDate("");
            setChosenTime("");
            setMessage("");
        } catch (err) {
            setStatus("error");
            setFeedback([err instanceof Error ? err.message : "Something went wrong. Please try again."]);
            // someone else may have just taken that time — reload the list
            setReloadCount((k) => k + 1);
        }
    }

    let timePlaceholder = "Select time";
    if (!date) timePlaceholder = "Choose a date first";
    else if (loadingTimes) timePlaceholder = "Loading times...";
    else if (timesError) timePlaceholder = "Times could not be loaded";
    else if (noTimesLeft) timePlaceholder = "No free times on this day";

    return (
        <section id="booking" className="section booking">
            <div className="container">
                <div className="section-heading">
                    <p className="label">BOOK A CLEANING</p>
                    <h2>Choose Your Date & Time</h2>
                    <p>Select a date and time for your house cleaning.</p>
                </div>

                <div className="booking-layout">
                    <div className="booking-info">
                        <div className="booking-info-icon" aria-hidden="true">🧹</div>
                        <h3>House Cleaning</h3>
                        <p>Professional house cleaning for your home.</p>
                        <div className="booking-feature">✓ Professional cleaners</div>
                        <div className="booking-feature">✓ Reliable service</div>
                        <div className="booking-feature">✓ Flexible booking</div>
                        <div className="booking-feature">✓ Quality results</div>
                    </div>

                    <form className="booking-form" onSubmit={handleSubmit} noValidate>
                        <div className="form-group">
                            <label htmlFor="booking-name">Your Name</label>
                            <input
                                id="booking-name"
                                type="text"
                                autoComplete="name"
                                placeholder="Name Surname"
                                maxLength={100}
                                required
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="booking-address">Address</label>
                            <input
                                id="booking-address"
                                type="text"
                                autoComplete="street-address"
                                placeholder="Street, building, apartment"
                                maxLength={200}
                                required
                                value={address}
                                onChange={(e) => setAddress(e.target.value)}
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="booking-phone">Phone Number</label>
                            <input
                                id="booking-phone"
                                type="tel"
                                autoComplete="tel"
                                placeholder="+48 000 000 000"
                                maxLength={30}
                                required
                                value={phone}
                                onChange={(e) => setPhone(e.target.value)}
                            />
                        </div>

                        <div className="form-row">
                            <div className="form-group">
                                <label htmlFor="booking-date">📅 Choose Date</label>
                                <input
                                    id="booking-date"
                                    type="date"
                                    min={range.minDate}
                                    max={range.maxDate}
                                    required
                                    value={date}
                                    onChange={(e) => setDate(e.target.value)}
                                />
                            </div>

                            <div className="form-group">
                                <label htmlFor="booking-time">🕐 Choose Time</label>
                                <select
                                    id="booking-time"
                                    value={time}
                                    required
                                    disabled={!availability || noTimesLeft}
                                    onChange={(e) => setChosenTime(e.target.value)}
                                >
                                    <option value="">{timePlaceholder}</option>
                                    {availability?.slots.map((slot) => (
                                        <option key={slot.time} value={slot.time} disabled={!slot.available}>
                                            {slot.available
                                                ? slot.time
                                                : `${slot.time} — ${REASON_LABEL[slot.reason ?? "booked"]}`}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        {timesError && (
                            <div className="error-message form-notice">
                                {timesError}{" "}
                                <button type="button" className="link-button" onClick={() => setReloadCount((k) => k + 1)}>
                                    Try again
                                </button>
                            </div>
                        )}

                        {noTimesLeft && (
                            <div className="error-message form-notice">
                                {allPast
                                    ? "No more times can be booked for this day. Please choose another date."
                                    : "This day is fully booked. Please choose another date."}
                            </div>
                        )}

                        <p className="booking-hint">
                            Max {availability?.maxPerDay ?? 2} bookings per day, at least{" "}
                            {availability?.freeHoursBetween ?? 3} hours apart. Need it sooner? Call{" "}
                            <a href={`tel:${BUSINESS.phoneLink}`}>{BUSINESS.phoneDisplay}</a>.
                        </p>

                        <div className="selected-service">🧹 House Cleaning</div>

                        <div className="form-group">
                            <label htmlFor="booking-message">Additional Message</label>
                            <textarea
                                id="booking-message"
                                rows={4}
                                maxLength={1000}
                                placeholder="Tell us anything we should know..."
                                value={message}
                                onChange={(e) => setMessage(e.target.value)}
                            />
                        </div>

                        <button type="submit" className="booking-button" disabled={status === "loading"}>
                            {status === "loading" ? "Booking..." : "Book Cleaning"}
                        </button>

                        <div aria-live="polite">
                            {status === "success" && <div className="success-message">✓ {feedback[0]}</div>}
                            {status === "error" && (
                                <div className="error-message">
                                    {feedback.map((f) => (
                                        <div key={f}>✕ {f}</div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </form>
                </div>
            </div>
        </section>
    );
}

export default Booking;
