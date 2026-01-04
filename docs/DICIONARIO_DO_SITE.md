# Dicionário do Site - Painel Macro (Backend)

**Versão da Documentação**: 3.1.0 (Cleanup Edition)
**Data da Última Atualização**: 2026-01-04
**Status**: ✅ Sincronizado com Código em Produção

---

## 1️⃣ Visão Geral do Sistema

### 1.1 Propósito
O **Painel Macro** é uma plataforma de inteligência financeira e macroeconômica. O backend serve como motor de dados, responsável por:
1.  **ETL Contínuo**: Coleta, limpeza e padronização de indicadores econômicos (BCB, IBGE, Fed, Investing.com).
2.  **Motor Quantitativo (Quant Lab)**: Execução de modelos econométricos avançados (ARIMA, VAR, VECM, PCA) e pipelines de análise.
3.  **API de Alta Performance**: Fornecimento de dados em tempo real para o frontend.

### 1.2 Arquitetura Conceitual
O sistema segue uma **Arquitetura Orientada a Domínio (Domain-Driven Structure)**, onde a organização do código reflete diretamente a estrutura de navegação do usuário (Abas do Frontend).

**Frontend (Abas) ↔ Backend (Domínios):**
- **Início** ↔ `domains/home`
- **Terminal** ↔ `domains/terminal`
- **Calendário** ↔ `domains/calendar`
- **Economia** ↔ `domains/economy`
- **Quant Lab** ↔ `quant`

---

## 2️⃣ Estrutura COMPLETA de Pastas

| Pasta | Caminho | Responsabilidade | O que DEVE existir | O que NÃO deve existir |
|-------|---------|------------------|---------------------|------------------------|
| **Config** | `Backend/config/` | Configurações globais e infraestrutura básica. | `settings.py`, `database.py`. | Lógica de negócio, rotas. |
| **Data** | `Backend/data/` | Armazenamento de arquivos estáticos ou caches locais. | `csv`, `json`, arquivos de dados brutos. | Código Python executável. |
| **Domains** | `Backend/domains/` | Núcleo da lógica de negócio dividido por áreas funcionais. | Subpastas para cada aba: `home`, `terminal`, etc. | Utilitários genéricos (vão para `shared`). |
| **Quant** | `Backend/quant/` | Laboratório econométrico e pipeline quantitativo. | Modelos matemáticos, estatísticos e rotas do Quant Lab. | ETL de dados brutos (deve ir para Domains). |
| **Scripts** | `Backend/scripts/` | Ferramentas de manutenção, migração e tarefas manuais. | Scripts `one-off`, correções, legado (`app_legacy.py`). | Código de produção chamado pela API. |
| **Shared** | `Backend/shared/` | Código reutilizável por múltiplos domínios. | Sanitizadores, validadores, formatadores. | Lógica específica de um único domínio. |
| **Tests** | `Backend/tests/` | Testes automatizados. | Arquivos `test_*.py`. | Código de aplicação. |

---

## 3️⃣ Dicionário COMPLETO de Arquivos

### 🟢 Raiz (`Backend/`)

#### `main.py`
- **Caminho**: `Backend/main.py`
- **Responsabilidade**: Entry Point único da aplicação FastAPI.
- **Por que existe**: Inicializa o servidor, configura middlewares (CORS), registra os routers de todos os domínios e inicia o agendador de tarefas (Scheduler).
- **Dependências**: Todos os routers em `domains/` e `quant/`, `config.settings`.
- **Fluxos**: Chamado pelo `run_server.bat` ou Uvicorn.
- **⚠️ Atenção**: Qualquer novo domínio deve ser registrado aqui.

#### `.env`
- **Caminho**: `Backend/.env`
- **Responsabilidade**: Variáveis de ambiente sensíveis (segredos).
- **Conteúdo**: `SUPABASE_URL`, `SUPABASE_KEY`, `SUPABASE_DB_URL`.
- **⚠️ Atenção**: Nunca comitar este arquivo.

#### `requirements.txt`
- **Caminho**: `Backend/requirements.txt`
- **Responsabilidade**: Lista de dependências Python.
- **Libs Principais**: `fastapi`, `uvicorn`, `pandas`, `numpy`, `statsmodels`, `arch`, `sqlalchemy`, `psycopg2`, `bcb`.

