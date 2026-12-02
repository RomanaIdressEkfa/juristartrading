@echo off
title Juri Star Trading - dev server
cd /d "%~dp0"
echo Building and starting Juri Star Trading on http://localhost:5173 ...
call npm run dev
echo.
echo Server stopped. Press any key to close.
pause >nul
