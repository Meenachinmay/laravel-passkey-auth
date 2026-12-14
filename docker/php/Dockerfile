FROM php:8.5-cli-trixie

ARG UID=1000
ARG GID=1000

# System libs + PHP extensions Laravel / PostgreSQL / WebAuthn need
RUN apt-get update \
    && apt-get install -y --no-install-recommends git unzip libpq-dev libicu-dev libzip-dev libgmp-dev \
    && docker-php-ext-install -j"$(nproc)" pdo_pgsql pgsql intl zip bcmath gmp pcntl \
    && apt-get clean && rm -rf /var/lib/apt/lists/*

COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

# Run as a non-root user so files created in the bind mount aren't root-owned
RUN groupadd --gid "${GID}" app \
    && useradd --uid "${UID}" --gid "${GID}" --create-home --shell /bin/bash app

USER app
WORKDIR /var/www/html
