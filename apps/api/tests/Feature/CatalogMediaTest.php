<?php

namespace Tests\Feature;

use App\Modules\Identity\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

final class CatalogMediaTest extends IsolatedDatabaseTestCase
{
    private const PASSWORD = 'Synthetic-pass-123';

    private function item(User $owner, string $kind = 'product', string $code = 'sample-1'): string
    {
        $this->asSession($owner);
        $type = $this->postJson('/api/v1/catalog/'.$kind.'/types', ['key'=>'equipment','name'=>'Equipment','fields'=>[],'current_password'=>self::PASSWORD])->assertCreated()->json('data.id');
        return $this->postJson('/api/v1/catalog/'.$kind.'/items', ['type_id'=>$type,'code'=>$code,'name'=>'Synthetic item','price_mode'=>'fixed','amount'=>'1200.50','status'=>'draft','attributes'=>[],'current_password'=>self::PASSWORD])->assertCreated()->json('data.id');
    }

    public function test_owner_uploads_links_updates_and_deletes_media(): void
    {
        Storage::fake('public');
        $owner = $this->owner('media_owner');
        $item = $this->item($owner);
        $base = '/api/v1/catalog/product/items/'.$item.'/media';

        $this->postJson($base, ['media_kind'=>'image','current_password'=>self::PASSWORD])->assertUnprocessable();
        $this->post($base, ['media_kind'=>'image','file'=>UploadedFile::fake()->create('payload.php', 4, 'text/x-php'),'current_password'=>self::PASSWORD])->assertUnprocessable();
        $this->post($base, ['media_kind'=>'image','file'=>UploadedFile::fake()->create('large.png', 6000, 'image/png'),'current_password'=>self::PASSWORD])->assertUnprocessable();
        $this->post($base, ['media_kind'=>'image','file'=>UploadedFile::fake()->create('photo.png', 12, 'image/png'),'current_password'=>'wrong-password'])->assertUnprocessable();
        Storage::disk('public')->assertMissing('catalog');

        $upload = $this->post($base, ['media_kind'=>'image','file'=>UploadedFile::fake()->create('photo.png', 12, 'image/png'),'title'=>'العبوة','current_password'=>self::PASSWORD])
            ->assertCreated()->assertJsonPath('data.media_kind','image')->assertJsonPath('data.source','upload')
            ->assertJsonPath('data.mime_type','image/png')->assertJsonPath('data.size_bytes',12288)
            ->assertJsonPath('data.title','العبوة')->assertJsonPath('data.sort_order',1)->json('data');
        $this->assertStringStartsWith('/api/v1/media/catalog/'.$owner->organization_id.'/product/'.$item.'/', $upload['url']);
        Storage::disk('public')->assertExists(substr($upload['url'], strlen('/api/v1/media/')));
        // The application streams the stored file for the signed-in organization and never exposes a public storage path.
        $file = $this->get($upload['url'])->assertOk()->assertHeader('Content-Type', 'image/png');
        $this->assertStringContainsString('private', (string) $file->headers->get('Cache-Control'));
        $this->get('/api/v1/media/catalog/'.$owner->organization_id.'/product/'.$item.'/00000000-0000-4000-8000-000000000000.png')->assertNotFound();

        $this->postJson($base.'/links', ['media_kind'=>'video','url'=>'http://example.test/clip.mp4','current_password'=>self::PASSWORD])->assertUnprocessable();
        $this->postJson($base.'/links', ['media_kind'=>'video','url'=>'https://user:secret@example.test/clip.mp4','current_password'=>self::PASSWORD])->assertUnprocessable();
        $link = $this->postJson($base.'/links', ['media_kind'=>'video','url'=>'https://www.youtube.com/watch?v=dQw4w9WgXcQ','title'=>'شرح الاستخدام','current_password'=>self::PASSWORD])
            ->assertCreated()->assertJsonPath('data.source','external')->assertJsonPath('data.sort_order',2)->json('data');
        $document = $this->post($base, ['media_kind'=>'document','file'=>UploadedFile::fake()->create('manual.pdf', 8, 'application/pdf'),'current_password'=>self::PASSWORD])
            ->assertCreated()->assertJsonPath('data.sort_order',3)->json('data');
        $this->assertStringContainsString('attachment', (string) $this->get($document['url'])->assertOk()->headers->get('Content-Disposition'));

        $this->getJson($base)->assertOk()->assertJsonCount(3,'data')->assertJsonPath('data.0.id',$upload['id'])->assertJsonPath('data.1.id',$link['id']);
        $this->getJson('/api/v1/catalog/product/items')->assertOk()->assertJsonPath('data.0.media_count',3);

        $this->patchJson($base.'/'.$upload['id'], ['title'=>'صورة العبوة','title_en'=>'Pack photo','sort_order'=>5,'current_password'=>self::PASSWORD])
            ->assertOk()->assertJsonPath('data.title','صورة العبوة')->assertJsonPath('data.title_en','Pack photo')->assertJsonPath('data.sort_order',5);
        $this->patchJson($base.'/'.$upload['id'], ['title'=>null,'title_en'=>null,'sort_order'=>0])->assertUnprocessable();

        $this->deleteJson($base.'/'.$upload['id'], ['current_password'=>self::PASSWORD])->assertOk()->assertJsonPath('data.status','deleted');
        Storage::disk('public')->assertMissing(substr($upload['url'], strlen('/api/v1/media/')));
        $this->get($upload['url'])->assertNotFound();
        $this->deleteJson($base.'/'.$upload['id'], ['current_password'=>self::PASSWORD])->assertNotFound();
        $this->deleteJson($base.'/'.$link['id'], ['current_password'=>self::PASSWORD])->assertOk();
        $this->getJson($base)->assertOk()->assertJsonCount(1,'data');
        foreach (['catalog.media.upload','catalog.media.link','catalog.media.update','catalog.media.delete'] as $action) {
            $this->assertDatabaseHas('audit_events', ['actor_id'=>$owner->id,'action'=>$action,'resource_type'=>'catalog_media']);
        }
    }

