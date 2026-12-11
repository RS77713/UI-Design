@echo off
setlocal
cd /d "%~dp0"

if not exist "node_modules" (
  echo Installing StockStart dependencies...
  call npm install
  if errorlevel 1 exit /b 1
)

echo Starting StockStart in the browser...
call npm run web
