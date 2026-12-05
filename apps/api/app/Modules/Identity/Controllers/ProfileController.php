<?php

namespace App\Modules\Identity\Controllers;

use App\Modules\Identity\Models\User;
use App\Modules\Identity\Services\Audit;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

final class ProfileController
{
    public function updatePreferences(Request $request, Audit $audit): JsonResponse
    {
        $data = $request->validate([
            'preferences' => ['required', 'array:theme,density,motion,sidebarCollapsed,searchHistory,searchSuggestions'],
            'preferences.theme' => ['required', Rule::in(['light', 'dark', 'system'])],
            'preferences.density' => ['required', Rule::in(['compact', 'comfortable'])],
            'preferences.motion' => ['required', Rule::in(['system', 'reduced'])],
            'preferences.sidebarCollapsed' => ['required', 'boolean'],
            'preferences.searchHistory' => ['required', 'boolean'],
            'preferences.searchSuggestions' => ['required', 'boolean'],
        ]);
        $preferences = $data['preferences'];
        foreach (['sidebarCollapsed', 'searchHistory', 'searchSuggestions'] as $key) {
            $preferences[$key] = (bool) $preferences[$key];
        }
        $actor = $request->user('web');
        DB::transaction(function () use ($actor, $preferences, $audit): void {
            $user = User::query()->whereKey($actor->id)->lockForUpdate()->firstOrFail();
            if (!$user->active || $user->session_version !== $actor->session_version || $user->must_change_password) abort(401);
            $user->preferences = $preferences;
            $user->save();
            $audit->record($user, 'identity.preferences.update');
        });
        return response()->json(['data' => ['preferences' => $preferences]]);
    }

    public function changePassword(Request $request, Audit $audit): JsonResponse
    {
        $data = $request->validate([
            'current_password' => ['required', 'string', 'max:72'],
            'password' => ['required', 'string', 'min:12', 'max:72', 'confirmed', 'different:current_password'],
        ]);
        if (strlen($data['password']) > 72 || strlen($data['current_password']) > 72) {
            throw ValidationException::withMessages(['password' => ['Password exceeds the byte limit.']]);
        }
        $actor = $request->user('web');
        $version = DB::transaction(function () use ($actor, $data, $audit): int {
            $user = User::query()->whereKey($actor->id)->lockForUpdate()->firstOrFail();
            if (!$user->active || $user->session_version !== $actor->session_version || !Hash::check($data['current_password'], $user->password)) {
                throw ValidationException::withMessages(['current_password' => ['Invalid current password.']]);
            }
            $user->password = Hash::make($data['password']);
            $user->session_version++;
            $user->must_change_password = false;
            $user->save();
            $audit->record($user, 'identity.password.change');
            return $user->session_version;
        });
        $request->session()->regenerate();
        $request->session()->put('identity_version', $version);
        return response()->json(['data' => ['csrf_token' => $request->session()->token()]]);
    }
}
