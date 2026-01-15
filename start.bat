@echo off
TITLE Painel Macro Launcher
color 0A

echo ===================================================
echo       INICIANDO PAINEL MACRO (SAFE MODE)
echo ===================================================
echo.

:: 1. LIMPEZA DE PROCESSOS ANTIGOS
echo [1/4] Limpando processos antigos (Python/Node)...
powershell -Command "Get-Process | Where-Object {$_.ProcessName -like '*python*' -or $_.ProcessName -like '*node*'} | Stop-Process -Force -ErrorAction SilentlyContinue"
echo [OK] Processos limpos.

:: 2. VERIFICACAO DE PORTA
echo [2/4] Verificando porta 10000...
powershell -Command "if (Get-NetTCPConnection -LocalPort 10000 -ErrorAction SilentlyContinue) { Write-Host 'Forcando liberacao da porta 10000...' -ForegroundColor Yellow; Get-NetTCPConnection -LocalPort 10000 | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force } }"
echo [OK] Porta 10000 livre.

:: 3. INICIANDO BACKEND
echo [3/4] Iniciando Servidor Backend...
echo    - O Backend ira carregar o Cache automaticamente.
echo    - Aguarde a mensagem "[CACHE] Aquecimento CONCLUIDO" na janela do backend.
start "PainelMacro BACKEND" cmd /k "cd Backend && py -3.12 main.py"

:: 4. INICIANDO FRONTEND (Next.js)
echo [4/4] Iniciando Interface Frontend (Next.js)...
timeout /t 5 >nul
start "PainelMacro FRONTEND" cmd /k "cd frontend-next && npm run dev"

echo.
echo ===================================================
echo       SISTEMA INICIADO COM SUCESSO!
echo ===================================================
echo.
echo Mantenha as janelas abertas.
echo Acessar em: http://localhost:3000
echo.
pause
