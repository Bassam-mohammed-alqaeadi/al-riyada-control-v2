<?php

use App\Modules\Catalog\Controllers\CatalogController;
use App\Modules\Catalog\Controllers\PublicCatalogController;
use App\Modules\Catalog\Controllers\CatalogMediaController;
use App\Modules\Catalog\Controllers\CatalogMediaFileController;
use App\Modules\Identity\Controllers\OrganizationController;
use App\Modules\Identity\Controllers\AdministrationController;
use App\Modules\Identity\Controllers\ProfileController;
use App\Modules\Identity\Controllers\SessionController;
use App\Modules\Identity\Http\IdentityEnabled;
use App\Modules\Identity\Http\RequireActiveSession;
use App\Modules\Requests\Controllers\PublicVisitorRequestController;
use App\Modules\Requests\Controllers\VisitorRequestController;
use Illuminate\Support\Facades\Route;

// Native Laravel web session and CSRF middleware; same-origin integration only.
// Uploaded media keeps its own request budget so a page of images cannot exhaust the JSON API limiter.
Route::prefix('api/v1')->middleware([IdentityEnabled::class, RequireActiveSession::class])->group(function (): void {
    Route::get('media/catalog/{organization}/{kind}/{item}/{file}', [CatalogMediaFileController::class, 'show'])
        ->where(['organization' => '[1-9][0-9]{0,17}', 'kind' => 'product|service|bundle', 'item' => '[1-9][0-9]{0,17}', 'file' => '[0-9a-fA-F-]{36}\.[a-z0-9]{1,10}'])
        ->middleware('throttle:240,1,catalog-media-file');
});
// Public read-only catalog (published items only); no session required.
Route::prefix('api/v1')->middleware([IdentityEnabled::class, 'throttle:120,1,public-catalog'])->group(function (): void {
    Route::get('public/catalog/{kind}/items', [PublicCatalogController::class, 'items'])->whereIn('kind', ['product','service','bundle']);
});
// Public visitor requests: no session, but same-origin CSRF still applies to the
// POST (fetch GET auth/csrf first). Per-IP+phone limits live in the controller.
Route::prefix('api/v1')->middleware([IdentityEnabled::class])->group(function (): void {
    Route::post('public/requests', [PublicVisitorRequestController::class, 'store'])
        ->middleware('throttle:30,1,public-requests');
    Route::get('public/requests/{reference}', [PublicVisitorRequestController::class, 'track'])
        ->where('reference', '[A-Za-z0-9-]{1,32}')
        ->middleware('throttle:60,1,public-request-track');
});
Route::prefix('api/v1')->middleware([IdentityEnabled::class, 'throttle:60,1,identity-api'])->group(function (): void {
    Route::get('auth/csrf', [SessionController::class, 'csrf']);
    Route::post('auth/login', [SessionController::class, 'login'])->middleware('throttle:10,1,identity-login');
    Route::middleware(RequireActiveSession::class)->group(function (): void {
        Route::get('auth/me', [SessionController::class, 'me'])->name('identity.me');
        Route::post('auth/logout', [SessionController::class, 'logout'])->name('identity.logout');
        Route::patch('profile/preferences', [ProfileController::class, 'updatePreferences']);
        Route::post('profile/password', [ProfileController::class, 'changePassword'])->name('identity.password')->middleware('throttle:5,1,identity-password');
        Route::get('organization', [OrganizationController::class, 'show']);
        Route::get('identity/users', [OrganizationController::class, 'users']);
        Route::get('identity/roles', [OrganizationController::class, 'roles']);
        Route::get('identity/audit', [OrganizationController::class, 'audit']);
        Route::get('organization/branches', [OrganizationController::class, 'branches']);
        Route::get('identity/permissions', [OrganizationController::class, 'permissions']);
        Route::get('identity/requests', [VisitorRequestController::class, 'index']);
        Route::get('identity/requests/{id}', [VisitorRequestController::class, 'show'])->where('id', '[1-9][0-9]{0,17}');
        Route::patch('identity/requests/{id}', [VisitorRequestController::class, 'updateStatus'])
            ->where('id', '[1-9][0-9]{0,17}')->middleware('throttle:30,1,identity-requests');
        Route::get('catalog/{kind}/types', [CatalogController::class, 'types'])->whereIn('kind', ['product','service','bundle']);
        Route::get('catalog/{kind}/items', [CatalogController::class, 'items'])->whereIn('kind', ['product','service','bundle']);
        Route::get('catalog/{kind}/items/{item}/media', [CatalogMediaController::class, 'index'])->whereIn('kind', ['product','service','bundle'])->where('item', '[1-9][0-9]{0,17}');
        Route::middleware('throttle:10,1,catalog-write')->group(function (): void {
            Route::post('catalog/{kind}/types', [CatalogController::class, 'createType'])->whereIn('kind', ['product','service','bundle']);
            Route::post('catalog/{kind}/items', [CatalogController::class, 'createItem'])->whereIn('kind', ['product','service','bundle']);
            Route::patch('catalog/{kind}/items/{item}', [CatalogController::class, 'updateItem'])->whereIn('kind', ['product','service','bundle'])->where('item', '[1-9][0-9]{0,17}');
        });
        Route::middleware('throttle:20,1,catalog-media')->group(function (): void {
            Route::post('catalog/{kind}/items/{item}/media', [CatalogMediaController::class, 'upload'])->whereIn('kind', ['product','service','bundle'])->where('item', '[1-9][0-9]{0,17}');
            Route::post('catalog/{kind}/items/{item}/media/links', [CatalogMediaController::class, 'link'])->whereIn('kind', ['product','service','bundle'])->where('item', '[1-9][0-9]{0,17}');
            Route::patch('catalog/{kind}/items/{item}/media/{media}', [CatalogMediaController::class, 'update'])->whereIn('kind', ['product','service','bundle'])->where('item', '[1-9][0-9]{0,17}')->where('media', '[1-9][0-9]{0,17}');
            Route::delete('catalog/{kind}/items/{item}/media/{media}', [CatalogMediaController::class, 'destroy'])->whereIn('kind', ['product','service','bundle'])->where('item', '[1-9][0-9]{0,17}')->where('media', '[1-9][0-9]{0,17}');
        });
        Route::middleware('throttle:10,1,identity-admin')->group(function (): void {
            Route::patch('organization', [AdministrationController::class, 'updateOrganization']);
            Route::post('organization/branches', [AdministrationController::class, 'createBranch']);
            Route::patch('organization/branches/{branch}', [AdministrationController::class, 'updateBranch'])->where('branch', '[1-9][0-9]{0,17}');
            Route::post('identity/roles', [AdministrationController::class, 'createRole']);
            Route::patch('identity/roles/{role}', [AdministrationController::class, 'updateRole'])->where('role', '[1-9][0-9]{0,17}');
            Route::post('identity/users', [AdministrationController::class, 'createUser']);
            Route::patch('identity/users/{user}', [AdministrationController::class, 'updateUser'])->where('user', '[1-9][0-9]{0,17}');
        });
    });
});
