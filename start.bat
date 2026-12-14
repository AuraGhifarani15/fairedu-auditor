@echo off
cd /d "%~dp0"

if not exist ".venv\Scripts\python.exe" (
    echo Virtual environment belum tersedia.
    pause
    exit /b 1
)

echo Menjalankan FairEdu Auditor...

start "FairEdu Backend" ".venv\Scripts\python.exe" -m uvicorn backend.main:app --host 127.0.0.1 --port 8000

timeout /t 5 /nobreak >nul

start "FairEdu Frontend" ".venv\Scripts\python.exe" -m streamlit run app.py

echo FairEdu Auditor sedang dijalankan.
pause