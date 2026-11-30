FROM python:3.12-slim-bookworm
WORKDIR /app
ENV PYTHONUNBUFFERED=1 PYTHONDONTWRITEBYTECODE=1 MODEL_DIR=/opt/whisper
COPY requirements.txt fetch_model.py ./
RUN pip install --no-cache-dir -r requirements.txt && python fetch_model.py /opt/whisper
COPY server.py ./
COPY public/ ./public/
USER 10001:10001
EXPOSE 3000
CMD ["python", "server.py"]
