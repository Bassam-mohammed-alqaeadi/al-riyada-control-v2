<?php

namespace App\Modules\Requests\Controllers;

use App\Modules\Identity\Models\User;
use App\Modules\Identity\Services\Audit;
use App\Modules\Identity\Services\Permissions;
use App\Modules\Requests\Services\VisitorRequests;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

// Panel side of visitor requests. Reading needs requests.read and changing the
// status needs requests.manage; the owner holds both and may delegate them.
// Every query is scoped to the actor's organization, so another organization's
// request is indistinguishable from a missing one.
final class VisitorRequestController
{
    public function __construct(private VisitorRequests $requests) {}

    public function index(Request $request, Permissions $permissions): JsonResponse
    {
        abort_unless($permissions->allows($request->user('web'), 'requests.read'), 403);
        $data = $request->validate([
            'page' => ['sometimes', 'integer', 'min:1', 'max:10000'],
            'status' => ['sometimes', Rule::in(VisitorRequests::STATUSES)],
            'q' => ['sometimes', 'nullable', 'string', 'max:100'],
        ]);
        $query = DB::table('visitor_requests')
            ->where('organization_id', $request->user('web')->organization_id)
            ->orderByDesc('id');
        if (isset($data['status'])) {
            $query->where('status', $data['status']);
        }
        if (($data['q'] ?? '') !== '' && $data['q'] !== null) {
            $search = mb_strtolower($data['q']);
            $query->where(function ($q) use ($search): void {
                foreach (['name', 'phone', 'reference'] as $column) {
                    $q->orWhereRaw("strpos(lower($column), ?) > 0", [$search]);
                }
            });
        }
        $page = $query->paginate(25);
        return response()->json([
            'data' => collect($page->items())->map(fn ($row) => $this->requests->present($row, true))->all(),
            'meta' => ['page' => $page->currentPage(), 'last_page' => $page->lastPage(), 'total' => $page->total()],
        ]);
    }

    public function show(Request $request, Permissions $permissions, string $id): JsonResponse
    {
        abort_unless($permissions->allows($request->user('web'), 'requests.read'), 403);
        $row = $this->scoped($request, $id);
        if ($row === null) {
            return $this->notFound();
        }
        return response()->json(['data' => $this->requests->present($row, true)]);
    }

    public function updateStatus(Request $request, Permissions $permissions, Audit $audit, string $id): JsonResponse
    {
        abort_unless($permissions->allows($request->user('web'), 'requests.manage'), 403);
        $data = $request->validate(['status' => ['required', 'string', Rule::in(VisitorRequests::STATUSES)]]);
        $row = DB::transaction(function () use ($request, $permissions, $audit, $id, $data) {
            // Re-read the actor and the grant inside the transaction, like catalog writes.
            $actor = User::query()->whereKey($request->user('web')->id)->lockForUpdate()->first();
            abort_unless($actor !== null && $actor->active && $permissions->allows($actor, 'requests.manage'), 403);
            $row = DB::table('visitor_requests')
                ->where('organization_id', $actor->organization_id)
                ->where('id', $id)
                ->lockForUpdate()
                ->first();
            if ($row === null) {
                return null;
            }
            if ($row->status !== $data['status']) {
                DB::table('visitor_requests')->where('id', $row->id)
                    ->update(['status' => $data['status'], 'updated_at' => now()]);
                $audit->record($actor, 'visitor_request.status.update', 'visitor_request', (int) $row->id);
                $row = DB::table('visitor_requests')->where('id', $row->id)->first();
            }
            return $row;
        });
        if ($row === null) {
            return $this->notFound();
        }
        return response()->json(['data' => $this->requests->present($row, true)]);
    }

    private function scoped(Request $request, string $id): ?object
    {
        return DB::table('visitor_requests')
            ->where('organization_id', $request->user('web')->organization_id)
            ->where('id', $id)
            ->first();
    }

    private function notFound(): JsonResponse
    {
        return response()->json(['error' => ['code' => 'NOT_FOUND', 'message' => 'Request not found']], 404);
    }
}
