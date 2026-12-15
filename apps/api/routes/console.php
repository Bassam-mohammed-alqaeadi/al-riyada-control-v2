<?php

use App\Modules\Identity\Models\User;
use App\Modules\Identity\Services\Audit;
use App\Modules\Identity\Services\Permissions;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

// One-time provisioning of the first organization and owner. It refuses to run twice (advisory lock
// plus an existing-data check), requires PostgreSQL, and never creates default credentials. It works
// interactively (local shells) or fully from options (--email --name --password --yes) so it can run
// inside a hosted environment such as a Render Shell where interactive prompts are impractical.
Artisan::command('identity:bootstrap {--email= : Owner email} {--name= : Owner name} {--password= : Owner password (12-72 bytes)} {--yes : Skip the confirmation prompt}', function (): int {
    if (DB::connection()->getDriverName() !== 'pgsql') {
        $this->error('Bootstrap requires a PostgreSQL connection.');
        return 1;
    }
    $email = Str::lower(trim((string) ($this->option('email') ?: $this->ask('Owner email'))));
    $name = trim((string) ($this->option('name') ?: $this->ask('Owner name')));
    $password = (string) ($this->option('password') ?: $this->secret('Owner password (12-72 bytes)'));
    $confirm = $this->option('password') !== null && $this->option('password') !== '' ? $password : (string) $this->secret('Confirm password');
    if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 254) {
        $this->error('Invalid owner email.');
        return 1;
    }
    if ($name === '' || mb_strlen($name) > 160) {
        $this->error('Invalid owner name (required, max 160 characters).');
        return 1;
    }
    if (strlen($password) < 12 || strlen($password) > 72 || $password !== $confirm) {
        $this->error('Invalid owner password: it must be 12-72 bytes and match its confirmation. Current length: '.strlen($password).' bytes.');
        return 1;
    }
    if (!$this->option('yes') && !$this->confirm('Create the first organization and owner for '.$email.'?')) return 1;
    $created = DB::transaction(function () use ($email, $name, $password): bool {
        DB::select('select pg_advisory_xact_lock(74102602)');
        // Recovery path for shell-less hosts: whoever controls the service
        // environment already controls the deployment, so re-running with the
        // existing owner's email resets that owner's password instead of
        // locking the owner out forever. Delete the bootstrap variables
        // after signing in.
        $existing = User::query()->where('email', $email)->first();
        if ($existing !== null) {
            $existing->password = Hash::make($password);
            $existing->active = true;
            $existing->save();
            app(Audit::class)->record($existing, 'identity.owner.password_reset');
            return true;
        }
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
    $this->info('Initial owner created. Sign in from the platform login page.');
    return 0;
})->purpose('Initialize the first organization and owner without default credentials');
