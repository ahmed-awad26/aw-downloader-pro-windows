@echo off
:: Quick launcher for install.ps1 from CMD / Explorer
echo Launching AW Downloader Pro installer...
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0install.ps1" %*
