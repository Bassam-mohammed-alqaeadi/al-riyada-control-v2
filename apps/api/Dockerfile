# syntax=docker/dockerfile:1
# Stage 1: Composer dependencies
FROM composer:2.8 AS composer
WORKDIR /app
COPY composer.json composer.lock ./
RUN composer install --no-dev --optimize-autoloader --no-interaction --prefer-dist --no-scripts

# Stage 2: PHP runtime
FROM php:8.2-cli-alpine AS runtime

# System dependencies for PostgreSQL PDO and PHP extensions
RUN apk add --no-cache \
    postgresql-dev \
    icu-dev \
    oniguruma-dev \
    libzip-dev \
    && docker-php-ext-install -j$(nproc) pdo_pgsql intl mbstring zip opcache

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

# Start Laravel on all interfaces, port from Render environment
CMD php artisan serve --host=0.0.0.0 --port=${PORT}