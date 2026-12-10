@echo off
title Plataforma de Organigramas - Laboratorios La Sante
echo =====================================================================
echo       LABORATORIOS LA SANTE S.A. - TALENTO HUMANO Y COMPENSACION
echo          Plataforma de Organigramas y Descripciones de Cargo
echo =====================================================================
echo.
cd /d "%~dp0"
if exist ".venv\Scripts\streamlit.exe" (
    echo Iniciando aplicacion en el navegador...
    .venv\Scripts\streamlit.exe run app.py
) else (
    echo [ERROR] No se encontro el entorno virtual en .venv.
    pause
)
