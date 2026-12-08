<?php

namespace App\Modules\Identity\Http;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Symfony\Component\HttpFoundation\Response;

final class IdentityEnabled
{
    public function handle(Request $request, Closure $next): Response
    {
        // The identity flag in config/identity.php is the single switch for the module, in every
        // environment; it is never enabled by accident and never hidden by the environment name.
        if (!config('identity.enabled')) {
            return response()->json(['error' => ['code' => 'NOT_FOUND', 'message' => 'Not found']], 404);
        }
        $response = $next($request);
        // JSON carries session-scoped data and must never be stored; streamed media keeps the cache policy of its controller.
        if (!$response instanceof BinaryFileResponse) {
            $response->headers->set('Cache-Control', 'no-store, private');
        }
        return $response;
    }
}
