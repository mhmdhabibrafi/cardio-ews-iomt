# Dockerfile for Python FastAPI Signal Processing Service
FROM python:3.11-slim
WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    && rm -rf /var/lib/apt/lists/*

COPY services/signal-service/requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt

COPY services/signal-service/ ./

EXPOSE 8001
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8001"]
