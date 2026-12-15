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

    public function latinDigits(string $value): string
    {
        return strtr($value, array_combine(
            preg_split('//u', '٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹', -1, PREG_SPLIT_NO_EMPTY),
            str_split('01234567890123456789')
        ));
    }

    public function normalizeReference(string $value): string
    {
        $value = strtoupper(trim($this->latinDigits($value)));
        return preg_replace('/^RQ[\s-]*([A-Z0-9]{10})$/D', 'RQ-$1', $value);
    }

    // Keep digits and a single leading +; spaces, dashes and parentheses are formatting only.
    public function normalizePhone(string $phone): string
    {
        $phone = trim($this->latinDigits($phone));
        $prefix = str_starts_with($phone, '+') ? '+' : '';
        $digits = preg_replace('/\D+/', '', $phone);
        if ($prefix === '' && str_starts_with($digits, '00')) return '+'.substr($digits, 2);
        return $prefix.$digits;
    }

    // Yemeni numbers are commonly written 7xxxxxxxx, 9677xxxxxxxx or +9677xxxxxxxx;
    // all three must match the same stored request during tracking.
    public function phoneVariants(string $normalized): array
    {
        $digits = ltrim($normalized, '+');
        $variants = [$normalized, $digits, '+'.$digits, '00'.$digits];
        if (preg_match('/^7\d{8}$/', $digits) === 1) {
            $variants[] = '967'.$digits;
            $variants[] = '+967'.$digits;
            $variants[] = '00967'.$digits;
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
