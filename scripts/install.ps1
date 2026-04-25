# ╔══════════════════════════════════════════════════════╗
#   AW Downloader Pro v5.1 — Windows Installer
#   Author: Ahmed Awad (github.com/ahmed-awad26)
# ╚══════════════════════════════════════════════════════╝
#Requires -Version 5.1
param(
    [string]$DownloadRoot = "",
    [switch]$SkipFrontend,
    [switch]$UseChoco
)

$ErrorActionPreference = "Stop"
$ScriptDir   = Split-Path -Parent $MyInvocation.MyCommand.Path
$ProjectRoot = Split-Path -Parent $ScriptDir
$BackendDir  = Join-Path $ProjectRoot "backend"
$FrontendDir = Join-Path $ProjectRoot "frontend"
$ConfigDir   = Join-Path $ProjectRoot "config"

function Write-Step  { param($t) Write-Host "`n  ┌─ $t" -ForegroundColor Cyan }
function Write-Ok    { param($t) Write-Host "  ✔  $t" -ForegroundColor Green }
function Write-Warn  { param($t) Write-Host "  ⚠  $t" -ForegroundColor Yellow }
function Write-Err   { param($t) Write-Host "  ✘  $t" -ForegroundColor Red }
function Write-Info  { param($t) Write-Host "  ·  $t" -ForegroundColor DarkGray }

Clear-Host
Write-Host ""
Write-Host "  ╔══════════════════════════════════════════════════════╗" -ForegroundColor Cyan
Write-Host "  ║                                                      ║" -ForegroundColor Cyan
Write-Host "  ║   ⬇  AW Downloader Pro  v5.1 (Windows)              ║" -ForegroundColor Cyan
Write-Host "  ║   Full-Stack Windows Downloader                      ║" -ForegroundColor Cyan
Write-Host "  ║   github.com/ahmed-awad26                            ║" -ForegroundColor Cyan
Write-Host "  ║                                                      ║" -ForegroundColor Cyan
Write-Host "  ╚══════════════════════════════════════════════════════╝" -ForegroundColor Cyan
Write-Host ""

# ── 1. Python check ──────────────────────────────────────────
Write-Step "Python Check"
try {
    $pyver = & python --version 2>&1
    Write-Ok "Python found: $pyver"
} catch {
    Write-Err "Python not found. Please install Python 3.9+ from https://python.org"
    Write-Host "  Or run: winget install Python.Python.3.12" -ForegroundColor Yellow
    exit 1
}

# ── 2. Download root ─────────────────────────────────────────
Write-Step "Download Folder"
if (-not $DownloadRoot) {
    $DownloadRoot = Join-Path ([Environment]::GetFolderPath("UserProfile")) "Downloads\AW-DL"
}
New-Item -ItemType Directory -Force -Path $DownloadRoot | Out-Null
Write-Ok "Download root: $DownloadRoot"

# ── 3. Python packages ───────────────────────────────────────
Write-Step "Python Packages"
$PythonPkgs = @("fastapi", "uvicorn[standard]", "websockets", "python-multipart", "aiofiles", "requests", "yt-dlp")
Write-Info "Installing: $($PythonPkgs -join ', ')"
& python -m pip install --upgrade --quiet @PythonPkgs
Write-Ok "Python packages installed"
$ytdlpVer = & yt-dlp --version 2>$null
Write-Info "yt-dlp: $ytdlpVer"

# ── 4. Optional tools via winget / choco ─────────────────────
Write-Step "Optional Tools (ffmpeg, aria2)"
$HasWinget = Get-Command winget -ErrorAction SilentlyContinue
$HasChoco  = Get-Command choco  -ErrorAction SilentlyContinue

if ($HasWinget) {
    Write-Info "Installing ffmpeg via winget…"
    & winget install --id Gyan.FFmpeg -e --silent --accept-package-agreements --accept-source-agreements 2>$null
    Write-Info "Installing aria2 via winget…"
    & winget install --id aria2.aria2  -e --silent --accept-package-agreements --accept-source-agreements 2>$null
    Write-Ok "Optional tools installed via winget"
} elseif ($HasChoco -or $UseChoco) {
    Write-Info "Installing ffmpeg, aria2 via choco…"
    & choco install ffmpeg aria2 -y 2>$null
    Write-Ok "Optional tools installed via choco"
} else {
    Write-Warn "winget and choco not found — skipping ffmpeg/aria2. Install manually from ffmpeg.org"
}

