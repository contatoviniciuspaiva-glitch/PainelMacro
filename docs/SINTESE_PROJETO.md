# 📊 Síntese do Projeto PainelMacro

**Versão**: 1.1 (Cleanup Edition)
**Última Atualização**: 2026-01-04
**Autor**: Documentação gerada por IA (Protocolo Simplicidade 3)

---

## 🎯 Visão Geral

O **PainelMacro** é um dashboard de análise macroeconômica brasileira com:
- **Backend**: API FastAPI + ETL de dados BCB + Modelos Econométricos
- **Frontend**: React + TypeScript + Recharts para visualização

---

## 📁 Estrutura do Projeto

```
PainelMacro/
├── Backend/                 # API Python (FastAPI)
│   ├── main.py             # API principal (endpoints)
│   ├── domains/            # Lógica dividida por domínios
│   │   ├── economy/        # Lógica Econômica + ETL
│   │   ├── terminal/       # Coletor Diário + Sinais
│   │   └── ...
│   ├── scripts/            # Scripts de manutenção
│   └── ...
├── FrontEnd/               # React + TypeScript
│   ├── App.tsx             # Componente raiz
│   ├── components/         # UI Components
│   │   ├── Economy/        # Componentes econômicos (Charts, Dashboard)
│   │   ├── Dashboard/      # Widgets de mercado
│   │   ├── Calendar/       # Widgets de calendário
│   │   └── Panorama/       # Cards de panorama
│   ├── services/api.ts     # Cliente API
│   └── hooks/              # Custom hooks
└── start.bat               # Script de inicialização
```

---

# 🔧 BACKEND

## 📦 `main.py` (Entry Point)

**O quê é**: API principal FastAPI que serve todos os endpoints do dashboard. Substitui o antigo `app.py`.

### Principais Endpoints

| Endpoint | Método | Função |
|----------|--------|--------|
| `/api/indicadores` | GET | Dados econômicos (IPCA, PIB, etc.) |
| `/api/painel` | GET | Resumo do mercado |
| `/api/fed` | GET | Radar do Fed |
| `/api/news` | GET | Notícias |
| `/api/calendar` | GET | Calendário econômico |
| `/api/quant/diagnostics` | POST | Fase 1: Testes de estacionariedade |
| `/api/quant/cointegration` | POST | Fase 2: Cointegração |
| `/api/quant/markov-switching` | POST | Fase 3: Regimes de Markov |
| `/api/quant/validate` | POST | Fase 4: Backtesting/Validação |

### Funções Críticas

```python
# Busca dados de série temporal
get_series_data(code: int) → pd.Series

# Aplica transformação (mom, yoy, ytd)
apply_view_mode_transform(series, view_mode) → pd.Series

# Scheduler para ETL diário às 5h
scheduler.add_job(etl_master.run_etl, 'cron', hour=5)
```

### 🔧 Como Editar

1. **Novo endpoint**: Adicionar função com decorator `@app.post("/api/...")`
2. **Modificar transformação de dados**: Editar `apply_view_mode_transform()`
3. **Adicionar agendamento**: Usar `scheduler.add_job()`

> ⚠️ **Reiniciar backend após qualquer edição**: `run_server.bat` ou `python main.py`

---

## 📦 `etl_master.py` (32KB, ~794 linhas)

**O quê é**: Pipeline ETL que coleta dados do Banco Central (SGS) e calcula métricas.

### Séries Coletadas

| Categoria | Códigos BCB |
|-----------|-------------|
| **Inflação** | 433 (IPCA), 13522 (Acum 12M), 11428 (Core EX3) |
| **Emprego** | 24369 (Desemprego), 28763 (CAGED) |
| **Atividade** | 24364 (IBC-Br), 4380 (PIB) |
| **Fiscal** | 13762 (Dívida/PIB), 4513 (DPL/PIB) |
| **Juros** | 432 (SELIC), 25433 (Swap DI) |

### Funções Críticas

```python
# Calcula métricas corretas (mom, yoy, acum_12m)
calcular_metricas_corretas(df, series_code, tipo_dado) → DataFrame

# Executa todo o pipeline
run_etl() → None  # Chamado automaticamente às 5h
```

### Fórmula de Inflação Acumulada (CRÍTICO)

```python
# Para séries de inflação (IPCA, núcleos):
fator = (df['value'] / 100) + 1
acum_12m = (fator.rolling(12).apply(np.prod) - 1) * 100
```

### 🔧 Como Editar

