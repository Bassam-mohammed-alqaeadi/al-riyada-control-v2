<?php

namespace App\Modules\Identity\Http;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

final class IdentityEnabled
{
    public function handle(Request $request, Closure $next): Response
    {
        if (!app()->environment('local', 'testing') || !config('identity.enabled')) {
            return response()->json(['error' => ['code' => 'NOT_FOUND', 'message' => 'Not found']], 404);
        }
        $response = $next($request);
        $response->headers->set('Cache-Control', 'no-store, private');
        return $response;
    }
}
