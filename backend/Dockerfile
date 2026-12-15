FROM python:3.12-slim-bookworm

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1

# Toolchains used by the sandbox runner: python, javascript (node), cpp (g++), java (javac/java), php.
# Kotlin's compiler is intentionally omitted: the JVM compiler needs far more than Render's 512 MB
# free instance has, so Kotlin exercises keep their reference-solution fallback grading.
RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        ca-certificates default-jdk-headless g++ nodejs php-cli \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

RUN useradd --create-home --shell /bin/sh appuser \
    && chown -R appuser:appuser /app
USER appuser

EXPOSE 8000

CMD ["sh", "-c", "python manage.py collectstatic --noinput && python manage.py migrate --noinput && python manage.py seed_content && exec daphne -b 0.0.0.0 -p ${PORT:-8000} config.asgi:application"]
