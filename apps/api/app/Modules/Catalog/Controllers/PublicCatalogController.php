<?php

namespace App\Modules\Catalog\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

// Read-only public catalog for the website: published items only, safe fields
// only, single-company deployment so the first active organization is the site.
final class PublicCatalogController
{
    public function items(string $kind): JsonResponse
    {
        $organization = DB::table('organizations')->where('active', true)->orderBy('id')->first();
        if ($organization === null) {
            return response()->json(['data' => []]);
        }
        $rows = DB::table('catalog_items')
            ->where('organization_id', $organization->id)
            ->where('kind', $kind)
            ->where('status', 'published')
            ->orderBy('name')->orderBy('id')->limit(200)
            ->get(['id', 'code', 'name', 'name_en', 'category', 'description', 'description_en', 'price_mode', 'amount', 'currency_code', 'attributes']);
        return response()->json(['data' => $rows->map(fn ($row) => [
            'id' => (string) $row->id,
            'code' => $row->code,
            'name' => $row->name,
            'name_en' => $row->name_en,
            'category' => $row->category,
            'description' => $row->description,
            'description_en' => $row->description_en,
            'price_mode' => $row->price_mode,
            'amount' => $row->amount === null ? null : (string) $row->amount,
            'currency_code' => $row->currency_code,
            'attributes' => json_decode($row->attributes, false, 512, JSON_THROW_ON_ERROR),
        ])->all()]);
    }
}
