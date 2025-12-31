
import pandas as pd
import numpy as np
import warnings
from econometrics_engine import MacroSanitizer, EconometricModels

# Suppress warnings for cleaner output
warnings.filterwarnings("ignore")

def create_dummy_data():
    """Gera dados sintéticos para teste."""
    dates = pd.date_range(start='2010-01-01', periods=150, freq='MS')
    np.random.seed(42)
    
    # Série 1: Tendência + Sazonalidade + Ruído (ex: Varejo)
    trend = np.linspace(100, 200, 150)
    seasonal = 10 * np.sin(np.linspace(0, 20*np.pi, 150))
    noise = np.random.normal(0, 5, 150)
    series_activity = pd.Series(trend + seasonal + noise, index=dates, name='Activity')
    
    # Série 2: Processo AR(1) dependente da Série 1 com lag (ex: Desemprego)
    # Target Lagged = Predictor? Vamos fazer predictor causar target.
    # Predictor (X) causa Target (Y)
    pred_vals = np.random.normal(0, 1, 150).cumsum()
    predictor = pd.Series(pred_vals, index=dates, name='Predictor')
    
    # Target segue Predictor com lag de 3 meses
    target_vals = np.roll(pred_vals, 3) + np.random.normal(0, 0.5, 150)
    target = pd.Series(target_vals, index=dates, name='Target')
    
    # Série 3: Volatilidade (GARCH)
    # Retornos com clusters de volatilidade
    returns = np.random.normal(0, 1, 150)
    returns[50:80] *= 3 # Cluster de volatilidade
    vol_series = pd.Series(returns, index=dates, name='Returns')
    
    df_var = pd.DataFrame({
        'var1': predictor,
        'var2': target, # Correlacionado
        'var3': np.random.normal(0, 1, 150).cumsum() # Random walk
    }, index=dates)
    
    return series_activity, target, predictor, vol_series, df_var

def test_sanitizer(series):
    print("\n--- TEST: MacroSanitizer ---")
    
    # 1. Seasonality
    sa = MacroSanitizer.adjust_seasonality(series)
    print(f"✅ Adjust Seasonality: Original std={series.std():.2f}, SA std={sa.std():.2f}")
    
    # 2. Stationary
    stat = MacroSanitizer.make_stationary(series)
    print(f"✅ Make Stationary: Len={len(stat)}, FirstVal={stat.iloc[0]:.4f}")

def test_models(activity, target, predictor, vol_series, df_var):
    print("\n--- TEST: EconometricModels ---")
    
    # 1. HP Filter
    print("Testing HP Filter...")
    gap = EconometricModels.calculate_output_gap(activity)
    print(f"✅ Output Gap: Trend len={len(gap['trend'])}, Cycle mean={gap['cycle'].mean():.4f}")
    
    # 2. Granger
    print("Testing Granger Causality...")
    # Predictor causes Target (lag 3 created in dummy data)
    # We test make_stationary first
    t_diff = MacroSanitizer.make_stationary(target, 'diff')
    p_diff = MacroSanitizer.make_stationary(predictor, 'diff')
    granger = EconometricModels.detect_lead_lag(t_diff, p_diff, max_lag=6)
    print(f"✅ Granger Result: {granger}")
    
    # 3. VAR / IRF
    print("Testing VAR + IRF...")
    # Make stationary df
    df_stat = df_var.diff().dropna()
    irf = EconometricModels.simulate_shock(df_stat, 'var1', 'var2', periods=10)
    if 'error' in irf:
        print(f"❌ VAR Error: {irf['error']}")
    else:
        print(f"✅ VAR IRF: LagOrder={irf['lag_order']}, Response Points={len(irf['response'])}")
        
    # 4. GARCH
    print("Testing GARCH...")
    garch_vol = EconometricModels.measure_volatility_regime(vol_series)
    if not garch_vol.empty:
        print(f"✅ GARCH Volatility: Last Value={garch_vol.iloc[-1]:.4f}")
    else:
        print("❌ GARCH returned empty")
        
    # 5. PCA
    print("Testing PCA...")
    pca = EconometricModels.generate_proprietary_index(df_var)
    if not pca.empty:
        print(f"✅ PCA Index: Len={len(pca)}")
    else:
        print("❌ PCA returned empty")

def test_forecasting(activity):
    """Testes do Módulo de Previsão (Quant Lab)."""
    print("\n--- TEST: ForecastingModels ---")
    
    from econometrics_engine import ForecastingModels
    
    # 1. ARIMA Forecast
    print("Testing ARIMA Forecast...")
    forecast = ForecastingModels.generate_forecast_arima(activity, periods=6)
    if 'error' not in forecast.columns:
        print(f"✅ ARIMA Forecast: {len(forecast)} periods")
        print(f"   First forecast: {forecast['forecast'].iloc[0]:.2f}")
        print(f"   CI width (first): {forecast['upper'].iloc[0] - forecast['lower'].iloc[0]:.2f}")
    else:
        print(f"❌ ARIMA Error: {forecast['error'].iloc[0]}")
    
    # 2. Backtest
    print("Testing Backtest...")
    bt = ForecastingModels.run_backtest(activity, test_size=12)
    if 'error' not in bt:
        print(f"✅ Backtest RMSE={bt['rmse']:.2f}, MAPE={bt['mape']:.2f}%")
        print(f"   Accuracy: {bt['accuracy']:.1f}%")
    else:
        print(f"❌ Backtest Error: {bt['error']}")
    
    # 3. Scenario
    print("Testing Scenario Injection...")
    if 'error' not in forecast.columns:
        stressed = ForecastingModels.apply_stress_scenario(
            forecast, 
            shock_factor=1.10, 
            shock_type='multiplicative',
            scenario_name='pessimista'
        )
        if 'error' not in stressed.columns:
            base_val = stressed['forecast'].iloc[0]
            stress_val = stressed['forecast_pessimista'].iloc[0]
            print(f"✅ Scenario: Base={base_val:.2f}, Stressed={stress_val:.2f} (+10%)")
        else:
            print(f"❌ Scenario Error")
    else:
        print("⏭️ Skipping Scenario (no forecast available)")

if __name__ == "__main__":
    print("🚀 Starting Econometrics Engine Tests...")
    
    activity, target, predictor, vol_series, df_var = create_dummy_data()
    
    test_sanitizer(activity)
    test_models(activity, target, predictor, vol_series, df_var)
    test_forecasting(activity)
    
    print("\n🏁 Tests Completed.")
