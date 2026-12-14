# Installation

## Windows (one click)
1. Install Python 3.12 and Node.js LTS.
2. Run `setup.bat` once (checks Python/Node, creates venv, installs backend + frontend dependencies, builds frontend).
3. Run `start.bat` — starts FastAPI on 127.0.0.1:8000, checks health, starts frontend on 127.0.0.1:5173, opens browser.
4. Run `stop.bat` to stop local servers.
After setup, the classroom version runs offline.

## Linux / macOS
```bash
./start.sh
```

## Manual
```bash
cd backend && python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
.venv/bin/python -m uvicorn main:app --host 127.0.0.1 --port 8000
cd ../frontend && npm install && npm run dev -- --host 127.0.0.1 --port 5173
```

## Docker
```bash
docker compose up --build
```
Compose publishes only on 127.0.0.1:8000. Local-only binding by default.
