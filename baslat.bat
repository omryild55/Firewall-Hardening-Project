@echo off
chcp 65001 >nul
title Firewall Hardening Workbench (http://127.0.0.1:8080)
cd /d "%~dp0"

set "PY_CMD="
where python >nul 2>nul && set "PY_CMD=python"
if "%PY_CMD%"=="" (
    where py >nul 2>nul && set "PY_CMD=py -3"
)

if "%PY_CMD%"=="" (
    echo [HATA] Python 3 bulunamadi. Lutfen Python 3 kurun veya Docker ile calistirin: docker compose up --build
    pause
    exit /b 1
)

echo ====================================================================
echo  Firewall Hardening Workbench baslatiliyor: http://127.0.0.1:8080/
echo  Kapatmak icin bu pencereyi kapatabilir veya Ctrl+C basabilirsiniz.
echo ====================================================================

start "" /b cmd /c "timeout /t 2 /nobreak >nul && start http://127.0.0.1:8080/"
%PY_CMD% -m app.server --host 127.0.0.1 --port 8080
pause
