<?php

namespace App\Modules\Catalog\Controllers;

use App\Modules\Catalog\Services\CatalogMutation;
use App\Modules\Catalog\Services\PilotDatabase;
use App\Modules\Identity\Models\User;
use App\Modules\Identity\Services\Audit;
use App\Modules\Identity\Services\Permissions;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

final class CatalogMediaController
{
    private const PER_ITEM = 20;
    private const KILOBYTES = ['image' => 5120, 'video' => 20480, 'document' => 10240];
    private const EXTENSIONS = ['image' => 'jpg,jpeg,png,webp,gif', 'video' => 'mp4,webm,mov', 'document' => 'pdf'];

    public function __construct(private CatalogMutation $mutation, private Audit $audit, private PilotDatabase $pilot) {}

    private function scoped(Request $request, string $kind, string $item)
    {
        $this->pilot->require();
        $organization = $request->user('web')->organization_id;
        abort_unless(app(Permissions::class)->allows($request->user('web'), 'catalog.read'), 403);
        abort_unless(DB::table('catalog_items')->where('organization_id', $organization)->where('kind', $kind)->where('id', $item)->exists(), 404);
        return DB::table('catalog_media')->where('organization_id', $organization)->where('kind', $kind)->where('item_id', $item);
    }

    /** Lock the owning record before any media write so concurrent additions cannot exceed the limit. */
    private function writable(User $actor, string $kind, string $item)
    {
        $record = DB::table('catalog_items')->where('organization_id', $actor->organization_id)->where('kind', $kind)->where('id', $item)->lockForUpdate()->first();
        abort_unless($record, 404);
        return DB::table('catalog_media')->where('organization_id', $actor->organization_id)->where('kind', $kind)->where('item_id', $item);
    }

    private function row(object $row): array
    {
        return [
            'id' => (string) $row->id,
            'item_id' => (string) $row->item_id,
            'media_kind' => $row->media_kind,
            'source' => $row->source,
            'url' => $row->source === 'upload' ? $this->publicUrl($row->path) : $row->url,
            'mime_type' => $row->mime_type,
            'size_bytes' => $row->size_bytes === null ? null : (int) $row->size_bytes,
            'title' => $row->title,
            'title_en' => $row->title_en,
            'sort_order' => (int) $row->sort_order,
        ];
    }

    private function publicUrl(string $path): string
    {
        // Same-origin path only; the web application proxies it to the API's public storage.
        $url = Storage::disk('public')->url($path);
        return parse_url($url, PHP_URL_PATH) ?: $url;
    }

