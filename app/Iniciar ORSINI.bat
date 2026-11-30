@echo off
cd /d "%~dp0"
where py >nul 2>nul && (py -3 orsini_app.py) || (python orsini_app.py)
pause
