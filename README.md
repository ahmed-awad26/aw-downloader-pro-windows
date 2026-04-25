# ⬇ AW Downloader Pro — v5.1 (Windows)

> **Full-stack Windows downloader** with FastAPI backend, React frontend, animated Web UI, and native Windows integration.

**by [Ahmed Awad](https://github.com/ahmed-awad26)**

---

## ✨ Features

### 📥 Download Engine
| Feature | Details |
|---|---|
| **1000+ sites** | YouTube, Facebook, Instagram, TikTok, Twitter, Vimeo + more via yt-dlp |
| **YouTube channels** | Uploads · Playlists · All+Dedup · Uncategorized · Latest · Custom PL |
| **Facebook** | Profiles, pages, groups, videos, reels |
| **File hosting** | Google Drive · Dropbox · Mega.nz · MediaFire · 4Shared · OneDrive · GoFile · PixelDrain |
| **Direct links** | .zip .rar .pdf .mp3 and any direct URL |
| **Quality selector** | Best · 4K · 1080p · 720p · 480p · 360p · MP3 · M4A · FLAC |
| **Device-wide dedup** | Master archive prevents re-downloading |
| **Probe before download** | Title · duration · thumbnail · available qualities · estimated size |
| **Bulk mode** | Paste multiple URLs, select all, download in parallel |
| **Smart queue** | Async parallel queue with configurable concurrency |

### 🌐 Web UI
| Feature | Details |
|---|---|
| **Animated background** | Stellar Wind (220 stars) + Quantum Particles (65 nodes) + Deep Glow nebula |
| **Real-time updates** | WebSocket live progress, speed, ETA |
| **Media player** | Play videos/audio/images directly in browser |
| **Library browser** | Browse, search, delete download folders |
| **Settings panel** | All yt-dlp options exposed with toggles and fields |
| **Windows control panel** | Tools, packages, drives, env vars, PowerShell runner, autostart |
| **AI Classifier** | Auto-organizes unstructured files into YouTube/Facebook folder structure |
| **Drag & drop** | Drag URLs onto the input field |

### 🪟 Windows Integration
- Check and install tools via **winget** or **Chocolatey** from the Web UI
- Browse all **drives** (C:, D:, …) with free/total space
- **Environment variable** editor with `setx` persistence
- **PowerShell** and **CMD** script runner from browser
- **Windows Startup folder** autostart support (runs on login)
- Desktop shortcut created during install

---

## 🚀 Quick Start

```powershell
# 1. Clone
git clone https://github.com/ahmed-awad26/aw-downloader-pro-windows
cd aw-downloader-pro-windows

# 2. Install (PowerShell, run as normal user)
Set-ExecutionPolicy Bypass -Scope Process -Force
.\scripts\install.ps1

# 3. Run
.\run.ps1
```

Or double-click **run.bat** to launch without opening PowerShell.

Then open [http://localhost:8765](http://localhost:8765) in your browser (it opens automatically).

---

## 📁 Project Structure

```
aw-downloader-pro/
├── backend/
│   ├── main.py              ← FastAPI app entry point
│   ├── core/
│   │   ├── config.py        ← Configuration (auto-detects Windows paths)
│   │   ├── queue_manager.py ← Async parallel download queue
│   │   ├── ws_manager.py    ← WebSocket broadcast manager
│   │   ├── cmd_builder.py   ← yt-dlp command builder + URL probe
│   │   └── events.py        ← Internal event bus
│   ├── routers/
│   │   ├── downloads.py     ← Download start/cancel/probe API
│   │   ├── settings.py      ← Settings CRUD API
│   │   ├── library.py       ← File browser + media streaming
│   │   ├── windows_sys.py   ← Windows system control API
│   │   ├── system.py        ← System info API
│   │   ├── archive.py       ← Archive management + ZIP export
│   │   └── classifier.py    ← AI file organizer
│   └── requirements.txt
├── frontend/
│   └── src/
│       ├── pages/
│       │   ├── WindowsPage.jsx  ← Windows control panel (tools, packages, drives, env, scripts, autostart)
│       │   └── ...              ← Other pages unchanged
│       └── store/index.js   ← Zustand state with /api/windows endpoints
├── scripts/
│   ├── install.ps1          ← Full PowerShell installer
│   ├── install.bat          ← CMD wrapper for install.ps1
│   └── update.ps1           ← Updater
├── run.ps1                  ← PowerShell launcher (recommended)
└── run.bat                  ← CMD launcher
```

---

## ⚙ Requirements

| Tool | Required | Install |
|---|---|---|
| Python 3.9+ | ✅ Yes | [python.org](https://python.org) or `winget install Python.Python.3.12` |
| yt-dlp | ✅ Yes | Auto-installed by `install.ps1` |
| ffmpeg | ✅ For video merge | Auto-installed via winget |
| Node.js + npm | ⚠ For UI build | `winget install OpenJS.NodeJS` |
| winget | Optional | Windows 10 1709+ (usually pre-installed) |
| Chocolatey | Optional | [chocolatey.org](https://chocolatey.org/install) |

---

## 🌐 API Endpoints

| Method | Path | Description |
|---|---|---|
| POST | `/api/downloads/start` | Start single download |
| POST | `/api/downloads/bulk` | Start bulk downloads |
| POST | `/api/downloads/probe` | Probe URL before download |
| GET  | `/api/downloads/jobs` | List all jobs |
| POST | `/api/downloads/jobs/{id}/cancel` | Cancel job |
| GET  | `/api/library` | Browse downloaded files |
| GET  | `/api/library/stream/{path}` | Stream media file |
| GET/POST | `/api/settings` | Get/update settings |
| GET  | `/api/windows/info` | Windows environment info |
| GET  | `/api/windows/tools` | Check installed tools |
| POST | `/api/windows/tools/install` | Install a tool via winget/pip |
| GET  | `/api/windows/packages` | List installed packages |
| POST | `/api/windows/packages/install` | Install package via winget/choco |
| GET  | `/api/windows/storage` | Drive info |
| GET  | `/api/windows/env` | Read environment variables |
| POST | `/api/windows/env` | Set env var via setx |
| POST | `/api/windows/run-script` | Execute PowerShell/cmd script |
| POST | `/api/windows/startup/enable` | Add to Windows startup |
| POST | `/api/windows/startup/disable` | Remove from Windows startup |
| GET  | `/api/archive/count` | Master archive entry count |
| POST | `/api/classifier/scan` | AI file classification |
| WS   | `/ws` | Real-time events |

---

## 🔄 Update

```powershell
.\scripts\update.ps1
```

---

## 📄 License

MIT © Ahmed Awad
