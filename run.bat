@echo off
:: ╔══════════════════════════════════════════════════════╗
::   AW Downloader Pro v5.1 — Windows Launcher
:: ╚══════════════════════════════════════════════════════╝
title AW Downloader Pro

set "SCRIPT_DIR=%~dp0"
set "BACKEND_DIR=%SCRIPT_DIR%backend"
set "CONFIG_FILE=%SCRIPT_DIR%config\awdl.json"
set "PID_FILE=%TEMP%\awdl_server.pid"
set "LOG_FILE=%TEMP%\awdl_server.log"
set "PORT=8765"

:: Read port from config if available
if exist "%CONFIG_FILE%" (
  for /f "tokens=2 delims=:," %%a in ('findstr /i "web_port" "%CONFIG_FILE%"') do (
    set "PORT=%%a"
    set "PORT=!PORT: =!"
  )
)

cd /d "%BACKEND_DIR%"

echo.
echo   ╔══════════════════════════════════════════════════════╗
echo   ║                                                      ║
echo   ║   [Downloader] AW Downloader Pro  v5.1 (Windows)    ║
echo   ║                                                      ║
echo   ║   Web UI:  http://localhost:%PORT%                       ║
echo   ║   Stop:    Press Ctrl+C                              ║
echo   ║                                                      ║
echo   ╚══════════════════════════════════════════════════════╝
echo.

:: Try to open browser after a short delay
start "" cmd /c "timeout /t 2 >nul && start http://localhost:%PORT%"

python -m uvicorn main:app --host 0.0.0.0 --port %PORT% --log-level warning
pause
