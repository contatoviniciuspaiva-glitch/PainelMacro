-- =====================================================
-- ANALYTICS SCATTER ANNUAL - Supabase Compliant
-- Execute no SQL Editor do Supabase
-- =====================================================

-- Limpa objetos anteriores
DROP TABLE IF EXISTS analytics_scatter_annual CASCADE;
DROP VIEW IF EXISTS analytics_scatter_annual CASCADE;
DROP MATERIALIZED VIEW IF EXISTS analytics_scatter_annual_mv CASCADE;

-- =====================================================
-- TABELA REGULAR (não Materialized View)
-- Supabase precisa de tabela regular para expor na API
-- =====================================================
CREATE TABLE analytics_scatter_annual (
    ano INTEGER PRIMARY KEY,
    ibcbr_crescimento DOUBLE PRECISION,
    ipca_anual DOUBLE PRECISION,
    igpm_anual DOUBLE PRECISION,
    desemprego_media DOUBLE PRECISION,
    caged_acumulado DOUBLE PRECISION,
    fiscal_pib DOUBLE PRECISION,
    selic_media DOUBLE PRECISION,
    commodities_var DOUBLE PRECISION,
    inadimplencia_pf DOUBLE PRECISION,
    varejo_crescimento DOUBLE PRECISION
);

-- Comentário
COMMENT ON TABLE analytics_scatter_annual IS 
'Tabela consolidada para scatter plots. Dados anuais com transformações apropriadas.';

-- =====================================================
-- HABILITAR RLS E CRIAR POLÍTICA
-- =====================================================
ALTER TABLE analytics_scatter_annual ENABLE ROW LEVEL SECURITY;

-- Política de leitura para todos (anon e authenticated)
CREATE POLICY "Allow read access for all users" ON analytics_scatter_annual
    FOR SELECT USING (true);

-- =====================================================
-- GRANT DE PERMISSÕES
-- =====================================================
GRANT SELECT ON analytics_scatter_annual TO anon;
GRANT SELECT ON analytics_scatter_annual TO authenticated;

-- =====================================================
-- POPULAR A TABELA COM DADOS
-- =====================================================
INSERT INTO analytics_scatter_annual (
    ano, ibcbr_crescimento, ipca_anual, igpm_anual, 
    desemprego_media, caged_acumulado, fiscal_pib,
    selic_media, commodities_var, inadimplencia_pf, varejo_crescimento
)
-- 1. CTEs para calcular indicadores
WITH crescimento AS (
    SELECT 
        EXTRACT(YEAR FROM date)::INTEGER AS ano,
        series_code,
        AVG(value) AS media_anual
    FROM economic_data
    WHERE series_code IN (24364, 27574, 28485)
    GROUP BY EXTRACT(YEAR FROM date), series_code
),
crescimento_yoy AS (
    SELECT 
        c1.ano,
        c1.series_code,
        CASE 
            WHEN c2.media_anual IS NOT NULL AND c2.media_anual != 0 
            THEN ((c1.media_anual / c2.media_anual) - 1) * 100
            ELSE NULL
        END AS valor_anual
    FROM crescimento c1
    LEFT JOIN crescimento c2 ON c1.series_code = c2.series_code AND c1.ano = c2.ano + 1
),
inflacao AS (
    SELECT 
        EXTRACT(YEAR FROM date)::INTEGER AS ano,
        series_code,
        (EXP(SUM(LN(1 + GREATEST(value, -99)/100))) - 1) * 100 AS valor_anual
    FROM economic_data
    WHERE series_code IN (433, 189)
      AND value IS NOT NULL
    GROUP BY EXTRACT(YEAR FROM date), series_code
),
nivel_medio AS (
    SELECT 
        EXTRACT(YEAR FROM date)::INTEGER AS ano,
        series_code,
        AVG(value) AS valor_anual
    FROM economic_data
    WHERE series_code IN (24369, 4189, 21084)
    GROUP BY EXTRACT(YEAR FROM date), series_code
),
fluxo AS (
    SELECT 
        EXTRACT(YEAR FROM date)::INTEGER AS ano,
        series_code,
        SUM(value) AS valor_anual
    FROM economic_data
    WHERE series_code = 28763
    GROUP BY EXTRACT(YEAR FROM date), series_code
),
fiscal AS (
    -- Pega o último mês disponível de cada ano (YTD para ano corrente)
    SELECT DISTINCT ON (EXTRACT(YEAR FROM date))
        EXTRACT(YEAR FROM date)::INTEGER AS ano,
        series_code,
        value AS valor_anual
    FROM economic_data
    WHERE series_code = 5793
    ORDER BY EXTRACT(YEAR FROM date), date DESC
),
uniao AS (
    SELECT ano, series_code, valor_anual FROM crescimento_yoy WHERE valor_anual IS NOT NULL
    UNION ALL
    SELECT ano, series_code, valor_anual FROM inflacao
    UNION ALL
    SELECT ano, series_code, valor_anual FROM nivel_medio
    UNION ALL
    SELECT ano, series_code, valor_anual FROM fluxo
    UNION ALL
    SELECT ano, series_code, valor_anual FROM fiscal
)
-- Final aggregation
SELECT 
    ano,
    MAX(CASE WHEN series_code = 24364 THEN valor_anual END),
    MAX(CASE WHEN series_code = 433 THEN valor_anual END),
    MAX(CASE WHEN series_code = 189 THEN valor_anual END),
    MAX(CASE WHEN series_code = 24369 THEN valor_anual END),
    MAX(CASE WHEN series_code = 28763 THEN valor_anual END),
    MAX(CASE WHEN series_code = 5793 THEN valor_anual END),
    MAX(CASE WHEN series_code = 4189 THEN valor_anual END),
    MAX(CASE WHEN series_code = 27574 THEN valor_anual END),
    MAX(CASE WHEN series_code = 21084 THEN valor_anual END),
    MAX(CASE WHEN series_code = 28485 THEN valor_anual END)
FROM uniao
GROUP BY ano
ORDER BY ano;

-- =====================================================
-- VERIFICAÇÃO
-- =====================================================
SELECT 'Dados inseridos: ' || COUNT(*) AS resultado FROM analytics_scatter_annual;
SELECT * FROM analytics_scatter_annual ORDER BY ano DESC LIMIT 10;
