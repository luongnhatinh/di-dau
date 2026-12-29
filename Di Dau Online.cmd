@echo off
cd /d "%~dp0"
if not exist "node_modules\playwright-core\package.json" (
  call npm.cmd ci --no-audit --no-fund
  if errorlevel 1 (
    pause
    exit /b 1
  )
)
node server.cjs --open --online
if errorlevel 1 pause

