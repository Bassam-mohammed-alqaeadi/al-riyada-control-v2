<?php

namespace Tests\Feature;

use App\Modules\Identity\Models\User;
use Illuminate\Support\Facades\DB;

final class VisitorRequestTest extends IsolatedDatabaseTestCase
{
    private int $sequence = 0;

    private function catalogItem(User $owner, string $kind, string $status = 'published'): int
    {
        $this->sequence++;
        $type = DB::table('catalog_types')->insertGetId([
            'organization_id' => $owner->organization_id, 'kind' => $kind,
            'key' => 'type_'.$this->sequence, 'name' => 'Type', 'version' => 1,
            'definition' => json_encode(['fields' => []], JSON_THROW_ON_ERROR),
        ]);
        return DB::table('catalog_items')->insertGetId([
            'organization_id' => $owner->organization_id, 'kind' => $kind, 'type_id' => $type,
            'code' => 'item-'.$this->sequence, 'name' => 'خدمة '.$this->sequence,
            'price_mode' => 'quote', 'amount' => null, 'currency_code' => 'YER',
            'status' => $status, 'attributes' => '{}', 'revision' => 1,
            'published_at' => $status === 'published' ? now() : null,
            'published_by' => $status === 'published' ? $owner->id : null,
        ]);
    }

    public function test_visitor_creates_request_with_published_items_snapshot(): void
    {
        $owner = $this->owner('request_owner');
        $service = $this->catalogItem($owner, 'service');
        $product = $this->catalogItem($owner, 'product');

        $response = $this->postJson('/api/v1/public/requests', [
            'name' => 'زائر تجريبي', 'phone' => '+967 777 123 456', 'area' => 'صنعاء',
            'notes' => 'يفضل صباحاً',
            'items' => [
                ['kind' => 'service', 'id' => (string) $service, 'quantity' => 2],
                ['kind' => 'service', 'id' => $service, 'quantity' => 1],
                ['kind' => 'product', 'id' => $product, 'quantity' => 3],
            ],
        ])->assertCreated()->assertJsonPath('data.status', 'new');

        $reference = $response->json('data.reference');
        $this->assertMatchesRegularExpression('/^RQ-[A-HJ-KM-NP-Z2-9]{10}$/', $reference);
        $this->assertNotNull($response->json('data.created_at'));
        $row = DB::table('visitor_requests')->where('reference', $reference)->first();
        $this->assertSame($owner->organization_id, $row->organization_id);
        $this->assertSame('+967777123456', $row->phone);
        $items = json_decode($row->items, true, 512, JSON_THROW_ON_ERROR);
        $this->assertCount(2, $items);
        $this->assertSame(3, $items[0]['quantity']); // duplicate lines merged
        $this->assertSame('خدمة 1', $items[0]['name']);
    }

    public function test_arabic_phone_digits_and_international_prefix_track_same_request(): void
    {
        $this->owner('request_arabic_digits');
        $response = $this->postJson('/api/v1/public/requests', [
            'name' => 'زائر', 'phone' => '٠٠٩٦٧ ٧٧٧١٢٣٤٥٦', 'custom' => 'طلب معاينة',
        ])->assertCreated();
        $reference = $response->json('data.reference');
        $this->assertDatabaseHas('visitor_requests', ['reference' => $reference, 'phone' => '+967777123456']);
        foreach (['٧٧٧١٢٣٤٥٦', '00967777123456', '+967777123456'] as $phone) {
            $this->getJson('/api/v1/public/requests/'.rawurlencode(strtolower(str_replace('-', ' ', $reference))).'?phone='.rawurlencode($phone))
                ->assertOk()->assertJsonPath('data.reference', $reference);
        }
        $this->getJson('/api/v1/public/requests/'.$reference.'?phone=777123457')->assertNotFound();
        // Existing records saved before canonicalization still track.
        DB::table('visitor_requests')->where('reference', $reference)->update(['phone' => '00967777123456']);
        $this->getJson('/api/v1/public/requests/'.$reference.'?phone=777123456')->assertOk();
    }

