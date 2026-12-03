@echo off
cd /d "%~dp0"
echo Starting TalentPulse CRM (M1 Platform) on http://localhost:5173/ ...
call npm.cmd run dev
pause
