/**
 * ==============================================================================
 * INDICATORS.TS - CONFIGURAÇÃO DE INDICADORES MACROECONÔMICOS
 * ==============================================================================
 * 
 * SÍNTESE:
 * --------
 * Arquivo de configuração central que define a estrutura do menu de economia,
 * os códigos das séries (BCB/IBGE), unidades de medida e visualizações permitidas.
 * 
 * ESTRUTURA:
 * ----------
 * 1. VIEW_LABELS: Mapa de tradução para os tipos de visualização (YoY, MoM, etc)
 * 2. MENU_STRUCTURE: Array aninhado definindo Categorias -> Itens (Indicadores)
 * 
 * CADA INDICADOR (MacroIndicator) CONTÉM:
 * ---------------------------------------
 * - code: Código numérico da série (chave primária no DB/API)
 * - label: Nome de exibição
 * - defaultView: Visualização padrão ao abrir
 * - allowedViews: Lista de visualizações permitidas
 * 
 * MANUTENÇÃO:
 * -----------
 * Para adicionar um novo indicador:
 * 1. Encontre a categoria apropriada em MENU_STRUCTURE
 * 2. Adicione um objeto com { label, code, defaultView, ... }
 * 3. Garante que o código exista no ETL (Backend) para coleta
 * 
 * Autor: Equipe PainelMacro
 * Última Atualização: 2026-01-04
 * ==============================================================================
 */


import { Activity, TrendingUp, Landmark, Globe, CreditCard, Briefcase, BarChart3, Layers, ShoppingBag, Percent } from 'lucide-react';

export const VIEW_LABELS: Record<string, string> = {
  'MENSAL': 'Dado Mensal',
  'YTD': 'Year To Date (Acumulado Ano)',
  '12M': 'Acumulado 12 meses',
  'YOY': 'Variação Anual (YoY)',
  'MOM': 'Variação Mensal (MoM)',
  '3M_ANUALIZADO': '3M Anualizado (MM)',
  '6M_ANUALIZADO': '6M Anualizado (MM)'
};

export interface MacroIndicator {
  label: string;
  code: number;
  defaultView: string;
  allowedViews: string[];
  tooltip?: string;
  unit: string;
  category?: string;
  source?: string;
  frequency?: string;
}

export interface MacroCategory {
  category: string;
  icon: any; // Lucide Icon
  items: MacroIndicator[];
}

