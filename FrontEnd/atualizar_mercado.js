
const { chromium } = require('playwright');
const { createClient } = require('@supabase/supabase-js');
const crypto = require('crypto');

// --- CONFIGURAÇÃO SUPABASE ---
const SUPABASE_URL = 'https://sfnmyvyacsrwqosuroou.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNmbm15dnlhY3Nyd3Fvc3Vyb291Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjQ3OTcxMzAsImV4cCI6MjA4MDM3MzEzMH0.81yiPHzYx7nUAaoURb8pL0WLQFPzh0QIfdV4Ml33CL0';

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

// --- UTILITÁRIOS ---
function gerarSysId(emissor, taxa, vencimento) {
    // Cria um hash único para evitar duplicatas (Emissor + Taxa + Vencimento)
    const dados = `${emissor}-${taxa}-${vencimento}`.toUpperCase();
    return crypto.createHash('md5').update(dados).digest('hex');
}

function formatarTaxa(rate, index) {
    // Transforma rate: 120 e index: CDI em "120% CDI"
    // Transforma rate: 6.5 e index: IPCA em "IPCA + 6.5%"
    if (!index) return `${rate}%`;
    if (index.toUpperCase() === 'CDI') return `${rate}% CDI`;
    if (index.toUpperCase().includes('IPCA')) return `IPCA + ${rate}%`;
    if (index.toUpperCase().includes('PRE')) return `${rate}% PRE`;
    return `${rate}% ${index}`;
}

async function runBot() {
    console.log("🚀 Iniciando Robô de Mercado...");
    const browser = await chromium.launch({ headless: true }); // Mude para false para ver o navegador abrindo
    const context = await browser.newContext({
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
    });
    const page = await context.newPage();

    console.log("📡 Aguardando conexão com AppRendaFixa...");

    // PROMISE MÁGICA: Espera uma resposta da API que contenha os dados
    // Geralmente a API tem 'investments' ou 'search' na URL
    const apiResponsePromise = page.waitForResponse(response => 
        response.url().includes('investments') && 
        response.status() === 200 &&
        response.request().method() === 'GET'
    );

    try {
        // Acessa o site
        await page.goto('https://apprendafixa.com.br/app/investimentos/rendafixa?tipo=ALL', { 
            waitUntil: 'networkidle',
            timeout: 60000 
        });

        console.log("⏳ Interceptando fluxo de dados...");
        const response = await apiResponsePromise;
        const jsonBody = await response.json();

        // Tratamento para encontrar a lista dentro do JSON (varia conforme a API)
        // Geralmente é jsonBody.content ou jsonBody.data ou o próprio jsonBody
        let rawList = [];
        if (Array.isArray(jsonBody)) rawList = jsonBody;
        else if (jsonBody.content) rawList = jsonBody.content;
        else if (jsonBody.data) rawList = jsonBody.data;
        else if (jsonBody.items) rawList = jsonBody.items;

        console.log(`📦 Pacote capturado: ${rawList.length} ofertas encontradas.`);

        if (rawList.length === 0) {
            console.warn("⚠️ Nenhuma oferta encontrada no JSON. Verifique a estrutura.");
            console.log("Estrutura recebida:", JSON.stringify(jsonBody).substring(0, 200));
        }

        const updates = [];

        // Mapeamento e Preparação para Supabase
        for (const item of rawList) {
            // Ajuste aqui os nomes dos campos baseados no JSON real que chegar
            const emissor = item.issuer?.name || item.issuerName || item.emissor || 'Desconhecido';
            const rateVal = item.rate || item.finalRate || 0;
            const indexVal = item.index || item.indexer || '';
            const taxa = formatarTaxa(rateVal, indexVal);
            
            // Tratamento de Data
            let vencimento = item.maturityDate || item.dueDate || new Date().toISOString();
            if (vencimento.includes('T')) vencimento = vencimento.split('T')[0];

            const minimo = item.minInvestment || item.minimumValue || 0;
            const liquidez = item.liquidity || item.liquidityType || 'No Vencimento';
            const tipo = item.productType || item.assetType || 'CDB';

            const sysId = gerarSysId(emissor, taxa, vencimento);

            updates.push({
                sys_id: sysId,
                emissor: emissor.toUpperCase(),
                taxa: taxa,
                vencimento: vencimento,
                minimo: minimo,
                liquidez: liquidez,
                tipo: tipo.toUpperCase()
            });
        }

        // Batch Upsert no Supabase
        if (updates.length > 0) {
            console.log(`💾 Salvando ${updates.length} ofertas no Supabase...`);
            
            const { data, error } = await supabase
                .from('ofertas')
                .upsert(updates, { onConflict: 'sys_id' });

            if (error) {
                console.error("❌ Erro ao salvar no Supabase:", error);
            } else {
                console.log("✅ Dados sincronizados com sucesso!");
            }
        }

    } catch (error) {
        console.error("❌ Erro fatal no robô:", error);
    } finally {
        await browser.close();
        console.log("👋 Robô finalizado.");
        process.exit(0);
    }
}

runBot();
