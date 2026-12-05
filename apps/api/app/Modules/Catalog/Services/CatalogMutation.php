<?php

namespace App\Modules\Catalog\Services;

use App\Modules\Identity\Models\User;
use App\Modules\Identity\Services\Permissions;
use Closure;
use Illuminate\Database\QueryException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

final class CatalogMutation
{
    /**
     * Catalog writes accept the owner (password confirmed) or a delegated catalog manager (session only).
     * The owner decides who receives catalog.manage; the role grant is re-read inside the transaction.
     */
    public function run(Request $request, string $permission, Closure $operation): mixed
    {
        $actor = $request->user('web');
        $owner = app(Permissions::class)->isOwner($actor);
        $password = $owner
            ? $request->validate(['current_password' => ['required', 'string', 'max:72']])['current_password']
            : $request->validate(['current_password' => ['prohibited']])['current_password'] ?? null;
        try {
            return DB::transaction(function () use ($request, $actor, $owner, $password, $permission, $operation) {
                // Every catalog write locks the same organization before touching records or media.
                $org = DB::table('organizations')->where('id', $actor->organization_id)->lockForUpdate()->first();
                $fresh = User::query()->whereKey($actor->id)->lockForUpdate()->firstOrFail();
                $permissions = app(Permissions::class);
                abort_unless($org && $org->active && $fresh->active && !$fresh->must_change_password &&
                    $fresh->session_version === $request->session()->get('identity_version') &&
                    $permissions->allows($fresh, $permission) &&
                    (!$owner || $permissions->isOwner($fresh)), 403);
                if ($owner && (strlen($password) > 72 || !Hash::check($password, $fresh->password))) {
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
