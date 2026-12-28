@echo off
title 3B Decoraciones - Servidor de Desarrollo
echo ========================================================
echo   Iniciando Servidor de 3B Decoraciones...
echo ========================================================
echo.
echo Abriendo en el navegador: http://localhost:3000
start http://localhost:3000
echo.
echo Presiona Ctrl+C para detener el servidor.
echo.
call npm run dev
pause