    public function test_media_is_scoped_and_requires_catalog_permissions(): void
    {
        Storage::fake('public');
        $owner = $this->owner('media_scope');
        $other = $this->owner('media_other');
        $item = $this->item($owner);
        $base = '/api/v1/catalog/product/items/'.$item.'/media';
        $this->postJson($base.'/links', ['media_kind'=>'image','url'=>'https://example.test/photo.jpg','current_password'=>self::PASSWORD])->assertCreated();
        $file = $this->post($base, ['media_kind'=>'image','file'=>UploadedFile::fake()->create('photo.png', 12, 'image/png'),'current_password'=>self::PASSWORD])->assertCreated()->json('data');

        $this->asSession($other)->getJson($base)->assertNotFound();
        $this->postJson($base.'/links', ['media_kind'=>'image','url'=>'https://example.test/other.jpg','current_password'=>self::PASSWORD])->assertNotFound();
        $this->get($file['url'])->assertForbidden();
        $this->asSession($owner)->getJson('/api/v1/catalog/service/items/'.$item.'/media')->assertNotFound();

        // A delegated reader inside the same organization sees the record and its file but cannot write.
        $this->asSession($this->staff($owner, 'media_reader', ['catalog.read']))->getJson($base)->assertOk()->assertJsonCount(2,'data');
        $this->get($file['url'])->assertOk();
        $this->postJson($base.'/links', ['media_kind'=>'image','url'=>'https://example.test/reader.jpg'])->assertForbidden();
        $this->post($base, ['media_kind'=>'image','file'=>UploadedFile::fake()->create('photo.png', 12, 'image/png')])->assertForbidden();
        $this->asSession($this->user('media_guest'))->getJson($base)->assertForbidden();
        $this->get($file['url'])->assertForbidden();
        $this->app['auth']->forgetGuards();
        $this->get($file['url'])->assertUnauthorized();
    }

    public function test_delegated_manager_writes_without_owner_password_and_cannot_administer_identity(): void
    {
        Storage::fake('public');
        $manager = $this->user('catalog_manager', ['catalog.read', 'catalog.manage']);
        $this->asSession($manager);
        $this->getJson('/api/v1/auth/me')->assertOk()->assertJsonPath('data.is_owner', false)->assertJsonPath('data.permissions', ['catalog.manage', 'catalog.read']);
        $type = $this->postJson('/api/v1/catalog/product/types', ['key'=>'equipment','name'=>'Equipment','fields'=>[]])->assertCreated()->json('data.id');
        $payload = ['type_id'=>$type,'code'=>'sample-1','name'=>'Synthetic item','price_mode'=>'quote','amount'=>null,'status'=>'draft','attributes'=>[]];
        $this->postJson('/api/v1/catalog/product/items', $payload + ['current_password'=>self::PASSWORD])->assertUnprocessable();
        $item = $this->postJson('/api/v1/catalog/product/items', $payload)->assertCreated()->json('data.id');
        $this->patchJson('/api/v1/catalog/product/items/'.$item, array_replace($payload, ['revision'=>1,'status'=>'published']))
            ->assertOk()->assertJsonPath('data.status','published')->assertJsonPath('data.published_by',(string)$manager->id);
        $this->postJson('/api/v1/catalog/product/items/'.$item.'/media/links', ['media_kind'=>'video','url'=>'https://example.test/clip.mp4'])->assertCreated();
        $this->postJson('/api/v1/identity/roles', ['key'=>'x','name'=>'X','permissions'=>[],'current_password'=>self::PASSWORD])->assertForbidden();
        $this->patchJson('/api/v1/organization', ['name'=>'X','currency_code'=>'YER','timezone'=>'Asia/Aden','current_password'=>self::PASSWORD])->assertForbidden();
        $this->assertDatabaseHas('audit_events', ['actor_id'=>$manager->id,'action'=>'catalog.item.publish','resource_id'=>$item]);
    }

