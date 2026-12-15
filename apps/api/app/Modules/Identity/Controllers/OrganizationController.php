<?php

namespace App\Modules\Identity\Controllers;

use App\Modules\Identity\Services\Permissions;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

final class OrganizationController
{
    private function allowed(Request $request, Permissions $permissions, string $key): bool
    {
        return $permissions->allows($request->user('web'), $key);
    }

    private function denied(): JsonResponse
    {
        return response()->json(['error' => ['code' => 'FORBIDDEN', 'message' => 'Forbidden']], 403);
    }

    public function show(Request $request, Permissions $permissions): JsonResponse
    {
        if (!$this->allowed($request, $permissions, 'organization.profile.read')) {
            return $this->denied();
        }
        $id = $request->user('web')->organization_id;
        $org = DB::table('organizations')->where('id', $id)->first(['id', 'code', 'name', 'name_en', 'currency_code', 'timezone', 'email', 'phone', 'address']);
        $branches = DB::table('branches')->where('organization_id', $id)->where('active', true)->orderBy('id')->limit(100)->get(['id', 'code', 'name']);
        return response()->json(['data' => ['organization' => $org, 'branches' => $branches]]);
    }

    public function users(Request $request, Permissions $permissions): JsonResponse
    {
        if (!$this->allowed($request, $permissions, 'identity.user.read')) {
            return $this->denied();
        }
        $request->validate(['page' => ['sometimes', 'integer', 'min:1', 'max:10000']]);
        $page = DB::table('users')->where('organization_id', $request->user('web')->organization_id)->orderBy('id')->paginate(25, ['id', 'name', 'email', 'active', 'must_change_password']);
        $items = collect($page->items())->map(function ($row) use ($request) {
            $row->role_ids = DB::table('role_assignments')->where('organization_id', $request->user('web')->organization_id)->where('user_id', $row->id)->pluck('role_id')->map(fn ($id) => (string) $id)->all();
            return $row;
        });
        return response()->json(['data' => $items, 'meta' => ['page' => $page->currentPage(), 'last_page' => $page->lastPage(), 'total' => $page->total()]]);
    }

    public function branches(Request $request, Permissions $permissions): JsonResponse
    {
        if (!$this->allowed($request, $permissions, 'organization.profile.read')) return $this->denied();
        $request->validate(['page' => ['sometimes', 'integer', 'min:1', 'max:10000']]);
        $page = DB::table('branches')->where('organization_id', $request->user('web')->organization_id)->orderBy('id')->paginate(25, ['id', 'code', 'name', 'active']);
        return response()->json(['data' => $page->items(), 'meta' => ['page' => $page->currentPage(), 'last_page' => $page->lastPage(), 'total' => $page->total()]]);
    }

    public function permissions(Request $request, Permissions $permissions): JsonResponse
    {
        if (!$this->allowed($request, $permissions, 'identity.role.read')) return $this->denied();
        return response()->json(['data' => ['delegable' => Permissions::DELEGABLE, 'protected' => Permissions::PROTECTED]]);
    }

    public function roles(Request $request, Permissions $permissions): JsonResponse
    {
        if (!$this->allowed($request, $permissions, 'identity.role.read')) {
            return $this->denied();
        }
        $request->validate(['page' => ['sometimes', 'integer', 'min:1', 'max:10000']]);
        $page = DB::table('roles')->where('organization_id', $request->user('web')->organization_id)->orderBy('id')->paginate(25, ['id', 'key', 'name']);
        $items = collect($page->items())->map(function ($row) {
            $row->permissions = DB::table('role_permissions')->where('role_id', $row->id)->orderBy('permission_key')->pluck('permission_key')->all();
            return $row;
        });
        return response()->json(['data' => $items, 'meta' => ['page' => $page->currentPage(), 'last_page' => $page->lastPage(), 'total' => $page->total()]]);
    }

    public function audit(Request $request, Permissions $permissions): JsonResponse
    {
        if (!$this->allowed($request, $permissions, 'identity.audit.read')) {
            return $this->denied();
        }
        $request->validate(['page' => ['sometimes', 'integer', 'min:1', 'max:10000']]);
        $page = DB::table('audit_events')->where('organization_id', $request->user('web')->organization_id)->orderByDesc('id')->paginate(25, ['id', 'actor_id', 'action', 'occurred_at', 'correlation_id', 'resource_type', 'resource_id']);
        return response()->json(['data' => $page->items(), 'meta' => ['page' => $page->currentPage(), 'last_page' => $page->lastPage(), 'total' => $page->total()]]);
    }
}
