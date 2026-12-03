<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('catalog_types', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('organization_id')->constrained()->restrictOnDelete();
            $table->string('kind', 16);
            $table->string('key', 64);
            $table->string('name', 160);
            $table->unsignedInteger('version')->default(1);
            $table->jsonb('definition');
            $table->timestampsTz();
            $table->unique(['organization_id', 'kind', 'key', 'version'], 'catalog_types_key_unique');
            $table->unique(['organization_id', 'kind', 'id'], 'catalog_types_scope_unique');
        });
        Schema::create('catalog_items', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('organization_id')->constrained()->restrictOnDelete();
            $table->string('kind', 16);
            $table->unsignedBigInteger('type_id');
            $table->foreign(['organization_id','kind','type_id'], 'catalog_items_type_scope_fk')->references(['organization_id','kind','id'])->on('catalog_types')->restrictOnDelete();
            $table->string('code', 64);
            $table->string('name', 160);
            $table->string('name_en', 160)->nullable();
            $table->string('category', 120)->nullable();
            $table->text('description')->nullable();
            $table->string('price_mode', 16);
            $table->decimal('amount', 14, 2)->nullable();
            $table->string('currency_code', 3);
            $table->string('status', 16)->default('draft');
            $table->jsonb('attributes');
            $table->unsignedInteger('revision')->default(1);
            $table->timestampsTz();
            $table->unique(['organization_id','kind','code']);
            $table->index(['organization_id','kind','status','id'], 'catalog_items_scope_status_idx');
        });
        DB::statement("ALTER TABLE catalog_types ADD CONSTRAINT catalog_types_kind_check CHECK (kind IN ('product','service','bundle') AND version > 0 AND jsonb_typeof(definition) = 'object')");
        DB::statement("ALTER TABLE catalog_items ADD CONSTRAINT catalog_items_rules_check CHECK (kind IN ('product','service','bundle') AND status IN ('draft','ready','archived') AND revision > 0 AND currency_code ~ '^[A-Z]{3}$' AND jsonb_typeof(attributes) = 'object' AND ((price_mode = 'fixed' AND amount IS NOT NULL AND amount >= 0) OR (price_mode = 'quote' AND amount IS NULL)))");
        foreach (['catalog.read','catalog.manage'] as $key) {
            DB::table('permissions')->insertOrIgnore(['key' => $key]);
            foreach (DB::table('roles')->where('key', 'owner')->pluck('id') as $role) {
                DB::table('role_permissions')->insertOrIgnore(['role_id' => $role, 'permission_key' => $key]);
            }
        }
    }
    public function down(): void
    {
        throw new RuntimeException('Forward-only catalog migration; use a reviewed recovery plan.');
    }
};
