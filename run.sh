#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
python3 -m venv backend/.venv
./backend/.venv/bin/python -m pip install -r backend/requirements.txt
(cd backend && ./.venv/bin/python -m uvicorn main:app --host 127.0.0.1 --port 8000) &
BACKEND_PID=$!
trap 'kill $BACKEND_PID' EXIT
cd frontend
[ -d node_modules ] || npm install
npm run dev