#### `run_server.bat`
- **Caminho**: `Backend/run_server.bat`
- **Responsabilidade**: Script de inicialização facilitada para Windows.
- **Fluxo**: Instala dependências → Inicia `main.py`.

---

### ⚙️ Config (`Backend/config/`)

#### `settings.py`
- **Caminho**: `Backend/config/settings.py`
- **Responsabilidade**: Classe Singleton `Settings` que centraliza configurações.
- **Conteúdo**: Títulos da API, versões, horários de agendamento (ETL às 05:00), paths do sistema.

#### `database.py`
- **Caminho**: `Backend/config/database.py`
- **Responsabilidade**: Gerenciamento de conexões com banco de dados.
- **Exporta**:
    - `engine`: SQLAlchemy Engine (para Pandas/SQL).
    - `supabase_client`: Cliente API Supabase (para operações NoSQL/Records).

---

### 🏠 Domain: Home (`Backend/domains/home/`)

#### `routes.py`
- **Responsabilidade**: Rotas da página inicial.
- **Endpoints**:
    - `GET /`: Health check.
    - `GET /painel` / `/api/market-data`: Dados de mercado (Dólar, Ibovespa, S&P500).
    - `GET/POST /api/morning-call`: Gerenciamento do resumo matinal.

#### `service.py`
- **Responsabilidade**: Lógica de negócio da Home.
- **Funções**:
    - `get_market_data()`: Delega para coletor e gerencia cache (30s).
    - `get_morning_call()` / `save_morning_call()`: Interação com tabela `morning_calls`.

---

### 🖥️ Domain: Terminal (`Backend/domains/terminal/`)

#### `routes.py`
- **Responsabilidade**: Rotas do Terminal de Mercado.
- **Endpoints**:
    - `GET /api/market-signals`: Farol de mercado (Traffic Lights).
    - `GET /api/radar-fed`: Probabilidades de juros do Fed.
    - `GET /api/news`: Notícias financeiras.

#### `service.py`
- **Responsabilidade**: Controlador do Terminal. Gerencia caches de Fed (5min), News (2min).

#### `coletor_diario.py` (Movido para cá)
- **Responsabilidade**: Scraping e coleta de dados de mercado em tempo real (Yahoo Finance, Investing).
- **Funções Chave**: `fetch_market_data()`, `get_fed_radar_logic()`, `get_news_radar_logic()`.
- **Importante**: Principal fonte de dados "live" do sistema.

#### `sinais_mercado.py` (Movido para cá)
- **Responsabilidade**: Cálculo dos "Traffic Lights" (Sinais de Mercado).
- **Lógica**: Analisa Câmbio, Juros, Atividade e Inflação para determinar status (Verde/Amarelo/Vermelho).

---

### 📅 Domain: Calendar (`Backend/domains/calendar/`)

#### `routes.py`
- **Endpoints**: `GET /api/calendar` (Eventos Econômicos).

#### `service.py`
- **Responsabilidade**: Gerencia leitura/escrita de `data/calendar_cache.json`.
- **Fluxo**: Atualizado periodicamente pelo Scheduler.

#### `coletor_investing.py` (Movido para cá)
- **Responsabilidade**: Web scraping do calendário econômico do Investing.com.
- **⚠️ Atenção**: Sensível a mudanças no layout do site externo.

---

### 💰 Domain: Economy (`Backend/domains/economy/`)

#### `routes.py` (Agregador)
- **Responsabilidade**: Router pai que inclui sub-routers de países (`/brazil`, futuramente `/usa`).

#### 🇧🇷 Brazil Module (`Backend/domains/economy/brazil/`)

##### `routes.py`
- **Endpoints**:
    - `GET /api/indicadores`: Dados históricos (Gráficos) ou Lista de Indicadores (Menu).
    - `GET /api/recessoes`: Períodos de recessão.
    - `GET /admin/forcar-atualizacao-bcb`: Gatilho manual de ETL.

##### `service.py`
- **Responsabilidade**: Consultas SQL complexas para buscar séries temporais, aplicar filtros de data e agregações (mensal/trimestral).

