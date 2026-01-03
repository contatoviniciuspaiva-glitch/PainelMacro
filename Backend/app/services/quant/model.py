import pandas as pd
import numpy as np
import warnings

# Suppress harmless warnings for cleaner logs
warnings.filterwarnings("ignore")

class ForecastingService:
    """
    Service Layer for Quantitative Forecasting (Auto-ARIMA, Backtesting).
    Ported from legacy econometrics_engine.py.
    """
    
    @staticmethod
    def run_backtest(
        series: pd.Series, 
        model_type: str = 'arima', 
        test_size: int = 12
    ) -> dict:
        """
        Walk-Forward Validation logic.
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
                    stepwise=True,
                    trace=False
                )
                
                # Prever período de teste
                predicted = model.predict(n_periods=test_size)
                
            else:
                return {'error': f'Model type "{model_type}" not supported'}
            
            # Calcular métricas
            actual = test.values
            pred = np.array(predicted)
            
            # RMSE
            rmse = np.sqrt(np.mean((actual - pred) ** 2))
            
            # MAPE
            non_zero_mask = actual != 0
            if non_zero_mask.sum() > 0:
                mape = np.mean(np.abs((actual[non_zero_mask] - pred[non_zero_mask]) / actual[non_zero_mask])) * 100
            else:
                mape = np.nan
            
            # Accuracy
            accuracy = max(0, min(100, 100 - mape)) if not np.isnan(mape) else None
            
            return {
                'actual': actual.tolist(),
                'predicted': pred.tolist(),
                'rmse': float(rmse),
                'mape': float(mape) if not np.isnan(mape) else None,
                'accuracy': float(accuracy) if accuracy else None,
                'dates': [d.strftime('%Y-%m-%d') for d in test.index]
            }
            
        except ImportError:
             return {'error': 'pmdarima not installed'}
        except Exception as e:
            return {'error': str(e)}

    @staticmethod
    def generate_forecast(series: pd.Series, periods: int = 12) -> pd.DataFrame:
        """
        Generates ARIMA forecast with confidence intervals and logical bounds.
        """
        try:
            from pmdarima import auto_arima
        except ImportError:
            return pd.DataFrame({'error': ['pmdarima not installed']})
        
        clean_series = series.dropna()
        
        if len(clean_series) < 24:
            return pd.DataFrame({'error': ['Insufficient data (< 24 observations)']})
        
        try:
            # Mean Reversion Logic
            historical_mean = clean_series.mean()
            historical_std = clean_series.std()
            
            if abs(historical_mean) < 2:  
                FLOOR, CEILING = -1.0, 3.0
            else:
                FLOOR = historical_mean - 3 * historical_std
                CEILING = historical_mean + 3 * historical_std
            
            model = auto_arima(
                clean_series,
                seasonal=True,
                m=12,
                suppress_warnings=True,
                error_action='ignore',
                stepwise=True
            )
            
            forecast, conf_int = model.predict(
                n_periods=periods, 
                return_conf_int=True, 
                alpha=0.05
            )
            
            # Apply Constraints
            forecast = np.clip(forecast, FLOOR, CEILING)
            conf_int[:, 0] = np.clip(conf_int[:, 0], FLOOR, CEILING)
            conf_int[:, 1] = np.clip(conf_int[:, 1], FLOOR, CEILING)
            
            # Create Future Index
            last_date = clean_series.index[-1]
            future_dates = pd.date_range(
                start=last_date + pd.DateOffset(months=1),
                periods=periods,
                freq='MS'
            )
            
            return pd.DataFrame({
                'forecast': np.round(forecast, 2),
                'lower': np.round(conf_int[:, 0], 2),
                'upper': np.round(conf_int[:, 1], 2)
            }, index=future_dates)
            
        except Exception as e:
            return pd.DataFrame({'error': [str(e)]})
