@echo off
setlocal
cd /d "%~dp0"
title Lin Yue Bot
where node >nul 2>nul
if errorlevel 1 (
  echo [Lin Yue] Node.js no encontrado.
  echo Instala Node.js 26 LTS desde https://nodejs.org y vuelve a abrir este archivo.
  pause
  exit /b 1
)
if not exist node_modules (
  echo [Lin Yue] Instalando dependencias - primera vez...
  call npm install --no-audit --no-fund
)
node index.js %*
echo.
echo [Lin Yue] El bot se detuvo. Presiona cualquier tecla para cerrar.
pause >nul