##### `etl_master.py` (Coração do Pipeline de Dados)
- **Responsabilidade**: Extração, Transformação e Carga (ETL) de dados do Banco Central (SGS).
- **Conteúdo**: Listas gigantes de códigos (CODIGOS_ATIVIDADE, CODIGOS_INFLACAO).
- **Função Core**: `calcular_metricas_corretas()` - Aplica regras de MoM, YoY e Acum12M dependendo do tipo da série.

##### `contrato_matematico.py` (Regras de Negócio Puras)
- **Responsabilidade**: Define *como* calcular as métricas.
- **Definições**:
    - **Grupo A (Fluxos)**: Soma para Acum12M. MoM/YoY baseados em nível.
    - **Grupo B (Taxas/Índices de Preço)**: Produto composto para Acum12M.
    - **Grupo C (Estoques)**: Não acumula.
- **Guardrails**: Impede operações matemáticas inválidas (ex: somar taxas percentuais).

---

### 📊 Quant Lab (`Backend/quant/`)

#### `routes.py`
- **Responsabilidade**: 22 endpoints para pipeline econométrico.
- **Seções**: Econometrics, Forecasting, Pipeline Phases 1-4.

#### `schemas.py`
- **Responsabilidade**: Modelos Pydantic para validação de entrada/saída da API Quant.

#### `service.py`
- **Responsabilidade**: Camada de serviço que orquestra chamadas para os motores de cálculo.

#### `modelo_quantitativo.py` (Pipeline Core)
- **Responsabilidade**: Implementa o "Fluxo de Trabalho Profissional" em 4 fases.
- **Classes**:
    - `DiagnosticGuardian`: Testes de raiz unitária (ADF, KPSS), quebras estruturais.
    - `CointegrationArchitect`: Johansen, VECM.
    - `ImpactEngine`: Impulse Response, Pass-Through.
    - `ValidationAuditor`: Backtesting, Diagnóstico de resíduos.
    - `PipelineCache`: Sistema de cache LRU para cálculos pesados.

#### `motor_econometrico.py` (Ferramentas Base)
- **Responsabilidade**: Implementações puras de modelos estatísticos.
- **Funções**: `rodar_hp_filter`, `rodar_arima_forecast`, `rodar_var_irf`, `rodar_garch`.
- **Dependência**: `statsmodels`, `arch`.

#### `motor_insights.py`
- **Responsabilidade**: Geração de texto automatizado (NLG) sobre os dados.
- **Exemplo**: "O indicador subiu X% em relação ao mês anterior, indicando aceleração...".

---

### 🔄 Shared (`Backend/shared/`)

#### `sanitizador_dados.py`
- **Responsabilidade**: Limpeza e tratamento estatístico de séries.
- **Funcionalidades**: Remoção de outliers, interpolação, ajuste sazonal (X-13 se disponível, ou médias móveis), deflacionamento.

---

### 🛠️ Scripts (`Backend/scripts/`)

#### `app_legacy.py`
- **Status**: **DEPRECATED** (Mantido para referência).
- **Descrição**: O antigo monólito. Não deve ser executado.

#### Scripts de Manutenção
#### Scripts de Manutenção
- `check_geral.py`: Diagnóstico rápido de banco.
- `importador_dolar.py`: Importação histórica de câmbio.
- `manual_update.py`: Ferramenta CLI para atualizações manuais de Meta/Caged.
- `run_recalc_user_request.py`: Script para recálculo pontual de métricas (MoM, YoY, 12M).
- `create_analytics_scatter_annual.sql`: Query de criação de tabelas analíticas.

---

## 4️⃣ Dicionário de Funções Críticas

### ETL & Cálculo (`domains/economy/brazil/`)

#### `etl_master.py -> calcular_metricas_corretas(df, code, tipo)`
- **Execução**: Durante o ETL diário.
- **Responsabilidade**: Recebe o dataframe bruto do BCB e adiciona colunas `mom`, `yoy`, `acum_12m`.
- **Lógica Crítica**: Decide entre soma ou produto composto baseando-se no `tipo` (Fluxo vs Taxa).
- **Risco**: ✅ ALTO. Alterar essa função afeta todos os dados econômicos do site.

