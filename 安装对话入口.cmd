@echo off
setlocal
set NEED_INSTALL=
cd /d "%~dp0"
if not exist node_modules\fflate\package.json set NEED_INSTALL=1
if not exist node_modules\yaml\package.json set NEED_INSTALL=1
if defined NEED_INSTALL (
    call npm ci
    if errorlevel 1 goto done
)
node cli.mjs install
:done
pause
