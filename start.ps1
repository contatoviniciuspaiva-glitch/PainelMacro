Write-Host "Iniciando Painel Macro..." -ForegroundColor Green

# Inicia o Backend
Write-Host "Iniciando Backend..." -ForegroundColor Cyan
Start-Process -FilePath "cmd" -ArgumentList "/k cd Backend && python app.py" -WindowStyle Normal

# Aguarda
Start-Sleep -Seconds 5

# Inicia o Frontend
Write-Host "Iniciando Frontend..." -ForegroundColor Cyan
Start-Process -FilePath "cmd" -ArgumentList "/k cd FrontEnd && npm run dev" -WindowStyle Normal

Write-Host "Tudo pronto! Backend na porta 10000 e Frontend iniciando..." -ForegroundColor Green
Read-Host "Pressione Enter para sair..."
