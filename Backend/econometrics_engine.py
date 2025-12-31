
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

