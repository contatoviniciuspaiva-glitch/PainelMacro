"""
DataSanitizer - Protocolo de Saneamento de Dados (Data Refinery)
=================================================================
Modulo que intercepta TODOS os dados brutos do BCB/IBGE antes de irem 
para os modelos econometricos. Implementa as 4 Regras de Ouro:

1. REGRA DA INFLACAO - Deflacionamento automatico via IPCA/IGP-M
2. REGRA DO CALENDARIO - Ajuste sazonal via STL decomposition
3. REGRA DA ESTACIONARIEDADE - Teste ADF + transformacao log-diff
4. REGRA DO COVID - Tratamento de outliers (>3.5)

Fluxo: Raw Data  Deflacionar  Dessazonalizar  Estacionarizar  Clean Data
"""

import pandas as pd
import numpy as np
from typing import Optional, Tuple, Dict, Any
from statsmodels.tsa.stattools import adfuller
from statsmodels.tsa.seasonal import STL
import warnings

warnings.filterwarnings('ignore')


class DataSanitizer:
    """
    Refinaria de Dados para series economicas.
    Garbage In, Garbage Out  Quality In, Quality Out
    """
    
    # Codigos de referencia para deflacionamento
    IPCA_CODE = 433      # IPCA - Variacao mensal
    IGPM_CODE = 189      # IGP-M - Variacao mensal
    
    # Unidades que requerem deflacionamento
    MONETARY_UNITS = ['R$', 'BRL', 'USD', 'US$', 'Milhoes', 'Bilhoes', 'R$ milhoes', 'R$ bilhoes']
    
    # Series de fluxo que requerem ajuste sazonal
    SEASONAL_SERIES_PATTERNS = [
        'varejo', 'industria', 'servico', 'caged', 'emprego',
        'vendas', 'producao', 'consumo', 'exporta', 'importa'
    ]
    
    # Periodo COVID para tratamento especial
    COVID_START = '2020-03-01'
    COVID_END = '2020-06-30'
    
    def __init__(self, ipca_series: Optional[pd.Series] = None):
        """
        Inicializa o sanitizer com a serie do IPCA para deflacionamento.
        
        Args:
            ipca_series: Serie do IPCA (codigo 433) ja carregada
        """
        self.ipca_series = ipca_series
        self._ipca_index = None
        
        if ipca_series is not None:
            self._build_price_index()
    
    def _build_price_index(self):
        """Constroi indice de precos acumulado a partir do IPCA mensal."""
        if self.ipca_series is None or self.ipca_series.empty:
            return
        
        # IPCA vem em % (ex: 0.5 = 0.5%), converter para fator
        factors = 1 + (self.ipca_series / 100)
        
        # Calcular indice acumulado (base = 100 no primeiro mes)
        self._ipca_index = factors.cumprod() * 100
        
        # Normalizar para o ultimo mes (valores presentes)
        self._ipca_index = self._ipca_index / self._ipca_index.iloc[-1] * 100
    
    def set_ipca_series(self, ipca_series: pd.Series):
        """Define a serie do IPCA e reconstroi o indice."""
        self.ipca_series = ipca_series
        self._build_price_index()
    
    # =========================================================================
    # REGRA 1: DEFLACIONAMENTO AUTOMATICO
    # =========================================================================
    
    def deflate(
        self, 
        series: pd.Series, 
        unit: Optional[str] = None,
        force: bool = False
    ) -> pd.Series:
        """
        Regra 1: Deflaciona series monetarias usando IPCA.
        
        Detecta automaticamente se a unidade e monetaria e aplica deflacao
        para trazer valores para "precos constantes" (poder de compra atual).
        
        Args:
            series: Serie original em valores nominais
            unit: Unidade da serie (ex: 'R$', 'Milhoes')
            force: Se True, forca deflacao mesmo sem detectar unidade monetaria
            
        Returns:
            pd.Series: Serie deflacionada (valores reais)
        """
        if self._ipca_index is None:
            # Sem indice de precos, retorna original
            return series
        
        # Detectar se precisa deflacionar
        needs_deflation = force
        if unit and not needs_deflation:
            needs_deflation = any(m.lower() in unit.lower() for m in self.MONETARY_UNITS)
        
        if not needs_deflation:
            return series
        
        # Alinhar indices temporais
        aligned_index = self._ipca_index.reindex(series.index, method='ffill')
        
        # Deflacionar: valor_real = valor_nominal * (indice_base / indice_periodo)
        # Como normalizamos para 100 no ultimo periodo, dividimos diretamente
        deflated = series * (100 / aligned_index)
        
        return deflated
    
    # =========================================================================
    # REGRA 2: AJUSTE SAZONAL (STL DECOMPOSITION)
    # =========================================================================
    
    def remove_seasonality(
        self, 
        series: pd.Series,
        series_name: Optional[str] = None,
        force: bool = False,
        period: int = 12
    ) -> pd.Series:
        """
        Regra 2: Remove sazonalidade usando decomposicao STL.
        
        Detecta automaticamente series de fluxo (varejo, industria) e extrai
        apenas componente Trend + Cycle, removendo os "dentes" de Natal/Carnaval.
        
        Args:
            series: Serie original com sazonalidade
            series_name: Nome para deteccao automatica
            force: Se True, forca dessazonalizacao
            period: Periodo sazonal (12 para mensal)
            
        Returns:
            pd.Series: Serie dessazonalizada (trend + cycle)
        """
        if len(series) < period * 2:
            # Serie muito curta para STL
            return series
        
        # Detectar se precisa dessazonalizar
        needs_adjustment = force
        if series_name and not needs_adjustment:
            name_lower = series_name.lower()
            needs_adjustment = any(p in name_lower for p in self.SEASONAL_SERIES_PATTERNS)
        
        if not needs_adjustment:
            return series
        
        try:
            # Remover NaN para STL
            clean_series = series.dropna()
            
            if len(clean_series) < period * 2:
                return series
            
            # Aplicar STL (Seasonal-Trend decomposition using LOESS)
            stl = STL(clean_series, period=period, robust=True)
            result = stl.fit()
            
            # Retornar trend + resid (sem sazonalidade)
            deseasoned = result.trend + result.resid
            
            # Reindexar para o indice original
            return deseasoned.reindex(series.index)
            
        except Exception as e:
            # Em caso de erro, retorna original
            print(f" STL failed: {e}")
            return series
    
    # =========================================================================
    # REGRA 3: ESTACIONARIEDADE (ADF TEST + LOG-DIFF)
    # =========================================================================
    
    def make_stationary(
        self, 
        series: pd.Series,
        significance: float = 0.05,
        max_diff: int = 2
    ) -> Tuple[pd.Series, Dict[str, Any]]:
        """
        Regra 3: Torna serie estacionaria para modelos VAR/Granger.
        
        Testa estacionariedade com ADF e aplica log-diff se necessario.
        Transforma "Nivel de Preco" em "Taxa de Crescimento".
        
        Args:
            series: Serie original (possivelmente nao-estacionaria)
            significance: Nivel de significancia para ADF (default 5%)
            max_diff: Maximo de diferenciacoes a aplicar
            
        Returns:
            Tuple[pd.Series, Dict]: (serie_estacionaria, metadata)
        """
        metadata = {
            'original_stationary': False,
            'transformations': [],
            'adf_pvalue': None,
            'diff_order': 0
        }
        
        # Remover NaN
        clean = series.dropna()
        
        if len(clean) < 20:
            metadata['error'] = 'Series too short for ADF test'
            return series, metadata
        
        # Teste ADF inicial
        try:
            adf_result = adfuller(clean, autolag='AIC')
            metadata['adf_pvalue'] = adf_result[1]
            
            if adf_result[1] <= significance:
                metadata['original_stationary'] = True
                return series, metadata
        except Exception as e:
            metadata['error'] = str(e)
            return series, metadata
        
        # Serie nao estacionaria - aplicar transformacoes
        transformed = clean.copy()
        
        # Passo 1: Log (se todos positivos)
        if (transformed > 0).all():
            transformed = np.log(transformed)
            metadata['transformations'].append('log')
        
        # Passo 2: Diferenciacao
        for d in range(1, max_diff + 1):
            transformed = transformed.diff().dropna()
            metadata['diff_order'] = d
            metadata['transformations'].append(f'diff({d})')
            
            # Testar novamente
            try:
                adf_result = adfuller(transformed, autolag='AIC')
                metadata['adf_pvalue'] = adf_result[1]
                
                if adf_result[1] <= significance:
                    break
            except:
                pass
        
        return transformed, metadata
    
    # =========================================================================
    # REGRA 4: TRATAMENTO DE OUTLIERS (COVID)
    # =========================================================================
    
    def treat_outliers(
        self, 
        series: pd.Series,
        sigma_threshold: float = 3.5,
        covid_treatment: str = 'interpolate'
    ) -> pd.Series:
        """
        Regra 4: Trata outliers extremos (cisnes negros como COVID).
        
        Identifica desvios > 3.5 e suaviza via interpolacao ou dummy.
        Periodo COVID (Mar-Jun 2020) recebe tratamento especial.
        
        Args:
            series: Serie com possiveis outliers
            sigma_threshold: Limiar em desvios padrao (default 3.5)
            covid_treatment: 'interpolate', 'clip', ou 'keep'
            
        Returns:
            pd.Series: Serie com outliers tratados
        """
        if len(series) < 10:
            return series
        
        treated = series.copy()
        
        # Calcular estatisticas robustas (mediana e MAD)
        median = series.median()
        mad = (series - median).abs().median()
        
        # Converter MAD para estimativa de desvio padrao
        std_estimate = mad * 1.4826
        
        if std_estimate == 0:
            return series
        
        # Identificar outliers
        z_scores = (series - median) / std_estimate
        outliers = z_scores.abs() > sigma_threshold
        
        # Tratamento especial para periodo COVID
        if covid_treatment != 'keep':
            try:
                covid_mask = (series.index >= self.COVID_START) & (series.index <= self.COVID_END)
                outliers = outliers | covid_mask
            except:
                pass
        
        # Aplicar tratamento
        if outliers.any():
            if covid_treatment == 'interpolate':
                treated[outliers] = np.nan
                treated = treated.interpolate(method='linear')
            elif covid_treatment == 'clip':
                upper = median + sigma_threshold * std_estimate
                lower = median - sigma_threshold * std_estimate
                treated = treated.clip(lower=lower, upper=upper)
        
        return treated
    
    # =========================================================================
    # PIPELINE COMPLETO
    # =========================================================================
    
    def sanitize(
        self, 
        series: pd.Series,
        unit: Optional[str] = None,
        series_name: Optional[str] = None,
        deflate: bool = True,
        deseasonalize: bool = True,
        stationarize: bool = False,
        treat_covid: bool = True
    ) -> Tuple[pd.Series, Dict[str, Any]]:
        """
        Pipeline completo de sanitizacao de dados.
        
        Raw Data  Deflacionar  Dessazonalizar  (Estacionarizar)  Tratar Outliers
        
        Args:
            series: Serie bruta do BCB/IBGE
            unit: Unidade da serie
            series_name: Nome para deteccao automatica
            deflate: Aplicar deflacao IPCA
            deseasonalize: Remover sazonalidade
            stationarize: Tornar estacionaria (para VAR/Granger)
            treat_covid: Tratar outliers COVID
            
        Returns:
            Tuple[pd.Series, Dict]: (serie_limpa, metadata_transformacoes)
        """
        metadata = {
            'deflated': False,
            'deseasoned': False,
            'stationarized': False,
            'covid_treated': False,
            'original_length': len(series),
            'final_length': 0
        }
        
        result = series.copy()
        
        # Regra 1: Deflacao
        if deflate:
            result = self.deflate(result, unit=unit)
            if not result.equals(series):
                metadata['deflated'] = True
        
        # Regra 2: Dessazonalizacao
        if deseasonalize:
            deseasoned = self.remove_seasonality(result, series_name=series_name)
            if not deseasoned.equals(result):
                result = deseasoned
                metadata['deseasoned'] = True
        
        # Regra 4: Outliers (antes de estacionarizar)
        if treat_covid:
            treated = self.treat_outliers(result)
            if not treated.equals(result):
                result = treated
                metadata['covid_treated'] = True
        
        # Regra 3: Estacionariedade (opcional, para modelos especificos)
        if stationarize:
            result, stat_meta = self.make_stationary(result)
            metadata['stationarized'] = True
            metadata['stationarity_details'] = stat_meta
        
        metadata['final_length'] = len(result.dropna())
        
        return result, metadata


