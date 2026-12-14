@echo off
setlocal
echo Stopping EigenLab AI local servers on ports 8000 and 5173...
for /f "tokens=5" %%p in ('netstat -ano ^| findstr :8000 ^| findstr LISTENING') do taskkill /PID %%p /F >nul 2>nul
for /f "tokens=5" %%p in ('netstat -ano ^| findstr :5173 ^| findstr LISTENING') do taskkill /PID %%p /F >nul 2>nul
echo Stopped.
pause
endlocal
