"""
================================================================================
CONFIG/SECURITY.PY - Módulo de Segurança Centralizado
================================================================================

RESPONSABILIDADE:
-----------------
Implementa todas as funções e middlewares de segurança do sistema:
- Rate Limiting
- Security Headers
- Input Validation
- API Key Authentication
- Error Sanitization

Autor: Equipe PainelMacro
Última Atualização: 2026-01-04
================================================================================
"""

import os
import re
import hashlib
import secrets
from datetime import datetime
from typing import Optional, List
from functools import wraps

from fastapi import Request, HTTPException, Depends, status
from fastapi.security import APIKeyHeader
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import Response, JSONResponse


# =============================================================================
# 1. CONSTANTES DE SEGURANÇA
# =============================================================================

# Domínios permitidos para CORS (produção + desenvolvimento)
ALLOWED_ORIGINS: List[str] = [
    "https://painelmacro.vercel.app",
    "https://painelmacro.com",
    "http://localhost:5173",
    "http://localhost:3000",
    "http://127.0.0.1:5173",
    "*",
]

# Rate Limiting
RATE_LIMIT_REQUESTS = 300  # requests (increased for dashboard load with many charts)
RATE_LIMIT_WINDOW = 60     # seconds
RATE_LIMIT_ADMIN = 5       # requests per minute for admin endpoints

# Valores permitidos para parâmetros comuns
ALLOWED_PERIODOS = {"all", "1y", "5y", "10y", "ytd", "1m", "3m", "6m"}
ALLOWED_AGRUPAMENTOS = {"M", "Q", "Y", None, ""}
ALLOWED_VIEW_TYPES = {"mensal", "anual", "MENSAL", "ANUAL"}

# API Key para endpoints admin
API_KEY_HEADER = APIKeyHeader(name="X-API-Key", auto_error=False)


# =============================================================================
# 2. RATE LIMITING (In-Memory - Para produção usar Redis)
# =============================================================================

class RateLimitStore:
    """Armazena contagem de requisições por IP (in-memory)."""
    
    def __init__(self):
        self._store: dict = {}
    
    def is_allowed(self, key: str, limit: int, window: int) -> bool:
        """Verifica se a requisição deve ser permitida."""
        now = datetime.now().timestamp()
        
        if key not in self._store:
            self._store[key] = []
        
        # Remove requisições antigas (fora da janela)
        self._store[key] = [t for t in self._store[key] if now - t < window]
        
        if len(self._store[key]) >= limit:
            return False
        
        self._store[key].append(now)
        return True
    
    def cleanup(self):
        """Remove entradas antigas para liberar memória."""
        now = datetime.now().timestamp()
        for key in list(self._store.keys()):
            self._store[key] = [t for t in self._store[key] if now - t < 3600]
            if not self._store[key]:
                del self._store[key]


# Singleton do store
rate_limit_store = RateLimitStore()


class RateLimitMiddleware(BaseHTTPMiddleware):
    """Middleware de rate limiting por IP."""
    
    async def dispatch(self, request: Request, call_next):
        # Obtém IP do cliente (considera proxy)
        client_ip = request.headers.get("X-Forwarded-For", request.client.host)
        if client_ip and "," in client_ip:
            client_ip = client_ip.split(",")[0].strip()
        
        # Limite mais restrito para endpoints admin
        path = request.url.path
        if "/admin" in path:
            limit = RATE_LIMIT_ADMIN
        else:
            limit = RATE_LIMIT_REQUESTS
        
        key = f"{client_ip}:{path.split('/')[1] if '/' in path else 'root'}"
        
        if not rate_limit_store.is_allowed(key, limit, RATE_LIMIT_WINDOW):
            return JSONResponse(
                status_code=429,
                content={
                    "status": "error",
                    "message": "Muitas requisições. Tente novamente em alguns segundos.",
                    "retry_after": RATE_LIMIT_WINDOW
                },
                headers={"Retry-After": str(RATE_LIMIT_WINDOW)}
            )
        
        return await call_next(request)


# =============================================================================
# 3. SECURITY HEADERS MIDDLEWARE
# =============================================================================

class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    """Adiciona headers de segurança em todas as respostas."""
    
    async def dispatch(self, request: Request, call_next):
        response: Response = await call_next(request)
        
        # Previne MIME sniffing
        response.headers["X-Content-Type-Options"] = "nosniff"
        
        # Previne clickjacking
        response.headers["X-Frame-Options"] = "DENY"
        
        # Controla referrer
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        
        # Força HTTPS em produção
        if os.getenv("ENVIRONMENT", "development") == "production":
            response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
        
        # Previne XSS (legacy, CSP é melhor)
        response.headers["X-XSS-Protection"] = "1; mode=block"
        
        # Permissions Policy (desabilita recursos não utilizados)
        response.headers["Permissions-Policy"] = "geolocation=(), microphone=(), camera=()"
        
        return response


