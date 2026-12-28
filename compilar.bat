@echo off
title 3B Decoraciones - Compilar Proyecto
echo ========================================================
echo   Compilando version de produccion para Laragon / Web
echo ========================================================
echo.
call npm run build
echo.
echo Compilacion finalizada con exito!
echo Los archivos actualizados estan listos en la carpeta /dist
pause
