<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('visitor_requests', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('organization_id')->constrained()->restrictOnDelete();
            // Unguessable public reference (RQ- + 10 secure random characters); unique across organizations.
            $table->string('reference', 16)->unique('visitor_requests_reference_unique');
            $table->string('name', 120);
            // Normalized phone (digits with optional leading +); tracking matches on this exact value.
            $table->string('phone', 32);
            $table->string('area', 120)->nullable();
            $table->string('notes', 1000)->nullable();
            // Free-text request when the visitor did not pick catalog items.
            $table->string('custom', 160)->nullable();
            // Snapshot of requested catalog items: [{kind, id, code, name, quantity}].
            $table->jsonb('items')->default('[]');
            $table->string('status', 16)->default('new');
            $table->timestampsTz();
            $table->index(['organization_id', 'status', 'id'], 'visitor_requests_scope_status_idx');
            $table->index(['organization_id', 'phone'], 'visitor_requests_scope_phone_idx');
        });
        DB::statement("ALTER TABLE visitor_requests ADD CONSTRAINT visitor_requests_rules_check CHECK (status IN ('new','contacted','in_progress','completed','cancelled') AND jsonb_typeof(items) = 'array' AND jsonb_array_length(items) <= 20 AND (jsonb_array_length(items) > 0 OR custom IS NOT NULL))");
        foreach (['requests.read', 'requests.manage'] as $key) {
            DB::table('permissions')->insertOrIgnore(['key' => $key]);
            foreach (DB::table('roles')->where('key', 'owner')->pluck('id') as $role) {
                DB::table('role_permissions')->insertOrIgnore(['role_id' => $role, 'permission_key' => $key]);
            }
        }
    }

    public function down(): void
    {
        throw new RuntimeException('Forward-only visitor requests migration; use a reviewed recovery plan.');
    }
};