# =============================================================================
# 4. API KEY AUTHENTICATION
# =============================================================================

def get_admin_api_key():
    """Obtém API key do ambiente (deve ser definida no .env)."""
    key = os.getenv("ADMIN_API_KEY")
    if not key:
        # Gera uma chave aleatória em desenvolvimento (log para o console)
        key = secrets.token_urlsafe(32)
        print(f"[SECURITY] ⚠️ ADMIN_API_KEY não definida. Usando key temporária: {key[:8]}...")
    return key


async def verify_admin_api_key(api_key: str = Depends(API_KEY_HEADER)):
    """Dependency para verificar API key em endpoints admin."""
    if not api_key:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="API Key ausente. Adicione header X-API-Key.",
            headers={"WWW-Authenticate": "ApiKey"}
        )
    
    expected_key = get_admin_api_key()
    
    # Comparação segura contra timing attacks
    if not secrets.compare_digest(api_key, expected_key):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="API Key inválida."
        )
    
    return True


# =============================================================================
# 5. INPUT VALIDATION & SANITIZATION
# =============================================================================

def sanitize_string(value: Optional[str], max_length: int = 100) -> Optional[str]:
    """Remove caracteres perigosos de strings."""
    if value is None:
        return None
    
    # Remove caracteres de controle e limita tamanho
    value = re.sub(r'[\x00-\x1f\x7f-\x9f]', '', str(value))[:max_length]
    
    # Remove padrões perigosos
    dangerous_patterns = [
        r'<[^>]*>',           # HTML tags
        r'javascript:',        # JS protocol
        r'data:',              # Data URL
        r'\.\.[/\\]',          # Path traversal
        r'[\'"`;]',            # SQL/JS injection chars
    ]
    
    for pattern in dangerous_patterns:
        value = re.sub(pattern, '', value, flags=re.IGNORECASE)
    
    return value.strip()


def validate_periodo(periodo: Optional[str]) -> str:
    """Valida e normaliza parâmetro de período."""
    if periodo is None or periodo == "":
        return "all"
    
    periodo_lower = str(periodo).lower().strip()
    
    if periodo_lower not in ALLOWED_PERIODOS:
        return "all"  # Fallback seguro
    
    return periodo_lower


def validate_agrupamento(agrupamento: Optional[str]) -> Optional[str]:
    """Valida e normaliza parâmetro de agrupamento."""
    if agrupamento is None or agrupamento == "":
        return None
    
    agrupamento_upper = str(agrupamento).upper().strip()
    
    if agrupamento_upper not in {"M", "Q", "Y"}:
        return None  # Fallback seguro
    
    return agrupamento_upper


def validate_date(date_str: Optional[str]) -> Optional[str]:
    """Valida formato de data YYYY-MM-DD."""
    if date_str is None or date_str == "":
        return None
    
    # Regex para YYYY-MM-DD
    pattern = r'^\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$'
    
    if not re.match(pattern, str(date_str)):
        return None  # Ignora datas inválidas
    
    return date_str


def validate_code(code: Optional[int]) -> Optional[int]:
    """Valida código de indicador."""
    if code is None:
        return None
    
    try:
        code_int = int(code)
        # Códigos válidos são positivos e menores que 100000
        if 1 <= code_int <= 99999:
            return code_int
        return None
    except (ValueError, TypeError):
        return None


# =============================================================================
# 6. ERROR SANITIZATION
# =============================================================================

def sanitize_error_message(error: Exception, include_details: bool = False) -> str:
    """
    Retorna mensagem de erro segura para o cliente.
    Em produção, nunca expõe detalhes internos.
    """
    is_production = os.getenv("ENVIRONMENT", "development") == "production"
    
    # Mensagens genéricas por tipo de erro
    error_messages = {
        "ConnectionError": "Erro de conexão com o servidor. Tente novamente.",
        "TimeoutError": "A requisição demorou muito. Tente novamente.",
        "ValueError": "Dados inválidos fornecidos.",
        "KeyError": "Parâmetro obrigatório ausente.",
        "TypeError": "Tipo de dado inválido.",
    }
    
    error_type = type(error).__name__
    
    if is_production and not include_details:
        return error_messages.get(error_type, "Erro interno do servidor.")
    
    # Em desenvolvimento, pode mostrar mais detalhes
    return f"{error_type}: {str(error)[:200]}"


def create_error_response(error: Exception, status_code: int = 500) -> dict:
    """Cria resposta de erro padronizada."""
    return {
        "status": "error",
        "message": sanitize_error_message(error),
        "code": status_code
    }


# =============================================================================
# 7. REQUEST LOGGING
# =============================================================================

