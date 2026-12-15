<?php

namespace App\Modules\Identity\Http;

use App\Modules\Identity\Models\User;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\Response;

final class RequireActiveSession
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = Auth::guard('web')->user();
        if (!$user instanceof User || !$user->active ||
            $request->session()->get('identity_version') !== $user->session_version ||
            !DB::table('organizations')->where('id', $user->organization_id)->where('active', true)->exists()) {
            Auth::guard('web')->logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();
            return response()->json(['error' => ['code' => 'UNAUTHENTICATED', 'message' => 'Authentication required']], 401);
        }
        if ($user->must_change_password && !in_array($request->route()?->getName(), ['identity.me', 'identity.logout', 'identity.password'], true)) {
            return response()->json(['error' => ['code' => 'PASSWORD_CHANGE_REQUIRED', 'message' => 'Change password before continuing']], 403);
        }
        return $next($request);
    }
}