#### `contrato_matematico.py -> guardrail_acum_sum_em_percentual`
- **Execução**: Validação pré-cálculo.
- **Responsabilidade**: Levanta erro se tentar somar taxas percentuais.

### Quant Pipeline (`quant/modelo_quantitativo.py`)

#### `DiagnosticGuardian.run_all_tests(series)`
- **Retorno**: Dict com status de estacionariedade e recomendação de diferenciação (`d`).

#### `CointegrationArchitect.run_johansen(df)`
- **Retorno**: Rank de cointegração (`r`). Determina se usa VECM ou VAR.

#### `ValidationAuditor.full_validation(series, model)`
- **Recurso**: Executada em ThreadPool no `service.py` devido ao alto custo computacional.

---

## 5️⃣ Fluxos do Sistema

### 5.1 Fluxo de Atualização de Dados (ETL)
1.  **Gatilho**: Scheduler (`main.py`) às 05:00 AM.
2.  **Processo**: `etl_master.run_etl()` é chamado.
3.  **Extração**: Itera sobre listas de códigos (`CODIGOS_INFLACAO`, etc) e chama `bcb.sgs.get`.
4.  **Transformação**:
    - Chama `contrato_matematico` para validar regras.
    - Calcula MoM, YoY, Acum12M.
5.  **Carga**: Salva na tabela `economic_data` (Upsert).
6.  **Pós-processamento**: Atualiza tabelas analíticas (`analytics_scatter_annual`).

### 5.2 Fluxo de Requisição de Gráfico
1.  **Frontend**: Usuário clica em "IPCA". GET `/economy/brazil/api/indicadores?code=433`.
2.  **Router**: `domains/economy/brazil/routes.py` recebe.
3.  **Service**: `BrazilEconomyService.get_indicadores()` monta query SQL.
4.  **Database**: Retorna dados históricos já calculados.
5.  **Retorno**: JSON pronto para o chart library.

### 5.3 Fluxo do Quant Lab (Ex: Previsão ARIMA)
1.  **Frontend**: Usuário ajusta parâmetros e clica "Projetar". POST `/quant/forecast/arima`.
2.  **Service**: `QuantService.forecast_arima()` busca dados brutos no DB.
3.  **Engine**: `motor_econometrico.rodar_arima_forecast()` executa `auto_arima`.
4.  **Retorno**: JSON com projeção + intervalo de confiança.

---

## 6️⃣ Regras e Decisões Implícitas

1.  **Single Source of Truth (Dados)**: O banco de dados (`economic_data`) é a fonte da verdade. Cálculos de MoM/YoY são persistidos no ETL, não calculados "on the fly" na leitura (performance).
2.  **Modularidade por País**: Código específico do Brasil vive *isolado* em `domains/economy/brazil`. Novas geografias não devem tocar no código brasileiro.
3.  **Contrato Matemático**: Regras de cálculo (soma vs produto) são hardcoded no `contrato_matematico.py` para evitar erros de lógica de negócios dispersos.
4.  **Cache no Service Layer**: Services usam variáveis simples em memória (`class Cache`) para dados de alta frequência (Market Data) para aliviar o banco e APIs externas.

---

## 7️⃣ Manutenção Futura

### Como adicionar um novo indicador (Brasil)?
1.  Identifique o código SGS/BCB.
2.  Edite `domains/economy/brazil/etl_master.py`.
3.  Adicione o código na lista apropriada (ex: `CODIGOS_ATIVIDADE`).
4.  Execute `scripts/manual_update.py` ou aguarde o ETL noturno.

### Como adicionar um novo País (Ex: EUA)?
1.  Crie `domains/economy/usa/`.
2.  Implemente `etl.py` (usando FRED API, por exemplo).
3.  Implemente `routes.py`.
4.  Registre em `domains/economy/routes.py`.

### Como criar um novo modelo Quant?
1.  Implemente a lógica matemática em `quant/motor_econometrico.py`.
2.  Crie o Schema de entrada em `quant/schemas.py`.
3.  Exponha a rota em `quant/routes.py`.
4.  Conecte no `quant/service.py`.

---

**Fim do Dicionário.**
