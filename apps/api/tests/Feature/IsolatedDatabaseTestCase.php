<?php

namespace Tests\Feature;

use App\Modules\Identity\Models\User;
use App\Modules\Identity\Services\Permissions;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

abstract class IsolatedDatabaseTestCase extends TestCase
{
    private bool $transactionStarted = false;

    protected function setUp(): void
    {
        parent::setUp();
        // No migrate:fresh or database truncation. Check the actual server database before any schema or data write.
        if (!app()->environment('testing') || DB::connection()->getDriverName() !== 'pgsql' ||
            DB::selectOne('select current_database() as name')->name !== 'al_riyada_control_test') {
            throw new \RuntimeException('Refusing identity tests outside the isolated PostgreSQL test database.');
        }
        $this->artisan('migrate', ['--force' => true])->assertSuccessful();
        DB::beginTransaction();
        $this->transactionStarted = true;
        config(['identity.enabled' => true, 'session.driver' => 'array', 'cache.default' => 'array']);
    }

    protected function tearDown(): void
    {
        if ($this->transactionStarted) DB::rollBack();
        parent::tearDown();
    }

    /** Create an organization with one user; the optional permissions become a single non-owner staff role. */
    protected function user(string $suffix, array $permissions = []): User
    {
        $org = DB::table('organizations')->insertGetId(['code' => 'test_'.$suffix, 'name' => 'Synthetic']);
        $user = new User(['name' => 'Synthetic', 'email' => $suffix.'@example.test', 'password' => Hash::make('Synthetic-pass-123')]);
        $user->organization_id = $org;
        $user->save();
        $user->refresh();
        if ($permissions) {
            $role = DB::table('roles')->insertGetId(['organization_id' => $org, 'key' => 'staff', 'name' => 'Staff']);
            foreach ($permissions as $key) {
                DB::table('permissions')->insertOrIgnore(['key' => $key]);
                DB::table('role_permissions')->insert(['role_id' => $role, 'permission_key' => $key]);
            }
            DB::table('role_assignments')->insert(['organization_id' => $org, 'user_id' => $user->id, 'role_id' => $role]);
        }
        return $user;
    }

    /** Add a non-owner staff member to an existing organization so that scoping stays testable. */
    protected function staff(User $owner, string $suffix, array $permissions): User
    {
        $user = new User(['name' => 'Synthetic', 'email' => $suffix.'@example.test', 'password' => Hash::make('Synthetic-pass-123')]);
        $user->organization_id = $owner->organization_id;
        $user->save();
        $user->refresh();
        $role = DB::table('roles')->insertGetId(['organization_id' => $owner->organization_id, 'key' => 'staff_'.$suffix, 'name' => 'Staff']);
        foreach ($permissions as $key) {
            DB::table('permissions')->insertOrIgnore(['key' => $key]);
            DB::table('role_permissions')->insert(['role_id' => $role, 'permission_key' => $key]);
        }
        DB::table('role_assignments')->insert(['organization_id' => $owner->organization_id, 'user_id' => $user->id, 'role_id' => $role]);
        return $user;
    }

    protected function asSession(User $user): self
    {
        return $this->actingAs($user, 'web')->withSession(['identity_version' => $user->session_version]);
    }

    protected function owner(string $suffix): User
    {
        $user = $this->user($suffix);
        $role = DB::table('roles')->insertGetId(['organization_id' => $user->organization_id, 'key' => 'owner', 'name' => 'Owner']);
        foreach (Permissions::REGISTERED as $key) {
            DB::table('permissions')->insertOrIgnore(['key' => $key]);
            DB::table('role_permissions')->insert(['role_id' => $role, 'permission_key' => $key]);
        }
        DB::table('role_assignments')->insert(['organization_id' => $user->organization_id, 'user_id' => $user->id, 'role_id' => $role]);
        return $user;
    }
}
