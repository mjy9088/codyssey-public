import logging
import sqlite3
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from pathlib import Path
from time import time
from typing import Annotated

import httpx
from fastapi import Cookie, Depends, FastAPI, HTTPException, Query, Request, Response
from fastapi.exceptions import RequestValidationError
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from . import auth
from .chat import MAX_QUESTION, answer_question, validated_question
from .config import Settings
from .provider import ChatProvider, ModelTimeout, ModelUnavailable
from .store import Store, Turn, User

COOKIE = "study_desk_session"
WEB = Path(__file__).resolve().parent / "static"
log = logging.getLogger("uvicorn.error").getChild("study_desk")


class Credentials(BaseModel):
    username: Annotated[str, Field(min_length=3, max_length=32, pattern=r"^[a-zA-Z0-9_]+$")]
    password: Annotated[str, Field(min_length=12, max_length=128)]


class Question(BaseModel):
    question: Annotated[str, Field(max_length=MAX_QUESTION)]


def require_json(request: Request) -> None:
    # Cross-origin HTML forms cannot submit this media type; no CORS reads/writes are granted.
    content_type = request.headers.get("content-type", "").partition(";")[0]
    if content_type.strip().lower() != "application/json":
        raise HTTPException(415, "Send JSON with Content-Type: application/json.")


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings if settings is not None else Settings.from_env()
    store = Store(settings.database)

    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncIterator[None]:
        store.initialize()
        headers = {"Authorization": f"Bearer {settings.model_key}"} if settings.model_key else {}
        # ChatProvider applies the configured wall-clock deadline, including cold starts.
        async with httpx.AsyncClient(headers=headers, timeout=None, trust_env=False) as client:
            app.state.model = ChatProvider(
                client, settings.model_url, settings.model_name, settings.model_timeout
            )
            yield

    app = FastAPI(title="Study Desk", lifespan=lifespan, docs_url=None, redoc_url=None)
    app.mount("/static", StaticFiles(directory=WEB), name="static")

    @app.middleware("http")
    async def browser_headers(request: Request, call_next):
        response = await call_next(request)
        if request.url.path.startswith("/api/"):
            response.headers["Cache-Control"] = "no-store"
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["Content-Security-Policy"] = (
            "default-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'"
        )
        return response

    @app.exception_handler(RequestValidationError)
    async def invalid_request(_request: Request, _exc: RequestValidationError) -> JSONResponse:
        # Validation diagnostics can contain the submitted password or question.
        return JSONResponse({"detail": "Check the request fields and their lengths."}, 422)

    @app.exception_handler(sqlite3.Error)
    async def unavailable_store(_request: Request, exc: sqlite3.Error) -> JSONResponse:
        log.warning("storage_unavailable reason=%s", type(exc).__name__)
        return JSONResponse({"detail": "Storage is unavailable. Try again later."}, 503)

    def authenticated_user(token: Annotated[str | None, Cookie(alias=COOKIE)] = None) -> User:
        if token and len(token) == 43:
            if user := store.session_user(auth.token_digest(token), int(time())):
                return user
        raise HTTPException(401, "Sign in to continue.")

    @app.get("/", include_in_schema=False)
    async def index() -> FileResponse:
        return FileResponse(WEB / "index.html")

    @app.post("/api/register", status_code=201, dependencies=[Depends(require_json)])
    def register(data: Credentials) -> dict[str, str]:
        username = auth.normalize_username(data.username)
        if not store.add_user(username, *auth.password_record(data.password)):
            raise HTTPException(409, "That username is taken.")
        return {"username": username}

    @app.post("/api/login", dependencies=[Depends(require_json)])
    def login(
        data: Credentials,
        response: Response,
        previous: Annotated[str | None, Cookie(alias=COOKIE)] = None,
    ) -> User:
        credentials = store.credentials(auth.normalize_username(data.username))
        if not auth.valid_password(data.password, credentials[1] if credentials else None):
            raise HTTPException(401, "Incorrect username or password.")
        assert credentials is not None
        user = credentials[0]
        if previous and len(previous) == 43:
            store.drop_session(auth.token_digest(previous))
        token = auth.new_session_token()
        now = int(time())
        store.create_session(auth.token_digest(token), user.id, now, now + auth.SESSION_SECONDS)
        response.set_cookie(
            COOKIE,
            token,
            max_age=auth.SESSION_SECONDS,
            httponly=True,
            secure=settings.secure_cookie,
            samesite="strict",
        )
        return user

    @app.post("/api/logout", status_code=204, dependencies=[Depends(require_json)])
    def logout(token: Annotated[str | None, Cookie(alias=COOKIE)] = None) -> Response:
        if token and len(token) == 43:
            store.drop_session(auth.token_digest(token))
        response = Response(status_code=204)
        response.delete_cookie(
            COOKIE, httponly=True, secure=settings.secure_cookie, samesite="strict"
        )
        return response

    @app.get("/api/me")
    def me(user: Annotated[User, Depends(authenticated_user)]) -> User:
        return user

    @app.get("/api/history")
    def history(
        user: Annotated[User, Depends(authenticated_user)],
        limit: Annotated[int, Query(ge=1, le=50)] = 20,
        before: Annotated[int | None, Query(gt=0, le=2**63 - 1)] = None,
    ) -> list[Turn]:
        return store.turns(user.id, limit, before)

    @app.post("/api/chat", status_code=201, dependencies=[Depends(require_json)])
    async def chat(
        request: Request, data: Question, user: Annotated[User, Depends(authenticated_user)]
    ) -> Turn:
        try:
            question = validated_question(data.question)
        except ValueError as exc:
            raise HTTPException(422, str(exc)) from exc
        try:
            return await answer_question(store, request.app.state.model, user.id, question)
        except ModelTimeout as exc:
            raise HTTPException(504, "The model took too long. Try again shortly.") from exc
        except ModelUnavailable as exc:
            raise HTTPException(
                502, "The model did not return an answer. Try again shortly."
            ) from exc

    return app
