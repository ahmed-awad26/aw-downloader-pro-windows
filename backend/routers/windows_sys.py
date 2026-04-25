"""Windows system integration router — packages, tools, env, scripts"""
import asyncio
import os
import subprocess
import sys
import shutil
from pathlib import Path
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List

router = APIRouter()

IS_WINDOWS = sys.platform == "win32"
WINGET_AVAILABLE  = shutil.which("winget")  is not None
CHOCO_AVAILABLE   = shutil.which("choco")   is not None
SCOOP_AVAILABLE   = shutil.which("scoop")   is not None


async def run_cmd(cmd: List[str], timeout: int = 30) -> dict:
    try:
        proc = await asyncio.create_subprocess_exec(
            *cmd,
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.PIPE,
        )
        stdout, stderr = await asyncio.wait_for(proc.communicate(), timeout=timeout)
        return {
            "ok": proc.returncode == 0,
            "stdout": stdout.decode("utf-8", errors="replace").strip(),
            "stderr": stderr.decode("utf-8", errors="replace").strip(),
            "returncode": proc.returncode,
        }
    except asyncio.TimeoutError:
        return {"ok": False, "error": "Command timed out"}
    except Exception as e:
        return {"ok": False, "error": str(e)}


@router.get("/info")
async def windows_info():
    """Windows environment info."""
    env = {k: v for k, v in os.environ.items()
           if k in ("USERNAME", "USERPROFILE", "APPDATA", "LOCALAPPDATA",
                    "PROGRAMFILES", "PROGRAMFILES(X86)", "SYSTEMROOT",
                    "PATH", "COMSPEC", "OS", "PROCESSOR_ARCHITECTURE",
                    "NUMBER_OF_PROCESSORS", "COMPUTERNAME")}
    return {
        "is_windows": IS_WINDOWS,
        "platform": sys.platform,
        "python_version": sys.version,
        "winget":  WINGET_AVAILABLE,
        "chocolatey": CHOCO_AVAILABLE,
        "scoop":   SCOOP_AVAILABLE,
        "userprofile": os.environ.get("USERPROFILE", ""),
        "environment": env,
    }


@router.get("/packages")
async def list_packages():
    """List installed packages via winget or choco."""
    if WINGET_AVAILABLE:
        result = await run_cmd(["winget", "list", "--accept-source-agreements"], timeout=60)
        lines = result.get("stdout", "").splitlines()
        pkgs = []
        for line in lines[2:]:  # skip header rows
            parts = line.split()
            if len(parts) >= 2:
                pkgs.append({"name": parts[0], "version": parts[-1], "manager": "winget"})
        return {"packages": pkgs, "count": len(pkgs), "manager": "winget"}
    elif CHOCO_AVAILABLE:
        result = await run_cmd(["choco", "list", "--local-only"], timeout=30)
        lines = result.get("stdout", "").splitlines()
        pkgs = []
        for line in lines:
            parts = line.split()
            if len(parts) == 2 and parts[0] not in ("Chocolatey", "packages"):
                pkgs.append({"name": parts[0], "version": parts[1], "manager": "choco"})
        return {"packages": pkgs, "count": len(pkgs), "manager": "choco"}
    else:
        return {"packages": [], "count": 0, "manager": None,
                "error": "No package manager found (winget or chocolatey required)"}


@router.post("/packages/install")
async def install_package(body: dict):
    pkg = body.get("package", "").strip()
    if not pkg or not all(c.isalnum() or c in "-_." for c in pkg):
        raise HTTPException(400, "Invalid package name")
    if WINGET_AVAILABLE:
        result = await run_cmd(
            ["winget", "install", "--id", pkg, "-e", "--accept-package-agreements",
             "--accept-source-agreements", "--silent"],
            timeout=300,
        )
    elif CHOCO_AVAILABLE:
        result = await run_cmd(["choco", "install", pkg, "-y"], timeout=300)
    else:
        raise HTTPException(503, "No package manager available")
    return result


@router.post("/packages/update")
async def update_packages():
    if WINGET_AVAILABLE:
        result = await run_cmd(
            ["winget", "upgrade", "--all", "--accept-package-agreements",
             "--accept-source-agreements", "--silent"],
            timeout=600,
        )
    elif CHOCO_AVAILABLE:
        result = await run_cmd(["choco", "upgrade", "all", "-y"], timeout=600)
    else:
        raise HTTPException(503, "No package manager available")
    return result


@router.get("/storage")
async def storage_info():
    """Check available drives and download folder."""
    import shutil
    drives = []
    if IS_WINDOWS:
        import string
        for letter in string.ascii_uppercase:
            path = f"{letter}:\\"
            if os.path.isdir(path):
                try:
                    total, used, free = shutil.disk_usage(path)
                    drives.append({
                        "path": path,
                        "accessible": True,
                        "total_gb": round(total / 1e9, 1),
                        "free_gb":  round(free  / 1e9, 1),
                    })
                except Exception:
                    drives.append({"path": path, "accessible": False})
    else:
        # Non-Windows (dev/test)
        try:
            total, used, free = shutil.disk_usage("/")
            drives = [{"path": "/", "accessible": True,
                       "total_gb": round(total/1e9,1), "free_gb": round(free/1e9,1)}]
        except Exception:
            drives = []
    return {"drives": drives}


