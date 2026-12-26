@echo off
setlocal
set NEED_INSTALL=
cd /d "%~dp0"
title Skill Compass
if not exist node_modules\fflate\package.json set NEED_INSTALL=1
if not exist node_modules\yaml\package.json set NEED_INSTALL=1
if defined NEED_INSTALL (
    call npm ci
    if errorlevel 1 goto failed
)
if not exist dist\index.html (
    call npm run build
    if errorlevel 1 goto failed
)
node server.mjs --open
if not errorlevel 1 exit /b 0
:failed
echo Check that Node.js 24 and npm are installed.
pause
exit /b 1
