@echo off
title Juri Star Trading - git push
cd /d "%~dp0"
echo === Changes before commit ===
git status --short
echo.
git add src/build.js src/styles.css
git commit -m "Redesign footer: premium editorial layout" -m "Large headline with direct phone/email contact, four link columns (services, company, showroom, coverage) and a slim bottom bar. Works in English and Arabic (RTL)." -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" -m "Claude-Session: https://claude.ai/code/session_01GeatmPBx1WcSj5ivRLFwj2"
echo.
echo === Pushing to GitHub (main) ===
git push origin main
echo.
echo === Result ===
git log -1 --oneline
git status -sb
echo.
echo Done. Press any key to close.
pause >nul
