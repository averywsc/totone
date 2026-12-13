@echo off
setlocal
title Totone Studio Desktop
cd /d "%~dp0"

where node >nul 2>&1
if errorlevel 1 (
  echo [Totone Studio] Node.js was not found on PATH.
  echo Please install Node.js LTS from https://nodejs.org and try again.
  pause
  exit /b 1
)

if not exist "node_modules\electron\install.js" (
  echo [Totone Studio] Installing desktop runtime ^(first launch only^)...
  call npm install --no-audit --no-fund
  if errorlevel 1 (
    echo [Totone Studio] npm install failed. Check your internet connection and try again.
    pause
    exit /b 1
  )
)

if not exist "node_modules\electron\dist\electron.exe" (
  echo [Totone Studio] Extracting Electron desktop binary...
  node "node_modules\electron\install.js"
  if errorlevel 1 (
    echo [Totone Studio] Failed to download Electron binary.
    pause
    exit /b 1
  )
)

echo [Totone Studio] Launching Totone Studio Desktop...
start "" "%~dp0node_modules\electron\dist\electron.exe" "%~dp0."
exit /b 0
