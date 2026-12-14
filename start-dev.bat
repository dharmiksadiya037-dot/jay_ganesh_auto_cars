@echo off
REM Starts the API and the Vite client in two terminal windows.
setlocal

REM Fall back to the default Node install location if npm is not on PATH.
where npm >nul 2>nul
if errorlevel 1 set "PATH=C:\Program Files\nodejs;%PATH%"

echo Starting Jay Ganesh Auto Cars...
start "JG Auto Cars API :5000" cmd /k "cd /d %~dp0server && npm run dev"
start "JG Auto Cars Client :5173" cmd /k "cd /d %~dp0client && npm run dev"

echo.
echo API    : http://localhost:5000
echo Client : http://localhost:5173
endlocal
