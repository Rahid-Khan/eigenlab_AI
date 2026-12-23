# EigenLab AI — local classroom container (bind published port to 127.0.0.1)
FROM node:22-slim AS frontend
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend ./
COPY datasets/vibration-eight.csv /app/datasets/vibration-eight.csv
RUN npm run build

FROM python:3.12-slim
WORKDIR /app
COPY backend/requirements.txt backend/requirements.txt
RUN pip install --no-cache-dir -r backend/requirements.txt
COPY backend backend
COPY datasets/vibration-eight.csv /app/datasets/vibration-eight.csv
COPY --from=frontend /app/frontend/dist frontend/dist
EXPOSE 8000
CMD ["python", "-m", "uvicorn", "main:app", "--app-dir", "backend", "--host", "0.0.0.0", "--port", "8000"]
