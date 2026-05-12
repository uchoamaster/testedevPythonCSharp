"""
Validação de JWT para o serviço de reservas.

O token é emitido pelo serviço C# (auth-service) e validado aqui
usando a mesma chave secreta compartilhada via variável de ambiente.

Fluxo:
  1. Front-end envia: Authorization: Bearer <token>
  2. FastAPI extrai o token via HTTPBearer
  3. get_current_user() decodifica e valida o JWT localmente
  4. O payload (sub, email) é injetado no endpoint como dependência
"""

import os

from dotenv import load_dotenv
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError, jwt

load_dotenv()

JWT_SECRET    = os.getenv("JWT_SECRET",    "banana-ltda-super-secret-jwt-key-must-be-at-least-32-chars!!")
JWT_ALGORITHM = os.getenv("JWT_ALGORITHM", "HS256")
JWT_ISSUER    = os.getenv("JWT_ISSUER",    "banana-auth-service")
JWT_AUDIENCE  = os.getenv("JWT_AUDIENCE",  "banana-reservations")

# Esquema que extrai o Bearer token do header Authorization
_http_bearer = HTTPBearer()


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(_http_bearer),
) -> dict:
    """
    Dependency FastAPI — valida o JWT e retorna o payload decodificado.

    Raises:
        HTTPException 401: se o token for inválido, expirado ou com assinatura incorreta.
    """
    token = credentials.credentials
    try:
        payload = jwt.decode(
            token,
            JWT_SECRET,
            algorithms=[JWT_ALGORITHM],
            issuer=JWT_ISSUER,
            audience=JWT_AUDIENCE,
        )
        return payload
    except JWTError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Token inválido: {exc}",
            headers={"WWW-Authenticate": "Bearer"},
        ) from exc
