@echo off
setlocal
title Totone Studio - Create Desktop Shortcut
set "APP_DIR=%~dp0"
if "%APP_DIR:~-1%"=="\" set "APP_DIR=%APP_DIR:~0,-1%"
set "ELECTRON_EXE=%APP_DIR%\node_modules\electron\dist\electron.exe"
set "ICON_PATH=%APP_DIR%\icon.ico"

if exist "%ELECTRON_EXE%" (
  set "TARGET=%ELECTRON_EXE%"
  set "ARGS="%APP_DIR%""
) else (
  set "TARGET=%APP_DIR%\Launch-Totone-App.bat"
  set "ARGS="
)

powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$ws = New-Object -ComObject WScript.Shell; " ^
  "$desktop = [Environment]::GetFolderPath('Desktop'); " ^
  "$startMenu = Join-Path $env:APPDATA 'Microsoft\Windows\Start Menu\Programs'; " ^
  "foreach ($dir in @($desktop, $startMenu)) { " ^
  "  if (Test-Path $dir) { " ^
  "    $lnk = $ws.CreateShortcut((Join-Path $dir 'Totone Studio.lnk')); " ^
  "    $lnk.TargetPath = '%TARGET%'; " ^
  "    $lnk.Arguments = '%ARGS%'; " ^
  "    $lnk.WorkingDirectory = '%APP_DIR%'; " ^
  "    if (Test-Path '%ICON_PATH%') { $lnk.IconLocation = '%ICON_PATH%,0'; } " ^
  "    $lnk.Description = 'Totone Studio - Photo, RAW, Polaroid & Design Studio'; " ^
  "    $lnk.Save(); " ^
  "  } " ^
  "}"

echo [Totone Studio] Desktop and Start Menu shortcuts created with custom icon!
if "%~1" NEQ "--silent" pause
exit /b 0
