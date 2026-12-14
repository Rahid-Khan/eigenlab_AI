@echo off
setlocal
cd /d "%~dp0"
where py >nul 2>nul || (echo Python launcher py was not found. Install Python 3.12 first. & pause & exit /b 1)
where npm >nul 2>nul || (echo npm was not found. Install Node.js LTS first. & pause & exit /b 1)
if not exist backend\.venv\Scripts\python.exe (
  py -3.12 -m venv backend\.venv 2>nul || py -3 -m venv backend\.venv
)
backend\.venv\Scripts\python.exe -m pip install --upgrade pip
backend\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
start "EigenLab AI Backend" cmd /k "cd /d %~dp0backend && .venv\Scripts\python.exe -m uvicorn main:app --host 127.0.0.1 --port 8000"
cd frontend
if not exist node_modules npm install
start "EigenLab AI Frontend" cmd /k "cd /d %~dp0frontend && npm run dev"
timeout /t 5 >nul
start http://127.0.0.1:5173
endlocal