    public function test_custom_only_request_and_validation_rules(): void
    {
        $this->owner('request_validation');
        $this->postJson('/api/v1/public/requests', [
            'name' => 'زائر', 'phone' => '777123456', 'custom' => 'أحتاج زيارة تقييم',
        ])->assertCreated();
        $this->assertDatabaseHas('visitor_requests', ['custom' => 'أحتاج زيارة تقييم', 'phone' => '777123456']);

        // Distinct phones per case so the per-phone rate limit stays out of the way.
        $cases = [
            ['name' => 'ز', 'phone' => '777000001', 'custom' => 'طلب'],
            ['name' => str_repeat('ا', 121), 'phone' => '777000002', 'custom' => 'طلب'],
            ['name' => 'زائر', 'phone' => '123', 'custom' => 'طلب'],
            ['name' => 'زائر', 'phone' => 'not-a-phone', 'custom' => 'طلب'],
            ['name' => 'زائر', 'phone' => '777000005'],
            ['name' => 'زائر', 'phone' => '777000006', 'items' => []],
            ['name' => 'زائر', 'phone' => '777000007', 'custom' => str_repeat('ا', 161)],
            ['name' => 'زائر', 'phone' => '777000008', 'custom' => 'طلب', 'notes' => str_repeat('ا', 1001)],
            ['name' => 'زائر', 'phone' => '777000009', 'items' => [['kind' => 'other', 'id' => 1, 'quantity' => 1]]],
            ['name' => 'زائر', 'phone' => '777000010', 'items' => [['kind' => 'service', 'id' => 1, 'quantity' => 0]]],
            ['name' => 'زائر', 'phone' => '777000011', 'items' => [['kind' => 'service', 'id' => 1, 'quantity' => 100]]],
            ['name' => 'زائر', 'phone' => '777000012', 'items' => array_fill(0, 21, ['kind' => 'service', 'id' => 1, 'quantity' => 1])],
        ];
        foreach ($cases as $payload) {
            $this->postJson('/api/v1/public/requests', $payload)->assertUnprocessable();
        }
        $this->assertSame(1, DB::table('visitor_requests')->count());
    }

    public function test_unpublished_missing_and_other_organization_items_are_rejected(): void
    {
        $owner = $this->owner('request_scope');
        $other = $this->owner('request_other');
        $draft = $this->catalogItem($owner, 'service', 'draft');
        $foreign = $this->catalogItem($other, 'service');

        foreach ([$draft, $foreign, 999999] as $index => $id) {
            $this->postJson('/api/v1/public/requests', [
                'name' => 'زائر', 'phone' => '77710000'.$index,
                'items' => [['kind' => 'service', 'id' => $id, 'quantity' => 1]],
            ])->assertUnprocessable();
        }
        // Right id, wrong kind is also unavailable.
        $published = $this->catalogItem($owner, 'product');
        $this->postJson('/api/v1/public/requests', [
            'name' => 'زائر', 'phone' => '777100009',
            'items' => [['kind' => 'service', 'id' => $published, 'quantity' => 1]],
        ])->assertUnprocessable();
        $this->assertSame(0, DB::table('visitor_requests')->count());
    }

    public function test_honeypot_gets_plausible_success_and_stores_nothing(): void
    {
        $this->owner('request_honeypot');
        $this->postJson('/api/v1/public/requests', [
            'name' => 'Bot', 'phone' => '777123456', 'custom' => 'spam', 'website' => 'https://spam.example',
        ])->assertCreated()->assertJsonPath('data.status', 'new');
        $this->assertSame(0, DB::table('visitor_requests')->count());
    }

    public function test_tracking_requires_matching_phone_and_leaks_nothing(): void
    {
        $this->owner('request_track');
        $reference = $this->postJson('/api/v1/public/requests', [
            'name' => 'زائر', 'phone' => '777123456', 'notes' => 'سر', 'custom' => 'طلب خاص',
        ])->assertCreated()->json('data.reference');

        foreach (['777123456', '+967777123456', '967 777 123 456'] as $phone) {
            $this->getJson('/api/v1/public/requests/'.$reference.'?phone='.urlencode($phone))
                ->assertOk()->assertJsonPath('data.reference', $reference)
                ->assertJsonPath('data.status', 'new')->assertJsonPath('data.custom', 'طلب خاص')
                ->assertJsonMissingPath('data.name')->assertJsonMissingPath('data.phone')
                ->assertJsonMissingPath('data.notes')->assertJsonMissingPath('data.id');
        }
        $wrongPhone = $this->getJson('/api/v1/public/requests/'.$reference.'?phone=777999999')->assertNotFound();
        $unknown = $this->getJson('/api/v1/public/requests/RQ-ABCDEFGHJK?phone=777123456')->assertNotFound();
        $this->assertSame($wrongPhone->json(), $unknown->json());
        $this->getJson('/api/v1/public/requests/'.$reference)->assertNotFound();
        $this->getJson('/api/v1/public/requests/not-a-reference?phone=777123456')->assertNotFound();
    }

