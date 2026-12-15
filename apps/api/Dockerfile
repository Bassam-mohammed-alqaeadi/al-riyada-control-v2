# syntax=docker/dockerfile:1
# Stage 1: Composer dependencies
FROM composer:2.8 AS composer
WORKDIR /app
COPY composer.json composer.lock ./
RUN composer install --no-dev --optimize-autoloader --no-interaction --prefer-dist --no-scripts

# Stage 2: PHP runtime
FROM php:8.4-cli-alpine AS runtime

# System dependencies for PostgreSQL PDO and PHP extensions
RUN apk add --no-cache \
    postgresql-dev \
    icu-dev \
    oniguruma-dev \
    libzip-dev \
    && docker-php-ext-install -j$(nproc) pdo_pgsql intl mbstring zip bcmath pcntl opcache

# PHP production configuration
RUN { \
    echo "opcache.enable=1"; \
    echo "opcache.memory_consumption=128"; \
    echo "opcache.interned_strings_buffer=8"; \
    echo "opcache.max_accelerated_files=4000"; \
    echo "opcache.validate_timestamps=0"; \
    } > /usr/local/etc/php/conf.d/opcache.ini

WORKDIR /var/www/html

# Copy Composer vendor from builder
COPY --from=composer /app/vendor ./vendor

# Copy application source (build context is apps/api/; .env is excluded by .dockerignore)
COPY . ./

# Ensure required storage directories exist and are writable
RUN mkdir -p storage/framework/cache/data storage/framework/sessions storage/framework/views storage/framework/testing storage/logs storage/app/public \
    && chown -R www-data:www-data storage bootstrap/cache \
    && chmod -R 775 storage bootstrap/cache

# Run as non-root user
USER www-data

# Expose the port Render provides via $PORT
EXPOSE 8000

# Graceful shutdown signal
STOPSIGNAL SIGTERM

# The built-in server is single-threaded by default; a few workers keep one slow request
# from blocking every other request (Linux only, which the hosted runtime is).
ENV PHP_CLI_SERVER_WORKERS=4

# Discover packages (the builder stage skipped composer scripts), create/update the database
# tables, then serve on all interfaces. Migrations run on every start so a fresh hosted
# database works without a manual shell step; they are idempotent. The port comes from the
# host environment (Render sets $PORT) and defaults to 8000 for a plain local container run.
# Optional one-time owner bootstrap for hosts without shell access: set
# OWNER_BOOTSTRAP_EMAIL / OWNER_BOOTSTRAP_NAME / OWNER_BOOTSTRAP_PASSWORD in the
# service environment, redeploy once, then delete those variables. The command
# refuses to run twice, so leaving them set cannot create a second owner.
CMD php artisan package:discover --ansi && php artisan migrate --force && \
    if [ -n "$OWNER_BOOTSTRAP_EMAIL" ]; then echo "OWNER_BOOTSTRAP: creating owner account for $OWNER_BOOTSTRAP_EMAIL"; php artisan identity:bootstrap --email="$OWNER_BOOTSTRAP_EMAIL" --name="${OWNER_BOOTSTRAP_NAME:-Owner}" --password="$OWNER_BOOTSTRAP_PASSWORD" --yes && echo "OWNER_BOOTSTRAP: done" || echo "OWNER_BOOTSTRAP: FAILED (see error above; password must be 12-72 bytes)"; else echo "OWNER_BOOTSTRAP: skipped, OWNER_BOOTSTRAP_EMAIL is not set"; fi && \
    php artisan serve --host=0.0.0.0 --port=${PORT:-8000}