# =============================================================================
# FUNCOES UTILITARIAS
# =============================================================================

def create_sanitizer_with_ipca(get_series_func) -> DataSanitizer:
    """
    Factory para criar DataSanitizer ja inicializado com IPCA.
    
    Args:
        get_series_func: Funcao que retorna pd.Series dado um codigo
        
    Returns:
        DataSanitizer: Instancia pronta para uso
    """
    try:
        ipca = get_series_func(DataSanitizer.IPCA_CODE)
        return DataSanitizer(ipca_series=ipca)
    except:
        return DataSanitizer()


def get_transformation_summary(metadata: Dict[str, Any]) -> str:
    """
    Gera texto resumo das transformacoes aplicadas.
    
    Args:
        metadata: Dicionario retornado por sanitize()
        
    Returns:
        str: Resumo human-readable
    """
    parts = []
    
    if metadata.get('deflated'):
        parts.append("Deflacionado (IPCA)")
    if metadata.get('deseasoned'):
        parts.append("Dessazonalizado (STL)")
    if metadata.get('covid_treated'):
        parts.append("COVID tratado")
    if metadata.get('stationarized'):
        details = metadata.get('stationarity_details', {})
        transforms = details.get('transformations', [])
        if transforms:
            parts.append(f"Estacionarizado ({', '.join(transforms)})")
    
    if not parts:
        return "Dados originais (sem transformacao)"
    
    return "  ".join(parts)
