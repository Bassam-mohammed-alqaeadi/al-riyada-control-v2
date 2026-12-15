<?php

namespace Tests\Feature;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

final class OwnerProvisioningTest extends IsolatedDatabaseTestCase
{
    public function test_first_provisioning_creates_single_owner_and_does_not_reset_on_restart(): void
    {
        // The base class verifies the isolated QA database and rolls this test back.
        // Never clear a database to make this test pass.
        $this->assertDatabaseCount('organizations', 0);
        $this->assertDatabaseCount('users', 0);
        $vars = [
            'OWNER_BOOTSTRAP_EMAIL' => 'synthetic-first@example.test',
            'OWNER_BOOTSTRAP_NAME' => 'Synthetic',
            'OWNER_BOOTSTRAP_PASSWORD' => 'Synthetic-first-123',
        ];
        $previous = [];
        try {
            foreach ($vars as $name => $value) {
                $previous[$name] = getenv($name);
                putenv($name.'='.$value);
            }
            $options = ['--from-env' => true, '--yes' => true, '--no-interaction' => true];
            $this->artisan('identity:bootstrap', $options)->assertSuccessful();
            $user = \App\Modules\Identity\Models\User::query()->where('email', $vars['OWNER_BOOTSTRAP_EMAIL'])->firstOrFail();
            $this->assertTrue(app(\App\Modules\Identity\Services\Permissions::class)->isOwner($user));
            $this->assertTrue(Hash::check($vars['OWNER_BOOTSTRAP_PASSWORD'], $user->password));
            $before = $user->getAttributes();
            putenv('OWNER_BOOTSTRAP_PASSWORD=Synthetic-restart-456');
            $this->artisan('identity:bootstrap', $options)->assertExitCode(1);
            $this->assertSame($before, $user->fresh()->getAttributes());
            $this->assertDatabaseCount('organizations', 1);
            $this->assertDatabaseCount('users', 1);
        } finally {
            foreach ($previous as $name => $value) putenv($value === false ? $name : $name.'='.$value);
        }
    }

    public function test_repeated_environment_bootstrap_cannot_change_existing_owner_or_staff(): void
    {
        $owner = $this->owner('bootstrap_existing');
        $staff = $this->staff($owner, 'bootstrap_staff', []);
        $staff->active = false;
        $staff->save();
        foreach ([$owner, $staff] as $account) {
            $before = $account->fresh()->getAttributes();
            $vars = [
                'OWNER_BOOTSTRAP_EMAIL' => $account->email,
                'OWNER_BOOTSTRAP_NAME' => 'Synthetic replacement',
                'OWNER_BOOTSTRAP_PASSWORD' => 'Synthetic-new-456',
            ];
            $previous = [];
            try {
                foreach ($vars as $name => $value) {
                    $previous[$name] = getenv($name);
                    putenv($name.'='.$value);
                }
                $this->artisan('identity:bootstrap', ['--from-env' => true, '--yes' => true, '--no-interaction' => true])
                    ->assertExitCode(1);
            } finally {
                foreach ($previous as $name => $value) putenv($value === false ? $name : $name.'='.$value);
            }
            $this->assertSame($before, $account->fresh()->getAttributes());
            $this->assertDatabaseMissing('audit_events', ['actor_id' => $account->id, 'action' => 'identity.owner.password_reset']);
        }
    }

    public function test_interactive_recovery_rotates_version_and_requires_password_change(): void
    {
        $owner = $this->owner('recover_active');
        $oldVersion = $owner->session_version;
        $this->artisan('identity:recover-owner', ['email' => $owner->email])
            ->expectsQuestion('Temporary owner password (12-72 bytes)', 'Synthetic-recover-456')
            ->expectsQuestion('Confirm temporary password', 'Synthetic-recover-456')
            ->expectsConfirmation('Recover this active owner and invalidate all existing sessions?', 'yes')
            ->assertSuccessful();
        $fresh = $owner->fresh();
        $this->assertTrue(Hash::check('Synthetic-recover-456', $fresh->password));
        $this->assertSame($oldVersion + 1, $fresh->session_version);
        $this->assertTrue($fresh->must_change_password);
        $this->assertNull($fresh->getRememberToken());
        $this->assertDatabaseHas('audit_events', ['actor_id' => $owner->id, 'action' => 'identity.owner.password_reset']);
        $this->asSession($fresh)->withSession(['identity_version' => $oldVersion])->getJson('/api/v1/auth/me')->assertUnauthorized();
        $this->postJson('/api/v1/auth/login', ['email' => $fresh->email, 'password' => 'Synthetic-recover-456'])->assertOk();
        $this->getJson('/api/v1/auth/me')->assertOk()->assertJsonPath('data.must_change_password', true);
        $this->getJson('/api/v1/identity/users')->assertForbidden();
        $this->postJson('/api/v1/profile/password', [
            'current_password' => 'Synthetic-recover-456', 'password' => 'Synthetic-final-789',
            'password_confirmation' => 'Synthetic-final-789',
        ])->assertOk();
        $this->assertFalse($owner->fresh()->must_change_password);
    }

    public function test_recovery_refuses_staff_disabled_owner_and_disabled_organization(): void
    {
        $owner = $this->owner('recover_owner');
        $staff = $this->staff($owner, 'recover_staff', []);
        $disabledOwner = $this->owner('recover_disabled');
        $disabledOwner->active = false;
        $disabledOwner->save();
        $disabledOrgOwner = $this->owner('recover_disabled_org');
        DB::table('organizations')->where('id', $disabledOrgOwner->organization_id)->update(['active' => false]);
        foreach ([$staff, $disabledOwner, $disabledOrgOwner] as $account) {
            $before = $account->fresh()->getAttributes();
            $this->artisan('identity:recover-owner', ['email' => $account->email])
                ->expectsQuestion('Temporary owner password (12-72 bytes)', 'Synthetic-recover-456')
                ->expectsQuestion('Confirm temporary password', 'Synthetic-recover-456')
                ->expectsConfirmation('Recover this active owner and invalidate all existing sessions?', 'yes')
                ->assertExitCode(1);
            $this->assertSame($before, $account->fresh()->getAttributes());
            $this->assertDatabaseMissing('audit_events', ['actor_id' => $account->id, 'action' => 'identity.owner.password_reset']);
        }
    }

    public function test_noninteractive_recovery_never_changes_owner(): void
    {
        $owner = $this->owner('recover_noninteractive');
        $before = $owner->fresh()->getAttributes();
        $this->artisan('identity:recover-owner', ['email' => $owner->email, '--no-interaction' => true])->assertExitCode(1);
        $this->assertSame($before, $owner->fresh()->getAttributes());
    }
}
