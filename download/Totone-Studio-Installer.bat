@echo off
setlocal EnableExtensions
title Totone Studio - Windows Installer
echo.
echo   ====================================================
echo     Totone Studio - Windows 1-Click Installer
echo   ====================================================
echo.

set "INSTALL_DIR=%LOCALAPPDATA%\TotoneStudio"
if not exist "%INSTALL_DIR%" mkdir "%INSTALL_DIR%"
set "ICON_PATH=%INSTALL_DIR%\icon.ico"

echo   [1/3] Downloading Totone Studio icon...
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "try { Invoke-WebRequest -UseBasicParsing -Uri 'https://totone.averybeuth.xyz/download/icon.ico' -OutFile '%ICON_PATH%' -TimeoutSec 15 } catch {}"

where node >nul 2>&1
if errorlevel 1 (
  echo   [2/3] Setting up Instant Standalone App Mode ^(no Node.js required^)...
  set "USE_APP_MODE=1"
) else (
  echo   [2/3] Installing Totone Studio Desktop App ^(offline Electron^)...
  powershell -NoProfile -ExecutionPolicy Bypass -Command ^
    "$zip = Join-Path '%INSTALL_DIR%' 'totone.zip'; " ^
    "$appRoot = Join-Path '%INSTALL_DIR%' 'app'; " ^
    "Invoke-WebRequest -UseBasicParsing -Uri 'https://github.com/averywsc/totone/archive/refs/heads/main.zip' -OutFile $zip -TimeoutSec 60; " ^
    "if (Test-Path $appRoot) { Remove-Item $appRoot -Recurse -Force -ErrorAction SilentlyContinue }; " ^
    "Expand-Archive -Path $zip -DestinationPath '%INSTALL_DIR%' -Force; " ^
    "Move-Item (Join-Path '%INSTALL_DIR%' 'totone-main') $appRoot -Force; " ^
    "Remove-Item $zip -Force -ErrorAction SilentlyContinue"
  if exist "%INSTALL_DIR%\app\desktop\package.json" (
    pushd "%INSTALL_DIR%\app\desktop"
    call npm install --no-audit --no-fund
    if not exist "node_modules\electron\dist\electron.exe" (
      if exist "node_modules\electron\install.js" node "node_modules\electron\install.js"
    )
    popd
  )
)

echo   [3/3] Creating Desktop and Start Menu shortcuts...
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$icon = '%ICON_PATH%'; " ^
  "$electron = Join-Path '%INSTALL_DIR%' 'app\desktop\node_modules\electron\dist\electron.exe'; " ^
  "$browser = @(" ^
  "  'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'," ^
  "  'C:\Program Files\Microsoft\Edge\Application\msedge.exe'," ^
  "  'C:\Program Files\Google\Chrome\Application\chrome.exe'," ^
  "  'C:\Program Files (x86)\Google\Chrome\Application\chrome.exe'," ^
  "  (Join-Path $env:LOCALAPPDATA 'Google\Chrome\Application\chrome.exe')" ^
  ") | Where-Object { Test-Path $_ } | Select-Object -First 1; " ^
  "if (Test-Path $electron) { " ^
  "  $target = $electron; $args = '\"' + (Join-Path '%INSTALL_DIR%' 'app\desktop') + '\"'; $wd = (Join-Path '%INSTALL_DIR%' 'app\desktop'); " ^
  "} elseif ($browser) { " ^
  "  $target = $browser; $args = '--app=https://totone.averybeuth.xyz/'; $wd = '%INSTALL_DIR%'; " ^
  "} else { " ^
  "  $target = 'https://totone.averybeuth.xyz/'; $args = ''; $wd = '%INSTALL_DIR%'; " ^
  "} " ^
  "$ws = New-Object -ComObject WScript.Shell; " ^
  "$desktop = [Environment]::GetFolderPath('Desktop'); " ^
  "$startMenu = Join-Path $env:APPDATA 'Microsoft\Windows\Start Menu\Programs'; " ^
  "foreach ($dir in @($desktop, $startMenu)) { " ^
  "  if (Test-Path $dir) { " ^
  "    $lnk = $ws.CreateShortcut((Join-Path $dir 'Totone Studio.lnk')); " ^
  "    $lnk.TargetPath = $target; " ^
  "    $lnk.Arguments = $args; " ^
  "    $lnk.WorkingDirectory = $wd; " ^
  "    if (Test-Path $icon) { $lnk.IconLocation = $icon + ',0'; } " ^
  "    $lnk.Description = 'Totone Studio - Photo, RAW, Polaroid & Design Studio'; " ^
  "    $lnk.Save(); " ^
  "  } " ^
  "} " ^
  "Write-Host ''; " ^
  "Write-Host '  [Done] Totone Studio is installed with a Desktop shortcut!'; " ^
  "Start-Process -FilePath $target -ArgumentList $args"

timeout /t 3 >nul
exit /b 0
