# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

**Backend — install dependencies:**
```bash
pip install -r requirements.txt
```

**Backend — run development server (default port):**
```bash
uvicorn app.main:app --reload
```

**Backend — run on port 8088 (required for frontend to connect):**
```bash
uvicorn app.main:app --reload --port 8088
```

**Backend — run with PostgreSQL instead of SQLite:**
```bash
export DATABASE_URL="postgresql://user:password@localhost:5432/ttd_db"
uvicorn app.main:app --reload --port 8088
```

Interactive API docs: `http://127.0.0.1:8088/docs`

**Frontend — install and run:**
```bash
cd frontend
npm install
npm run dev
```

Frontend runs at `http://localhost:3000`.

## Architecture

This is a full-stack application: a **FastAPI + SQLAlchemy** REST API backend paired with a **Next.js 14 (App Router)** frontend. No auth tokens are used — identity is passed as a `username` query parameter on every API request (simulated session).

### Backend Layer Structure

- `app/main.py` — App entrypoint. Registers all routers, seeds the database on startup (`initialize_data`), and sets up CORS.
- `app/database.py` — SQLAlchemy engine/session setup. Defaults to SQLite (`ttd_darshan.db`); reads `DATABASE_URL` env var for PostgreSQL.
- `app/models.py` — ORM models: `User`, `DarshanType`, `Booking`, `Person`. `Booking` has a cascade-delete relationship to `Person`.
- `app/schemas.py` — Pydantic request/response models for validation and serialization.
- `app/crud.py` — All database logic. Routes call into `crud` functions; no DB queries in route handlers.
- `app/routes/` — Four routers:
  - `auth.py` — `POST /login`
  - `booking.py` — User-facing booking CRUD (`/bookings`, `/bookings/my`, `/bookings/{id}/cancel`, `/bookings/{id}/reschedule`)
  - `availability.py` — `GET /availability` (public, no username required)
  - `admin.py` — `GET|PUT /admin/bookings/...` and `GET /admin/availability/summary`; enforced by `require_admin()` helper

### Frontend Structure (`frontend/`)

- `app/` — Next.js App Router pages: `login`, `dashboard`, `book`, `my-bookings`, `availability`, `admin`
- `lib/api.ts` — Axios client; `baseURL` is hardcoded to `http://127.0.0.1:8088`. All API calls pass `username` as a query param.
- `lib/auth-context.tsx` — React context (`AuthProvider`/`useAuth`). Persists `ttd_username` and `ttd_role` to `localStorage` on login; clears them on logout.
- `components/ui/` — shadcn/ui component library (Button, Card, Dialog, Input, Label, Badge).
- `components/` — Shared layout components: `government-header`, `government-footer`, `minister-profile`, `theme-toggle`, `csv-export-button`.

### Key Domain Rules

- **Darshan types** are seeded at startup: `Protocol` (unlimited capacity), `VIP` (max 12 persons/day, slot 06:00), `Supadhama` (max 6 persons/day, slot 15:00).
- **Capacity** is enforced by counting non-cancelled `number_of_persons` across bookings for a given `(darshan_type_id, darshan_date)`.
- **Booking statuses**: `BOOKED`, `CANCELLED`, `RESCHEDULED`. Cancelled bookings free up capacity. Rescheduled bookings retain `RESCHEDULED` status even after further changes via admin.
- **Authorization**: Regular users can only cancel/reschedule their own bookings. Admin bypasses ownership checks. Admin role is checked by comparing `user.role == "admin"` — there is no JWT/token.
- **Booking reference IDs** are generated as `"TTD" + 8 random hex chars` (e.g., `TTD1A2B3C4D`).
- Passwords are stored and compared in **plaintext** — no hashing.
- **`GET /bookings`** has dual behaviour: admins see all bookings in the date range; regular users see only their own bookings filtered to that range.

### Seeded Credentials

| Username | Password  | Role  |
|----------|-----------|-------|
| admin    | Admin@123 | admin |
| user1–4  | User@123  | user  |

### `_build_booking_detail` duplication

The helper `_build_booking_detail` exists identically in both `routes/booking.py` and `routes/admin.py`. Any changes to `BookingDetailOut` construction must be updated in both places.
