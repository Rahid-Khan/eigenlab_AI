@echo off
setlocal
cd /d "%~dp0"
where py >nul 2>nul || (echo ERROR: Python not found. Install Python 3.12 first, then run setup.bat. & pause & exit /b 1)
where node >nul 2>nul || (echo ERROR: Node.js not found. Install Node.js LTS first, then run setup.bat. & pause & exit /b 1)
if not exist backend\.venv\Scripts\python.exe (
  echo First run: creating environment and installing dependencies...
  call setup.bat || exit /b 1
)
if not exist frontend\node_modules (
  echo Installing frontend dependencies...
  cd frontend && call npm install && cd .. || (echo ERROR: Frontend install failed. & pause & exit /b 1)
)
start "EigenLab AI Backend" cmd /k "cd /d %~dp0backend && .venv\Scripts\python.exe -m uvicorn main:app --host 127.0.0.1 --port 8000"
echo Waiting for backend health...
for /l %%i in (1,1,30) do (
  curl -s http://127.0.0.1:8000/api/health >nul 2>nul && goto healthy
  timeout /t 1 >nul
)
echo ERROR: Backend did not become healthy on 127.0.0.1:8000. Check the backend window.
pause
exit /b 1
:healthy
echo Backend healthy.
start "EigenLab AI Frontend" cmd /k "cd /d %~dp0frontend && npm run dev -- --host 127.0.0.1 --port 5173"
timeout /t 4 >nul
start http://127.0.0.1:5173
echo EigenLab AI running locally at http://127.0.0.1:5173 (local-only binding).
endlocal
