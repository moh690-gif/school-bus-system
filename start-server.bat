@echo off
title CDS School Transport Server (Port 3055)
cd /d "%~dp0"
echo Starting CDS School Transport...
echo Laptop: http://localhost:3055
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /c:"IPv4"') do (
  for /f "tokens=* delims= " %%b in ("%%a") do echo Network: http://%%b:3055
)
npx next start -H 0.0.0.0 -p 3055
pause
