"""
================================================================================
COLETOR_INVESTING.PY - CALENDÁRIO ECONÔMICO DO INVESTING.COM
================================================================================

SÍNTESE:
--------
Módulo de web scraping para coletar o calendário econômico do Investing.com.
Extrai eventos como divulgação de PIB, inflação, taxa de juros, etc.

FUNÇÃO PRINCIPAL:
-----------------
get_investing_calendar() → Lista de eventos econômicos do dia
    Retorna: List[dict] com campos:
    - Date: Data do evento
    - Time: Horário (GMT-3)
    - Currency: Moeda/País
    - Impact: 'High', 'Medium', 'Low', 'None'
    - Event: Nome do evento
    - Actual: Valor divulgado
    - Forecast: Valor esperado
    - Previous: Valor anterior

PAÍSES FILTRADOS:
-----------------
United States, Brazil, China, Euro Zone, Germany, France, Japan, UK

MANUTENÇÃO:
-----------
1. ADICIONAR PAÍS: Incluir em TARGET_FILTERS
2. MUDAR TIMEZONE: Modificar parâmetro timeZone na URL (12 = GMT-3)
3. DEBUGGING: Rodar diretamente com `python coletor_investing.py`

⚠️ CUIDADO: Web scraping pode quebrar se o Investing.com mudar o HTML.
   Verificar periodicamente se a estrutura da tabela mudou.

Autor: Equipe PainelMacro
Última Atualização: 2026-01-02
================================================================================
"""

import cloudscraper
from bs4 import BeautifulSoup
from datetime import datetime
import pandas as pd
import time
import random

# Mapeamento de Paises/Moedas
TARGET_FILTERS = [
    'United States', 'Brazil', 'China', 'Euro Zone', 
    'Germany', 'France', 'Japan', 'United Kingdom' 
]

def get_investing_calendar():
    """
    Coleta os dados do Calendario Economico do Investing.com.
    """
    # timeZone=12 define GMT-3 (Horario de Brasilia)
    url = "https://www.investing.com/economic-calendar/?timeZone=12"
    
    scraper = cloudscraper.create_scraper(
        browser={'browser': 'chrome', 'platform': 'windows', 'desktop': True}
    )
    
    try:
        print(f"  Acessando Investing.com: {url}")
        
        r = scraper.get(url, timeout=15)
        
        if r.status_code != 200:
            print(f" Erro ao acessar: Status {r.status_code}")
            return []

        soup = BeautifulSoup(r.text, 'html.parser')
        
        # A tabela principal
        table = soup.find('table', id='economicCalendarData')
        
        if not table:
            print(" Tabela nao encontrada.")
            return []
        
        events = []
        current_date = None
        
        # Pega todas as linhas
        rows = table.find_all('tr')
        
        print(f"Processando {len(rows)} linhas...")
        
        for row in rows:
            # --- CORRECAO AQUI: LOGICA DE DATA MAIS ROBUSTA ---
            # 1. Tenta achar a Data pelo ID da linha (padrao 'dateRow_')
            row_id = row.get('id', '')
            if 'dateRow' in row_id:
                # O texto da data esta dentro de uma td ou th
                current_date = row.get_text(strip=True)
                continue

            # 2. Tenta achar pela classe 'theDay' na linha ou na celula
            if 'theDay' in row.get('class', []) or row.find('td', class_='theDay'):
                current_date = row.get_text(strip=True)
                continue
            
            # --- FIM DA CORRECAO ---

            # 3. Se for uma linha de EVENTO
            if 'js-event-item' in row.get('class', []):
                try:
                    # Extrai Pais/Moeda
                    country_cell = row.find('td', class_='flagCur')
                    country_name = ""
                    if country_cell:
                        span_flag = country_cell.find('span', class_='ceFlags')
                        if span_flag:
                            country_name = span_flag.get('title', '')
                    
                    # Filtro de Paises
                    if country_name not in TARGET_FILTERS:
                        continue

                    event_data = {}
                    
                    # Se current_date ainda for None, usa "Data Indefinida" para nao quebrar
                    event_data['Date'] = current_date if current_date else "Aguardando Data..."
                    
                    # Hora
                    time_cell = row.find('td', class_='time')
                    event_data['Time'] = time_cell.get_text(strip=True) if time_cell else ""
                    
                    # Moeda
                    event_data['Currency'] = country_cell.get_text(strip=True) if country_cell else ""
                    
                    # Impacto (Touros)
                    sentiment_cell = row.find('td', class_='sentiment')
                    if sentiment_cell:
                        bulls = sentiment_cell.find_all('i', class_='grayFullBullishIcon')
                        score = len(bulls)
                        if score == 3: event_data['Impact'] = 'High'
                        elif score == 2: event_data['Impact'] = 'Medium'
                        elif score == 1: event_data['Impact'] = 'Low'
                        else: event_data['Impact'] = 'None'
                    else:
                        event_data['Impact'] = 'None'
                    
                    # Nome do Evento
                    event_cell = row.find('td', class_='event')
                    event_data['Event'] = event_cell.get_text(strip=True) if event_cell else ""
                    
                    # Dados
                    event_data['Actual'] = row.find('td', class_='act').get_text(strip=True)
                    event_data['Forecast'] = row.find('td', class_='fore').get_text(strip=True)
                    event_data['Previous'] = row.find('td', class_='prev').get_text(strip=True)

                    events.append(event_data)
                    
                except Exception:
                    continue

        print(f" Sucesso! {len(events)} eventos capturados.")
        return events

    except Exception as e:
        print(f" Erro Critico no Scraper Investing: {e}")
        return []

if __name__ == "__main__":
    dados = get_investing_calendar()
    if dados:
        print(dados[0])