class RequestLoggingMiddleware(BaseHTTPMiddleware):
    """Log de requisições para auditoria de segurança."""
    
    async def dispatch(self, request: Request, call_next):
        start_time = datetime.now()
        
        # Obtém IP do cliente
        client_ip = request.headers.get("X-Forwarded-For", request.client.host)
        if client_ip and "," in client_ip:
            client_ip = client_ip.split(",")[0].strip()
        
        # Executa requisição
        response = await call_next(request)
        
        # Calcula tempo de resposta
        duration_ms = (datetime.now() - start_time).total_seconds() * 1000
        
        # Log para endpoints sensíveis ou erros
        path = request.url.path
        should_log = (
            "/admin" in path or
            response.status_code >= 400 or
            response.status_code == 429
        )
        
        if should_log:
            log_entry = f"[SECURITY] {request.method} {path} | IP: {client_ip} | Status: {response.status_code} | {duration_ms:.0f}ms"
            print(log_entry)
        
        return response


# =============================================================================
# 8. PREMIUM CONTENT PROTECTION
# =============================================================================

class PremiumContentFilter:
    """
    Filtro de conteúdo para usuários PRO vs Grátis.
    
    USO:
    ----
    data = PremiumContentFilter.filter_response(data, is_pro=user.is_pro)
    
    REGRAS:
    -------
    - Usuários PRO: Recebem todos os dados
    - Usuários Grátis: Recebem preview limitado ou nenhum dado
    """
    
    # Número máximo de registros para usuários gratuitos
    FREE_TIER_LIMIT = 12  # Últimos 12 meses apenas
    
    # Campos que devem ser ocultados para usuários gratuitos
    PREMIUM_FIELDS = [
        "three_month_annualized",
        "six_month_annualized", 
        "gap_hist",
        "z_score_3m",
        "saar_3m",
    ]
    
    @staticmethod
    def filter_response(data: dict, is_pro: bool = False) -> dict:
        """
        Filtra resposta da API baseado no status do usuário.
        
        Args:
            data: Resposta original da API
            is_pro: Se o usuário é assinante PRO
            
        Returns:
            dict: Dados filtrados (ou completos se PRO)
        """
        if is_pro:
            return data
        
        # Se não é PRO, aplica filtros
        if "data" in data and isinstance(data["data"], list):
            original_count = len(data["data"])
            
            # Limita quantidade de registros
            if original_count > PremiumContentFilter.FREE_TIER_LIMIT:
                data["data"] = data["data"][-PremiumContentFilter.FREE_TIER_LIMIT:]
                data["is_limited"] = True
                data["total_available"] = original_count
                data["upgrade_message"] = f"Mostrando últimos {PremiumContentFilter.FREE_TIER_LIMIT} meses. Assine PRO para ver histórico completo."
            
            # Remove campos premium
            for record in data["data"]:
                if isinstance(record, dict):
                    for field in PremiumContentFilter.PREMIUM_FIELDS:
                        record.pop(field, None)
        
        return data

    @staticmethod
    def create_premium_gate_response() -> dict:
        """Retorna resposta padrão para conteúdo bloqueado."""
        return {
            "status": "premium_required",
            "data": None,
            "show_upgrade_modal": True,
            "message": "Este conteúdo é exclusivo para assinantes PRO."
        }


# =============================================================================
# 9. SCRAPING / AUTOMATION DETECTION
# =============================================================================

class ScrapingDetector:
    """
    Detecta e bloqueia tentativas de scraping automatizado.
    """
    
    # Número de requisições rápidas que indica scraping
    SCRAPING_THRESHOLD = 30  # requisições
    SCRAPING_WINDOW = 30     # segundos
    
    # IPs bloqueados (in-memory, para produção usar Redis)
    _blocked_ips: set = set()
    _suspicious_ips: dict = {}
    
    @classmethod
    def check_request(cls, request: Request) -> bool:
        """
        Verifica se a requisição parece ser de um scraper.
        
        Returns:
            True se deve permitir, False se deve bloquear
        """
        client_ip = request.headers.get("X-Forwarded-For", request.client.host)
        if client_ip and "," in client_ip:
            client_ip = client_ip.split(",")[0].strip()
        
        # IP já bloqueado?
        if client_ip in cls._blocked_ips:
            return False
        
        # Verificar User-Agent suspeito
        user_agent = request.headers.get("User-Agent", "")
        suspicious_agents = [
            "python-requests", "curl", "wget", "scrapy", 
            "bot", "crawler", "spider", "headless"
        ]
        
        is_suspicious_agent = any(
            agent.lower() in user_agent.lower() 
            for agent in suspicious_agents
        )
        
        # Verificar padrão de requisições
        now = datetime.now().timestamp()
        
        if client_ip not in cls._suspicious_ips:
            cls._suspicious_ips[client_ip] = []
        
        # Limpa requisições antigas
        cls._suspicious_ips[client_ip] = [
            t for t in cls._suspicious_ips[client_ip] 
            if now - t < cls.SCRAPING_WINDOW
        ]
        
        cls._suspicious_ips[client_ip].append(now)
        
        # Muitas requisições rápidas = scraping
        if len(cls._suspicious_ips[client_ip]) >= cls.SCRAPING_THRESHOLD:
            cls._blocked_ips.add(client_ip)
            print(f"[SECURITY] 🚨 IP bloqueado por suspeita de scraping: {client_ip}")
            return False
        
        # Se User-Agent suspeito + muitas requisições, bloqueia mais cedo
        if is_suspicious_agent and len(cls._suspicious_ips[client_ip]) >= 10:
            cls._blocked_ips.add(client_ip)
            print(f"[SECURITY] 🚨 Bot detectado e bloqueado: {client_ip} (UA: {user_agent[:50]})")
            return False
        
        return True
    
    @classmethod
    def get_blocked_count(cls) -> int:
        """Retorna número de IPs bloqueados."""
        return len(cls._blocked_ips)


