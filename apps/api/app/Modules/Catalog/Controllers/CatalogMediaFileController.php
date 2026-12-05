<?php

namespace App\Modules\Catalog\Controllers;

use App\Modules\Catalog\Services\PilotDatabase;
use App\Modules\Identity\Services\Permissions;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

final class CatalogMediaFileController
{
    public function __construct(private PilotDatabase $pilot) {}

    /**
     * Stream one uploaded catalog file to a session that may read the catalog.
     * The application serves the file so the pilot does not depend on a public storage symlink.
     */
    public function show(Request $request, string $organization, string $kind, string $item, string $file): BinaryFileResponse
    {
        $this->pilot->require();
        $actor = $request->user('web');
        abort_unless($actor && (string) $actor->organization_id === $organization &&
            app(Permissions::class)->allows($actor, 'catalog.read'), 403);
        $path = 'catalog/'.$organization.'/'.$kind.'/'.$item.'/'.$file;
        $row = DB::table('catalog_media')->where('organization_id', $organization)->where('kind', $kind)
            ->where('item_id', $item)->where('source', 'upload')->where('path', $path)->first();
        abort_unless($row && Storage::disk('public')->exists($path), 404);
        $response = new BinaryFileResponse(
            Storage::disk('public')->path($path),
            200,
            ['Content-Type' => $row->mime_type, 'X-Content-Type-Options' => 'nosniff'],
            false,
            $row->media_kind === 'document' ? 'attachment' : 'inline'
        );
        // Private to the signed-in browser; documents are downloaded instead of rendered in the application origin.
        return $response->setMaxAge(3600);
    }
}
