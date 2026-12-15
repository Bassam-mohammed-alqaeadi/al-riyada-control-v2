<?php

namespace App\Modules\Identity\Controllers;

use App\Modules\Identity\Models\User;
use App\Modules\Identity\Services\Audit;
use App\Modules\Identity\Services\OwnerMutation;
use App\Modules\Identity\Services\Permissions;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

final class AdministrationController
{
    public function __construct(private OwnerMutation $mutation, private Audit $audit) {}

    private function result(array $data, int $status = 200): JsonResponse
    {
        return response()->json(['data' => $data], $status);
    }

    public function updateOrganization(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:160'],
            'name_en' => ['nullable', 'string', 'max:160'],
            'email' => ['nullable', 'email', 'max:254'],
            'phone' => ['nullable', 'string', 'max:40'],
            'address' => ['nullable', 'string', 'max:500'],
            'currency_code' => ['required', 'regex:/^[A-Z]{3}$/'],
            'timezone' => ['required', 'timezone'],
        ]);
        return $this->mutation->run($request, 'organization.profile.update', function (User $actor) use ($data) {
            DB::table('organizations')->where('id', $actor->organization_id)->update($data + ['updated_at' => now()]);
            $this->audit->record($actor, 'organization.profile.update', 'organization', $actor->organization_id);
            return $this->result(['id' => (string) $actor->organization_id, ...$data]);
        });
    }

    public function createBranch(Request $request): JsonResponse
    {
        $data = $request->validate(['code' => ['required', 'regex:/^[a-z][a-z0-9_-]{0,63}$/'], 'name' => ['required', 'string', 'max:160']]);
        return $this->mutation->run($request, 'organization.branch.manage', function (User $actor) use ($data) {
            $id = DB::table('branches')->insertGetId($data + ['organization_id' => $actor->organization_id, 'created_at' => now(), 'updated_at' => now()]);
            $this->audit->record($actor, 'organization.branch.create', 'branch', $id);
            return $this->result(['id' => (string) $id, ...$data, 'active' => true], 201);
        });
    }

    public function updateBranch(Request $request, string $branch): JsonResponse
    {
        $data = $request->validate(['name' => ['required', 'string', 'max:160'], 'active' => ['required', 'boolean']]);
        return $this->mutation->run($request, 'organization.branch.manage', function (User $actor) use ($data, $branch) {
            $query = DB::table('branches')->where('organization_id', $actor->organization_id)->where('id', $branch);
            $record = $query->first();
            abort_unless($record, 404);
            if (!(bool) $data['active'] && $record->active && DB::table('branches')->where('organization_id', $actor->organization_id)->where('active', true)->count() <= 1) {
                throw ValidationException::withMessages(['active' => ['At least one active branch is required.']]);
            }
            $query->update($data + ['updated_at' => now()]);
            $this->audit->record($actor, 'organization.branch.update', 'branch', $record->id);
            return $this->result(['id' => (string) $record->id, 'name' => $data['name'], 'active' => (bool) $data['active']]);
        });
    }

    private function roleInput(Request $request, bool $create): array
    {
        $rules = [
            'name' => ['required', 'string', 'max:160'],
            'permissions' => ['present', 'array', 'max:'.count(Permissions::DELEGABLE)],
            'permissions.*' => ['required', 'string', 'distinct', Rule::in(Permissions::DELEGABLE)],
        ];
        if ($create) $rules['key'] = ['required', 'regex:/^[a-z][a-z0-9_]{0,63}$/', 'not_in:owner'];
        return $request->validate($rules);
    }

    private function setPermissions(int $id, array $permissions): void
    {
        DB::table('role_permissions')->where('role_id', $id)->delete();
        foreach ($permissions as $key) {
            DB::table('permissions')->insertOrIgnore(['key' => $key]);
            DB::table('role_permissions')->insert(['role_id' => $id, 'permission_key' => $key]);
        }
    }

    public function createRole(Request $request): JsonResponse
    {
        $data = $this->roleInput($request, true);
        return $this->mutation->run($request, 'identity.role.manage', function (User $actor) use ($data) {
            $id = DB::table('roles')->insertGetId(['organization_id' => $actor->organization_id, 'key' => $data['key'], 'name' => $data['name'], 'created_at' => now(), 'updated_at' => now()]);
            $this->setPermissions($id, $data['permissions']);
            $this->audit->record($actor, 'identity.role.create', 'role', $id);
            return $this->result(['id' => (string) $id, ...$data], 201);
        });
    }

    public function updateRole(Request $request, string $role): JsonResponse
    {
        $data = $this->roleInput($request, false);
        return $this->mutation->run($request, 'identity.role.manage', function (User $actor) use ($data, $role) {
            $query = DB::table('roles')->where('organization_id', $actor->organization_id)->where('id', $role);
            $record = $query->first();
            abort_unless($record, 404);
            abort_if($record->key === 'owner', 403);
            $query->update(['name' => $data['name'], 'updated_at' => now()]);
            $this->setPermissions($record->id, $data['permissions']);
            $this->audit->record($actor, 'identity.role.update', 'role', $record->id);
            return $this->result(['id' => (string) $record->id, ...$data]);
        });
    }

    private function userInput(Request $request, bool $create): array
    {
        $request->merge(['email' => is_string($request->input('email')) ? Str::lower(trim($request->input('email'))) : $request->input('email')]);
        $rules = [
            'name' => ['required', 'string', 'max:160'],
            'email' => ['required', 'email', 'max:254'],
            'role_ids' => ['present', 'array', 'max:20'],
            'role_ids.*' => ['required', 'integer', 'min:1', 'distinct'],
        ];
        if ($create) $rules['password'] = ['required', 'string', 'min:12', 'max:72', 'confirmed', 'different:current_password'];
        else $rules['active'] = ['required', 'boolean'];
        $data = $request->validate($rules);
        if ($create && strlen($data['password']) > 72) throw ValidationException::withMessages(['password' => ['Password exceeds the byte limit.']]);
        return $data;
    }

    private function assignRoles(User $user, array $ids): void
    {
        $roles = DB::table('roles')->where('organization_id', $user->organization_id)->where('key', '<>', 'owner')->whereIn('id', $ids)->pluck('id');
        if ($roles->count() !== count($ids)) throw ValidationException::withMessages(['role_ids' => ['Unknown or protected role.']]);
        DB::table('role_assignments')->where('organization_id', $user->organization_id)->where('user_id', $user->id)->delete();
        foreach ($roles as $role) DB::table('role_assignments')->insert(['organization_id' => $user->organization_id, 'user_id' => $user->id, 'role_id' => $role]);
    }

    public function createUser(Request $request): JsonResponse
    {
        $data = $this->userInput($request, true);
        return $this->mutation->run($request, 'identity.user.manage', function (User $actor) use ($data) {
            $user = new User(['name' => $data['name'], 'email' => $data['email'], 'password' => Hash::make($data['password'])]);
            $user->organization_id = $actor->organization_id;
            $user->must_change_password = true;
            $user->save();
            $this->assignRoles($user, $data['role_ids']);
            $this->audit->record($actor, 'identity.user.create', 'user', $user->id);
            return $this->result(['id' => (string) $user->id, ...Arr::only($data, ['name', 'email', 'role_ids']), 'active' => true, 'must_change_password' => true], 201);
        });
    }

    public function updateUser(Request $request, string $user): JsonResponse
    {
        $data = $this->userInput($request, false);
        return $this->mutation->run($request, 'identity.user.manage', function (User $actor) use ($data, $user) {
            $target = User::query()->where('organization_id', $actor->organization_id)->whereKey($user)->lockForUpdate()->firstOrFail();
            // Owner lifecycle is deliberately outside this pilot; no API can disable or demote the last owner.
            abort_if(app(Permissions::class)->isOwner($target), 403);
            $target->name = $data['name'];
            $target->email = $data['email'];
            $target->active = (bool) $data['active'];
            $target->session_version++;
            $target->save();
            $this->assignRoles($target, $data['role_ids']);
            $this->audit->record($actor, 'identity.user.update', 'user', $target->id);
            return $this->result(['id' => (string) $target->id, ...Arr::only($data, ['name', 'email', 'role_ids']), 'active' => $target->active]);
        });
    }
}
