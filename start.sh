#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
command -v python3 >/dev/null || { echo "ERROR: Python 3 not found."; exit 1; }
command -v node >/dev/null || { echo "ERROR: Node.js not found."; exit 1; }
[ -x backend/.venv/bin/python ] || python3 -m venv backend/.venv
./backend/.venv/bin/python -m pip install -r backend/requirements.txt
(cd backend && ./.venv/bin/python -m uvicorn main:app --host 127.0.0.1 --port 8000) &
BACKEND_PID=$!
trap 'kill $BACKEND_PID' EXIT
for i in $(seq 1 30); do
  curl -fs http://127.0.0.1:8000/api/health >/dev/null 2>&1 && break
  sleep 1
done
curl -fs http://127.0.0.1:8000/api/health >/dev/null || { echo "ERROR: backend not healthy"; exit 1; }
cd frontend
[ -d node_modules ] || npm install
echo "EigenLab AI: http://127.0.0.1:5173 (local-only)"
npm run dev -- --host 127.0.0.1 --port 5173
