# VM_SETUP — TTD Darshan Booking System

Complete guide to push this project to GitHub and deploy the full stack
(FastAPI backend + Next.js frontend) on a fresh Linux VM.

---

## PART 1 — Push Code to GitHub (Run on Your Local Machine)

### Step 1 — Create a Root-Level `.gitignore`

Create the file `C:\Users\KARISHMA SHAIK\TTD\.gitignore` with the content below
before staging anything:

```
# Python
__pycache__/
*.pyc
*.pyo
*.pyd
.Python
venv/
.venv/
*.egg-info/

# Environment variables
.env
.env.*

# SQLite database (runtime artifact)
*.db

# Claude Code
.claude/

# OS
.DS_Store
Thumbs.db

# Node (root level, frontend has its own)
node_modules/
```

### Step 2 — Initialize Git and Make the First Commit

Run all of these commands from the project root (`C:\Users\KARISHMA SHAIK\TTD`):

```bash
git init
git add .
git commit -m "Initial commit: TTD Darshan Booking System"
```

### Step 3 — Create a Repository on GitHub

1. Go to **https://github.com/new**
2. Set **Repository name** (e.g., `ttd-darshan-booking`)
3. Choose **Public** or **Private**
4. Leave "Initialize this repository" **unchecked**
5. Click **Create repository**

### Step 4 — Link and Push to GitHub

Replace `<YOUR_USERNAME>` and `<REPO_NAME>` with your actual values:

```bash
git remote add origin https://github.com/<YOUR_USERNAME>/<REPO_NAME>.git
git branch -M main
git push -u origin main
```

> **Verify:** Refresh the GitHub repository page — all project files should be visible.

---

## PART 2 — VM Prerequisites (Run on the VM)

> Tested on **Ubuntu 22.04 LTS**. Run all commands as a user with `sudo` access.

### Step 1 — Update System Packages

```bash
sudo apt update && sudo apt upgrade -y
```

### Step 2 — Install Git

```bash
sudo apt install git -y
git --version
```

### Step 3 — Install Python 3.11

```bash
sudo apt install python3.11 python3.11-venv python3.11-dev python3-pip -y
python3.11 --version
```

### Step 4 — Install Node.js 18+ and npm

```bash
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install nodejs -y
node --version    # should be v18.x or higher
npm --version
```

### Step 5 — (Optional) Install PM2 for Process Management

PM2 keeps both services alive after you close the SSH session:

```bash
sudo npm install -g pm2
```

---

## PART 3 — Clone the Repository onto the VM

```bash
git clone https://github.com/<YOUR_USERNAME>/<REPO_NAME>.git
cd <REPO_NAME>
```

> All subsequent steps assume your working directory is the project root
> (`<REPO_NAME>/`) unless stated otherwise.

---

## PART 4 — Backend Setup (FastAPI)

### Step 1 — Create and Activate a Python Virtual Environment

```bash
python3.11 -m venv venv
source venv/bin/activate
```

Your prompt should now show `(venv)` at the beginning.

### Step 2 — Install Python Dependencies

```bash
pip install --upgrade pip
pip install -r requirements.txt
```

### Step 3 — Run the Backend Server

**Development mode (with auto-reload):**

```bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 8088
```

**Production mode (no auto-reload):**

```bash
uvicorn app.main:app --host 0.0.0.0 --port 8088 --workers 2
```

> - The server starts at `http://<VM_IP>:8088`
> - Interactive API docs: `http://<VM_IP>:8088/docs`
> - The SQLite database file `ttd_darshan.db` is created automatically on first run.
> - Predefined users and darshan types are seeded on startup.

**Seeded credentials for testing:**

| Username | Password  | Role  |
|----------|-----------|-------|
| admin    | Admin@123 | admin |
| user1    | User@123  | user  |
| user2    | User@123  | user  |

---

## PART 5 — Frontend Setup (Next.js)

### Step 1 — Navigate to the Frontend Directory

```bash
cd frontend
```

### Step 2 — Point the API Client to Your VM's Backend

The API base URL is hardcoded in `frontend/lib/api.ts`.
Replace `127.0.0.1` with your VM's actual IP or domain:

```bash
sed -i 's|http://127.0.0.1:8088|http://<VM_IP>:8088|g' lib/api.ts
```

> Skip this step if you are accessing the app from the same machine.

### Step 3 — Install Node Dependencies

```bash
npm install
```

### Step 4 — Build and Start (Production)

```bash
npm run build
npm run start -- --port 3000
```

**OR — Development mode (with hot reload):**

```bash
npm run dev
```

> The frontend is now accessible at `http://<VM_IP>:3000`

---

## PART 6 — Run Both Services Persistently with PM2

Use this section to keep the backend and frontend running after you exit SSH.

### Step 1 — Start Backend with PM2

From the project root (with virtualenv **deactivated**):

```bash
pm2 start "venv/bin/uvicorn app.main:app --host 0.0.0.0 --port 8088 --workers 2" \
    --name ttd-backend
```

### Step 2 — Start Frontend with PM2

```bash
cd frontend
pm2 start "npm run start -- --port 3000" --name ttd-frontend
cd ..
```

### Step 3 — Save PM2 Process List (Survives Reboots)

```bash
pm2 save
pm2 startup
```

Run the `sudo` command that PM2 prints after `pm2 startup`.

### Step 4 — Useful PM2 Commands

```bash
pm2 list                  # View all running processes
pm2 logs ttd-backend      # Stream backend logs
pm2 logs ttd-frontend     # Stream frontend logs
pm2 restart ttd-backend   # Restart backend
pm2 stop ttd-frontend     # Stop frontend
pm2 delete ttd-backend    # Remove from PM2
```

---

## PART 7 — Open VM Firewall Ports (If Required)

If your VM has a firewall (e.g., AWS Security Group, GCP Firewall, or UFW),
allow inbound traffic on these ports:

| Port | Service       |
|------|---------------|
| 8088 | FastAPI backend |
| 3000 | Next.js frontend |
| 22   | SSH            |

**UFW example:**

```bash
sudo ufw allow 8088/tcp
sudo ufw allow 3000/tcp
sudo ufw reload
```

---

## Quick Reference — Service URLs

| Service          | URL                          |
|------------------|------------------------------|
| Frontend         | `http://<VM_IP>:3000`        |
| Backend API      | `http://<VM_IP>:8088`        |
| API Docs (Swagger) | `http://<VM_IP>:8088/docs` |

---

## Troubleshooting

| Problem | Fix |
|---------|-----|
| `uvicorn: command not found` | Activate virtualenv: `source venv/bin/activate` |
| `npm: command not found` | Re-run Node.js install in Step 4 of Part 2 |
| Frontend shows API errors | Verify `lib/api.ts` baseURL matches backend IP and port |
| Port already in use | `sudo lsof -i :<PORT>` then `kill <PID>` |
| DB not seeded | Delete `ttd_darshan.db` and restart the backend |
