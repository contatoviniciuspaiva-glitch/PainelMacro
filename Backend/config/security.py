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
    "https://api-painel-invest.onrender.com",
    "https://painelmacro.vercel.app",
    "https://painelmacro.com",
    "http://localhost:5173",
    "http://localhost:3000",
    "http://127.0.0.1:5173",
]

# Rate Limiting
RATE_LIMIT_REQUESTS = 60  # requests
RATE_LIMIT_WINDOW = 60    # seconds
RATE_LIMIT_ADMIN = 5      # requests per minute for admin endpoints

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