1. **Nova série BCB**: Adicionar código à lista correspondente (ex: `CODIGOS_INFLACAO`)
2. **Nova métrica**: Editar `calcular_metricas_corretas()`
3. **Executar manualmente**: `python etl_master.py`

---

## 📦 `modelo_quantitativo.py` (41KB, ~1089 linhas)

**O quê é**: Engine do Quant Pipeline com 4 fases de análise econométrica.

### As 4 Fases

| Fase | Classe | O Que Faz |
|------|--------|-----------|
| **1. Diagnóstico** | `DiagnosticGuardian` | Testes ADF, KPSS, PP + Quebras estruturais |
| **2. Estrutura** | `CointegrationArchitect` | Teste de Johansen, VECM |
| **3. Cenários** | `ScenarioWarRoom` | Local Projections, Markov Switching |
| **4. Validação** | `ValidationAuditor` | Backtesting, diagnóstico de resíduos |

### Funções Críticas

```python
# Fase 1: Testes de estacionariedade
DiagnosticGuardian.run_all_stationarity_tests(series) → dict

# Fase 2: Cointegração
CointegrationArchitect.run_johansen_test(df) → dict

# Fase 3: Projeções locais
LocalProjectionsEngine.estimate_irf(df, shock_col, response_col) → dict

# Fase 4: Backtesting
ForecastingModels.run_backtest(series, model_type, test_size) → dict
```

### 🔧 Como Editar

1. **Novo teste estatístico**: Adicionar método à classe `DiagnosticGuardian`
2. **Novo modelo econométrico**: Criar nova classe seguindo padrão
3. **Ajustar parâmetros**: Editar defaults nas funções (ex: `test_size=12`)

---

## 📦 `motor_econometrico.py` (25KB, ~627 linhas)

**O quê é**: Modelos econométricos core (HP Filter, Granger, VAR, GARCH).

### Classes Principais

```python
# Sanitização de dados
MacroSanitizer.deflate_series(nominal, ipca) → Series  # Deflaciona valores
MacroSanitizer.adjust_seasonality(series) → Series     # Remove sazonalidade
MacroSanitizer.make_stationary(series) → Series        # Log-diff

# Modelos econométricos
EconometricModels.calculate_output_gap(series) → dict  # HP Filter
EconometricModels.detect_lead_lag(target, pred) → dict # Granger
EconometricModels.simulate_shock(df, shock, resp) → dict  # VAR + IRF

# Previsão
ForecastingModels.generate_forecast_arima(series) → DataFrame
ForecastingModels.run_backtest(series, model_type) → dict
```

### 🔧 Como Editar

1. **Nova transformação de dados**: Adicionar método em `MacroSanitizer`
2. **Novo modelo de previsão**: Adicionar método em `ForecastingModels`
3. **Ajustar limites de forecast**: Editar constantes `min_floor`, `max_ceiling`

---

## 📦 Outros Arquivos Backend

| Arquivo | Função | Editar Quando |
|---------|--------|---------------|
| `coletor_diario.py` | Coleta cotações de mercado | Adicionar novo ticker |
| `coletor_investing.py` | Calendário do Investing.com | Mudar fonte de dados |
| `sinais_mercado.py` | Análise de sinais técnicos | Novo indicador técnico |
| `motor_insights.py` | Geração de insights | Novo tipo de insight |
| `sanitizador_dados.py` | Limpeza de dados | Nova regra de validação |

---

# 🎨 FRONTEND

## 📦 `App.tsx` (2KB, ~59 linhas)

**O quê é**: Componente raiz que gerencia rotas e layout.

```tsx
// Rotas principais
'/' → Home
'/panorama' → MarketPanoramaView
'/economy' → EconomyView
'/calendar' → CalendarView
```

### 🔧 Como Editar

1. **Nova rota**: Adicionar em `src/routes.tsx` e `setActiveTab()`
2. **Mudar layout**: Editar estrutura JSX

---

## 📦 `services/api.ts` (21KB, ~547 linhas)

**O quê é**: Cliente API que conecta frontend ao backend.

### Funções Principais

```typescript
// Mercado
getMarketSummary() → MarketSummary
getMarketOverview() → MarketOverview

// Economia
getEconomicIndicators(filter) → EconomicIndicator[]
fetchIndicatorData(code, viewType) → DataPoint[]
fetchRecessions() → RecessionRange[]

// Quant Pipeline
runDiagnostics(code, viewMode) → DiagnosticsResult
runCointegration(codes) → CointegrationResult
runValidation(code, viewMode) → ValidationResult
```

