<?php

namespace App\Modules\Requests\Controllers;

use App\Modules\Requests\Services\VisitorRequests;
use Closure;
use Illuminate\Database\QueryException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

// Public visitor requests for the website: no session, single-company deployment
// so the first active organization receives the request (same rule as the public
// catalog). CSRF still applies because the site is same-origin; the client first
// calls GET /auth/csrf. Nothing about other visitors is ever exposed here.
final class PublicVisitorRequestController
{
    public function __construct(private VisitorRequests $requests) {}

    public function store(Request $request): JsonResponse
    {
        // Honeypot: humans never fill the hidden "website" field. Bots get a
        // plausible success and nothing is stored, so they learn nothing.
        if (is_string($request->input('website')) && trim($request->input('website')) !== '') {
            return response()->json(['data' => [
                'reference' => $this->requests->reference(),
                'status' => 'new',
                'created_at' => now()->toIso8601String(),
            ]], 201);
        }

        if (is_string($request->input('phone'))) {
            $request->merge(['phone' => $this->requests->latinDigits($request->input('phone'))]);
        }
        $phone = is_string($request->input('phone')) ? $this->requests->normalizePhone($request->input('phone')) : '';
        $limited = $this->rateLimited([
            ['visitor-request-create:'.hash('sha256', $request->ip().'|'.$phone), 5, 3600],
            ['visitor-request-create-ip:'.hash('sha256', (string) $request->ip()), 20, 3600],
        ]);
        if ($limited !== null) {
            return $limited;
        }

        foreach (['name', 'area', 'notes', 'custom'] as $field) {
            if (is_string($request->input($field))) {
                $request->merge([$field => trim($request->input($field))]);
            }
        }
        $data = $request->validate([
            'name' => ['required', 'string', 'min:2', 'max:120'],
            'phone' => ['required', 'string', 'min:7', 'max:30', 'regex:/^\+?[0-9\s\-()]+$/D',
                function (string $attribute, mixed $value, Closure $fail): void {
                    if (preg_match('/^\+?\d{7,15}$/', $this->requests->normalizePhone($value)) !== 1) {
                        $fail('The phone number is not valid.');
                    }
                }],
            'area' => ['sometimes', 'nullable', 'string', 'max:120'],
            'notes' => ['sometimes', 'nullable', 'string', 'max:1000'],
            'custom' => ['sometimes', 'nullable', 'string', 'max:160'],
            'website' => ['sometimes', 'nullable', 'string', 'max:255'],
            'items' => ['sometimes', 'nullable', 'array', 'max:20'],
            'items.*' => ['required', 'array'],
            'items.*.kind' => ['required', 'string', Rule::in(['service', 'product', 'bundle'])],
            'items.*.id' => ['required',
                function (string $attribute, mixed $value, Closure $fail): void {
                    if (!is_int($value) && !(is_string($value) && ctype_digit($value))) {
                        $fail('The item id is not valid.');
                    } elseif ((int) $value < 1 || strlen((string) $value) > 18) {
                        $fail('The item id is not valid.');
                    }
                }],
            'items.*.quantity' => ['required', 'integer', 'min:1', 'max:99'],
        ]);

        $custom = ($data['custom'] ?? null) !== null && $data['custom'] !== '' ? $data['custom'] : null;
        $wanted = $this->mergeDuplicates($data['items'] ?? []);
        if ($wanted === [] && $custom === null) {
            throw ValidationException::withMessages(['items' => ['Choose at least one item or describe the request.']]);
        }

        $organization = DB::table('organizations')->where('active', true)->orderBy('id')->first();
        if ($organization === null) {
            return response()->json(['error' => ['code' => 'SERVICE_UNAVAILABLE', 'message' => 'Service unavailable']], 503);
        }

        // Reference collisions are practically impossible; the unique index is
        // the backstop and a collision simply retries with a fresh reference.
        for ($attempt = 0; $attempt < 5; $attempt++) {
            try {
                $row = DB::transaction(function () use ($organization, $data, $custom, $wanted, $phone) {
                    $locked = DB::table('organizations')->where('id', $organization->id)->where('active', true)->lockForUpdate()->first();
                    if ($locked === null) {
                        throw ValidationException::withMessages(['items' => ['Requests are not available right now.']]);
                    }
                    $snapshot = $this->snapshot($organization->id, $wanted);
                    $now = now();
                    $id = DB::table('visitor_requests')->insertGetId([
                        'organization_id' => $organization->id,
                        'reference' => $this->requests->reference(),
                        'name' => $data['name'],
                        'phone' => $phone,
                        'area' => ($data['area'] ?? null) !== '' ? ($data['area'] ?? null) : null,
                        'notes' => ($data['notes'] ?? null) !== '' ? ($data['notes'] ?? null) : null,
                        'custom' => $custom,
                        'items' => json_encode($snapshot, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE),
                        'status' => 'new',
                        'created_at' => $now,
                        'updated_at' => $now,
                    ]);
                    return DB::table('visitor_requests')->where('id', $id)->first();
                });
                return response()->json(['data' => [
                    'reference' => $row->reference,
                    'status' => $row->status,
                    'created_at' => \Carbon\Carbon::parse($row->created_at)->toIso8601String(),
                ]], 201);
            } catch (QueryException $exception) {
                if ((string) $exception->getCode() !== '23505' || $attempt === 4) {
                    throw $exception;
                }
            }
        }
        throw new \RuntimeException('Unreachable visitor request creation state.');
    }

