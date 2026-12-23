# EigenLab AI — full-stack container: React frontend + FastAPI backend, one port.
FROM node:22-slim AS frontend
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend ./
COPY datasets/vibration-eight.csv /app/datasets/vibration-eight.csv
RUN npm run build

FROM python:3.12-slim
WORKDIR /app
ENV PYTHONUNBUFFERED=1 \
    MPLCONFIGDIR=/tmp/matplotlib \
    XDG_CACHE_HOME=/tmp/.cache \
    PORT=8000
COPY backend/requirements.txt backend/requirements.txt
RUN pip install --no-cache-dir -r backend/requirements.txt
COPY backend backend
COPY datasets/vibration-eight.csv /app/datasets/vibration-eight.csv
COPY --from=frontend /app/frontend/dist frontend/dist
EXPOSE 8000
CMD ["sh", "-c", "python -m uvicorn main:app --app-dir backend --host 0.0.0.0 --port ${PORT:-8000}"]
