"""
================================================================================
RUN_RECALC_TARGETED.PY - RECALCULA MÉTRICAS PARA SÉRIES ESPECÍFICAS
================================================================================

Uso: py -3.12 run_recalc_targeted.py

Este script processa APENAS as séries especificadas pelo usuário,
recalculando YoY, MoM, Acum.12M, 3M Ann., 6M Ann. conforme necessário.
"""

import os
import sys
from datetime import datetime, timedelta

import psycopg2
import pandas as pd
import numpy as np
from python_bcb import sgs
from dotenv import load_dotenv

# Adiciona o caminho do Backend ao sys.path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.dirname(__file__))))

# Carrega ambiente
load_dotenv()

# Importa a calculadora universal do ETL
from domains.economy.brazil.etl_master import calcular_metricas_corretas

# ==============================================================================
# SÉRIES ALVO (ESPECIFICADAS PELO USUÁRIO)
# ==============================================================================

SERIES_TARGETS = {
    # IPCA Components (YoY, Acum.12M, 3M Ann., 6M Ann.)
    "IPCA_COMPONENTS": {
        "codes": [1635, 1637, 1640, 1642, 1643, 1636, 1641, 1639, 1638],
        "format": "percent"
    },
    "IPCA_NUCLEOS": {
        "codes": [16122, 11427, 27839, 4466, 28750],
        "format": "percent"
    },
    
    # Fiscal/BOP (MoM, YoY)
    "FISCAL_BOP": {
        "codes": [4144, 5793, 13762, 4513, 22886, 22887, 22885, 23080, 
                  22865, 22800, 22838, 22701, 23079, 24379],
        "format": "number"
    },
    
    # BOP Saldo (MoM only)
    "BOP_SALDO": {
        "codes": [22707, 22719, 22863],
        "format": "number"
    },
    
    # Exports/Imports (MoM, YoY, Acum.12M)
    "EXPORTS_IMPORTS": {
        "codes": [22708, 22720, 22709, 22721],
        "format": "number"
    },
    
    # Reservas (YoY only)
    "RESERVAS": {
        "codes": [3546],
        "format": "number"
    }
}

def run_targeted_recalc():
    """Executa recálculo para todas as séries alvo."""
    print("=" * 60)
    print("[INFO] INICIANDO RECÁLCULO DIRECIONADO")
    print("=" * 60)
    
    conn = None
    try:
        conn = psycopg2.connect(os.getenv("SUPABASE_DB_URL"))
        cur = conn.cursor()
        
        # Flatten all codes
        all_codes = []
        code_format_map = {}
        for group_name, group_data in SERIES_TARGETS.items():
            for code in group_data["codes"]:
                all_codes.append(code)
                code_format_map[code] = group_data["format"]
        
        print(f"[INFO] Total: {len(all_codes)} séries para processar\n")
        
        data_longa = '1995-01-01'
        data_curta = (datetime.now() - timedelta(days=365*10)).strftime('%Y-%m-%d')
        
        success_count = 0
        error_count = 0
        
        for i, codigo in enumerate(all_codes):
            tipo = code_format_map[codigo]
            print(f"[{i+1}/{len(all_codes)}] Processando {codigo} (tipo={tipo})...")
            
            try:
                # Download do BCB/SGS
                try:
                    df = sgs.get([codigo], start=data_longa)
                except:
                    df = sgs.get([codigo], start=data_curta)
                
                if df is None or df.empty:
                    print(f"   [WARN] Sem dados do BCB.")
                    error_count += 1
                    continue
                
                # Prepara DataFrame
                df = df.reset_index()
                df.columns = ['date', 'value']
                
                # Calcula métricas
                df_calc = calcular_metricas_corretas(df, codigo, tipo)
                
                # Limpeza
                df_calc = df_calc.replace([np.inf, -np.inf], np.nan)
                df_calc = df_calc.where(pd.notnull(df_calc), None)
                
                # Insert/Update no banco
                cols_possiveis = ['mom', 'yoy', 'acum_12m', 'acum_3m', 'acum_6m', 
                                  'three_month_annualized', 'six_month_annualized', 'gap_hist']
                
                for _, dados in df_calc.iterrows():
                    vals = [dados['date'], codigo, dados['value']]
                    extras = [dados.get(c) for c in cols_possiveis]
                    
                    query = """
                        INSERT INTO economic_data 
                        (date, series_code, value, mom, yoy, acum_12m, acum_3m, acum_6m, 
                         three_month_annualized, six_month_annualized, gap_hist)
                        VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                        ON CONFLICT (series_code, date) DO UPDATE SET 
                        value=EXCLUDED.value, mom=EXCLUDED.mom, yoy=EXCLUDED.yoy, 
                        acum_12m=EXCLUDED.acum_12m, acum_3m=EXCLUDED.acum_3m, 
                        acum_6m=EXCLUDED.acum_6m, 
                        three_month_annualized=EXCLUDED.three_month_annualized,
                        six_month_annualized=EXCLUDED.six_month_annualized,
                        gap_hist=EXCLUDED.gap_hist;
                    """
                    cur.execute(query, vals + extras)
                
                conn.commit()
                success_count += 1
                print(f"   [OK] {len(df_calc)} registros atualizados.")
                
            except Exception as e:
                print(f"   [ERR] {e}")
                error_count += 1
                conn.rollback()
        
        print("\n" + "=" * 60)
        print(f"[CONCLUÍDO] Sucesso: {success_count}, Erros: {error_count}")
        print("=" * 60)
        
    except Exception as e:
        print(f"[FATAL] Erro de conexão: {e}")
    finally:
        if conn:
            conn.close()


if __name__ == "__main__":
    run_targeted_recalc()