@router.get("/tools")
async def check_tools():
    """Check which required tools are installed on Windows."""
    tools = ["yt-dlp", "ffmpeg", "python", "git", "curl", "aria2c", "rclone"]
    result = {}
    for tool in tools:
        path = shutil.which(tool)
        result[tool] = {"installed": path is not None, "path": path or ""}
    return {"tools": result}


@router.post("/tools/install")
async def install_tool(body: dict):
    """Install a specific tool via winget/pip."""
    tool = body.get("tool", "").strip()
    tool_map: dict = {}
    if WINGET_AVAILABLE:
        tool_map = {
            "yt-dlp":  ["winget", "install", "--id", "yt-dlp.yt-dlp", "-e", "--silent",
                         "--accept-package-agreements", "--accept-source-agreements"],
            "ffmpeg":  ["winget", "install", "--id", "Gyan.FFmpeg", "-e", "--silent",
                         "--accept-package-agreements", "--accept-source-agreements"],
            "git":     ["winget", "install", "--id", "Git.Git", "-e", "--silent",
                         "--accept-package-agreements", "--accept-source-agreements"],
            "aria2c":  ["winget", "install", "--id", "aria2.aria2", "-e", "--silent",
                         "--accept-package-agreements", "--accept-source-agreements"],
            "rclone":  ["winget", "install", "--id", "Rclone.Rclone", "-e", "--silent",
                         "--accept-package-agreements", "--accept-source-agreements"],
        }
    elif CHOCO_AVAILABLE:
        tool_map = {
            "yt-dlp":  ["choco", "install", "yt-dlp",  "-y"],
            "ffmpeg":  ["choco", "install", "ffmpeg",  "-y"],
            "git":     ["choco", "install", "git",     "-y"],
            "aria2c":  ["choco", "install", "aria2",   "-y"],
            "rclone":  ["choco", "install", "rclone",  "-y"],
        }
    # pip always available
    tool_map["yt-dlp-pip"] = [sys.executable, "-m", "pip", "install", "--upgrade", "yt-dlp"]

    # Special case: yt-dlp via pip fallback
    if tool == "yt-dlp" and "yt-dlp" not in tool_map:
        result = await run_cmd([sys.executable, "-m", "pip", "install", "--upgrade", "yt-dlp"],
                               timeout=180)
        return result

    if tool not in tool_map:
        raise HTTPException(400, f"Unknown tool: {tool}")

    return await run_cmd(tool_map[tool], timeout=300)


@router.post("/run-script")
async def run_script(body: dict):
    """Execute a PowerShell or cmd script snippet."""
    script = body.get("script", "").strip()
    lang   = body.get("lang", "powershell").lower()  # 'powershell' or 'cmd'
    if not script:
        raise HTTPException(400, "Script required")
    if lang == "cmd":
        result = await run_cmd(["cmd.exe", "/c", script], timeout=60)
    else:
        result = await run_cmd(
            ["powershell", "-NoProfile", "-NonInteractive", "-Command", script],
            timeout=60,
        )
    return result


@router.get("/env")
async def get_env():
    safe_keys = [
        "USERNAME", "USERPROFILE", "APPDATA", "LOCALAPPDATA",
        "PROGRAMFILES", "PROGRAMFILES(X86)", "SYSTEMROOT",
        "PATH", "COMSPEC", "OS", "PROCESSOR_ARCHITECTURE",
        "NUMBER_OF_PROCESSORS", "COMPUTERNAME", "TEMP", "TMP",
    ]
    return {k: os.environ.get(k, "") for k in safe_keys}


@router.post("/env")
async def set_env_var(body: dict):
    """Persist env var for current user via setx."""
    key   = body.get("key",   "").strip()
    value = body.get("value", "").strip()
    if not key or not key.replace("_","").isalnum():
        raise HTTPException(400, "Invalid key")
    result = await run_cmd(["setx", key, value], timeout=10)
    return {"added": result["ok"], "key": key, "note": "Restart terminal to apply"}


@router.get("/startup")
async def startup_info():
    """Return info about Windows startup/autostart methods."""
    startup_dir = Path(os.environ.get("APPDATA","")) / "Microsoft/Windows/Start Menu/Programs/Startup"
    script_in_startup = (startup_dir / "awdl-start.bat").exists()
    return {
        "startup_dir": str(startup_dir),
        "autostart_enabled": script_in_startup,
    }


@router.post("/startup/enable")
async def enable_startup(body: dict):
    """Install a .bat file in the Windows Startup folder."""
    script_dir = body.get("script_dir", "")
    startup_dir = Path(os.environ.get("APPDATA","")) / "Microsoft/Windows/Start Menu/Programs/Startup"
    startup_dir.mkdir(parents=True, exist_ok=True)
    bat = startup_dir / "awdl-start.bat"
    bat.write_text(
        f'@echo off\nstart /B "" pythonw -m uvicorn main:app --app-dir "{script_dir}\\backend" '
        f'--host 0.0.0.0 --port 8765 --log-level warning\n'
    )
    return {"enabled": True, "path": str(bat)}


@router.post("/startup/disable")
async def disable_startup():
    startup_dir = Path(os.environ.get("APPDATA","")) / "Microsoft/Windows/Start Menu/Programs/Startup"
    bat = startup_dir / "awdl-start.bat"
    if bat.exists():
        bat.unlink()
        return {"disabled": True}
    return {"disabled": False, "note": "No startup entry found"}
