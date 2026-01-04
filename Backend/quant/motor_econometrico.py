"""
================================================================================
MOTOR_ECONOMETRICO.PY - MODELOS ECONOMÉTRICOS CORE
================================================================================

SÍNTESE:
--------
Este arquivo implementa os modelos econométricos fundamentais do PainelMacro.
Contém três classes principais para tratamento de dados, modelagem e previsão.

CLASSES PRINCIPAIS:
------------------
1. MacroSanitizer - Transformação e limpeza de dados
   - deflate_series():     Converte valores nominais para reais usando IPCA
   - adjust_seasonality(): Remove componente sazonal (additive/multiplicative)
   - make_stationary():    Transforma série em estacionária (log_diff, diff, pct_change)

2. EconometricModels - Modelos quantitativos
   - calculate_output_gap(): Hiato do produto via HP Filter (ciclo econômico)
   - detect_lead_lag():      Teste de Granger (causalidade/antecedência)
   - simulate_shock():       VAR + Impulse Response Function (cenários de choque)
   - measure_volatility_regime(): GARCH para volatilidade condicional
   - generate_proprietary_index(): PCA para criar índices compostos

3. ForecastingModels - Previsão e validação
   - generate_forecast_arima(): Auto-ARIMA com cenários (otimista/base/pessimista)
   - extract_dynamic_factor():  Dynamic Factor Model (DFM) para nowcasting
   - run_backtest():            Walk-forward validation (Machine do Tempo)
   - apply_stress_scenario():   Injeção de choques em previsões
   - calculate_cumulative_impact(): Transformação para visualização "Boca de Jacaré"

DEPENDÊNCIAS:
-------------
- statsmodels: HP Filter, VAR, seasonal_decompose, Granger, VECM
- arch: GARCH volatility modeling
- sklearn: PCA, StandardScaler
- pmdarima: Auto-ARIMA (opcional, para previsão)

MANUTENÇÃO:
-----------
1. NOVA TRANSFORMAÇÃO DE DADOS: Adicionar método em MacroSanitizer
2. NOVO MODELO ECONOMÉTRICO: Adicionar método em EconometricModels
3. NOVO MODELO DE PREVISÃO: Adicionar método em ForecastingModels
4. AJUSTAR PARÂMETROS HP: Modificar lambda_param (14400=mensal, 1600=trimestral)
5. AJUSTAR LIMITES ARIMA: Editar FLOOR/CEILING em generate_forecast_arima()

PARÂMETROS IMPORTANTES:
----------------------
- HP Filter lambda: 14400 (mensal), 1600 (trimestral)
- ARIMA limits: FLOOR=-1%, CEILING=3% para variações mensais
- GARCH: p=1, q=1 por padrão

Autor: Equipe PainelMacro
Última Atualização: 2026-01-02
================================================================================
"""

import pandas as pd
import numpy as np
import statsmodels.api as sm
from statsmodels.tsa.seasonal import seasonal_decompose
from statsmodels.tsa.filters.hp_filter import hpfilter
from statsmodels.tsa.stattools import grangercausalitytests
from statsmodels.tsa.api import VAR
from arch import arch_model
from sklearn.decomposition import PCA
from sklearn.preprocessing import StandardScaler