    public function track(Request $request, string $reference): JsonResponse
    {
        $reference = $this->requests->normalizeReference($reference);
        $limited = $this->rateLimited([
            ['visitor-request-track:'.hash('sha256', $request->ip().'|'.$reference), 10, 600],
            ['visitor-request-track-ip:'.hash('sha256', (string) $request->ip()), 60, 3600],
        ]);
        if ($limited !== null) {
            return $limited;
        }

        $phone = is_string($request->query('phone')) ? $this->requests->normalizePhone($request->query('phone')) : '';
        $row = null;
        if (preg_match('/^RQ-[A-Z0-9]{10}$/', $reference) === 1 && $phone !== '') {
            $row = DB::table('visitor_requests')
                ->where('reference', $reference)
                ->whereIn('phone', $this->requests->phoneVariants($phone))
                ->first();
        }
        // One uniform answer for unknown reference, wrong phone and malformed
        // input alike, so tracking cannot be used to probe other requests.
        if ($row === null) {
            return response()->json(['error' => ['code' => 'NOT_FOUND', 'message' => 'Request not found']], 404);
        }
        return response()->json(['data' => $this->requests->present($row, false)]);
    }

    /** @param array<int, array{0: string, 1: int, 2: int}> $limits */
    private function rateLimited(array $limits): ?JsonResponse
    {
        foreach ($limits as [$key, $max, $decay]) {
            if (RateLimiter::tooManyAttempts($key, $max)) {
                return response()->json(
                    ['error' => ['code' => 'RATE_LIMITED', 'message' => 'Try again later']],
                    429,
                    ['Retry-After' => RateLimiter::availableIn($key)]
                );
            }
        }
        foreach ($limits as [$key, $max, $decay]) {
            RateLimiter::hit($key, $decay);
        }
        return null;
    }

    /** Merge repeated kind+id lines; the merged quantity still respects the cap. */
    private function mergeDuplicates(array $items): array
    {
        $merged = [];
        foreach ($items as $item) {
            $key = $item['kind'].':'.(int) $item['id'];
            $merged[$key] = [
                'kind' => $item['kind'],
                'id' => (int) $item['id'],
                'quantity' => ($merged[$key]['quantity'] ?? 0) + (int) $item['quantity'],
            ];
            if ($merged[$key]['quantity'] > 99) {
                throw ValidationException::withMessages(['items' => ['Quantity per item cannot exceed 99.']]);
            }
        }
        return array_values($merged);
    }

    // Every requested item must currently be published by this organization;
    // anything else (draft, archived, another organization, missing) is one 422.
    private function snapshot(int $organizationId, array $wanted): array
    {
        if ($wanted === []) {
            return [];
        }
        $rows = DB::table('catalog_items')
            ->where('organization_id', $organizationId)
            ->where('status', 'published')
            ->where(function ($query) use ($wanted): void {
                foreach ($wanted as $item) {
                    $query->orWhere(fn ($q) => $q->where('kind', $item['kind'])->where('id', $item['id']));
                }
            })
            ->get(['id', 'kind', 'code', 'name'])
            ->keyBy(fn ($row) => $row->kind.':'.$row->id);
        $snapshot = [];
        foreach ($wanted as $item) {
            $row = $rows->get($item['kind'].':'.$item['id']);
            if ($row === null) {
                throw ValidationException::withMessages(['items' => ['One or more selected items are not available.']]);
            }
            $snapshot[] = [
                'kind' => $row->kind,
                'id' => (string) $row->id,
                'code' => $row->code,
                'name' => $row->name,
                'quantity' => $item['quantity'],
            ];
        }
        return $snapshot;
    }
}
