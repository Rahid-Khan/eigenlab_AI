@echo off
setlocal
cd /d "%~dp0"
echo EigenLab AI setup
where py >nul 2>nul || (echo ERROR: Python not found. Install Python 3.12 from python.org and tick "Add to PATH". & pause & exit /b 1)
where node >nul 2>nul || (echo ERROR: Node.js not found. Install Node.js LTS from nodejs.org. & pause & exit /b 1)
where npm >nul 2>nul || (echo ERROR: npm not found. Reinstall Node.js LTS. & pause & exit /b 1)
py --version
node --version
if not exist backend\.venv\Scripts\python.exe (
  py -3.12 -m venv backend\.venv 2>nul || py -3 -m venv backend\.venv || (echo ERROR: Could not create virtual environment. & pause & exit /b 1)
)
backend\.venv\Scripts\python.exe -m pip install --upgrade pip || (echo ERROR: pip upgrade failed. Check internet connection. & pause & exit /b 1)
backend\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt || (echo ERROR: Backend dependencies failed. & pause & exit /b 1)
cd frontend
if not exist node_modules call npm install || (echo ERROR: Frontend dependencies failed. & pause & exit /b 1)
call npm run build || (echo ERROR: Frontend build failed. & pause & exit /b 1)
cd ..
echo Setup complete. Run start.bat. After setup, the classroom version runs offline.
pause
endlocal