    private function insert(User $actor, $scope, array $values, string $action, string $errorKey, ?string $storedPath = null): JsonResponse
    {
        if ($scope->count() >= self::PER_ITEM) {
            if ($storedPath) Storage::disk('public')->delete($storedPath);
            throw ValidationException::withMessages([$errorKey => ['Media limit reached for this record.']]);
        }
        try {
            $id = DB::table('catalog_media')->insertGetId($values + [
                'organization_id' => $actor->organization_id,
                'sort_order' => (int) $scope->max('sort_order') + 1,
                'created_by' => $actor->id,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        } catch (\Throwable $exception) {
            if ($storedPath) Storage::disk('public')->delete($storedPath);
            throw $exception;
        }
        $this->audit->record($actor, $action, 'catalog_media', $id);
        return response()->json(['data' => $this->row(DB::table('catalog_media')->where('id', $id)->first())], 201);
    }

    public function index(Request $request, string $kind, string $item): JsonResponse
    {
        $rows = $this->scoped($request, $kind, $item)->orderBy('sort_order')->orderBy('id')->limit(self::PER_ITEM)->get();
        return response()->json(['data' => $rows->map(fn ($row) => $this->row($row))->all()]);
    }

    public function upload(Request $request, string $kind, string $item): JsonResponse
    {
        $this->pilot->require();
        $data = $request->validate([
            'media_kind' => ['required', Rule::in(array_keys(self::KILOBYTES))],
            'title' => ['nullable', 'string', 'max:160'],
            'title_en' => ['nullable', 'string', 'max:160'],
            'file' => ['required', 'file'],
        ]);
        // The accepted extensions and size depend on the declared media kind; the MIME type is detected from content.
        $request->validate(['file' => ['required', 'file', 'mimes:'.self::EXTENSIONS[$data['media_kind']], 'max:'.self::KILOBYTES[$data['media_kind']]]]);
        return $this->mutation->run($request, 'catalog.manage', function (User $actor) use ($request, $kind, $item, $data) {
            $scope = $this->writable($actor, $kind, $item);
            $file = $request->file('file');
            $path = Storage::disk('public')->putFileAs(
                'catalog/'.$actor->organization_id.'/'.$kind.'/'.$item,
                $file,
                Str::uuid()->toString().'.'.($file->guessExtension() ?: 'bin')
            );
            if ($path === false) throw new \RuntimeException('Unable to store the uploaded file.');
            return $this->insert($actor, $scope, [
                'kind' => $kind,
                'item_id' => $item,
                'media_kind' => $data['media_kind'],
                'source' => 'upload',
                'path' => $path,
                'url' => null,
                'mime_type' => $file->getMimeType(),
                'size_bytes' => (int) $file->getSize(),
                'title' => $data['title'] ?? null,
                'title_en' => $data['title_en'] ?? null,
            ], 'catalog.media.upload', 'file', $path);
        });
    }

    public function link(Request $request, string $kind, string $item): JsonResponse
    {
        $this->pilot->require();
        $data = $request->validate([
            'media_kind' => ['required', Rule::in(array_keys(self::KILOBYTES))],
            'url' => ['required', 'string', 'max:500', 'url:https', 'regex:/^https:\/\/[^\s@]+$/D'],
            'title' => ['nullable', 'string', 'max:160'],
            'title_en' => ['nullable', 'string', 'max:160'],
        ]);
        return $this->mutation->run($request, 'catalog.manage', function (User $actor) use ($kind, $item, $data) {
            return $this->insert($actor, $this->writable($actor, $kind, $item), [
                'kind' => $kind,
                'item_id' => $item,
                'media_kind' => $data['media_kind'],
                'source' => 'external',
                'path' => null,
                'url' => $data['url'],
                'mime_type' => null,
                'size_bytes' => null,
                'title' => $data['title'] ?? null,
                'title_en' => $data['title_en'] ?? null,
            ], 'catalog.media.link', 'url');
        });
    }

    public function update(Request $request, string $kind, string $item, string $media): JsonResponse
    {
        $this->pilot->require();
        $data = $request->validate([
            'title' => ['present', 'nullable', 'string', 'max:160'],
            'title_en' => ['present', 'nullable', 'string', 'max:160'],
            'sort_order' => ['required', 'integer', 'min:0', 'max:1000'],
        ]);
        return $this->mutation->run($request, 'catalog.manage', function (User $actor) use ($kind, $item, $media, $data) {
            abort_unless($this->writable($actor, $kind, $item)->where('id', $media)->lockForUpdate()->first(), 404);
            DB::table('catalog_media')->where('id', $media)->update([
                'title' => $data['title'],
                'title_en' => $data['title_en'],
                'sort_order' => $data['sort_order'],
                'updated_at' => now(),
            ]);
            $this->audit->record($actor, 'catalog.media.update', 'catalog_media', (int) $media);
            return response()->json(['data' => $this->row(DB::table('catalog_media')->where('id', $media)->first())]);
        });
    }

    public function destroy(Request $request, string $kind, string $item, string $media): JsonResponse
    {
        $this->pilot->require();
        return $this->mutation->run($request, 'catalog.manage', function (User $actor) use ($kind, $item, $media) {
            $row = $this->writable($actor, $kind, $item)->where('id', $media)->lockForUpdate()->first();
            abort_unless($row, 404);
            DB::table('catalog_media')->where('id', $media)->delete();
            if ($row->source === 'upload') Storage::disk('public')->delete($row->path);
            $this->audit->record($actor, 'catalog.media.delete', 'catalog_media', (int) $media);
            return response()->json(['data' => ['status' => 'deleted']]);
        });
    }
}
