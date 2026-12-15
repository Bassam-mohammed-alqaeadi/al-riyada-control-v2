<?php

namespace App\Modules\Requests\Services;

use Carbon\Carbon;

// Shared vocabulary and presentation for visitor requests. The public side only
// ever sees reference/status/items; contact details stay inside the panel.
final class VisitorRequests
{
    public const STATUSES = ['new', 'contacted', 'in_progress', 'completed', 'cancelled'];

    // Unambiguous alphabet (no 0/O/1/I/L) so a reference can be read aloud safely.
    private const REFERENCE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

    public function reference(): string
    {
        $reference = 'RQ-';
        for ($i = 0; $i < 10; $i++) {
            $reference .= self::REFERENCE_ALPHABET[random_int(0, strlen(self::REFERENCE_ALPHABET) - 1)];
        }
        return $reference;
    }

    // Keep digits and a single leading +; spaces, dashes and parentheses are formatting only.
    public function normalizePhone(string $phone): string
    {
        $phone = trim($phone);
        $prefix = str_starts_with($phone, '+') ? '+' : '';
        return $prefix.preg_replace('/\D+/', '', $phone);
    }

    // Yemeni numbers are commonly written 7xxxxxxxx, 9677xxxxxxxx or +9677xxxxxxxx;
    // all three must match the same stored request during tracking.
    public function phoneVariants(string $normalized): array
    {
        $digits = ltrim($normalized, '+');
        $variants = [$normalized, $digits, '+'.$digits];
        if (preg_match('/^7\d{8}$/', $digits) === 1) {
            $variants[] = '967'.$digits;
            $variants[] = '+967'.$digits;
        }
        if (preg_match('/^967(7\d{8})$/', $digits, $matches) === 1) {
            $variants[] = $matches[1];
        }
        return array_values(array_unique($variants));
    }

    public function present(object $row, bool $detailed): array
    {
        $data = [
            'reference' => $row->reference,
            'status' => $row->status,
            'items' => json_decode($row->items, true, 512, JSON_THROW_ON_ERROR),
            'custom' => $row->custom,
            'created_at' => Carbon::parse($row->created_at)->toIso8601String(),
            'updated_at' => Carbon::parse($row->updated_at)->toIso8601String(),
        ];
        if ($detailed) {
            $data = [
                'id' => (string) $row->id,
                'name' => $row->name,
                'phone' => $row->phone,
                'area' => $row->area,
                'notes' => $row->notes,
            ] + $data;
        }
        return $data;
    }
}
