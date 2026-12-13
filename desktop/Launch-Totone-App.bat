@echo off
title Totone Studio Desktop
cd /d "%~dp0"
if not exist "node_modules\electron" (
  echo Installing Totone Studio Desktop runtime (first launch only)...
  call npm install
)
echo Launching Totone Studio Desktop...
call npm start
