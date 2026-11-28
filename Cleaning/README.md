# E&A CleanPro — Full Stack

- `my-app/` — React + TypeScript + Vite frontend (website + admin panel)
- `backend/` — Express API for bookings, contact messages and admin login
- `api/index.js` — the same API as a Vercel serverless function
- `vercel.json` — tells Vercel how to build the site and route `/api/*`

## Run locally

```bash
npm install          # installs concurrently at the root
npm run install:all  # installs backend + frontend deps
cp backend/.env.example backend/.env    # then set ADMIN_USERNAME / ADMIN_PASSWORD
cp my-app/.env.example my-app/.env
npm run dev
```

- backend → http://localhost:5000
- frontend → http://localhost:5173
- admin panel → http://localhost:5173/admin.html

Locally, data is saved in `backend/data/*.json` (not committed to git).

Single-port production mode on your own server: `npm start`
(builds the frontend and serves everything from http://localhost:5000).

## Deploy on Vercel (frontend + backend together)

One-time setup in the Vercel dashboard (project → **Settings**):

1. **Build and Deployment → Root Directory:** `Cleaning`
   (the folder with `vercel.json`). Leave the build/install/output
   commands on their defaults — `vercel.json` sets them.
2. **Storage → Create / Connect Database → Upstash (Redis)**, free plan,
   connect it to this project. Vercel adds the database variables itself.
   Without it the API answers "Database is not connected".
3. **Environment Variables:** add `ADMIN_USERNAME` and `ADMIN_PASSWORD`
   (a long, unique password). Optional: `SESSION_SECRET`, `TIME_ZONE`.
4. **Deployments → Redeploy** (or push to `main`).

Check: `https://<your-site>/api/health` should show `"storage":"redis"`.

Customers must be able to open the site: in **Settings → Deployment
Protection**, Vercel Authentication should not cover the production domain.

## Booking rules

Set in `backend/utils/schedule.js`: time slots, max 2 bookings per day,
3 free hours between bookings, today's slots need 60 minutes' notice,
bookings up to 90 days ahead. The server enforces all of them; the form
shows the same state from `/api/bookings/availability`.

Public forms are limited per visitor IP (10 bookings / 5 messages per hour);
admin login is blocked for 15 minutes after 5 wrong passwords.

## Admin panel

`/admin.html` — log in with `ADMIN_USERNAME` / `ADMIN_PASSWORD`.
The server returns a signed session token (valid 12 hours, kept only until
the browser tab is closed); the password is never stored in the browser.
Changing `ADMIN_PASSWORD` logs every admin session out.