export const MENU_STRUCTURE: MacroCategory[] = [
  {
    category: "ATIVIDADE",
    icon: Activity,
    items: [
      { label: "Volume de Serviços", code: 23982, defaultView: "MOM", allowedViews: ["MOM", "YOY", "12M", "MENSAL"], unit: "Índice" },
      { label: "Volume Nominal de Serviços", code: 21637, defaultView: "MOM", allowedViews: ["MOM", "YOY", "12M", "MENSAL"], unit: "Índice" },
      { label: "Produção Industrial (Dessaz)", code: 28503, defaultView: "MOM", allowedViews: ["MOM", "YOY", "12M", "MENSAL", "3M_ANUALIZADO", "6M_ANUALIZADO"], unit: "Índice" },
      { label: "Vendas no Varejo (Dessaz)", code: 28473, defaultView: "MOM", allowedViews: ["MOM", "YOY", "12M", "MENSAL", "3M_ANUALIZADO", "6M_ANUALIZADO"], unit: "Índice" },
      { label: "Comércio Ampliado (Dessaz)", code: 28485, defaultView: "MOM", allowedViews: ["MOM", "YOY", "12M", "MENSAL", "3M_ANUALIZADO", "6M_ANUALIZADO"], unit: "Índice" },
      { label: "IBC-Br com Ajuste", code: 24364, defaultView: "MOM", allowedViews: ["MOM", "YOY", "12M", "MENSAL", "3M_ANUALIZADO", "6M_ANUALIZADO"], unit: "Índice" },
      { label: "IBC-Br Sem Ajuste", code: 24363, defaultView: "YOY", allowedViews: ["YOY", "MENSAL", "12M", "MOM", "3M_ANUALIZADO", "6M_ANUALIZADO"], unit: "Índice" },
      { label: "Confiança Consumidor", code: 4393, defaultView: "MENSAL", allowedViews: ["MENSAL", "YOY"], unit: "Pts" },
      { label: "Condições Atuais", code: 4394, defaultView: "MENSAL", allowedViews: ["MENSAL", "YOY"], unit: "Pts" },
      { label: "Expectativas Futuras", code: 4395, defaultView: "MENSAL", allowedViews: ["MENSAL", "YOY"], unit: "Pts" },
      { label: "Diferencial de Expectativas (FGV)", code: 43999, defaultView: "MENSAL", allowedViews: ["MENSAL", "YOY"], unit: "Pts" }
    ]
  },
  {
    category: "PIB",
    icon: Layers,
    items: [
      { label: "PIB Trimestral", code: 22099, defaultView: "YOY", allowedViews: ["YOY", "MOM", "MENSAL", "YTD"], unit: "Índice" },
      { label: "PIB (Valor Add.)", code: 22108, defaultView: "YOY", allowedViews: ["YOY", "MOM", "MENSAL", "YTD"], unit: "Índice" },
      { label: "PIB (Preços Mercado)", code: 22109, defaultView: "YOY", allowedViews: ["YOY", "MOM", "MENSAL", "YTD"], unit: "Índice" },
      { label: "Consumo Famílias", code: 22110, defaultView: "YOY", allowedViews: ["YOY", "MOM", "MENSAL", "YTD"], unit: "Índice" },
      { label: "Gastos Governo", code: 22111, defaultView: "YOY", allowedViews: ["YOY", "MOM", "MENSAL", "YTD"], unit: "Índice" },
      { label: "FBCF (Investimento)", code: 22113, defaultView: "YOY", allowedViews: ["YOY", "MOM", "MENSAL", "YTD"], unit: "Índice" },
      { label: "Exportações (PIB)", code: 22114, defaultView: "YOY", allowedViews: ["YOY", "MOM", "MENSAL", "YTD"], unit: "Índice" },
      { label: "Importações (PIB)", code: 22115, defaultView: "YOY", allowedViews: ["YOY", "MOM", "MENSAL", "YTD"], unit: "Índice" },
      { label: "Agropecuária", code: 22105, defaultView: "YOY", allowedViews: ["YOY", "MOM", "MENSAL", "YTD"], unit: "Índice" },
      { label: "Indústria", code: 22106, defaultView: "YOY", allowedViews: ["YOY", "MOM", "MENSAL", "YTD"], unit: "Índice" },
      { label: "Serviços (PIB)", code: 22107, defaultView: "YOY", allowedViews: ["YOY", "MOM", "MENSAL", "YTD"], unit: "Índice" }
    ]
  },

  {
    category: "INFLAÇÃO",
    icon: TrendingUp,
    items: [
      { label: "IPCA (Oficial)", code: 433, defaultView: "12M", allowedViews: ["12M", "MENSAL", "YOY", "MOM", "3M_ANUALIZADO", "6M_ANUALIZADO"], unit: "%" },
      { label: "Meta de Inflação", code: 13521, defaultView: "MENSAL", allowedViews: ["MENSAL"], unit: "%" },
      { label: "Banda Inferior", code: 93523, defaultView: "MENSAL", allowedViews: ["MENSAL"], unit: "%" },
      { label: "Banda Superior", code: 93522, defaultView: "MENSAL", allowedViews: ["MENSAL"], unit: "%" },
      { label: "IPCA-15", code: 7478, defaultView: "MENSAL", allowedViews: ["MENSAL", "YOY", "12M", "3M_ANUALIZADO", "6M_ANUALIZADO"], unit: "%" },
      { label: "Índice de Difusão", code: 21379, defaultView: "MENSAL", allowedViews: ["MENSAL", "MOM", "YOY"], unit: "%" },
      { label: "Núcleo (IPCA-MS)", code: 4466, defaultView: "MENSAL", allowedViews: ["MENSAL", "YOY", "12M", "3M_ANUALIZADO", "6M_ANUALIZADO"], unit: "%" },
      { label: "Núcleo (IPCA-EX0)", code: 11427, defaultView: "MENSAL", allowedViews: ["MENSAL", "YOY", "12M", "3M_ANUALIZADO", "6M_ANUALIZADO"], unit: "%" },
      { label: "Núcleo (IPCA-DP)", code: 16122, defaultView: "MENSAL", allowedViews: ["MENSAL", "YOY", "12M", "3M_ANUALIZADO", "6M_ANUALIZADO"], unit: "%" },
      { label: "Núcleo (IPCA-EX3)", code: 27839, defaultView: "MENSAL", allowedViews: ["MENSAL", "YOY", "12M", "3M_ANUALIZADO", "6M_ANUALIZADO"], unit: "%" },
      { label: "Núcleo (IPCA-P55)", code: 28750, defaultView: "MENSAL", allowedViews: ["MENSAL", "YOY", "12M", "3M_ANUALIZADO", "6M_ANUALIZADO"], unit: "%" },
      { label: "Média dos Núcleos IPCA", code: 43399, defaultView: "MENSAL", allowedViews: ["MENSAL", "YOY", "12M", "3M_ANUALIZADO", "6M_ANUALIZADO"], unit: "%" },
      { label: "IPCA Bens", code: 10843, defaultView: "MENSAL", allowedViews: ["MENSAL", "YOY", "12M", "3M_ANUALIZADO", "6M_ANUALIZADO"], unit: "%" },
      { label: "IPCA Serviços", code: 10844, defaultView: "MENSAL", allowedViews: ["MENSAL", "YOY", "12M", "3M_ANUALIZADO", "6M_ANUALIZADO"], unit: "%" },
      { label: "IPCA Alimentação", code: 1635, defaultView: "MENSAL", allowedViews: ["MENSAL", "YOY"], unit: "%" },
      { label: "IPCA Habitação", code: 1636, defaultView: "MENSAL", allowedViews: ["MENSAL", "YOY"], unit: "%" },
      { label: "IPCA Artigos Residência", code: 1637, defaultView: "MENSAL", allowedViews: ["MENSAL", "YOY"], unit: "%" },
      { label: "IPCA Vestuário", code: 1638, defaultView: "MENSAL", allowedViews: ["MENSAL", "YOY"], unit: "%" },
      { label: "IPCA Transportes", code: 1639, defaultView: "MENSAL", allowedViews: ["MENSAL", "YOY"], unit: "%" },
      { label: "IPCA Comunicação", code: 1640, defaultView: "MENSAL", allowedViews: ["MENSAL", "YOY"], unit: "%" },
      { label: "IPCA Saúde", code: 1641, defaultView: "MENSAL", allowedViews: ["MENSAL", "YOY"], unit: "%" },
      { label: "IPCA Desp. Pessoais", code: 1642, defaultView: "MENSAL", allowedViews: ["MENSAL", "YOY"], unit: "%" },
      { label: "IPCA Educação", code: 1643, defaultView: "MENSAL", allowedViews: ["MENSAL", "YOY"], unit: "%" },
      { label: "Núcleo IPC-Br (FGV)", code: 4467, defaultView: "MENSAL", allowedViews: ["MENSAL", "YOY"], unit: "%" },
      { label: "IGP-M", code: 189, defaultView: "MENSAL", allowedViews: ["MENSAL", "YOY", "12M"], unit: "%" },
      { label: "IC-Br (Commodities)", code: 27574, defaultView: "MOM", allowedViews: ["MOM", "YOY", "MENSAL"], unit: "Índice" }
    ]
  },
  {
    category: "TRABALHO",
    icon: Briefcase,
    items: [
      { label: "Taxa de Desemprego", code: 24369, defaultView: "MENSAL", allowedViews: ["MENSAL"], unit: "%" },
      { label: "Pessoas Ocupadas", code: 24379, defaultView: "MENSAL", allowedViews: ["MENSAL", "YOY"], unit: "Mil" },
      { label: "Estoque de Empregos (Novo CAGED)", code: 28763, defaultView: "MENSAL", allowedViews: ["MENSAL", "MOM", "YOY", "3M_ANUALIZADO", "6M_ANUALIZADO"], unit: "Vagas" },
      { label: "Renda Real (Carteira)", code: 24382, defaultView: "MENSAL", allowedViews: ["MENSAL", "YOY"], unit: "R$" },
      { label: "Renda Setor Privado", code: 24385, defaultView: "MENSAL", allowedViews: ["MENSAL", "YOY"], unit: "R$" }
    ]
  },
  {
    category: "FISCAL",
    icon: Landmark,
    items: [
      { label: "Dívida Bruta (R$)", code: 13761, defaultView: "MENSAL", allowedViews: ["MENSAL", "MOM", "YOY"], unit: "R$ Mi" },
      { label: "Dívida Bruta/PIB", code: 13762, defaultView: "MENSAL", allowedViews: ["MENSAL", "MOM", "YOY", "3M_ANUALIZADO", "6M_ANUALIZADO"], unit: "%" },
      { label: "Dívida Líquida/PIB", code: 4513, defaultView: "MENSAL", allowedViews: ["MENSAL", "MOM", "YOY", "3M_ANUALIZADO", "6M_ANUALIZADO"], unit: "%" },
      { label: "Resultado Primário (R$)", code: 4144, defaultView: "12M", allowedViews: ["MENSAL", "12M", "YTD"], unit: "R$ Mi" },
      { label: "Resultado Primário/PIB", code: 5793, defaultView: "MENSAL", allowedViews: ["MENSAL", "MOM", "YOY", "3M_ANUALIZADO", "6M_ANUALIZADO"], unit: "%" }
    ]
  },
  {
    category: "CRÉDITO",
    icon: CreditCard,
    items: [
      { label: "Saldo Crédito Total", code: 20539, defaultView: "MENSAL", allowedViews: ["MENSAL", "YOY"], unit: "R$ Mi" },
      { label: "Saldo Crédito PJ", code: 20540, defaultView: "MENSAL", allowedViews: ["MENSAL", "YOY"], unit: "R$ Mi" },
      { label: "Saldo Crédito PF", code: 20541, defaultView: "MENSAL", allowedViews: ["MENSAL", "YOY"], unit: "R$ Mi" },
      { label: "Concessão de Crédito", code: 20631, defaultView: "12M", allowedViews: ["MENSAL", "12M", "YTD"], unit: "R$ Mi" },
      { label: "Custo do Crédito (ICC)", code: 25351, defaultView: "MENSAL", allowedViews: ["MENSAL"], unit: "% a.a." },
      { label: "Inadimplência Total", code: 21082, defaultView: "MENSAL", allowedViews: ["MENSAL"], unit: "%" },
      { label: "Inadimplência PJ", code: 21083, defaultView: "MENSAL", allowedViews: ["MENSAL"], unit: "%" },
      { label: "Inadimplência PF", code: 21084, defaultView: "MENSAL", allowedViews: ["MENSAL"], unit: "%" },
      { label: "Comprometimento Renda", code: 29034, defaultView: "MENSAL", allowedViews: ["MENSAL"], unit: "%" },
      { label: "Comprom. Renda (Ex-Hab)", code: 29035, defaultView: "MENSAL", allowedViews: ["MENSAL"], unit: "%" },
      { label: "Endividamento Famílias", code: 29037, defaultView: "MENSAL", allowedViews: ["MENSAL"], unit: "%" },
      { label: "Endivid. Fam (Ex-Hab)", code: 29038, defaultView: "MENSAL", allowedViews: ["MENSAL"], unit: "%" },
      { label: "Meta Selic", code: 432, defaultView: "MENSAL", allowedViews: ["MENSAL"], unit: "% a.a." },
      { label: "Selic Real (Ex-Ante)", code: 1178, defaultView: "MENSAL", allowedViews: ["MENSAL"], unit: "%" }
    ]
  },
  {
    category: "MONETÁRIO",
    icon: BarChart3,
    items: [
      { label: "Base Monetária", code: 1788, defaultView: "MENSAL", allowedViews: ["MENSAL", "YOY"], unit: "R$ Mil" },
      { label: "M1", code: 27791, defaultView: "MENSAL", allowedViews: ["MENSAL", "YOY"], unit: "R$ Mil" },
      { label: "M2", code: 27810, defaultView: "MENSAL", allowedViews: ["MENSAL", "YOY"], unit: "R$ Mil" },
      { label: "Selic Mensal Anualizada", code: 4189, defaultView: "MENSAL", allowedViews: ["MENSAL"], unit: "% a.a." }
    ]
  },
  {
    category: "SETOR EXTERNO",
    icon: Globe,
    items: [
      { label: "Transações Correntes", code: 22701, defaultView: "12M", allowedViews: ["MENSAL", "12M", "YTD"], unit: "US$ Mi" },
      { label: "Transações Correntes/PIB", code: 23079, defaultView: "MENSAL", allowedViews: ["MENSAL"], unit: "%" },
      { label: "Balança de Bens (Saldo)", code: 22707, defaultView: "12M", allowedViews: ["MENSAL", "12M"], unit: "US$ Mi" },
      { label: "Exportações Bens", code: 22708, defaultView: "12M", allowedViews: ["MENSAL", "12M"], unit: "US$ Mi" },
      { label: "Importações Bens", code: 22709, defaultView: "12M", allowedViews: ["MENSAL", "12M"], unit: "US$ Mi" },
      { label: "Balança Serviços (Saldo)", code: 22719, defaultView: "12M", allowedViews: ["MENSAL", "12M"], unit: "US$ Mi" },
      { label: "Exportações Serviços", code: 22720, defaultView: "12M", allowedViews: ["MENSAL", "12M"], unit: "US$ Mi" },
      { label: "Importações Serviços", code: 22721, defaultView: "12M", allowedViews: ["MENSAL", "12M"], unit: "US$ Mi" },
      { label: "Renda Primária", code: 22800, defaultView: "12M", allowedViews: ["MENSAL", "12M"], unit: "US$ Mi" },
      { label: "Renda Secundária", code: 22838, defaultView: "12M", allowedViews: ["MENSAL", "12M"], unit: "US$ Mi" },
      { label: "Conta Capital", code: 22851, defaultView: "12M", allowedViews: ["MENSAL", "12M"], unit: "US$ Mi" },
      { label: "Dólar (Média)", code: 3698, defaultView: "MENSAL", allowedViews: ["MENSAL", "YOY"], unit: "R$" },
      { label: "Dólar (Fechamento)", code: 3696, defaultView: "MENSAL", allowedViews: ["MENSAL", "YOY"], unit: "R$" },
      { label: "Conta Financeira", code: 22863, defaultView: "12M", allowedViews: ["MENSAL", "12M"], unit: "US$ Mi" },
      { label: "IDP/PIB", code: 23080, defaultView: "MENSAL", allowedViews: ["MENSAL"], unit: "%" },
      { label: "IDP (Líquido)", code: 22885, defaultView: "12M", allowedViews: ["MENSAL", "12M"], unit: "US$ Mi" },
      { label: "IDP - Ingressos", code: 22886, defaultView: "12M", allowedViews: ["MENSAL", "12M"], unit: "US$ Mi" },
      { label: "IDP - Saídas", code: 22887, defaultView: "12M", allowedViews: ["MENSAL", "12M"], unit: "US$ Mi" },
      { label: "Inv. Direto no Exterior", code: 22865, defaultView: "12M", allowedViews: ["MENSAL", "12M"], unit: "US$ Mi" },
      { label: "Reservas Internacionais", code: 3546, defaultView: "MENSAL", allowedViews: ["MENSAL"], unit: "US$ Mi" },
      { label: "Transações Correntes + IDP (Gap)", code: 99003, defaultView: "12M", allowedViews: ["MENSAL", "12M"], unit: "US$ Mi" },
      { label: "USDBRL 24M Forward", code: 99024, defaultView: "MENSAL", allowedViews: ["MENSAL"], unit: "%" }
    ]
  }
];
