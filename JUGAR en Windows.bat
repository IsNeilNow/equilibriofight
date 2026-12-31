@echo off
setlocal EnableExtensions DisableDelayedExpansion
title EQUILIBRIO FIGHT

rem Abre el juego en su propia ventana, con Chrome, Edge o Brave, y le pide al
rem navegador que use la tarjeta grafica de alto rendimiento de esta computadora.
rem No instala nada ni cambia la configuracion de Windows.

set "JUEGO=%~dp0JUGAR.html"
if exist "%JUEGO%" goto busca
echo.
echo   No encuentro JUGAR.html junto a este archivo.
echo   Descomprime las dos partes en la misma carpeta y vuelve a intentarlo.
echo.
pause
exit /b 1

:busca
set "NAVEGADOR="
call :prueba "%ProgramFiles%\Google\Chrome\Application\chrome.exe"
call :prueba "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
call :prueba "%LocalAppData%\Google\Chrome\Application\chrome.exe"
call :prueba "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
call :prueba "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"
call :prueba "%ProgramFiles%\BraveSoftware\Brave-Browser\Application\brave.exe"
if defined NAVEGADOR goto abre

rem Sin ninguno de esos, con el navegador de siempre.
start "" "%JUEGO%"
exit /b 0

:abre
start "" "%NAVEGADOR%" --user-data-dir="%LocalAppData%\EquilibrioFight" --start-maximized --force_high_performance_gpu --ignore-gpu-blocklist --enable-gpu-rasterization --autoplay-policy=no-user-gesture-required --no-first-run --no-default-browser-check "%JUEGO%"
exit /b 0

:prueba
if not defined NAVEGADOR if exist "%~1" set "NAVEGADOR=%~1"
exit /b 0
