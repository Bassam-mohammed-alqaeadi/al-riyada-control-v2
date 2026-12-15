<?php

use App\Modules\Identity\Models\User;
use App\Modules\Identity\Services\Audit;
use App\Modules\Identity\Services\Permissions;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

// One-time provisioning. Startup may supply secrets via the host environment,
// never as command arguments. Recovery is a separate, interactive shell action.
Artisan::command('identity:bootstrap {--email= : Owner email} {--name= : Owner name} {--from-env : Read OWNER_BOOTSTRAP_* from the process environment} {--yes : Skip confirmation}', function (): int {
    if (DB::connection()->getDriverName() !== 'pgsql') {
        $this->error('Bootstrap requires a PostgreSQL connection.');
        return 1;
    }
    if ($this->option('from-env')) {
        if (!$this->option('yes') || $this->option('email') !== null || $this->option('name') !== null) {
            $this->error('Environment provisioning requires --yes and no email/name options.');
            return 1;
        }
        $email = Str::lower(trim((string) getenv('OWNER_BOOTSTRAP_EMAIL')));
        $name = trim((string) (getenv('OWNER_BOOTSTRAP_NAME') ?: 'Owner'));
        $password = (string) getenv('OWNER_BOOTSTRAP_PASSWORD');
        $confirm = $password;
    } else {
        if (!$this->input->isInteractive()) {
            $this->error('Interactive shell required, or use --from-env --yes for initial provisioning.');
            return 1;
        }
        $email = Str::lower(trim((string) ($this->option('email') ?: $this->ask('Owner email'))));
        $name = trim((string) ($this->option('name') ?: $this->ask('Owner name')));
        $password = (string) $this->secret('Owner password (12-72 bytes)');
        $confirm = (string) $this->secret('Confirm password');
    }
    if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 254) {
        $this->error('Invalid owner email.');
        return 1;
    }
    if ($name === '' || mb_strlen($name) > 160) {
        $this->error('Invalid owner name (required, max 160 characters).');
        return 1;
    }
    if (strlen($password) < 12 || strlen($password) > 72 || $password !== $confirm) {
        $this->error('Invalid owner password: it must be 12-72 bytes and match its confirmation.');
        return 1;
    }
    if (!$this->option('yes') && !$this->confirm('Create the first organization and owner?')) return 1;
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
    $this->info('Initial owner created. Sign in from the platform login page.');
    return 0;
})->purpose('Initialize the first organization and owner without default credentials');


// Deliberate one-time recovery for an existing active owner by a trusted
// service-shell operator. Never called from container startup or environment flags.
Artisan::command('identity:recover-owner {email : Existing owner email}', function (): int {
    if (DB::connection()->getDriverName() !== 'pgsql' || !$this->input->isInteractive()) {
        $this->error('Recovery requires an interactive PostgreSQL service shell.');
        return 1;
    }
    $email = Str::lower(trim((string) $this->argument('email')));
    if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 254) {
        $this->error('Invalid owner email.');
        return 1;
    }
    $password = (string) $this->secret('Temporary owner password (12-72 bytes)');
    $confirmation = (string) $this->secret('Confirm temporary password');
    if (strlen($password) < 12 || strlen($password) > 72 || $password !== $confirmation) {
        $this->error('Invalid temporary password or confirmation.');
        return 1;
    }
    if (!$this->confirm('Recover this active owner and invalidate all existing sessions?')) return 1;

    $recovered = DB::transaction(function () use ($email, $password): bool {
        DB::select('select pg_advisory_xact_lock(74102602)');
        $candidate = User::query()->where('email', $email)->first();
        if (!$candidate) return false;
        // Same lock order as identity administration: organization, then user.
        $organization = DB::table('organizations')->where('id', $candidate->organization_id)->lockForUpdate()->first();
        $owner = User::query()->whereKey($candidate->id)->lockForUpdate()->first();
        if (!$organization || !$organization->active || !$owner || !$owner->active ||
            $owner->organization_id !== $candidate->organization_id || $owner->email !== $email ||
            !app(Permissions::class)->isOwner($owner) || Hash::check($password, $owner->password)) return false;

        $owner->password = Hash::make($password);
        $owner->session_version++;
        $owner->must_change_password = true;
        $owner->setRememberToken(null);
        $owner->save();
        app(Audit::class)->record($owner, 'identity.owner.password_reset');
        return true;
    });
    if (!$recovered) {
        $this->error('Recovery refused. No account was changed.');
        return 1;
    }
    $this->info('Owner recovery completed. Sign in and change the temporary password.');
    return 0;
})->purpose('Recover an active owner from a trusted interactive shell');
