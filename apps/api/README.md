# API application
Laravel 12 / PHP / PostgreSQL. composer.lock is authoritative; use composer install.

Current code exposes health and readiness only. app/Http/Controllers contains cross-application health endpoints. For business features create app/Modules/<Domain> with Models, Controllers, Requests, Resources, Services and Policies only as needed; do not duplicate models in app/Models. Shared technical utilities go in app/Support when actually needed. Keep Laravel bootstrap, providers, configuration overrides, database migrations, factories, seeders, routes and tests in their conventional locations. Framework defaults are sufficient for the current health endpoints; publish/override configuration selectively.

Local: configure .env privately, php artisan serve --host=127.0.0.1 --port=8000; php artisan test. Health tests mock the connection; scripts/smoke-local.ps1 checks the real database. Never use the development database for destructive tests. Before M02 add fail-closed test database isolation and a real PostgreSQL integration test.
