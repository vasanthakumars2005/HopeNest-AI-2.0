# API service

FastAPI service for HopeNest AI 2.0.

## Run locally

```bash
python -m venv .venv
# Windows: .venv\Scripts\activate
# macOS/Linux: source .venv/bin/activate
python -m pip install -e ".[dev]"
uvicorn app.main:app --reload --port 8000
```

## Checks

```bash
pytest
ruff check .
```

Interactive API documentation is available at http://localhost:8000/docs while the local server is running.

The current health endpoint checks the API process only. It does not verify database, queue or third-party service availability.
