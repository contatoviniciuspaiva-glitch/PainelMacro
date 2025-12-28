@echo off
echo Iniciando Painel Macro...

:: Inicia o Backend em uma nova janela
echo Iniciando Backend...
start "Backend API" cmd /k "cd Backend && "C:\Users\conta\AppData\Local\Microsoft\WindowsApps\PythonSoftwareFoundation.Python.3.13_qbz5n2kfra8p0\python.exe" app.py"

:: Aguarda alguns segundos para o backend subir
timeout /t 5

:: Inicia o Frontend em uma nova janela
echo Iniciando Frontend...
start "Frontend App" cmd /k "cd FrontEnd && npm run dev"

echo Tudo pronto! Backend rodando na porta 10000 e Frontend iniciando...
pause
