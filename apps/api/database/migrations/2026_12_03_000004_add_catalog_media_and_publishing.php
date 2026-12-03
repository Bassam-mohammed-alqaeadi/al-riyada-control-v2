<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('catalog_items', function (Blueprint $table): void {
            $table->text('description_en')->nullable();
            $table->timestampTz('published_at')->nullable();
            $table->unsignedBigInteger('published_by')->nullable();
            $table->unique(['organization_id', 'kind', 'id'], 'catalog_items_scope_unique');
            $table->foreign(['organization_id', 'published_by'], 'catalog_items_publisher_fk')
                ->references(['organization_id', 'id'])->on('users')->restrictOnDelete();
        });
        // The status vocabulary gains "published"; publication always carries its actor and timestamp.
        DB::statement('ALTER TABLE catalog_items DROP CONSTRAINT catalog_items_rules_check');
        DB::statement("ALTER TABLE catalog_items ADD CONSTRAINT catalog_items_rules_check CHECK (kind IN ('product','service','bundle') AND status IN ('draft','ready','published','archived') AND revision > 0 AND currency_code ~ '^[A-Z]{3}$' AND jsonb_typeof(attributes) = 'object' AND ((price_mode = 'fixed' AND amount IS NOT NULL AND amount >= 0) OR (price_mode = 'quote' AND amount IS NULL)) AND ((status = 'published') = (published_at IS NOT NULL)) AND ((published_at IS NULL) = (published_by IS NULL)))");
        Schema::create('catalog_media', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('organization_id')->constrained()->restrictOnDelete();
            $table->string('kind', 16);
            $table->unsignedBigInteger('item_id');
            $table->foreign(['organization_id', 'kind', 'item_id'], 'catalog_media_item_scope_fk')
                ->references(['organization_id', 'kind', 'id'])->on('catalog_items')->restrictOnDelete();
            $table->string('media_kind', 16);
            $table->string('source', 16);
            $table->string('path', 255)->nullable();
            $table->string('url', 500)->nullable();
            $table->string('mime_type', 120)->nullable();
            $table->unsignedBigInteger('size_bytes')->nullable();
            $table->string('title', 160)->nullable();
            $table->string('title_en', 160)->nullable();
            $table->unsignedSmallInteger('sort_order')->default(0);
            $table->unsignedBigInteger('created_by');
            $table->foreign(['organization_id', 'created_by'], 'catalog_media_creator_fk')
                ->references(['organization_id', 'id'])->on('users')->restrictOnDelete();
            $table->timestampsTz();
            $table->index(['organization_id', 'kind', 'item_id', 'sort_order', 'id'], 'catalog_media_item_idx');
        });
        DB::statement("ALTER TABLE catalog_media ADD CONSTRAINT catalog_media_rules_check CHECK (kind IN ('product','service','bundle') AND media_kind IN ('image','video','document') AND source IN ('upload','external') AND sort_order <= 1000 AND ((source = 'upload' AND path IS NOT NULL AND url IS NULL AND mime_type IS NOT NULL AND size_bytes IS NOT NULL) OR (source = 'external' AND url IS NOT NULL AND path IS NULL AND mime_type IS NULL AND size_bytes IS NULL)))");
    }

    public function down(): void
    {
        throw new RuntimeException('Forward-only catalog media and publishing migration; use a reviewed recovery plan.');
    }
};