# ==============================================================================
# 1. MACRO SANITIZER (Data Cleaning & Prep)
# ==============================================================================
class MacroSanitizer:
    """
    Responsável por transformar dados brutos (SGS/SIDRA) em séries tratadas 
    para modelagem econométrica. 
    Lida com Deflação, Ajuste Sazonal e Estacionariedade.
    """

    @staticmethod
    def deflate_series(nominal_series: pd.Series, ipca_series: pd.Series, base_date: str = None) -> pd.Series:
        """
        Converte série nominal em real usando IPCA.
        
        Args:
            nominal_series: Série de valores nominais (R$)
            ipca_series: Série do índice IPCA (Número Índice ou Variação Mensal convertida para índice)
            base_date: Data base para o índice (ex: '2023-12-01'). Se None, usa o último dado.
            
        Returns:
            pd.Series: Série em termos reais (base 100).
        """
        # Garante alinhamento de datas
        df = pd.concat([nominal_series, ipca_series], axis=1, join='inner')
        df.columns = ['nominal', 'ipca']
        
        # Se IPCA for variação (ex: 0.5%), converte para numero índice
        if df['ipca'].max() < 100:  # Heurística: se max < 100, deve ser variação
            # Cria número índice acumulando (1 + var/100)
            # Assumindo que ipca_series inicial é variação mensam (ex: 0.5)
             # NOTE: Idealmente receber o Numero Indice direto do SGS (código 433)
             pass 

        # Deflação: (Nominal / IndicePreco) * 100
        # Trazendo para a base (último valor = 100, ou base_date)
        if base_date and base_date in df.index:
            base_val = df.loc[base_date, 'ipca']
        else:
            base_val = df['ipca'].iloc[-1]
            
        # Rebase do índice para base_val = 100
        df['ipca_rebased'] = (df['ipca'] / base_val) * 100
        
        # Cálculo Real
        real_series = (df['nominal'] / df['ipca_rebased']) * 100
        return real_series

    @staticmethod
    def adjust_seasonality(series: pd.Series, method: str = 'additive', period: int = 12) -> pd.Series:
        """
        Remove componente sazonal (X13-ARIMA simplificado via seasonal_decompose).
        Retorna Trend + Resid (ou seja, Original - Seasonal).
        """
        if len(series) < 2 * period:
            return series  # Série muita curta para ajuste

        # Decomposição
        result = seasonal_decompose(series, model=method, period=period, extrapolate_trend='freq')
        
        # Dessazonalizada = Tendência + Resíduo (para aditivo)
        # Ou Dados Originais - Sazonalidade
        if method == 'additive':
            sa_series = series - result.seasonal
        else:
            sa_series = series / result.seasonal
            
        return sa_series

    @staticmethod
    def make_stationary(series: pd.Series, method: str = 'log_diff') -> pd.Series:
        """
        Transforma série em estacionária para modelos VAR/Granger.
        Padrão: Log-Retorno (Crescimento %) se positivos, ou Diff simples.
        """
        clean_series = series.dropna()
        
        if method == 'log_diff':
            # Verifica se valores são positivos para Log
            if (clean_series <= 0).any():
                # Fallback para pct_change se houver valores <= 0 (mantém escala unitária)
                return clean_series.pct_change().dropna()
            else:
                return np.log(clean_series).diff().dropna()
        
        elif method == 'diff':
            return clean_series.diff().dropna()
            
        elif method == 'pct_change':
            return clean_series.pct_change().dropna()
            
        return clean_series

