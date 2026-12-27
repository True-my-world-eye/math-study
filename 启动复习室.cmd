@echo off
setlocal
cd /d "%~dp0"
where.exe node.exe >nul 2>nul
if errorlevel 1 (
  echo Please install Node.js 24 or newer and try again.
  pause
  exit /b 1
)
node.exe scripts/open.mjs
if errorlevel 1 pause
