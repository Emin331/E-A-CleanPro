const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

type ApiResponse<T> = {
    success: boolean;
    message?: string;
    errors?: string[];
} & T;

// Error with the HTTP status, so callers can react to e.g. 401.
export class ApiError extends Error {
    status: number;
    constructor(message: string, status: number) {
        super(message);
        this.status = status;
    }
}

const NETWORK_ERROR = "Could not reach the server. Please check your connection and try again.";

async function request<T>(path: string, init: RequestInit = {}): Promise<ApiResponse<T>> {
    let res: Response;
    try {
        res = await fetch(`${API_URL}${path}`, init);
    } catch {
        throw new ApiError(NETWORK_ERROR, 0);
    }

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
        const errors = data.errors as string[] | undefined;
        throw new ApiError(
            errors?.join(" ") || data.message || `Request failed (HTTP ${res.status}).`,
            res.status
        );
    }

    return data as ApiResponse<T>;
}

function jsonInit(method: string, body: unknown, headers: Record<string, string> = {}): RequestInit {
    return {
        method,
        headers: { "Content-Type": "application/json", ...headers },
        body: JSON.stringify(body)
    };
}

// ---- Public ----

export interface BookingPayload {
    name: string;
    address: string;
    phone: string;
    date: string;
    time: string;
    service: string;
    message: string;
}

export interface ContactPayload {
    name: string;
    email: string;
    message: string;
}

export interface SlotState {
    time: string;
    available: boolean;
    reason?: "past" | "booked" | "too_close" | "day_full";
}

export interface Availability {
    date: string;
    minDate: string;
    maxDate: string;
    maxPerDay: number;
    freeHoursBetween: number;
    fullyBooked: boolean;
    slots: SlotState[];
}

// Which times are still free on a given day (YYYY-MM-DD).
export function fetchAvailability(date: string) {
    return request<Availability>(`/bookings/availability?date=${encodeURIComponent(date)}`);
}

export function createBooking(payload: BookingPayload) {
    return request<{ booking: { id: string; date: string; time: string } }>(
        "/bookings",
        jsonInit("POST", payload)
    );
}

export function sendContactMessage(payload: ContactPayload) {
    return request<object>("/contact", jsonInit("POST", payload));
}

// ---- Admin ----

export interface Booking {
    id: string;
    createdAt: string;
    name: string;
    address: string;
    phone: string;
    date: string;
    time: string;
    service: string;
    message: string;
    status: "pending" | "confirmed" | "done" | "cancelled";
}

export interface ContactMessage {
    id: string;
    createdAt: string;
    name: string;
    email: string;
    message: string;
}

// A login session. Only the signed token is kept — never the password.
export interface AdminSession {
    username: string;
    token: string;
    expiresAt: number;
}

// sessionStorage: forgotten when the browser tab/window is closed.
const SESSION_STORAGE = "cleanpro_admin_session";

export function getStoredSession(): AdminSession | null {
    try {
        const raw = sessionStorage.getItem(SESSION_STORAGE);
        if (!raw) return null;
        const session = JSON.parse(raw) as AdminSession;
        return session.expiresAt > Date.now() ? session : null;
    } catch {
        return null;
    }
}

export function storeSession(session: AdminSession) {
    try {
        sessionStorage.setItem(SESSION_STORAGE, JSON.stringify(session));
    } catch {
        // storage blocked (private mode) — the session still works until reload
    }
}

export function clearSession() {
    try {
        sessionStorage.removeItem(SESSION_STORAGE);
    } catch {
        // ignore
    }
}

function auth(session: AdminSession) {
    return { Authorization: `Bearer ${session.token}` };
}

export async function adminLogin(username: string, password: string): Promise<AdminSession> {
    const data = await request<{ username: string; token: string; expiresAt: number }>(
        "/admin/login",
        jsonInit("POST", { username, password })
    );
    return { username: data.username, token: data.token, expiresAt: data.expiresAt };
}

export function fetchBookings(session: AdminSession) {
    return request<{ bookings: Booking[]; count: number }>("/bookings", { headers: auth(session) });
}

export function fetchContacts(session: AdminSession) {
    return request<{ contacts: ContactMessage[]; count: number }>("/contact", { headers: auth(session) });
}

export async function updateBookingStatus(
    session: AdminSession,
    id: string,
    status: Booking["status"]
): Promise<Booking> {
    const data = await request<{ booking: Booking }>(
        `/bookings/${encodeURIComponent(id)}`,
        jsonInit("PATCH", { status }, auth(session))
    );
    return data.booking;
}
