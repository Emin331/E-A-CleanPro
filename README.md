# E&A CleanPro

House cleaning booking website for Warsaw — customers pick a free date and
time, send a booking or a message, and the owner manages everything in an
admin panel.

**Live site:** https://my-app-three-taupe-94.vercel.app

## Features

- Online booking with live availability (max 2 bookings per day, 3 free hours
  between bookings, no past times, up to 90 days ahead)
- Contact form
- Admin panel (`/admin.html`) — view bookings and messages, change booking
  status, search and filter
- Form validation on both the site and the server, spam limits per visitor

## Tech stack

- **Frontend:** React, TypeScript, Vite
- **Backend:** Node.js, Express (runs as a Vercel serverless function)
- **Database:** Upstash Redis (local development uses JSON files)
- **Hosting:** Vercel

## Project structure

```
Cleaning/
├── my-app/    React frontend (website + admin panel)
├── backend/   Express API
├── api/       Vercel entry point for the API
└── vercel.json
```

Setup, local development and deployment steps:
[Cleaning/README.md](Cleaning/README.md)
