<?php

use App\Modules\Identity\Models\User;
use App\Modules\Identity\Services\Audit;
use App\Modules\Identity\Services\Permissions;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

Artisan::command('identity:bootstrap {--pilot : Provision only the isolated pilot database}', function (): int {
    if (!app()->environment('local')) {
        $this->error('Initial owner bootstrap is limited to local environment until production provisioning is approved.');
        return 1;
    }
    if (DB::connection()->getDriverName() !== 'pgsql' || DB::selectOne('select current_database() as name')->name !== ($this->option('pilot') ? 'al_riyada_control_pilot' : 'al_riyada_control')) {
        $this->error('Unexpected database. Bootstrap refused.');
        return 1;
    }
    $email = Str::lower(trim((string) $this->ask('Owner email')));
    $name = trim((string) $this->ask('Owner name'));
    $password = (string) $this->secret('Owner password (12-72 bytes)');
    $confirm = (string) $this->secret('Confirm password');
    if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 254 || $name === '' || mb_strlen($name) > 160 || strlen($password) < 12 || strlen($password) > 72 || $password !== $confirm) {
        $this->error('Invalid owner details.');
        return 1;
    }
    if (!$this->confirm('Create the first organization and owner in '.($this->option('pilot') ? 'al_riyada_control_pilot' : 'al_riyada_control').'?')) return 1;
    $created = DB::transaction(function () use ($email, $name, $password): bool {
        DB::select('select pg_advisory_xact_lock(74102602)');
        if (DB::table('organizations')->exists() || DB::table('users')->exists()) return false;
        $now = now();
        $org = DB::table('organizations')->insertGetId(['code' => 'al_riyada', 'name' => 'الريادة كنترول', 'name_en' => 'Al-Riyada Control', 'created_at' => $now, 'updated_at' => $now]);
        DB::table('branches')->insert(['organization_id' => $org, 'code' => 'main', 'name' => 'الفرع الرئيسي', 'created_at' => $now, 'updated_at' => $now]);
        $user = new User(['name' => $name, 'email' => $email, 'password' => Hash::make($password)]);
        $user->organization_id = $org;
        $user->save();
        $role = DB::table('roles')->insertGetId(['organization_id' => $org, 'key' => 'owner', 'name' => 'مدير الشركة', 'created_at' => $now, 'updated_at' => $now]);
        foreach (Permissions::REGISTERED as $key) {
            DB::table('permissions')->insertOrIgnore(['key' => $key]);
            DB::table('role_permissions')->insert(['role_id' => $role, 'permission_key' => $key]);
        }
        DB::table('role_assignments')->insert(['organization_id' => $org, 'user_id' => $user->id, 'role_id' => $role]);
        app(Audit::class)->record($user, 'identity.owner.bootstrap');
        return true;
    });
    if (!$created) {
        $this->error('Identity already initialized; no changes made.');
        return 1;
    }
    $this->info('Initial local owner created.');
    return 0;
})->purpose('Initialize the first local organization and owner without default credentials');
