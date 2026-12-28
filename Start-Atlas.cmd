@echo off
cd /d "%~dp0"
where py >nul 2>nul
if errorlevel 1 (
    python -m atlas --serve
) else (
    py -3 -m atlas --serve
)
if errorlevel 1 pause
