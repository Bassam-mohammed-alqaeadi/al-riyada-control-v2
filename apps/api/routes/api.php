<?php

use App\Http\Controllers\HealthController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function (): void {
    Route::get('/health', [HealthController::class, 'health'])->middleware('throttle:60,1');
    Route::get('/ready', [HealthController::class, 'ready'])->middleware('throttle:30,1');
});