# ==============================================================================
# 2. ECONOMETRIC MODELS (Quant Core)
# ==============================================================================
class EconometricModels:
    """
    Núcleo de modelagem quantitativa.
    Implementa: HP Filter, Granger Causality, VAR (Impulse Response), GARCH e PCA.
    """

    @staticmethod
    def calculate_output_gap(series: pd.Series, lamb: float = 14400) -> dict:
        """
        MÉTODO A: Ciclos Econômicos (HP Filter)
        Calcula o Hiato do Produto (Output Gap).
        
        Args:
            series: Série de atividade (PIB, IBC-Br, Varejo).
            lamb: Parâmetro de suavização (14400 p/ mensal, 1600 p/ trimestral).
            
        Returns:
            dict: { 'cycle': pd.Series, 'trend': pd.Series }
        """
        # HP Filter
        df = series.dropna()
        if df.empty:
            return {'cycle': pd.Series(), 'trend': pd.Series()}
        cycle, trend = hpfilter(df, lamb=lamb)
        return {'cycle': cycle, 'trend': trend}

    @staticmethod
    def detect_lead_lag(target: pd.Series, predictor: pd.Series, max_lag: int = 6) -> dict:
        """
        MÉTODO B: Causalidade e Antecedência (Granger)
        Verifica se 'predictor' antecipa 'target'.
        """
        # Alinhamento
        df = pd.concat([target, predictor], axis=1, join='inner').dropna()
        df.columns = ['target', 'predictor']
        
        if len(df) < 30:
            return {'is_causal': False, 'reason': 'Insufficient data (<30)'}

        try:
            # Roda teste para lags 1 a max_lag
            # target ~ predictor (predictor causa target?)
            # O input do statsmodels é (target, predictor) nessa ordem? 
            # Confirmação: grangercausalitytests(data, maxlag) onde data coluna 0 é target, coluna 1 é predictor.
            test_result = grangercausalitytests(df[['target', 'predictor']], maxlag=max_lag, verbose=False)
            
            best_lag = -1
            min_p_value = 1.0
            
            for lag, res in test_result.items():
                # P-Value do teste F (ssr_ftest)
                p_val = res[0]['ssr_ftest'][1]
                if p_val < min_p_value:
                    min_p_value = p_val
                    best_lag = lag
            
            is_causal = min_p_value < 0.05
            
            return {
                'is_causal': bool(is_causal),
                'best_lag': int(best_lag),
                'p_value': float(min_p_value)
            }
        except Exception as e:
            return {'is_causal': False, 'error': str(e)}

    @staticmethod
    def simulate_shock(dataframe: pd.DataFrame, shock_col: str, response_col: str, periods: int = 24) -> dict:
        """
        MÉTODO C: Cenários de Choque (VAR + IRF)
        Simula resposta de 'response_col' a um choque em 'shock_col'.
        """
        df_clean = dataframe.dropna()
        if len(df_clean) < 50:
             return {'error': 'Insufficient data for VAR (<50)'}

        try:
            # 1. Instanciar e ajustar VAR
            model = VAR(df_clean)
            
            # Seleção automática de ordem (até 12 meses)
            max_lags = min(12, len(df_clean) // 10)
            lag_order = model.select_order(maxlags=max_lags).aic
            
            # Se não convergir, usa 1
            if not isinstance(lag_order, int):
                lag_order = 1
                
            results = model.fit(lag_order)
            
            # 2. Gerar IRF (Impulse Response Function)
            irf = results.irf(periods)
            
            # Extrair valores do choque específico
            # IRF structure: irf.irfs is (periods+1, k_vars, k_vars)
            shock_idx = df_clean.columns.get_loc(shock_col)
            resp_idx = df_clean.columns.get_loc(response_col)
            
            response_values = irf.irfs[:, resp_idx, shock_idx]
            
            return {
                'lag_order': lag_order,
                'response': response_values.tolist(),
                'periods': periods
            }
            
        except Exception as e:
            return {'error': f"VAR failed: {str(e)}"}

    @staticmethod
    def measure_volatility_regime(series: pd.Series) -> pd.Series:
        """
        MÉTODO D: Regime de Risco (GARCH)
        Estima volatilidade condicional.
        Input deve ser retornos (log-diff).
        """
        clean = series.dropna()
        # Escalar dados por 100 melhora convergência do GARCH
        clean_scaled = clean * 100 
        
        try:
            # GARCH(1,1)
            model = arch_model(clean_scaled, vol='Garch', p=1, q=1)
            results = model.fit(disp='off')
            
            # Volatilidade condicional (desfazer escala)
            cond_vol = results.conditional_volatility / 100
            return cond_vol
            
        except Exception as e:
            print(f"GARCH Error: {e}")
            return pd.Series()

    @staticmethod
    def generate_proprietary_index(series_list: pd.DataFrame) -> pd.Series:
        """
        MÉTODO E: Índice Proprietário (PCA)
        Extrai o 1º Componente Principal de um conjunto de séries.
        Útil para criar 'Índice de Atividade' agregando Varejo, Indústria, Energia.
        """
        df = series_list.dropna()
        if df.empty:
            return pd.Series()
            
        # Normalização (Z-Score)
        scaler = StandardScaler()
        scaled_data = scaler.fit_transform(df)
        
        # PCA
        pca = PCA(n_components=1)
        pc1 = pca.fit_transform(scaled_data)
        
        # Retorna série indexada pelo tempo original
        return pd.Series(pc1.flatten(), index=df.index, name='PCA_Index')

# ==============================================================================
# 3. FORECASTING MODELS (Quant Lab - Projeções)
# ==============================================================================
class ForecastingModels:
    """
    Módulo de Previsão e Validação para o Quant Lab.
    Implementa: Auto-ARIMA, Dynamic Factor Model (DFM), Backtesting e Cenários.
    
    DIRETRIZ DE ARQUITETURA:
    - PROIBIDO chamadas externas (HTTP/API) durante execução.
    - Todos os métodos recebem dados como argumentos (pd.DataFrame/pd.Series).
    - Em caso de dados faltantes, falha graciosamente com erro descritivo.
    """

    @staticmethod
    def generate_forecast_arima(series: pd.Series, periods: int = 12) -> pd.DataFrame:
        """
        MÓDULO 1: Previsão Automática (Auto-ARIMA) - VERSÃO EXECUTIVA
        
        Gera previsão com 3 cenários (Otimista/Base/Pessimista) com limites lógicos.
        Aplica mean-reversion e floor/ceiling para evitar valores absurdos.
        
        Args:
            series: Série temporal de valores (deve ter índice DatetimeIndex)
            periods: Número de períodos futuros para prever (default: 12 meses)
            
        Returns:
            pd.DataFrame: Colunas ['forecast', 'lower', 'upper'] com datas futuras como índice
        """
        try:
            from pmdarima import auto_arima
        except ImportError:
            return pd.DataFrame({'error': ['pmdarima not installed']})
        
        clean_series = series.dropna()
        
        if len(clean_series) < 24:
            return pd.DataFrame({'error': ['Insufficient data (< 24 observations)']})
        
        try:
            # Calcular estatísticas para mean-reversion e limites
            historical_mean = clean_series.mean()
            historical_std = clean_series.std()
            
            # Limites lógicos baseados na série (para inflação: 0% a 15%)
            # Se a série histórica tem média de ~0.5% mensal, assume-se indicador de taxa
            if abs(historical_mean) < 2:  # Provavelmente variação mensal (%)
                FLOOR = -1.0  # Mínimo -1% mensal (deflação leve)
                CEILING = 3.0  # Máximo 3% mensal (hiperinflação)
            else:  # Provavelmente índice ou valor absoluto
                FLOOR = historical_mean - 3 * historical_std
                CEILING = historical_mean + 3 * historical_std
            
            # Auto-ARIMA com sazonalidade mensal (m=12) e diferenciação forçada
            model = auto_arima(
                clean_series,
                seasonal=True,
                m=12,
                d=None,  # Auto-detect differencing
                D=None,  # Auto-detect seasonal differencing
                suppress_warnings=True,
                error_action='ignore',
                stepwise=True,
                trace=False,
                max_p=3,
                max_q=3,
                max_P=2,
                max_Q=2
            )
            
            # Gerar previsão com intervalos de confiança (95%)
            forecast, conf_int = model.predict(
                n_periods=periods, 
                return_conf_int=True, 
                alpha=0.05
            )
            
            # APLICAR FLOOR/CEILING (Mean Reversion Constraint)
            forecast = np.clip(forecast, FLOOR, CEILING)
            conf_int[:, 0] = np.clip(conf_int[:, 0], FLOOR, CEILING)  # Lower
            conf_int[:, 1] = np.clip(conf_int[:, 1], FLOOR, CEILING)  # Upper
            
            # Se o intervalo ficou muito largo, aplicar mean-reversion
            interval_width = conf_int[:, 1] - conf_int[:, 0]
            max_reasonable_width = 2 * historical_std
            
            for i in range(len(forecast)):
                if interval_width[i] > max_reasonable_width:
                    # Reduz intervalo mantendo proporção
                    shrink_factor = max_reasonable_width / interval_width[i]
                    midpoint = forecast[i]
                    half_width = (conf_int[i, 1] - conf_int[i, 0]) / 2 * shrink_factor
                    conf_int[i, 0] = midpoint - half_width
                    conf_int[i, 1] = midpoint + half_width
            
            # Criar índice de datas futuras
            last_date = clean_series.index[-1]
            future_dates = pd.date_range(
                start=last_date + pd.DateOffset(months=1),
                periods=periods,
                freq='MS'
            )
            
            # Montar DataFrame com valores arredondados (2 casas)
            result_df = pd.DataFrame({
                'forecast': np.round(forecast, 2),
                'lower': np.round(conf_int[:, 0], 2),
                'upper': np.round(conf_int[:, 1], 2)
            }, index=future_dates)
            
            return result_df
            
        except Exception as e:
            return pd.DataFrame({'error': [str(e)]})


    @staticmethod
    def extract_dynamic_factor(df_indicators: pd.DataFrame, k_factors: int = 1) -> pd.DataFrame:
        """
        MÓDULO 2: Fator Dinâmico (DFM - Nowcasting)
        
        Extrai um fator latente comum de múltiplas séries.
        Ideal para criar "Índice de Atividade Gravity" em tempo real.
        O Filtro de Kalman lida bem com missing values.
        
        Args:
            df_indicators: DataFrame com múltiplas séries temporais (colunas)
            k_factors: Número de fatores a extrair (default: 1)
            
        Returns:
            pd.DataFrame: Coluna 'factor' com o fator dinâmico extraído
        """
        from statsmodels.tsa.statespace.dynamic_factor import DynamicFactor
        
        # Validação
        if df_indicators.empty:
            return pd.DataFrame({'error': ['Empty DataFrame provided']})
        
        if len(df_indicators) < 50:
            return pd.DataFrame({'error': ['Insufficient data (< 50 observations)']})
        
        try:
            # Preparar dados - normalizar para evitar problemas de escala
            scaler = StandardScaler()
            df_scaled = pd.DataFrame(
                scaler.fit_transform(df_indicators.dropna()),
                index=df_indicators.dropna().index,
                columns=df_indicators.columns
            )
            
            # DFM com 1 fator e ordem autoregressiva 2
            model = DynamicFactor(
                df_scaled,
                k_factors=k_factors,
                factor_order=2
            )
            
            # Fit
            result = model.fit(disp=False, maxiter=500)
            
            # Extrair fator filtrado (Kalman)
            factors = result.factors.filtered
            
            # Se houver mais de 1 fator, retornar o primeiro
            if factors.ndim > 1:
                factor_values = factors[:, 0]
            else:
                factor_values = factors
            
            return pd.DataFrame({
                'factor': factor_values
            }, index=df_scaled.index)
            
        except Exception as e:
            return pd.DataFrame({'error': [str(e)]})

    @staticmethod
    def run_backtest(
        series: pd.Series, 
        model_type: str = 'arima', 
        test_size: int = 12
    ) -> dict:
        """
        MÓDULO 3: A Máquina do Tempo (Backtesting)
        
        Walk-Forward Validation: "O que o modelo teria previsto 1 ano atrás?"
        
        Lógica:
        1. Divide série em Treino (início até T-test_size) e Teste (últimos test_size meses)
        2. Treina modelo apenas com dados de Treino
        3. Projeta test_size meses à frente
        4. Compara projeção com dados reais (Teste)
        5. Calcula RMSE e MAPE
        
        Args:
            series: Série temporal completa
            model_type: Tipo de modelo ('arima')
            test_size: Tamanho do conjunto de teste (default: 12 meses)
            
        Returns:
            dict: {
                'actual': lista de valores reais,
                'predicted': lista de valores previstos,
                'rmse': Erro Quadrático Médio,
                'mape': Erro Percentual Médio Absoluto,
                'accuracy': Precisão percentual (100 - MAPE),
                'dates': datas do período de teste
            }
        """
        clean_series = series.dropna()
        
        if len(clean_series) < test_size + 24:
            return {
                'error': f'Insufficient data. Need at least {test_size + 24} observations, got {len(clean_series)}'
            }
        
        # Split: Treino | Teste
        train = clean_series[:-test_size]
        test = clean_series[-test_size:]
        
        try:
            if model_type == 'arima':
                from pmdarima import auto_arima
                
                # Treinar apenas com dados históricos
                model = auto_arima(
                    train,
                    seasonal=True,
                    m=12,
                    suppress_warnings=True,
                    error_action='ignore',
                    stepwise=True
                )
                
                # Prever período de teste
                predicted = model.predict(n_periods=test_size)
                
            else:
                return {'error': f'Model type "{model_type}" not supported'}
            
            # Calcular métricas
            actual = test.values
            pred = np.array(predicted)
            
            # RMSE (Root Mean Square Error)
            rmse = np.sqrt(np.mean((actual - pred) ** 2))
            
            # MAPE (Mean Absolute Percentage Error)
            # Evita divisão por zero
            non_zero_mask = actual != 0
            if non_zero_mask.sum() > 0:
                mape = np.mean(np.abs((actual[non_zero_mask] - pred[non_zero_mask]) / actual[non_zero_mask])) * 100
            else:
                mape = np.nan
            
            # Accuracy (simplificado como 100 - MAPE, limitado a 0-100)
            accuracy = max(0, min(100, 100 - mape)) if not np.isnan(mape) else None
            
            return {
                'actual': actual.tolist(),
                'predicted': pred.tolist(),
                'rmse': float(rmse),
                'mape': float(mape) if not np.isnan(mape) else None,
                'accuracy': float(accuracy) if accuracy else None,
                'dates': [d.strftime('%Y-%m-%d') for d in test.index]
            }
            
        except Exception as e:
            return {'error': str(e)}

    @staticmethod
    def apply_stress_scenario(
        forecast_df: pd.DataFrame,
        shock_factor: float,
        shock_type: str = 'multiplicative',
        scenario_name: str = 'stress'
    ) -> pd.DataFrame:
        """
        MÓDULO 4: Injeção de Cenários (Qualitativo)
        
        Permite "torcer" a previsão estatística com choques definidos pelo usuário.
        
        Exemplos:
        - shock_factor=1.10, shock_type='multiplicative' -> Choque de +10%
        - shock_factor=0.5, shock_type='additive' -> Soma 0.5 pontos
        
        Args:
            forecast_df: DataFrame com colunas ['forecast', 'lower', 'upper']
            shock_factor: Fator de choque a aplicar
            shock_type: 'multiplicative' ou 'additive'
            scenario_name: Nome do cenário (ex: 'otimista', 'pessimista')
            
        Returns:
            pd.DataFrame: Forecast ajustado com nova coluna para cenário
        """
        if 'error' in forecast_df.columns:
            return forecast_df
        
        result_df = forecast_df.copy()
        
        if shock_type == 'multiplicative':
            # Multiplicar valores pelo fator
            result_df[f'forecast_{scenario_name}'] = result_df['forecast'] * shock_factor
            result_df[f'lower_{scenario_name}'] = result_df['lower'] * shock_factor
            result_df[f'upper_{scenario_name}'] = result_df['upper'] * shock_factor
            
        elif shock_type == 'additive':
            # Somar o fator aos valores
            result_df[f'forecast_{scenario_name}'] = result_df['forecast'] + shock_factor
            result_df[f'lower_{scenario_name}'] = result_df['lower'] + shock_factor
            result_df[f'upper_{scenario_name}'] = result_df['upper'] + shock_factor
            
        else:
            result_df['error'] = f'Unknown shock_type: {shock_type}'
        
        return result_df

    @staticmethod
    def calculate_cumulative_impact(
        base_forecast: pd.Series,
        stressed_forecast: pd.Series,
        start_value: float = 100.0
    ) -> pd.DataFrame:
        """
        MÓDULO 5: Transformação de Acumulação (UX de Cenários)
        
        Transforma variações mensais % em impacto acumulado para visualização
        do efeito "Boca de Jacaré" - como pequenos choques mensais
        se ampliam exponencialmente ao longo do tempo.
        
        Fórmula: Acumulado_t = Acumulado_{t-1} * (1 + variação_t/100)
        
        Args:
            base_forecast: Série de variações mensais % do cenário base
            stressed_forecast: Série de variações mensais % do cenário estressado
            start_value: Valor inicial para acumulação (default 100 = base index)
            
        Returns:
            pd.DataFrame: Colunas ['cumulative_base', 'cumulative_stressed', 'spread']
        """
        try:
            # Transformar variações em fatores (1 + i/100)
            base_factors = 1 + (base_forecast / 100)
            stressed_factors = 1 + (stressed_forecast / 100)
            
            # Calcular acumulado via produto cumulativo
            cumulative_base = (base_factors.cumprod() - 1) * 100
            cumulative_stressed = (stressed_factors.cumprod() - 1) * 100
            
            # Calcular spread (diferença em pontos percentuais)
            spread = cumulative_stressed - cumulative_base
            
            result = pd.DataFrame({
                'cumulative_base': cumulative_base,
                'cumulative_stressed': cumulative_stressed,
                'spread_pp': spread
            }, index=base_forecast.index)
            
            return result
            
        except Exception as e:
            return pd.DataFrame({'error': [str(e)]})


# ==============================================================================
# 4. WRAPPER FUNCTIONS (Service Compatibility Layer)
# ==============================================================================
# Funções de nível de módulo que mapeiam para métodos das classes acima.
# Usadas pelo service.py que espera funções como rodar_hp_filter(), rodar_granger(), etc.

def rodar_hp_filter(series: pd.Series, lamb: float = 14400) -> dict:
    """
    Wrapper para EconometricModels.calculate_output_gap() - Filtro HP.
    
    Returns:
        dict: { 'cycle': list, 'trend': list, 'dates': list }
    """
    result = EconometricModels.calculate_output_gap(series, lamb)
    
    if 'cycle' not in result or result['cycle'].empty:
        return {'error': 'Unable to calculate HP Filter - insufficient data'}
    
    return {
        'cycle': result['cycle'].tolist(),
        'trend': result['trend'].tolist(),
        'dates': [d.strftime('%Y-%m-%d') for d in result['cycle'].index]
    }


def rodar_granger(target: pd.Series, predictor: pd.Series, max_lag: int = 6) -> dict:
    """
    Wrapper para EconometricModels.detect_lead_lag() - Causalidade Granger.
    
    Returns:
        dict: { 'is_causal': bool, 'best_lag': int, 'p_value': float }
    """
    return EconometricModels.detect_lead_lag(target, predictor, max_lag)


def rodar_var_irf(df: pd.DataFrame, shock_idx: int, response_idx: int, periods: int = 24) -> dict:
    """
    Wrapper para EconometricModels.simulate_shock() - VAR Impulse Response.
    
    Args:
        df: DataFrame com múltiplas séries (colunas)
        shock_idx: Índice da coluna de choque
        response_idx: Índice da coluna de resposta
        periods: Horizonte de simulação
        
    Returns:
        dict: { 'response': list, 'lag_order': int, 'periods': int }
    """
    if df.empty or df.shape[1] < 2:
        return {'error': 'DataFrame must have at least 2 columns'}
    
    shock_col = df.columns[shock_idx]
    response_col = df.columns[response_idx]
    
    return EconometricModels.simulate_shock(df, shock_col, response_col, periods)


def rodar_garch(series: pd.Series) -> dict:
    """
    Wrapper para EconometricModels.measure_volatility_regime() - GARCH.
    
    Returns:
        dict: { 'volatility': list, 'dates': list }
    """
    # Transforma série em retornos se ainda não for
    if series.mean() > 1:  # Heurística: se média > 1, provavelmente não é retorno
        series = series.pct_change().dropna() * 100
    
    vol = EconometricModels.measure_volatility_regime(series)
    
    if vol.empty:
        return {'error': 'GARCH failed to converge'}
    
    return {
        'volatility': vol.tolist(),
        'dates': [d.strftime('%Y-%m-%d') for d in vol.index]
    }


def rodar_pca(df: pd.DataFrame) -> dict:
    """
    Wrapper para EconometricModels.generate_proprietary_index() - PCA.
    
    Returns:
        dict: { 'index': list, 'dates': list }
    """
    pca_index = EconometricModels.generate_proprietary_index(df)
    
    if pca_index.empty:
        return {'error': 'PCA failed - insufficient data'}
    
    return {
        'index': pca_index.tolist(),
        'dates': [d.strftime('%Y-%m-%d') for d in pca_index.index]
    }


def rodar_arima_forecast(series: pd.Series, periods: int = 12) -> dict:
    """
    Wrapper para ForecastingModels.generate_forecast_arima() - Previsão ARIMA.
    
    Returns:
        dict: { 'forecast': list, 'lower': list, 'upper': list, 'dates': list }
    """
    result_df = ForecastingModels.generate_forecast_arima(series, periods)
    
    if 'error' in result_df.columns:
        return {'error': result_df['error'].iloc[0]}
    
    return {
        'forecast': result_df['forecast'].tolist(),
        'lower': result_df['lower'].tolist(),
        'upper': result_df['upper'].tolist(),
        'dates': [d.strftime('%Y-%m-%d') for d in result_df.index]
    }


def rodar_backtest(series: pd.Series, model_type: str = 'arima', test_size: int = 12) -> dict:
    """
    Wrapper para ForecastingModels.run_backtest() - Validação Walk-Forward.
    
    Returns:
        dict: { 'actual': list, 'predicted': list, 'rmse': float, 'mape': float, 'accuracy': float }
    """
    return ForecastingModels.run_backtest(series, model_type, test_size)


def rodar_scenario(series: pd.Series, periods: int, shock_factor: float,
                   shock_type: str, scenario_name: str, cumulative_mode: bool) -> dict:
    """
    Wrapper para ForecastingModels - Análise de Cenário.
    
    Returns:
        dict com forecast base e cenário estressado
    """
    # Primeiro gera forecast base
    base_forecast = ForecastingModels.generate_forecast_arima(series, periods)
    
    if 'error' in base_forecast.columns:
        return {'error': base_forecast['error'].iloc[0]}
    
    # Aplica cenário estressado
    result = ForecastingModels.apply_stress_scenario(
        base_forecast,
        shock_factor,
        shock_type,
        scenario_name
    )
    
    # Converter para dict
    output = {
        'forecast': result['forecast'].tolist(),
        'lower': result['lower'].tolist(),
        'upper': result['upper'].tolist(),
        f'forecast_{scenario_name}': result[f'forecast_{scenario_name}'].tolist(),
        'dates': [d.strftime('%Y-%m-%d') for d in result.index]
    }
    
    if cumulative_mode:
        cumulative = ForecastingModels.calculate_cumulative_impact(
            result['forecast'],
            result[f'forecast_{scenario_name}']
        )
        if 'error' not in cumulative.columns:
            output['cumulative_base'] = cumulative['cumulative_base'].tolist()
            output['cumulative_stressed'] = cumulative['cumulative_stressed'].tolist()
            output['spread_pp'] = cumulative['spread_pp'].tolist()
    
    return output