# ── 5. Frontend build ────────────────────────────────────────
Write-Step "Frontend Build"
if (-not $SkipFrontend -and (Test-Path (Join-Path $FrontendDir "package.json"))) {
    $HasNode = Get-Command node -ErrorAction SilentlyContinue
    $HasNpm  = Get-Command npm  -ErrorAction SilentlyContinue
    if ($HasNpm) {
        Push-Location $FrontendDir
        Write-Info "npm install…"
        & npm install --silent
        Write-Info "npm run build…"
        & npm run build
        Write-Ok "Frontend built → dist/"
        Pop-Location
    } else {
        Write-Warn "npm not found. Install Node.js (winget install OpenJS.NodeJS) then re-run."
        Write-Warn "Without a build, API-only mode will be served."
    }
} else {
    Write-Info "Skipped (use -SkipFrontend to always skip)"
}

# ── 6. Config file ───────────────────────────────────────────
Write-Step "Configuration"
New-Item -ItemType Directory -Force -Path $ConfigDir | Out-Null
$ConfigFile = Join-Path $ConfigDir "awdl.json"
if (-not (Test-Path $ConfigFile)) {
    $cfg = @{
        download_root       = $DownloadRoot -replace '\\', '/'
        web_port            = 8765
        web_autostart       = $false
        concurrent_frags    = 4
        retries             = 10
        fragment_retries    = 20
        retry_sleep         = 5
        max_concurrent_jobs = 3
        merge_format        = "mp4"
        embed_metadata      = $true
        embed_thumbnail     = $false
        embed_subs          = $false
        sub_langs           = "en,ar"
        clean_junk          = $true
        notifications       = $true
        sponsorblock        = $false
        geo_bypass          = $false
    }
    $cfg | ConvertTo-Json -Depth 5 | Set-Content $ConfigFile
    Write-Ok "Config created: $ConfigFile"
} else {
    Write-Info "Config already exists: $ConfigFile"
}

# ── 7. Desktop shortcut ──────────────────────────────────────
Write-Step "Desktop Shortcut"
try {
    $Desktop   = [Environment]::GetFolderPath("Desktop")
    $ShortcutPath = Join-Path $Desktop "AW Downloader Pro.lnk"
    $WScriptShell = New-Object -ComObject WScript.Shell
    $Shortcut  = $WScriptShell.CreateShortcut($ShortcutPath)
    $Shortcut.TargetPath  = "powershell.exe"
    $Shortcut.Arguments   = "-NoExit -ExecutionPolicy Bypass -File `"$ProjectRoot\run.ps1`""
    $Shortcut.WorkingDirectory = $ProjectRoot
    $Shortcut.Description = "AW Downloader Pro"
    $Shortcut.WindowStyle = 1
    $Shortcut.Save()
    Write-Ok "Desktop shortcut created: AW Downloader Pro.lnk"
} catch {
    Write-Warn "Could not create desktop shortcut: $_"
}

# ── Done ─────────────────────────────────────────────────────
Write-Host ""
Write-Host "  ╔══════════════════════════════════════════════════════╗" -ForegroundColor Green
Write-Host "  ║   ✔  Installation Complete!                          ║" -ForegroundColor Green
Write-Host "  ╠══════════════════════════════════════════════════════╣" -ForegroundColor Green
Write-Host "  ║   Start (PowerShell):  .\run.ps1                     ║" -ForegroundColor Green
Write-Host "  ║   Start (CMD):         run.bat                       ║" -ForegroundColor Green
Write-Host "  ║   Or double-click:     AW Downloader Pro (desktop)   ║" -ForegroundColor Green
Write-Host "  ║   Saves to: $DownloadRoot" -ForegroundColor Green
Write-Host "  ╚══════════════════════════════════════════════════════╝" -ForegroundColor Green
Write-Host ""
