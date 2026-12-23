import base64
import hmac

from fastapi import Depends, FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.api.admin import router as admin_router
from app.api.auth import router as auth_router
from app.api.opportunities import router as opportunities_router
from app.api.reviews import router as reviews_router
from app.api.saved import router as saved_router
from app.core.config import get_settings
from app.db.session import get_db

settings = get_settings()
app = FastAPI(
    title="HopeNest AI 2.0 API",
    description="API foundation for trusted community support and opportunity discovery.",
    version="0.1.0",
    docs_url=None if settings.app_env.lower() == "production" else "/docs",
    redoc_url=None if settings.app_env.lower() == "production" else "/redoc",
)

# Local development origins only. Configure an explicit production allowlist before deployment.
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
    allow_headers=["Content-Type", "Authorization", "X-CSRF-Token"],
)

app.include_router(auth_router, prefix="/api/v1")
app.include_router(admin_router, prefix="/api/v1")
app.include_router(opportunities_router, prefix="/api/v1")
app.include_router(reviews_router, prefix="/api/v1")
app.include_router(saved_router, prefix="/api/v1")


@app.get("/health", tags=["system"])
async def health() -> dict[str, str]:
    """Basic process health check; does not imply downstream dependencies are healthy."""
    return {"status": "ok", "service": "hopenest-ai-api", "version": "0.1.0"}



@app.get("/ready", tags=["system"])
def readiness(db: Session = Depends(get_db)) -> dict[str, str]:
    """Readiness check for the database dependency."""
    try:
        db.execute(text("SELECT 1"))
    except SQLAlchemyError:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database unavailable.",
        ) from None
    return {"status": "ready", "database": "ok"}


@app.get("/api/v1", tags=["system"])
async def api_root() -> dict[str, str]:
    return {"name": "HopeNest AI 2.0", "api_version": "v1", "status": "foundation"}


@app.middleware("http")
async def protect_staging_api(request, call_next):
    if settings.app_env.lower() == "production" and request.url.path not in {"/health", "/ready"}:
        username = settings.staging_basic_auth_user
        password = settings.staging_basic_auth_password
        if not username or not password:
            from starlette.responses import PlainTextResponse
            return PlainTextResponse("Staging access is not configured.", status_code=503)
        authorization = request.headers.get("authorization", "")
        supplied = ""
        try:
            if authorization.startswith("Basic "):
                supplied = base64.b64decode(authorization[6:], validate=True).decode("utf-8")
        except (ValueError, UnicodeDecodeError):
            supplied = ""
        if not hmac.compare_digest(supplied, f"{username}:{password}"):
            from starlette.responses import PlainTextResponse
            return PlainTextResponse(
                "Authentication required.",
                status_code=401,
                headers={"WWW-Authenticate": 'Basic realm="HopeNest AI staging", charset="UTF-8"'},
            )
    return await call_next(request)


@app.middleware("http")
async def add_security_headers(request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
    if settings.app_env.lower() == "production":
        response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
    return response
