FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    HOST=0.0.0.0 \
    PORT=8080

WORKDIR /workspace

COPY requirements.txt ./
COPY app ./app
COPY web ./web
COPY config ./config
COPY evidence ./evidence
COPY scripts ./scripts
COPY tests ./tests

RUN useradd --create-home --shell /bin/bash appuser \
    && mkdir -p /workspace/logs \
    && chown -R appuser:appuser /workspace

USER appuser

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
    CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8080/api/health', timeout=3)" || exit 1

CMD ["python", "-m", "app.server", "--host", "0.0.0.0", "--port", "8080"]