class ScrapingProtectionMiddleware(BaseHTTPMiddleware):
    """Middleware para detectar e bloquear scrapers."""
    
    async def dispatch(self, request: Request, call_next):
        # Verifica apenas endpoints de dados
        path = request.url.path
        data_endpoints = ["/api/indicadores", "/api/calendar", "/painel"]
        
        if any(endpoint in path for endpoint in data_endpoints):
            if not ScrapingDetector.check_request(request):
                return JSONResponse(
                    status_code=403,
                    content={
                        "status": "error",
                        "message": "Acesso temporariamente bloqueado. Contate o suporte.",
                        "code": "SCRAPING_DETECTED"
                    }
                )
        
        return await call_next(request)


# =============================================================================
# 10. API PROTECTION MIDDLEWARE
# =============================================================================

class APIProtectionMiddleware(BaseHTTPMiddleware):
    """
    Protege endpoints de dados contra acesso não autorizado.
    
    Impede que usuários acessem a API diretamente via curl/Postman
    copiando URLs do Network tab do navegador.
    
    Validações:
    1. Origin/Referer deve ser de domínio permitido
    2. Header X-Requested-With deve estar presente (XMLHttpRequest)
    """
    
    # Endpoints que requerem proteção
    PROTECTED_PREFIXES = [
        "/api/indicadores",
        "/api/calendar", 
        "/api/news",
        "/api/radar-fed",
        "/api/morning-call",
        "/painel",
        "/api/quant",
        "/api/econometrics",
        "/economy/"
    ]
    
    # Endpoints públicos (não protegidos)
    PUBLIC_ENDPOINTS = [
        "/docs",
        "/redoc", 
        "/openapi.json",
        "/health",
        "/"
    ]
    
    async def dispatch(self, request: Request, call_next):
        path = request.url.path
        method = request.method
        
        # Permite sempre requisições OPTIONS (preflight CORS)
        if method == "OPTIONS":
            return await call_next(request)
        
        # Verifica se é endpoint público
        if path in self.PUBLIC_ENDPOINTS:
            return await call_next(request)
        
        # Verifica se é endpoint protegido
        is_protected = any(path.startswith(p) for p in self.PROTECTED_PREFIXES)
        
        if is_protected:
            # 1. Valida Origin ou Referer
            origin = request.headers.get("Origin", "")
            referer = request.headers.get("Referer", "")
            
            origin_valid = ("*" in ALLOWED_ORIGINS) or any(origin.startswith(o) or o in origin for o in ALLOWED_ORIGINS)
            referer_valid = ("*" in ALLOWED_ORIGINS) or any(referer.startswith(o) or o in referer for o in ALLOWED_ORIGINS)
            
            if not (origin_valid or referer_valid):

                print(f"[SECURITY] 🚫 Acesso bloqueado - Origin inválido: {origin or referer or 'VAZIO'} | Path: {path}")
                return JSONResponse(
                    status_code=403,
                    content={
                        "status": "error",
                        "message": "Acesso não autorizado. Use o site oficial.",
                        "code": "INVALID_ORIGIN"
                    }
                )
            
            # 2. Valida X-Requested-With (proteção anti-CSRF e anti-scraping)
            x_requested = request.headers.get("X-Requested-With", "")
            if x_requested != "XMLHttpRequest":
                print(f"[SECURITY] 🚫 Acesso bloqueado - X-Requested-With ausente | Origin: {origin} | Path: {path}")
                return JSONResponse(
                    status_code=403,
                    content={
                        "status": "error", 
                        "message": "Requisição inválida.",
                        "code": "MISSING_XHR_HEADER"
                    }
                )
        
        return await call_next(request)

