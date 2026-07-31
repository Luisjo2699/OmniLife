@echo off
chcp 65001 > nul
set PYTHONUTF8=1
set PYTHONIOENCODING=utf-8
"C:\Users\user\AppData\Local\Programs\Python\Python311\python.exe" -m uvicorn backend.main:app --reload
pause
