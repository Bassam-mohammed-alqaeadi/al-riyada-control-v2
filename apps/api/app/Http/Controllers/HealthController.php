<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Throwable;

final class HealthController
{
    public function health(): JsonResponse
    {
        return response()->json(['data' => ['status' => 'ok']])
            ->header('Cache-Control', 'no-store');
    }

    public function ready(): JsonResponse
    {
        try {
            DB::connection()->selectOne('SELECT 1');

            return response()->json(['data' => ['status' => 'ready']])
                ->header('Cache-Control', 'no-store');
        } catch (Throwable) {
            // Never disclose database credentials, host or exception details.
            return response()->json([
                'error' => ['code' => 'SERVICE_UNAVAILABLE', 'message' => 'Service unavailable'],
            ], 503)->header('Cache-Control', 'no-store');
        }
    }
}
