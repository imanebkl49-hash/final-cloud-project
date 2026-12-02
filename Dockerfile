# ---- University web application (Flask + gunicorn) ----
FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /app

# Install dependencies first (better build cache)
COPY backend/requirements.txt backend/requirements.txt
RUN pip install --no-cache-dir -r backend/requirements.txt

# Application code: Flask serves ../frontend, so keep the same folder layout
COPY backend/ backend/
COPY frontend/ frontend/

# Run as a non-root user
RUN useradd --create-home appuser
USER appuser

WORKDIR /app/backend
EXPOSE 5000

CMD ["gunicorn", "--bind", "0.0.0.0:5000", "--workers", "2", "app:app"]