    public function test_publishing_records_actor_and_clears_on_unpublish(): void
    {
        $owner = $this->owner('publish_owner');
        $this->asSession($owner);
        $this->getJson('/api/v1/auth/me')->assertOk()->assertJsonPath('data.is_owner', true);
        $type = $this->postJson('/api/v1/catalog/product/types', ['key'=>'equipment','name'=>'Equipment','fields'=>[],'current_password'=>self::PASSWORD])->assertCreated()->json('data.id');
        $payload = ['type_id'=>$type,'code'=>'sample-1','name'=>'Synthetic item','name_en'=>'Synthetic item','description'=>'وصف','description_en'=>'Description','price_mode'=>'fixed','amount'=>'0','status'=>'published','attributes'=>[],'current_password'=>self::PASSWORD];
        $this->postJson('/api/v1/catalog/product/items', array_replace($payload,['status'=>'archived']))->assertUnprocessable();
        $created = $this->postJson('/api/v1/catalog/product/items', $payload)->assertCreated()
            ->assertJsonPath('data.status','published')->assertJsonPath('data.published_by',(string)$owner->id)
            ->assertJsonPath('data.description_en','Description')->assertJsonPath('data.media_count',0)->json('data');
        $this->assertNotNull($created['published_at']);
        $this->assertDatabaseHas('audit_events', ['actor_id'=>$owner->id,'action'=>'catalog.item.publish','resource_id'=>$created['id']]);
        $this->getJson('/api/v1/catalog/product/items?status=published')->assertOk()->assertJsonCount(1,'data');
        $this->getJson('/api/v1/catalog/product/items?status=draft')->assertOk()->assertJsonCount(0,'data');

        $this->patchJson('/api/v1/catalog/product/items/'.$created['id'], array_replace($payload,['revision'=>1,'status'=>'ready']))
            ->assertOk()->assertJsonPath('data.status','ready');
        $this->assertDatabaseHas('catalog_items', ['id'=>$created['id'],'status'=>'ready','published_at'=>null,'published_by'=>null]);
        $this->assertDatabaseHas('audit_events', ['actor_id'=>$owner->id,'action'=>'catalog.item.unpublish','resource_id'=>$created['id']]);
    }

    public function test_roles_accept_catalog_capabilities_but_not_protected_ones(): void
    {
        $owner = $this->owner('role_owner');
        $this->asSession($owner);
        $this->getJson('/api/v1/identity/permissions')->assertOk()
            ->assertJsonPath('data.delegable', ['organization.profile.read','identity.user.read','identity.role.read','identity.audit.read','catalog.read','catalog.manage','requests.read','requests.manage'])
            ->assertJsonPath('data.protected', ['organization.profile.update','organization.branch.manage','identity.user.manage','identity.role.manage']);
        $role = $this->postJson('/api/v1/identity/roles', ['key'=>'catalog_manager','name'=>'مدير الكتالوج','permissions'=>['catalog.read','catalog.manage'],'current_password'=>self::PASSWORD])->assertCreated()->json('data.id');
        $staff = $this->postJson('/api/v1/identity/users', ['name'=>'Staff','email'=>'manager@example.test','password'=>'Temporary-pass-456','password_confirmation'=>'Temporary-pass-456','role_ids'=>[$role],'current_password'=>self::PASSWORD])->assertCreated()->json('data.id');
        $manager = User::query()->findOrFail($staff);
        $manager->must_change_password = false;
        $manager->save();
        $this->asSession($manager->fresh())->getJson('/api/v1/catalog/product/items')->assertOk();
        $this->postJson('/api/v1/identity/roles', ['key'=>'protected','name'=>'Protected','permissions'=>['identity.user.manage'],'current_password'=>self::PASSWORD])->assertUnprocessable();
    }
}
