<?php

namespace App\Modules\Identity\Services;

use App\Modules\Identity\Models\User;
use Closure;
use Illuminate\Database\QueryException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

final class OwnerMutation
{
    public function run(Request $request, string $permission, Closure $operation): mixed
    {
        $actor = $request->user('web');
        $password = $request->validate(['current_password' => ['required', 'string', 'max:72']])['current_password'];
        try {
            return DB::transaction(function () use ($request, $actor, $password, $permission, $operation) {
                // Every administration write locks the same organization before accessing users or grants.
                $org = DB::table('organizations')->where('id', $actor->organization_id)->lockForUpdate()->first();
                $fresh = User::query()->whereKey($actor->id)->lockForUpdate()->firstOrFail();
                $permissions = app(Permissions::class);
                abort_unless($org && $org->active && $fresh->active && !$fresh->must_change_password &&
                    $fresh->session_version === $request->session()->get('identity_version') &&
                    $permissions->isOwner($fresh) && $permissions->allows($fresh, $permission), 403);
                if (strlen($password) > 72 || !Hash::check($password, $fresh->password)) {
                    throw ValidationException::withMessages(['current_password' => ['Invalid current password.']]);
                }
                return $operation($fresh);
            });
        } catch (QueryException $exception) {
            if ((string) $exception->getCode() === '23505') {
                throw ValidationException::withMessages(['record' => ['A record with this identifier already exists.']]);
            }
            throw $exception;
        }
    }
}
