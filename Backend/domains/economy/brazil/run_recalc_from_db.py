"""
================================================================================
RUN_RECALC_FROM_DB.PY - RECALCULA MÉTRICAS USANDO CONTRATO MATEMÁTICO
================================================================================

Uso: py -3.12 run_recalc_from_db.py

Este script:
1. Lê os dados brutos (value) já existentes no Supabase
2. Usa contrato_matematico.calcular_metricas_contrato para calcular corretamente
3. Atualiza o banco com os novos cálculos (MoM, YoY, Acum.12M)
"""

import os
import sys
from datetime import datetime

import psycopg2
import pandas as pd
import numpy as np
from dotenv import load_dotenv

# Carrega ambiente
load_dotenv()

# Importa a função do contrato matemático
from contrato_matematico import calcular_metricas_contrato, validar_grupo_indicador

# ==============================================================================
# SÉRIES ALVO (ESPECIFICADAS PELO USUÁRIO)
# ==============================================================================

ALL_CODES = [
    # IPCA Components (Grupo B - Taxas)
    1635, 1637, 1640, 1642, 1643, 1636, 1641, 1639, 1638,
    16122, 11427, 27839, 4466, 28750,
    
    # Fiscal/BOP (Grupo A - Fluxos ou Grupo C - Estoques)
    4144, 5793, 13762, 4513, 22886, 22887, 22885, 23080, 
    22865, 22800, 22838, 22701, 23079, 24379,
    
    # BOP Saldo (Grupo A - Fluxos)
    22707, 22719, 22863,
    
    # Exports/Imports (Grupo A - Fluxos)
    22708, 22720, 22709, 22721,
    
    # Reservas (Grupo C - Estoques)
    3546
]


def run_recalc():
    """Executa recálculo usando o contrato matemático."""
    print("=" * 60)
    print("[INFO] INICIANDO RECÁLCULO COM CONTRATO MATEMÁTICO")
    print("=" * 60)
    
    conn = None
    try:
        conn = psycopg2.connect(os.getenv("SUPABASE_DB_URL"))
        cur = conn.cursor()
        
        print(f"[INFO] Total: {len(ALL_CODES)} séries para processar\n")
        
        success_count = 0
        error_count = 0
        
        for i, codigo in enumerate(ALL_CODES):
            grupo = validar_grupo_indicador(codigo)
            print(f"[{i+1}/{len(ALL_CODES)}] Processando {codigo} (Grupo: {grupo.value})...")
            
            try:
                # Lê dados existentes do banco
                cur.execute("""
                    SELECT date, value FROM economic_data 
                    WHERE series_code = %s 
                    ORDER BY date ASC
                """, (codigo,))
                rows = cur.fetchall()
                
                if not rows:
                    print(f"   [WARN] Sem dados no banco.")
                    error_count += 1
                    continue
                
                df = pd.DataFrame(rows, columns=['date', 'value'])
                df['value'] = pd.to_numeric(df['value'], errors='coerce')
                
                # Usa o CONTRATO MATEMÁTICO para calcular as métricas corretamente
                df_calc = calcular_metricas_contrato(df, codigo)
                
                # Limpeza
                df_calc = df_calc.replace([np.inf, -np.inf], np.nan)
                
                # Update no banco (apenas os campos calculados)
                update_count = 0
                for _, row in df_calc.iterrows():
                    mom = None if pd.isna(row.get('mom')) else float(row['mom'])
                    yoy = None if pd.isna(row.get('yoy')) else float(row['yoy'])
                    acum = None if pd.isna(row.get('acum_12m')) else float(row['acum_12m'])
                    
                    cur.execute("""
                        UPDATE economic_data 
                        SET mom = %s, yoy = %s, acum_12m = %s
                        WHERE series_code = %s AND date = %s
                    """, (mom, yoy, acum, codigo, row['date']))
                    update_count += 1
                
                conn.commit()
                success_count += 1
                print(f"   [OK] {update_count} registros atualizados.")
                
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
    run_recalc()
