# AW Downloader Pro — Updater
$ErrorActionPreference = "Stop"
$ScriptDir   = Split-Path -Parent $MyInvocation.MyCommand.Path
$ProjectRoot = Split-Path -Parent $ScriptDir

Write-Host "Updating yt-dlp…" -ForegroundColor Cyan
& python -m pip install --upgrade yt-dlp
Write-Host "✔ yt-dlp updated" -ForegroundColor Green

if (Get-Command winget -ErrorAction SilentlyContinue) {
    Write-Host "Updating winget packages…" -ForegroundColor Cyan
    & winget upgrade --all --silent --accept-package-agreements --accept-source-agreements
}

$FrontendDist = Join-Path $ProjectRoot "frontend\dist"
if (-not (Test-Path $FrontendDist)) {
    Write-Host "Building frontend…" -ForegroundColor Cyan
    Push-Location (Join-Path $ProjectRoot "frontend")
    & npm install --silent
    & npm run build
    Write-Host "✔ Frontend built" -ForegroundColor Green
    Pop-Location
}

Write-Host "`n✔ Update complete. Restart AW Downloader Pro." -ForegroundColor Green
