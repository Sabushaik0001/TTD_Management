# TTD Darshan Booking Management System — Run Instructions

## Project Structure

```
C:\Users\KARISHMA SHAIK\TTD\
├── app\                  ← FastAPI backend
├── frontend\             ← Next.js frontend
├── requirements.txt
└── Instructions.md
```

---

## 1. Backend (FastAPI)

**Path:**
```
C:\Users\KARISHMA SHAIK\TTD
```

**Step 1 — Install dependencies (first time only):**
```bash
pip install -r requirements.txt
```

**Step 2 — Fix SQLite DLL (first time only, Anaconda only):**
```bash
cp "c:/users/anaconda3/Library/bin/sqlite3.dll" "c:/users/anaconda3/DLLs/sqlite3.dll"
```

**Step 3 — Start the backend server:**
```bash
uvicorn app.main:app --reload --port 8088
```

**Backend runs at:** `http://127.0.0.1:8088`
**Swagger API Docs:** `http://127.0.0.1:8088/docs`

> The database (`ttd_darshan.db`) and seed data (users + darshan types) are created automatically on first startup.

---

## 2. Frontend (Next.js)

**Path:**
```
C:\Users\KARISHMA SHAIK\TTD\frontend
```

**Step 1 — Install dependencies (first time only):**
```bash
cd "C:\Users\KARISHMA SHAIK\TTD\frontend"
npm install
```

**Step 2 — Start the frontend (development mode):**
```bash
cd "C:\Users\KARISHMA SHAIK\TTD\frontend"
npm run dev -- --port 3001
```

**Frontend runs at:** `http://localhost:3001`

---

## 3. Running Both Together

Open **two separate terminals** and run one command in each:

| Terminal | Directory | Command |
|----------|-----------|---------|
| Terminal 1 (Backend) | `C:\Users\KARISHMA SHAIK\TTD` | `uvicorn app.main:app --reload --port 8088` |
| Terminal 2 (Frontend) | `C:\Users\KARISHMA SHAIK\TTD\frontend` | `npm run dev -- --port 3001` |

Then open your browser at: **`http://localhost:3001`**

---

## 4. Login Credentials

| Username | Password  | Role  |
|----------|-----------|-------|
| admin    | Admin@123 | Admin |
| user1    | User@123  | User  |
| user2    | User@123  | User  |
| user3    | User@123  | User  |
| user4    | User@123  | User  |

---

## 5. Optional — Run Frontend in Production Mode

```bash
cd "C:\Users\KARISHMA SHAIK\TTD\frontend"
npm run build
npm start -- --port 3001
```

---

## 6. Optional — Use PostgreSQL Instead of SQLite

Set the environment variable before starting the backend:

```bash
set DATABASE_URL=postgresql://user:password@localhost:5432/ttd_db
uvicorn app.main:app --reload --port 8088
```
