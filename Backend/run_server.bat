@echo off
echo ==========================================
echo Configurando Ambiente Python 3.12...
echo ==========================================
echo Instalando dependencias do requirements.txt...
py -3.12 -m pip install -r requirements.txt
echo.
echo Iniciando Backend (Nova Arquitetura)...
py -3.12 main.py
pause
