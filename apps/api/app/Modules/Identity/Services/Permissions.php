<?php

namespace App\Modules\Identity\Services;

use App\Modules\Identity\Models\User;
use Illuminate\Support\Facades\DB;

final class Permissions
{
    // Capabilities a non-owner role may hold when the owner assigns them to it.
    public const DELEGABLE = ['organization.profile.read', 'identity.user.read', 'identity.role.read', 'identity.audit.read', 'catalog.read', 'catalog.manage', 'requests.read', 'requests.manage'];
    // Capabilities reserved to the owner role.
    public const PROTECTED = ['organization.profile.update', 'organization.branch.manage', 'identity.user.manage', 'identity.role.manage'];
    public const REGISTERED = [...self::DELEGABLE, ...self::PROTECTED];

    public function for(User $user): array
    {
        if (!$user->active || !DB::table('organizations')->where('id', $user->organization_id)->where('active', true)->exists()) {
            return [];
        }

        $allowed = $this->isOwner($user) ? self::REGISTERED : self::DELEGABLE;
        return DB::table('role_assignments as grants')
            ->join('role_permissions as rp', 'rp.role_id', '=', 'grants.role_id')
            ->where('grants.organization_id', $user->organization_id)
            ->where('grants.user_id', $user->id)
            ->whereIn('rp.permission_key', $allowed)
            ->distinct()->orderBy('rp.permission_key')->pluck('rp.permission_key')->all();
    }

    public function isOwner(User $user): bool
    {
        return DB::table('role_assignments as grants')
            ->join('roles', 'roles.id', '=', 'grants.role_id')
            ->where('grants.organization_id', $user->organization_id)
            ->where('grants.user_id', $user->id)
            ->where('roles.key', 'owner')->exists();
    }

    public function allows(User $user, string $permission): bool
    {
        return in_array($permission, $this->for($user), true);
    }
}
