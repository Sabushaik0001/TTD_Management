# TTD Darshan Ticket Booking Management System

Internal booking management system for TTD Darshan tickets.

---

## Setup & Run

### 1. Install dependencies

```bash
pip install -r requirements.txt
```

### 2. Run the server

```bash
uvicorn app.main:app --reload
```

Server starts at: http://127.0.0.1:8000

Swagger UI: http://127.0.0.1:8000/docs

---

## Predefined Users

| Username | Password  | Role  |
|----------|-----------|-------|
| admin    | Admin@123 | admin |
| user1    | user@123  | user
| user2    | User@123  | user  |
| user3    | User@123  | user  |
| user4    | User@123  | user  |

---

## Darshan Types

| Type      | Slot Time | Max Capacity/Day |
|-----------|-----------|-----------------|
| Protocol  | —         | Unlimited        |
| VIP       | 06:00 AM  | 12 persons       |
| Supadhama | 03:00 PM  | 6 persons        |

---

## API Overview

### Authentication
| Method | Endpoint | Description          |
|--------|----------|----------------------|
| POST   | /login   | Login with credentials |

### Bookings (pass `username` as query param)
| Method | Endpoint                          | Description                  |
|--------|-----------------------------------|------------------------------|
| POST   | /bookings                         | Book a darshan               |
| GET    | /bookings/my                      | View your own bookings       |
| GET    | /bookings                         | Bookings in date range       |
| PUT    | /bookings/{id}/cancel             | Cancel a booking             |
| PUT    | /bookings/{id}/reschedule         | Reschedule a booking         |

### Availability
| Method | Endpoint      | Description                         |
|--------|---------------|-------------------------------------|
| GET    | /availability | Calendar availability by date range |

### Admin (admin only, pass `username=admin`)
| Method | Endpoint                              | Description                    |
|--------|---------------------------------------|--------------------------------|
| GET    | /admin/bookings                       | View all bookings              |
| GET    | /admin/bookings/user/{username}       | View bookings for a user       |
| PUT    | /admin/bookings/{id}/cancel           | Cancel any booking             |
| PUT    | /admin/bookings/{id}                  | Modify booking date/status     |
| GET    | /admin/availability/summary           | Detailed availability summary  |

---

## Example: Book a Darshan

```bash
curl -X POST "http://127.0.0.1:8000/bookings?username=user1" \
  -H "Content-Type: application/json" \
  -d '{
    "darshan_type": "VIP",
    "darshan_date": "2026-03-01",
    "persons": [
      {
        "name": "Ravi Kumar",
        "aadhar_number": "123456789012",
        "mobile_number": "9876543210",
        "gender": "Male",
        "age": 35
      }
    ]
  }'
```

## Example: Check Availability

```bash
curl "http://127.0.0.1:8000/availability?start_date=2026-03-01&end_date=2026-03-07"
```

## Example: Reschedule

```bash
curl -X PUT "http://127.0.0.1:8000/bookings/1/reschedule?username=user1" \
  -H "Content-Type: application/json" \
  -d '{"new_date": "2026-03-10"}'
```

---

## Database

By default uses **SQLite** (`ttd_darshan.db` in project root).

To use PostgreSQL, set the environment variable:

```bash
export DATABASE_URL="postgresql://user:password@localhost:5432/ttd_db"
uvicorn app.main:app --reload
```
