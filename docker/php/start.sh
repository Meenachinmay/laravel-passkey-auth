#!/bin/sh
# Boot script for the `app` container: install PHP deps, migrate, serve.
set -e

composer install --no-interaction --prefer-dist --no-progress
php artisan migrate --force

exec php artisan serve --host=0.0.0.0 --port=8000