    public function test_panel_reads_and_updates_only_own_organization(): void
    {
        $owner = $this->owner('request_panel');
        $other = $this->owner('request_panel_other');
        $reference = $this->postJson('/api/v1/public/requests', [
            'name' => 'زائر', 'phone' => '777123456', 'custom' => 'طلب',
        ])->assertCreated()->json('data.reference');
        $id = DB::table('visitor_requests')->where('reference', $reference)->value('id');
        DB::table('visitor_requests')->insert([
            'organization_id' => $other->organization_id, 'reference' => 'RQ-ABCDEFGHJK',
            'name' => 'آخر', 'phone' => '777654321', 'custom' => 'طلب آخر', 'items' => '[]',
            'status' => 'new', 'created_at' => now(), 'updated_at' => now(),
        ]);
        $this->assertDatabaseHas('permissions', ['key' => 'requests.read']);
        $this->assertDatabaseHas('permissions', ['key' => 'requests.manage']);

        $this->getJson('/api/v1/identity/requests')->assertUnauthorized();

        $this->asSession($owner)->getJson('/api/v1/identity/requests')
            ->assertOk()->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.reference', $reference)
            ->assertJsonPath('data.0.phone', '777123456')
            ->assertJsonPath('meta.total', 1);
        $this->getJson('/api/v1/identity/requests/'.$id)->assertOk()->assertJsonPath('data.name', 'زائر');
        $this->patchJson('/api/v1/identity/requests/'.$id, ['status' => 'contacted'])
            ->assertOk()->assertJsonPath('data.status', 'contacted');
        $this->assertDatabaseHas('audit_events', [
            'actor_id' => $owner->id, 'action' => 'visitor_request.status.update',
            'resource_type' => 'visitor_request', 'resource_id' => $id,
        ]);
        $this->patchJson('/api/v1/identity/requests/'.$id, ['status' => 'bogus'])->assertUnprocessable();
        $this->getJson('/api/v1/identity/requests?status=contacted')->assertOk()->assertJsonCount(1, 'data');
        $this->getJson('/api/v1/identity/requests?status=new')->assertOk()->assertJsonCount(0, 'data');

        // Another organization's owner cannot see or change it.
        $this->asSession($other)->getJson('/api/v1/identity/requests/'.$id)->assertNotFound();
        $this->patchJson('/api/v1/identity/requests/'.$id, ['status' => 'cancelled'])->assertNotFound();
        $this->getJson('/api/v1/identity/requests')->assertOk()->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.reference', 'RQ-ABCDEFGHJK');
        $this->assertDatabaseHas('visitor_requests', ['id' => $id, 'status' => 'contacted']);

        // Delegated read-only staff can read but not update; no grant means no access.
        $reader = $this->staff($owner, 'request_reader', ['requests.read']);
        $this->asSession($reader)->getJson('/api/v1/identity/requests')->assertOk();
        $this->patchJson('/api/v1/identity/requests/'.$id, ['status' => 'completed'])->assertForbidden();
        $outsider = $this->staff($owner, 'request_outsider', ['catalog.read']);
        $this->asSession($outsider)->getJson('/api/v1/identity/requests')->assertForbidden();
        $this->getJson('/api/v1/identity/requests/'.$id)->assertForbidden();
    }

    public function test_create_and_track_rate_limits(): void
    {
        $this->owner('request_limits');
        $reference = null;
        for ($i = 0; $i < 5; $i++) {
            $reference = $this->postJson('/api/v1/public/requests', [
                'name' => 'زائر', 'phone' => '777123456', 'custom' => 'طلب '.$i,
            ])->assertCreated()->json('data.reference');
        }
        $this->postJson('/api/v1/public/requests', [
            'name' => 'زائر', 'phone' => '777123456', 'custom' => 'طلب زائد',
        ])->assertStatus(429);
        // A different phone from the same address is a different budget.
        $this->postJson('/api/v1/public/requests', [
            'name' => 'زائر', 'phone' => '777654321', 'custom' => 'طلب آخر',
        ])->assertCreated();

        for ($i = 0; $i < 10; $i++) {
            $this->getJson('/api/v1/public/requests/'.$reference.'?phone=777999999')->assertNotFound();
        }
        $this->getJson('/api/v1/public/requests/'.$reference.'?phone=777999999')->assertStatus(429);
    }
}
