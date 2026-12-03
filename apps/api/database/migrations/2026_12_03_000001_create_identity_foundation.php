<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('organizations', function (Blueprint $table): void {
            $table->id();
            $table->string('code', 64)->unique();
            $table->string('name', 160);
            $table->string('name_en', 160)->nullable();
            $table->string('currency_code', 3)->default('YER');
            $table->string('timezone', 64)->default('Asia/Aden');
            $table->boolean('active')->default(true);
            $table->timestampsTz();
        });
        Schema::create('branches', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('organization_id')->constrained()->restrictOnDelete();
            $table->string('code', 64);
            $table->string('name', 160);
            $table->boolean('active')->default(true);
            $table->timestampsTz();
            $table->unique(['organization_id', 'code']);
        });
        Schema::create('users', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('organization_id')->constrained()->restrictOnDelete();
            $table->string('name', 160);
            $table->string('email', 254)->unique();
            $table->string('password');
            $table->boolean('active')->default(true);
            $table->unsignedBigInteger('session_version')->default(1);
            $table->jsonb('preferences')->nullable();
            $table->rememberToken();
            $table->timestampsTz();
            $table->unique(['organization_id', 'id']);
        });
        Schema::create('roles', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('organization_id')->constrained()->restrictOnDelete();
            $table->string('key', 64);
            $table->string('name', 160);
            $table->timestampsTz();
            $table->unique(['organization_id', 'key']);
            $table->unique(['organization_id', 'id']);
        });
        Schema::create('permissions', function (Blueprint $table): void {
            $table->string('key', 120)->primary();
        });
        Schema::create('role_permissions', function (Blueprint $table): void {
            $table->foreignId('role_id')->constrained()->restrictOnDelete();
            $table->string('permission_key', 120);
            $table->foreign('permission_key')->references('key')->on('permissions')->restrictOnDelete();
            $table->primary(['role_id', 'permission_key']);
        });
        Schema::create('role_assignments', function (Blueprint $table): void {
            $table->foreignId('organization_id')->constrained()->restrictOnDelete();
            $table->unsignedBigInteger('user_id');
            $table->unsignedBigInteger('role_id');
            $table->foreign(['organization_id', 'user_id'])->references(['organization_id', 'id'])->on('users')->restrictOnDelete();
            $table->foreign(['organization_id', 'role_id'])->references(['organization_id', 'id'])->on('roles')->restrictOnDelete();
            $table->primary(['organization_id', 'user_id', 'role_id']);
            $table->index(['organization_id', 'role_id']);
        });
        Schema::create('audit_events', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('organization_id')->constrained()->restrictOnDelete();
            $table->unsignedBigInteger('actor_id');
            $table->foreign(['organization_id', 'actor_id'])->references(['organization_id', 'id'])->on('users')->restrictOnDelete();
            $table->string('action', 100);
            $table->timestampTz('occurred_at');
            $table->uuid('correlation_id')->unique();
            $table->index(['organization_id', 'occurred_at']);
        });
    }

    public function down(): void
    {
        if (!app()->environment('local', 'testing')) {
            throw new RuntimeException('Destructive identity rollback is not allowed outside local/testing.');
        }
        foreach (['audit_events', 'role_assignments', 'role_permissions', 'permissions', 'roles', 'users', 'branches', 'organizations'] as $table) {
            Schema::dropIfExists($table);
        }
    }
};
