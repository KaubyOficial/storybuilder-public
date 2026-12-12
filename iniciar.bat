@echo off
chcp 65001 >nul
title StoryBuilder - Dev Server
cd /d "%~dp0"

echo ============================================
echo   StoryBuilder - iniciando servidor Vite
echo ============================================
echo.
echo Pasta: %CD%
echo.

REM Abre o navegador apos 3s (dev server estara pronto)
start "" /B cmd /c "timeout /t 3 /nobreak >nul && start http://localhost:5173"

REM Inicia o dev server
call pnpm dev

echo.
echo Servidor encerrado.
pause
