@echo off
setlocal EnableExtensions
title Totone Studio - Quick Desktop Shortcut
echo.
echo   Totone Studio - Adding Desktop and Start Menu Shortcut...
echo.

set "INSTALL_DIR=%LOCALAPPDATA%\TotoneStudio"
if not exist "%INSTALL_DIR%" mkdir "%INSTALL_DIR%"
set "ICON_PATH=%INSTALL_DIR%\icon.ico"

powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$icon = '%ICON_PATH%'; " ^
  "try { Invoke-WebRequest -UseBasicParsing -Uri 'https://totone.averybeuth.xyz/download/icon.ico' -OutFile $icon -TimeoutSec 12 } catch {}; " ^
  "$localElectron = Join-Path '%INSTALL_DIR%' 'app\desktop\node_modules\electron\dist\electron.exe'; " ^
  "$browser = @(" ^
  "  'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'," ^
  "  'C:\Program Files\Microsoft\Edge\Application\msedge.exe'," ^
  "  'C:\Program Files\Google\Chrome\Application\chrome.exe'," ^
  "  'C:\Program Files (x86)\Google\Chrome\Application\chrome.exe'," ^
  "  (Join-Path $env:LOCALAPPDATA 'Google\Chrome\Application\chrome.exe')" ^
  ") | Where-Object { Test-Path $_ } | Select-Object -First 1; " ^
  "if (Test-Path $localElectron) { " ^
  "  $target = $localElectron; $args = '\"' + (Join-Path '%INSTALL_DIR%' 'app\desktop') + '\"'; $wd = (Join-Path '%INSTALL_DIR%' 'app\desktop'); " ^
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
  "Write-Host '  [OK] Totone Studio shortcut added to your Desktop & Start Menu.'; " ^
  "Start-Process -FilePath $target -ArgumentList $args"

timeout /t 2 >nul
exit /b 0
