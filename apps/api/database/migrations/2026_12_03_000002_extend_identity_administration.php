<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('organizations', function (Blueprint $table): void {
            $table->string('email', 254)->nullable();
            $table->string('phone', 40)->nullable();
            $table->string('address', 500)->nullable();
        });
        Schema::table('users', function (Blueprint $table): void {
            $table->boolean('must_change_password')->default(false);
        });
        Schema::table('audit_events', function (Blueprint $table): void {
            $table->string('resource_type', 32)->nullable();
            $table->unsignedBigInteger('resource_id')->nullable();
        });
        // Freeze the exact capability additions in this migration.
        foreach (['organization.profile.update', 'organization.branch.manage', 'identity.user.manage', 'identity.role.manage'] as $key) {
            DB::table('permissions')->insertOrIgnore(['key' => $key]);
            foreach (DB::table('roles')->where('key', 'owner')->pluck('id') as $role) {
                DB::table('role_permissions')->insertOrIgnore(['role_id' => $role, 'permission_key' => $key]);
            }
        }
    }

    public function down(): void
    {
        throw new RuntimeException('Forward-only identity administration migration; use a reviewed recovery plan.');
    }
};
