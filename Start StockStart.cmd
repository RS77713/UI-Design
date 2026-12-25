@echo off
cd /d "%~dp0"
if not exist node_modules\express (
  call npm.cmd ci
  if errorlevel 1 goto failed
)
echo Open http://127.0.0.1:4400 in your browser when the server is ready.
call npm.cmd start
:failed
pause
