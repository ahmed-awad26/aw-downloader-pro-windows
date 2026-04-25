# ╔══════════════════════════════════════════════════════╗
#   AW Downloader Pro v5.1 — Windows Launcher (PowerShell)
# ╚══════════════════════════════════════════════════════╝

$ScriptDir  = Split-Path -Parent $MyInvocation.MyCommand.Path
$BackendDir = Join-Path $ScriptDir "backend"
$ConfigFile = Join-Path $ScriptDir "config\awdl.json"
$Port       = 8765

# Read port from config
if (Test-Path $ConfigFile) {
    try {
        $cfg  = Get-Content $ConfigFile | ConvertFrom-Json
        $Port = $cfg.web_port
    } catch {}
}

# Get local IP
$LocalIP = try {
    (Get-NetIPAddress -AddressFamily IPv4 |
     Where-Object { $_.InterfaceAlias -notmatch 'Loopback' -and $_.IPAddress -notmatch '^169' } |
     Select-Object -First 1).IPAddress
} catch { "localhost" }

Write-Host ""
Write-Host "  ╔══════════════════════════════════════════════════════╗" -ForegroundColor Cyan
Write-Host "  ║                                                      ║" -ForegroundColor Cyan
Write-Host "  ║   ⬇  AW Downloader Pro  v5.1 (Windows)              ║" -ForegroundColor Cyan
Write-Host "  ║                                                      ║" -ForegroundColor Cyan
Write-Host "  ║   Local:    http://localhost:$Port                    ║" -ForegroundColor Cyan
Write-Host "  ║   Network:  http://${LocalIP}:$Port                   ║" -ForegroundColor Cyan
Write-Host "  ║                                                      ║" -ForegroundColor Cyan
Write-Host "  ║   Stop: Ctrl+C                                       ║" -ForegroundColor Cyan
Write-Host "  ╚══════════════════════════════════════════════════════╝" -ForegroundColor Cyan
Write-Host ""

Set-Location $BackendDir

# Open browser after a short delay
Start-Job -ScriptBlock {
    param($port)
    Start-Sleep 2
    Start-Process "http://localhost:$port"
} -ArgumentList $Port | Out-Null

python -m uvicorn main:app --host 0.0.0.0 --port $Port --log-level warning
