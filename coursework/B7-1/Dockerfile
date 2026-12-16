FROM ghcr.io/astral-sh/uv:0.9.26 AS uv
FROM python:3.13-slim

ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PATH="/app/.venv/bin:$PATH"
WORKDIR /app
COPY --from=uv /uv /usr/local/bin/uv
COPY pyproject.toml uv.lock ./
RUN uv sync --locked --no-dev && mkdir /app/data && chown 10001:10001 /app/data
COPY study_desk ./study_desk
RUN chmod -R a+rX ./study_desk
USER 10001:10001
EXPOSE 8000
CMD ["uvicorn", "study_desk.web:create_app", "--factory", "--host", "0.0.0.0"]
