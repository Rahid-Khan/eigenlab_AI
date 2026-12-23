# Installation

## Windows

Use the [PowerShell commands in the README](README.md#run-locally) from the project root.

## Linux / macOS

Install Python 3.12 and Node.js LTS, then run these commands from the project root.

```bash
python3.12 -m venv backend/.venv
backend/.venv/bin/python -m pip install -r backend/requirements.txt
npm --prefix frontend ci
npm --prefix frontend run build
backend/.venv/bin/python -m uvicorn main:app --app-dir backend --host 127.0.0.1 --port 8010
```

Open [the local app](http://127.0.0.1:8010/). Run the last command for subsequent sessions and press **Ctrl+C** to stop the server. Rebuild the frontend after changing its source. The built app runs offline after dependency installation.

## Development with live reload

After installing dependencies, use two terminals in the project root. Start the API in the first terminal.

```powershell
.\backend\.venv\Scripts\python.exe -m uvicorn main:app --app-dir backend --host 127.0.0.1 --port 8000 --reload
```

On Linux or macOS use `backend/.venv/bin/python` in the API command. Start Vite in the second terminal.

```bash
npm --prefix frontend run dev
```

Open [Vite](http://127.0.0.1:5173/). On Windows PowerShell, `npm.cmd` also runs the npm command.

## Docker
```bash
docker compose up --build
```
Compose publishes only on 127.0.0.1:8000. Local-only binding by default.