### 🔧 Como Editar

1. **Novo endpoint**: Adicionar função `async` que faz `fetch()`
2. **Mudar URL base**: Editar `BACKEND_BASE_URL`
3. **Novo tipo de dados**: Adicionar interface em `types.ts`

---

## 📦 `components/Economy/` (20 componentes)

### Componentes Principais

| Componente | Tamanho | Função |
|------------|---------|--------|
| **QuantPipeline.tsx** | 50KB | Pipeline econométrico (4 fases) |
| **WidgetBuilderModal.tsx** | 86KB | Modal de criação de widgets |
| **CategoryDashboard.tsx** | 81KB | Dashboard por categoria |
| **AdvancedChartWidget.tsx** | 67KB | Widget de gráfico avançado |
| **EconometricLab.tsx** | 32KB | Laboratório de modelos |
| **ChartArea.tsx** | 30KB | Área de gráfico principal |
| **PortfolioSimulator.tsx** | 24KB | Simulador de carteira |
| **EconomicDashboard.tsx** | 25KB | Dashboard econômico |

### QuantPipeline.tsx (CRÍTICO)

```tsx
// 4 Fases do Pipeline
executePhase1() → Diagnóstico (ADF, KPSS, PP)
executePhase2() → Cointegração (Johansen)
executePhase3() → Cenários (IRF, Markov)
executePhase4() → Validação (Backtesting)

// Passagem de view_mode (IMPORTANTE)
runDiagnostics(code, viewMode) // viewMode = 'original' | 'mom' | 'yoy' | 'ytd'
runValidation(code, viewMode, 'arima', 12)
```

### 🔧 Como Editar

1. **Nova fase**: Adicionar `executePhaseX()` e `renderPhaseX()`
2. **Novo indicador**: Adicionar às `VIEW_MODE_OPTIONS`
3. **Modificar UI**: Editar funções `render*Phase()`

---

## 📦 `components/Dashboard/` (31 widgets)

Widgets TradingView para exibição de mercado.

| Prefixo | Exemplos | Função |
|---------|----------|--------|
| `TV*Widget.tsx` | TVIndicesWidget, TVFuturesWidget | Widgets TradingView |
| `*Section.tsx` | BrazilMarketSection, USMarketSection | Seções de mercado |
| `*Card.tsx` | FedWatchCard, CustomSentimentCard | Cards informativos |

---

## 📦 `hooks/` (2 arquivos)

```typescript
// useDataTransformer.ts - Transformações de dados no cliente
calculateMoM(data) → DataPoint[]  // Variação mensal
calculateYoY(data) → DataPoint[]  // Acumulado 12M (composto!)
calculateYTD(data) → DataPoint[]  // Acumulado no ano
```

### 🔧 Como Editar (useDataTransformer)

**Fórmula YoY correta** (produto composto, não soma):
```typescript
// ✅ CORRETO
let product = 1;
for (let i = index - 11; i <= index; i++) {
    product *= (1 + data[i].value / 100);
}
const accum12m = (product - 1) * 100;
```

---

# 🚀 Guia de Manutenção

## Iniciar Projeto

```bash
# Backend (terminal 1)
cd Backend
python main.py  # Roda em http://localhost:10000 ou use run_server.bat

# Frontend (terminal 2)
cd FrontEnd
npm run dev  # Roda em http://localhost:3000
```

## Fluxo de Dados

```
BCB/SGS → etl_master.py → Supabase DB → main.py → api.ts → Components
                           (5h diário)
```

## Dependências Críticas

| Backend | Frontend |
|---------|----------|
| FastAPI | React 18+ |
| pandas, numpy | TypeScript |
| statsmodels | Recharts |
| pmdarima | TailwindCSS |
| arch (GARCH) | Lucide Icons |

---

# 📝 Checklist de Manutenção

## Antes de Editar

- [ ] Ler documentação do módulo alvo
- [ ] Verificar se há testes existentes
- [ ] Fazer backup/branch antes de mudanças críticas

## Após Editar

- [ ] Reiniciar backend se editou Python
- [ ] Testar no browser
- [ ] Verificar console para erros

## Arquivos Mais Editados

1. **main.py** - Novos endpoints, transformações
2. **api.ts** - Conectar frontend a novos endpoints
3. **QuantPipeline.tsx** - UI do pipeline econométrico
4. **etl_master.py** - Novas métricas, séries BCB

---

**Documento gerado automaticamente seguindo Protocolo Simplicidade 3**
