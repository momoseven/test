# --------- Backend Dockerfile ---------
# Run: docker build -t aurelienutrition-backend ./backend
FROM python:3.11-slim

WORKDIR /app

# System deps for bcrypt / cryptography wheels
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential gcc curl \
    && rm -rf /var/lib/apt/lists/*

# Python deps first (better layer caching)
COPY requirements.txt .
RUN pip install --no-cache-dir --upgrade pip && \
    pip install --no-cache-dir -r requirements.txt

# Application code
COPY . .

EXPOSE 8001

# Healthcheck hits the root /api/ route
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
    CMD curl -fsS http://localhost:8001/api/ || exit 1

# Production: 2 workers is enough for a single-cabinet workload
CMD ["uvicorn", "server:app", "--host", "0.0.0.0", "--port", "8001", "--workers", "2"]
