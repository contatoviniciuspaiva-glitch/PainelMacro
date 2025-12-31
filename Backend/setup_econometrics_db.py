import os
import psycopg2
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Database connection
DB_URL = os.getenv("SUPABASE_DB_URL")

def setup_database():
    if not DB_URL:
        print("❌ erro: SUPABASE_DB_URL não encontrada no .env")
        return

    print("🔌 Conectando ao banco de dados...")
    try:
        conn = psycopg2.connect(DB_URL)
        cur = conn.cursor()

        # Create econometric_studies table
        print("🔨 Criando tabela 'econometric_studies'...")
        create_table_query = """
        CREATE TABLE IF NOT EXISTS econometric_studies (
            id SERIAL PRIMARY KEY,
            study_type VARCHAR(50) NOT NULL, -- 'hp_cycle', 'granger_causality', 'var_irf', 'garch_vol', 'pca_index'
            parameters JSONB NOT NULL DEFAULT '{}',
            result_data JSONB NOT NULL DEFAULT '{}',
            created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        );
        
        -- Create index on study_type for faster lookups
        CREATE INDEX IF NOT EXISTS idx_econometric_studies_type ON econometric_studies(study_type);
        """
        
        cur.execute(create_table_query)
        conn.commit()
        print("✅ Tabela 'econometric_studies' criada/verificada com sucesso!")

        cur.close()
        conn.close()

    except Exception as e:
        print(f"❌ Erro ao configurar banco de dados: {e}")

if __name__ == "__main__":
    setup_database()
