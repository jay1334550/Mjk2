@echo off
setlocal
cd /d "%~dp0"
git rev-parse --is-inside-work-tree >nul 2>&1
if errorlevel 1 goto failed
git add -A
if errorlevel 1 goto failed
git diff --cached --quiet
if errorlevel 2 goto failed
if not errorlevel 1 goto push
git commit -m "Update Mjk2 blog"
if errorlevel 1 goto failed
:push
git push
if errorlevel 1 goto failed
echo Git push completed.
pause
exit /b 0
:failed
echo Git operation failed. Review the message above.
pause
exit /b 1
