<?php

namespace Tests\Feature;

use App\Modules\Identity\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

final class IdentityTest extends TestCase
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

    private function user(string $suffix, bool $grant = false): User
    {
        $org = DB::table('organizations')->insertGetId(['code' => 'test_'.$suffix, 'name' => 'Synthetic']);
        $user = new User(['name' => 'Synthetic', 'email' => $suffix.'@example.test', 'password' => Hash::make('Synthetic-pass-123')]);
        $user->organization_id = $org;
        $user->save();
        $user->refresh();
        if ($grant) {
            $role = DB::table('roles')->insertGetId(['organization_id' => $org, 'key' => 'reader', 'name' => 'Reader']);
            DB::table('permissions')->insertOrIgnore(['key' => 'identity.user.read']);
            DB::table('role_permissions')->insert(['role_id' => $role, 'permission_key' => 'identity.user.read']);
            DB::table('role_assignments')->insert(['organization_id' => $org, 'user_id' => $user->id, 'role_id' => $role]);
        }
        return $user;
    }

    private function asSession(User $user): self
    {
        return $this->actingAs($user, 'web')->withSession(['identity_version' => $user->session_version]);
    }

    public function test_disabled_pilot_and_guest_are_denied(): void
    {
        config(['identity.enabled' => false]);
        $this->getJson('/api/v1/auth/me')->assertNotFound();
        config(['identity.enabled' => true]);
        $this->getJson('/api/v1/auth/me')->assertUnauthorized();
    }

    public function test_login_and_profile_do_not_expose_credentials(): void
    {
        $user = $this->user('login');
        $this->postJson('/api/v1/auth/login', ['email' => $user->email, 'password' => 'incorrect'])->assertUnauthorized();
        $this->postJson('/api/v1/auth/login', ['email' => $user->email, 'password' => 'Synthetic-pass-123'])->assertOk();
        $this->assertAuthenticatedAs($user, 'web');
        $this->getJson('/api/v1/auth/me')->assertOk()->assertJsonPath('data.email', $user->email)->assertJsonMissingPath('data.password');
        $this->assertDatabaseHas('audit_events', ['actor_id' => $user->id, 'action' => 'identity.session.login']);
    }

    public function test_scoped_permissions_and_no_cross_organization_users(): void
    {
        $reader = $this->user('reader', true);
        $other = $this->user('other');
        $this->asSession($reader)->getJson('/api/v1/identity/users?organization_id='.$other->organization_id)
            ->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.email', $reader->email)->assertJsonMissingPath('data.0.password');
        $this->getJson('/api/v1/identity/audit')->assertForbidden();
        DB::table('role_assignments')->where('user_id', $reader->id)->delete();
        $this->getJson('/api/v1/identity/users')->assertForbidden();
    }

    public function test_preferences_are_allowlisted_and_stale_sessions_rejected(): void
    {
        $user = $this->user('prefs');
        $prefs = ['theme' => 'dark', 'density' => 'compact', 'motion' => 'system', 'sidebarCollapsed' => false, 'searchHistory' => true, 'searchSuggestions' => true];
        $this->asSession($user)->patchJson('/api/v1/profile/preferences', ['preferences' => $prefs + ['admin' => true]])->assertUnprocessable();
        $this->patchJson('/api/v1/profile/preferences', ['preferences' => $prefs])->assertOk()->assertJsonPath('data.preferences.theme', 'dark');
        $this->assertSame('dark', $user->fresh()->preferences['theme']);
        $this->withSession(['identity_version' => 0])->getJson('/api/v1/auth/me')->assertUnauthorized();
    }

    public function test_password_change_and_logout(): void
    {
        $user = $this->user('password');
        $this->asSession($user)->postJson('/api/v1/profile/password', ['current_password' => 'wrong', 'password' => 'Another-pass-123', 'password_confirmation' => 'Another-pass-123'])->assertUnprocessable();
        $this->postJson('/api/v1/profile/password', ['current_password' => 'Synthetic-pass-123', 'password' => 'Another-pass-123', 'password_confirmation' => 'Another-pass-123'])->assertOk();
        $this->assertTrue(Hash::check('Another-pass-123', $user->fresh()->password));
        $this->assertSame(2, $user->fresh()->session_version);
        // Refresh the test guard, which retains a model instance across requests.
        $this->asSession($user->fresh())->postJson('/api/v1/auth/logout')->assertOk();
        $this->assertGuest('web');
    }
    public function test_disabled_accounts_and_organizations_cannot_continue(): void
    {
        $user = $this->user('inactive', true);
        $user->active = false;
        $user->save();
        $this->asSession($user)->getJson('/api/v1/auth/me')->assertUnauthorized();
        $user->active = true;
        $user->save();
        DB::table('organizations')->where('id', $user->organization_id)->update(['active' => false]);
        $this->asSession($user)->getJson('/api/v1/auth/me')->assertUnauthorized();
    }

    public function test_database_rejects_cross_organization_role_assignment(): void
    {
        $a = $this->user('grant_a', true);
        $b = $this->user('grant_b');
        $role = DB::table('roles')->where('organization_id', $a->organization_id)->value('id');
        // Nested transaction creates a PostgreSQL savepoint for the expected constraint failure.
        try {
            DB::transaction(fn () => DB::table('role_assignments')->insert([
                'organization_id' => $b->organization_id, 'user_id' => $b->id, 'role_id' => $role,
            ]));
            $this->fail('Cross-organization grant was accepted.');
        } catch (\Illuminate\Database\QueryException $exception) {
            $this->assertSame('23503', (string) $exception->getCode());
        }
    }

    private function owner(string $suffix): User
    {
        $user = $this->user($suffix);
        $role = DB::table('roles')->insertGetId(['organization_id' => $user->organization_id, 'key' => 'owner', 'name' => 'Owner']);
        foreach (\App\Modules\Identity\Services\Permissions::REGISTERED as $key) {
            DB::table('permissions')->insertOrIgnore(['key' => $key]);
            DB::table('role_permissions')->insert(['role_id' => $role, 'permission_key' => $key]);
        }
        DB::table('role_assignments')->insert(['organization_id' => $user->organization_id, 'user_id' => $user->id, 'role_id' => $role]);
        return $user;
    }

    public function test_company_and_branches_are_owner_managed_and_audited(): void
    {
        $owner = $this->owner('company_admin');
        $this->asSession($owner);
        $profile = ['name' => 'Updated', 'currency_code' => 'YER', 'timezone' => 'Asia/Aden', 'phone' => 'Synthetic', 'current_password' => 'Synthetic-pass-123'];
        $this->patchJson('/api/v1/organization', $profile)->assertOk()->assertJsonPath('data.name', 'Updated');
        $first = $this->postJson('/api/v1/organization/branches', ['code' => 'main', 'name' => 'Main', 'current_password' => 'Synthetic-pass-123'])->assertCreated()->json('data.id');
        $this->patchJson('/api/v1/organization/branches/'.$first, ['name' => 'Main', 'active' => false, 'current_password' => 'Synthetic-pass-123'])->assertUnprocessable();
        $this->postJson('/api/v1/organization/branches', ['code' => 'second', 'name' => 'Second', 'current_password' => 'Synthetic-pass-123'])->assertCreated();
        $this->patchJson('/api/v1/organization/branches/'.$first, ['name' => 'Main', 'active' => false, 'current_password' => 'Synthetic-pass-123'])->assertOk();
        $this->getJson('/api/v1/organization/branches')->assertOk()->assertJsonCount(2, 'data');
        $this->assertDatabaseHas('audit_events', ['actor_id' => $owner->id, 'action' => 'organization.branch.update', 'resource_type' => 'branch', 'resource_id' => $first]);
    }

    public function test_owner_can_create_staff_but_temporary_password_blocks_access(): void
    {
        $owner = $this->owner('staff_admin');
        $this->asSession($owner);
        $role = $this->postJson('/api/v1/identity/roles', ['key' => 'reader', 'name' => 'Reader', 'permissions' => ['identity.user.read'], 'current_password' => 'Synthetic-pass-123'])->assertCreated()->json('data.id');
        $created = $this->postJson('/api/v1/identity/users', ['name' => 'New staff', 'email' => 'NEW@example.test', 'password' => 'Temporary-pass-456', 'password_confirmation' => 'Temporary-pass-456', 'role_ids' => [$role], 'current_password' => 'Synthetic-pass-123'])
            ->assertCreated()->assertJsonPath('data.email', 'new@example.test')->assertJsonMissingPath('data.password')->json('data.id');
        $staff = User::query()->findOrFail($created);
        $this->assertTrue($staff->must_change_password);
        $this->asSession($staff)->getJson('/api/v1/identity/users')->assertForbidden()->assertJsonPath('error.code', 'PASSWORD_CHANGE_REQUIRED');
        $this->getJson('/api/v1/auth/me')->assertOk()->assertJsonPath('data.must_change_password', true);
        $this->postJson('/api/v1/profile/password', ['current_password' => 'Temporary-pass-456', 'password' => 'Personal-pass-789', 'password_confirmation' => 'Personal-pass-789'])->assertOk();
        $this->asSession($staff->fresh())->getJson('/api/v1/identity/users')->assertOk();
        $this->assertFalse($staff->fresh()->must_change_password);
    }

    public function test_owner_role_and_account_cannot_be_modified_or_delegated(): void
    {
        $owner = $this->owner('protected_owner');
        $role = DB::table('roles')->where('organization_id', $owner->organization_id)->where('key', 'owner')->value('id');
        $this->asSession($owner);
        $this->patchJson('/api/v1/identity/roles/'.$role, ['name' => 'Changed', 'permissions' => [], 'current_password' => 'Synthetic-pass-123'])->assertForbidden();
        $this->patchJson('/api/v1/identity/users/'.$owner->id, ['name' => 'Changed', 'email' => $owner->email, 'role_ids' => [], 'active' => false, 'current_password' => 'Synthetic-pass-123'])->assertForbidden();
        $this->postJson('/api/v1/identity/roles', ['key' => 'owner_copy', 'name' => 'Copy', 'permissions' => ['identity.role.manage'], 'current_password' => 'Synthetic-pass-123'])->assertUnprocessable();
        $this->postJson('/api/v1/identity/users', ['name' => 'Copy', 'email' => 'copy@example.test', 'password' => 'Temporary-pass-456', 'password_confirmation' => 'Temporary-pass-456', 'role_ids' => [$role], 'current_password' => 'Synthetic-pass-123'])->assertUnprocessable();
        $this->assertDatabaseMissing('users', ['email' => 'copy@example.test']);
        $this->assertTrue($owner->fresh()->active);
    }

    public function test_admin_mutations_require_owner_password_and_scope(): void
    {
        $owner = $this->owner('admin_scope');
        $other = $this->owner('other_scope');
        $reader = $this->user('unprivileged', true);
        $payload = ['name' => 'Edited', 'email' => $other->email, 'role_ids' => [], 'active' => false, 'current_password' => 'Synthetic-pass-123'];
        $this->asSession($owner)->patchJson('/api/v1/identity/users/'.$other->id, $payload)->assertNotFound();
        $this->postJson('/api/v1/identity/roles', ['key' => 'test', 'name' => 'Test', 'permissions' => [], 'current_password' => 'wrong'])->assertUnprocessable();
        $this->asSession($reader)->postJson('/api/v1/identity/roles', ['key' => 'test', 'name' => 'Test', 'permissions' => [], 'current_password' => 'Synthetic-pass-123'])->assertForbidden();
        $this->assertTrue($other->fresh()->active);
    }

    public function test_user_disable_revokes_existing_session_and_role_update_revokes_permission(): void
    {
        $owner = $this->owner('revocation_owner');
        $this->asSession($owner);
        $role = $this->postJson('/api/v1/identity/roles', ['key' => 'reader', 'name' => 'Reader', 'permissions' => ['identity.user.read'], 'current_password' => 'Synthetic-pass-123'])->assertCreated()->json('data.id');
        $id = $this->postJson('/api/v1/identity/users', ['name' => 'Staff', 'email' => 'revoke@example.test', 'password' => 'Temporary-pass-456', 'password_confirmation' => 'Temporary-pass-456', 'role_ids' => [$role], 'current_password' => 'Synthetic-pass-123'])->assertCreated()->json('data.id');
        $staff = User::query()->findOrFail($id);
        $staff->must_change_password = false;
        $staff->save();
        $this->asSession($staff)->getJson('/api/v1/identity/users')->assertOk();
        $this->asSession($owner)->patchJson('/api/v1/identity/roles/'.$role, ['name' => 'Reader', 'permissions' => [], 'current_password' => 'Synthetic-pass-123'])->assertOk();
        $this->asSession($staff)->getJson('/api/v1/identity/users')->assertForbidden();
        $this->asSession($owner)->patchJson('/api/v1/identity/users/'.$id, ['name' => 'Staff', 'email' => $staff->email, 'role_ids' => [$role], 'active' => false, 'current_password' => 'Synthetic-pass-123'])->assertOk();
        $this->assertSame($staff->session_version + 1, $staff->fresh()->session_version);
        $this->asSession($staff->fresh())->withSession(['identity_version' => $staff->session_version])->getJson('/api/v1/auth/me')->assertUnauthorized();
    }
    public function test_catalog_type_and_item_validation_revision_and_audit(): void
    {
        $owner = $this->owner('catalog_owner');
        $this->asSession($owner);
        $type = $this->postJson('/api/v1/catalog/product/types', ['key'=>'equipment','name'=>'Equipment','fields'=>[
            ['key'=>'warranty','label'=>'Warranty','kind'=>'integer','required'=>true],
            ['key'=>'available','label'=>'Available','kind'=>'boolean','required'=>true],
        ],'current_password'=>'Synthetic-pass-123'])->assertCreated()->json('data.id');
        $payload = ['type_id'=>$type,'code'=>'sample-1','name'=>'Synthetic item','price_mode'=>'fixed','amount'=>'1200.50','status'=>'draft','attributes'=>['warranty'=>0,'available'=>false],'current_password'=>'Synthetic-pass-123'];
        $this->postJson('/api/v1/catalog/product/items', array_replace($payload,['attributes'=>['warranty'=>'0','available'=>false]]))->assertUnprocessable();
        $this->postJson('/api/v1/catalog/product/items', array_replace($payload,['amount'=>'-1']))->assertUnprocessable();
        $id = $this->postJson('/api/v1/catalog/product/items',$payload)->assertCreated()->assertJsonPath('data.attributes.available',false)->assertJsonPath('data.currency_code','YER')->assertJsonPath('data.amount','1200.50')->json('data.id');
        $this->getJson('/api/v1/catalog/product/items?q=SAMPLE&status=draft')->assertOk()->assertJsonCount(1,'data');
        $this->patchJson('/api/v1/catalog/product/items/'.$id, array_replace($payload,['revision'=>1,'status'=>'ready']))->assertOk()->assertJsonPath('data.revision',2);
        $this->patchJson('/api/v1/catalog/product/items/'.$id, $payload+['revision'=>1])->assertConflict();
        $this->assertDatabaseHas('audit_events',['actor_id'=>$owner->id,'action'=>'catalog.item.update','resource_type'=>'catalog_item','resource_id'=>$id]);
    }

    public function test_catalog_is_scoped_and_rejects_invalid_definitions(): void
    {
        $owner = $this->owner('catalog_scope');
        $other = $this->owner('catalog_other');
        $this->asSession($owner);
        $type = $this->postJson('/api/v1/catalog/service/types',['key'=>'visit','name'=>'Visit','fields'=>[],'current_password'=>'Synthetic-pass-123'])->assertCreated()->json('data.id');
        $this->postJson('/api/v1/catalog/service/types',['key'=>'invalid','name'=>'Invalid','fields'=>[['key'=>'constructor','label'=>'Invalid','kind'=>'text','required'=>false]],'current_password'=>'Synthetic-pass-123'])->assertUnprocessable();
        $payload = ['type_id'=>$type,'code'=>'visit-1','name'=>'Visit','price_mode'=>'quote','amount'=>null,'status'=>'draft','attributes'=>[],'current_password'=>'Synthetic-pass-123'];
        $this->postJson('/api/v1/catalog/product/items',$payload)->assertUnprocessable();
        $this->asSession($other)->postJson('/api/v1/catalog/service/items',$payload)->assertUnprocessable();
        $this->getJson('/api/v1/catalog/service/types')->assertOk()->assertJsonCount(0,'data');
        $this->asSession($this->user('catalog_reader',true))->getJson('/api/v1/catalog/service/items')->assertForbidden();
    }
}
