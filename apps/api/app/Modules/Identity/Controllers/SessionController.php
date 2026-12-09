<?php

namespace App\Modules\Identity\Controllers;

use App\Modules\Identity\Models\User;
use App\Modules\Identity\Services\Audit;
use App\Modules\Identity\Services\Permissions;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;

final class SessionController
{
    public function csrf(Request $request): JsonResponse
    {
        return response()->json(['data' => ['csrf_token' => $request->session()->token()]]);
    }

    public function login(Request $request, Audit $audit): JsonResponse
    {
        $data = $request->validate(['email' => ['required', 'string', 'email', 'max:254'], 'password' => ['required', 'string', 'max:72']]);
        $email = Str::lower(trim($data['email']));
        $key = 'identity-login:'.hash('sha256', $email.'|'.$request->ip());
        if (RateLimiter::tooManyAttempts($key, 5)) {
            return response()->json(['error' => ['code' => 'RATE_LIMITED', 'message' => 'Try again later']], 429, ['Retry-After' => RateLimiter::availableIn($key)]);
        }
        RateLimiter::hit($key, 60);
        $user = User::query()->where('email', $email)->first();
        // Run a password check even for absent accounts to reduce enumeration.
        $hash = $user?->password ?? '$2y$12$7VuNtNRkC5Xw8ftzv.oe9.vbMctd5rQXL9sIE7P2F8gfeCo5BfHze';
        $valid = strlen($data['password']) <= 72 && Hash::check($data['password'], $hash);
        if (!$valid || !$user || !$user->active || !DB::table('organizations')->where('id', $user->organization_id)->where('active', true)->exists()) {
            return response()->json(['error' => ['code' => 'INVALID_CREDENTIALS', 'message' => 'Invalid credentials']], 401);
        }
        $audit->record($user, 'identity.session.login');
        Auth::guard('web')->login($user, false);
        $request->session()->regenerate();
        $request->session()->put('identity_version', $user->session_version);
        RateLimiter::clear($key);
        return response()->json(['data' => ['csrf_token' => $request->session()->token()]]);
    }

    public function me(Request $request, Permissions $permissions): JsonResponse
    {
        $user = $request->user('web');
        return response()->json(['data' => [
            'id' => (string) $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'organization_id' => (string) $user->organization_id,
            'permissions' => $user->must_change_password ? [] : $permissions->for($user),
            'is_owner' => $permissions->isOwner($user),
            'preferences' => $user->preferences,
            'must_change_password' => $user->must_change_password,
        ]]);
    }

    public function logout(Request $request, Audit $audit): JsonResponse
    {
        $actor = $request->user('web');
        Auth::guard('web')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();
        $audit->record($actor, 'identity.session.logout');
        return response()->json(['data' => ['status' => 'signed_out']]);
    }
}
