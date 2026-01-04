"""
==============================================================================
RUN_RECALC_USER_REQUEST.PY
==============================================================================

MODULE:
-------
Part of the SCRIPTS module.

SUMMARY:
--------
[Auto-Generated Summary]
This module handles logic related to run_recalc_user_request.

AUTHOR: PainelMacro Team
LAST UPDATE: 2026-01-04
==============================================================================
"""

import logging
import pandas as pd
import sys
import os
from pathlib import Path

# Adiciona diretório Backend ao path (dois níveis acima de scripts/run_recalc...)
# Script está em: .../Backend/scripts/run_recalc.py
# Backend está em: .../Backend
base_dir = Path(__file__).resolve().parent.parent
sys.path.append(str(base_dir))

from domains.economy.brazil.contrato_matematico import calcular_metricas_contrato
import psycopg2
from dotenv import load_dotenv


def get_db():
    conn = None
    url = None
    
    # Tenta localizar .env no diretório Backend
    env_path = base_dir / '.env'
    
    logging.info(f"Procurando .env em: {env_path}")
    
    # 1. Carrega via dotenv
    load_dotenv(env_path)
    url = os.getenv('DATABASE_URL')
    
    # 2. Se falhar, tenta ler manualmente
    if not url:
        logging.warning("⚠️ DATABASE_URL não encontrada via getenv. Tentando leitura direta.")
        try:
            if env_path.exists():
                content = env_path.read_text(encoding='utf-8')
                for line in content.splitlines():
                    if line.strip().startswith("DATABASE_URL="):
                        url = line.split("=", 1)[1].strip().strip('"').strip("'")
                        logging.info("✅ URL encontrada via leitura direta.")
                        break
            else:
                logging.error("❌ Arquivo .env NÃO encontrado.")
        except Exception as e:
            logging.error(f"Erro ao ler arquivo .env: {e}")
            
    if not url:
        logging.error("❌ FALHA CRÍTICA: Sem connection string.")
        return None
        
    try:
        # Tenta conectar
        conn = psycopg2.connect(url)
        return conn
    except Exception as e:
        logging.error(f"Erro ao conectar ao PostgreSQL: {e}")
        return None


def update_series_in_db(conn, series_code, df):
    if df is None or df.empty: return False
    try:
        # Garante que colunas existem
        required_cols = ['value', 'mom', 'yoy', 'acum_12m']
        for col in required_cols:
            if col not in df.columns: df[col] = None
        
        # Replace Nan com None
        df = df.where(pd.notnull(df), None)

        cur = conn.cursor()
        for _, row in df.iterrows():
            query = """
                UPDATE economic_data 
                SET value = %s, mom = %s, yoy = %s, acum_12m = %s
                WHERE series_code = %s AND date = %s
            """
            cur.execute(query, (
                row['value'], row['mom'], row['yoy'], row['acum_12m'],
                series_code, row['date']
            ))
        conn.commit()
        return True
    except Exception as e:
        logging.error(f"Erro no update DB: {e}")
        conn.rollback()
        return False


# Configuração de Logs
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

USER_REQUEST_CODES = [22719, 22701, 22851, 22863, 22720, 22721]

def run_specific_update():
    logger.info("=== INICIANDO RECÁLCULO MANUAL (USER REQUEST 04/01) ===")
    logger.info(f"Códigos Alvo: {USER_REQUEST_CODES}")
    
    conn = get_db()
    if not conn:
        logger.error("Falha ao conectar no DB via get_db()")
        return
        
    for code in USER_REQUEST_CODES:
        try:
            query = "SELECT date, value FROM economic_data WHERE series_code = %s ORDER BY date"
            df = pd.read_sql(query, conn, params=(code,))
            
            if df.empty:
                logger.warning(f"⚠️ Código {code}: Dados não encontrados no DB.")
                continue

            # Converte data
            df['date'] = pd.to_datetime(df['date'])
            df['value'] = pd.to_numeric(df['value'], errors='coerce')
            
            # Recalcula usando contrato atualizado (agora FLUXOS)
            logger.info(f"🔄 Processando {code}...")
            df_recalc = calcular_metricas_contrato(df, code)
            
            # Atualiza no Banco
            update_success = update_series_in_db(conn, code, df_recalc)
            if update_success:
                logger.info(f"✅ {code}: Sucesso!")
            else:
                logger.error(f"❌ {code}: Falha no update.")
                
        except Exception as e:
            logger.error(f"❌ Erro ao processar {code}: {e}")
            
    conn.close()
    logger.info("=== FIM DO RECÁLCULO ===")

if __name__ == "__main__":
    run_specific_update()
