# CleanPro Backend

Express API for the CleanPro website: the booking form, the contact form and
the admin panel.

- `app.js` — the API (routes, CORS, error handling)
- `server.js` — local / own-server entry point (`app.listen`, serves the built frontend)
- `../api/index.js` — Vercel entry point (same `app.js`)

## Storage

`utils/store.js` picks the engine automatically:

- **Upstash Redis** when `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN`
  (or Vercel's `KV_REST_API_URL` + `KV_REST_API_TOKEN`) are set — production.
- **JSON files** in `data/` otherwise — local development.

On Vercel without a database the API refuses with a clear 503 message
instead of losing data.

## Setup

```bash
cd backend
npm install
cp .env.example .env
npm run dev
```

Server runs at `http://localhost:5000` by default (change `PORT` in `.env`).

## Endpoints

| Method | Path                                   | Description                              |
|--------|----------------------------------------|------------------------------------------|
| GET    | `/api/health`                          | Health check (shows the storage engine)  |
| GET    | `/api/bookings/availability?date=YYYY-MM-DD` | Free / taken times for a day       |
| POST   | `/api/bookings`                        | Create a booking                          |
| POST   | `/api/contact`                         | Send a contact message                    |
| POST   | `/api/admin/login`                     | `{ username, password }` → session token  |
| GET    | `/api/bookings`                        | List bookings (admin)                     |
| PATCH  | `/api/bookings/:id`                    | `{ status }` — update a booking (admin)   |
| GET    | `/api/contact`                         | List contact messages (admin)             |

Admin routes need the header `Authorization: Bearer <token>` from the login.

### POST /api/bookings

```json
{
  "name": "John Smith",
  "address": "Street 1, Warsaw",
  "phone": "+48 000 000 000",
  "date": "2026-12-20",
  "time": "10:00 AM",
  "service": "House Cleaning",
  "message": "Please bring extra supplies."
}
```

### POST /api/contact

```json
{
  "name": "John Smith",
  "email": "john@email.com",
  "message": "Do you clean offices too?"
}
```
