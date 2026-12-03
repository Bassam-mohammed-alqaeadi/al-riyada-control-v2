<?php

namespace App\Modules\Catalog\Controllers;

use App\Modules\Catalog\Services\CatalogMutation;
use App\Modules\Catalog\Services\DefinitionValidator;
use App\Modules\Catalog\Services\PilotDatabase;
use App\Modules\Identity\Models\User;
use App\Modules\Identity\Services\Audit;
use App\Modules\Identity\Services\Permissions;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

final class CatalogController
{
    public function __construct(private CatalogMutation $mutation, private Audit $audit, private DefinitionValidator $validator, private PilotDatabase $pilot) {}

    private function scoped(Request $request, string $kind, string $table)
    {
        $this->pilot->require();
        abort_unless(app(Permissions::class)->allows($request->user('web'), 'catalog.read'), 403);
        return DB::table($table)->where('organization_id', $request->user('web')->organization_id)->where('kind', $kind);
    }

    private function counted($query)
    {
        return $query->select('catalog_items.*')->selectSub('select count(*) from catalog_media where catalog_media.organization_id = catalog_items.organization_id and catalog_media.kind = catalog_items.kind and catalog_media.item_id = catalog_items.id','media_count');
    }

    private function typeRow(object $row): array
    {
        return ['id'=>(string)$row->id,'key'=>$row->key,'name'=>$row->name,'version'=>(int)$row->version,'fields'=>json_decode($row->definition,true,512,JSON_THROW_ON_ERROR)['fields']];
    }

    private function itemRow(object $row): array
    {
        return ['id'=>(string)$row->id,'type_id'=>(string)$row->type_id,'code'=>$row->code,'name'=>$row->name,'name_en'=>$row->name_en,'category'=>$row->category,'description'=>$row->description,'description_en'=>$row->description_en,'price_mode'=>$row->price_mode,'amount'=>$row->amount===null?null:(string)$row->amount,'currency_code'=>$row->currency_code,'status'=>$row->status,'published_at'=>$row->published_at===null?null:Carbon::parse($row->published_at)->toIso8601String(),'published_by'=>$row->published_by===null?null:(string)$row->published_by,'attributes'=>json_decode($row->attributes,false,512,JSON_THROW_ON_ERROR),'revision'=>(int)$row->revision,'media_count'=>(int)($row->media_count??0)];
    }

    public function types(Request $request, string $kind): JsonResponse
    {
        $rows = $this->scoped($request,$kind,'catalog_types')->orderBy('name')->orderBy('id')->limit(100)->get();
        return response()->json(['data'=>$rows->map(fn ($row)=>$this->typeRow($row))->all()]);
    }

    public function createType(Request $request, string $kind): JsonResponse
    {
        $this->pilot->require();
        $data = $request->validate(['key'=>['required','regex:/^[a-z][a-z0-9_]{0,63}$/D','not_in:constructor,prototype,__proto__'],'name'=>['required','string','max:160'],'fields'=>['present','array','max:20']]);
        $definition = $this->validator->definition($data['fields']);
        return $this->mutation->run($request,'catalog.manage',function (User $actor) use ($kind,$data,$definition) {
            $scope = DB::table('catalog_types')->where('organization_id',$actor->organization_id)->where('kind',$kind);
            if ($scope->count()>=100) throw ValidationException::withMessages(['fields'=>['Type limit reached.']]);
            $id = DB::table('catalog_types')->insertGetId(['organization_id'=>$actor->organization_id,'kind'=>$kind,'key'=>$data['key'],'name'=>$data['name'],'version'=>1,'definition'=>json_encode($definition,JSON_THROW_ON_ERROR),'created_at'=>now(),'updated_at'=>now()]);
            $this->audit->record($actor,'catalog.type.create','catalog_type',$id);
            return response()->json(['data'=>$this->typeRow(DB::table('catalog_types')->where('id',$id)->first())],201);
        });
    }

    public function items(Request $request, string $kind): JsonResponse
    {
        $query = $this->counted($this->scoped($request,$kind,'catalog_items'));
        $data = $request->validate(['page'=>['sometimes','integer','min:1','max:10000'],'q'=>['sometimes','nullable','string','max:100'],'status'=>['sometimes',Rule::in(['draft','ready','published','archived'])],'sort'=>['sometimes',Rule::in(['newest','name','code'])]]);
        if (isset($data['q']) && $data['q'] !== '') {
            $search = mb_strtolower($data['q']);
            $query->where(function ($q) use ($search) {
                foreach (['name','name_en','code','category'] as $column) {
                    $q->orWhereRaw("strpos(lower(coalesce($column, '')), ?) > 0",[$search]);
                }
            });
        }
        if (isset($data['status'])) $query->where('status',$data['status']);
        if (($data['sort']??'newest')==='name') $query->orderBy('name');
        if (($data['sort']??'newest')==='code') $query->orderBy('code');
        $page = $query->orderByDesc('id')->paginate(20);
        $currency = DB::table('organizations')->where('id',$request->user('web')->organization_id)->value('currency_code');
        return response()->json(['data'=>array_map(fn ($row)=>$this->itemRow($row),$page->items()),'meta'=>['page'=>$page->currentPage(),'last_page'=>$page->lastPage(),'total'=>$page->total(),'currency_code'=>$currency]]);
    }

    public function createItem(Request $request, string $kind): JsonResponse
    {
        return $this->save($request,$kind,null);
    }

    public function updateItem(Request $request, string $kind, string $item): JsonResponse
    {
        return $this->save($request,$kind,$item);
    }

    private function save(Request $request, string $kind, ?string $id): JsonResponse
    {
        $this->pilot->require();
        $data = $request->validate([
            'type_id'=>['required','regex:/^[1-9][0-9]{0,17}$/D'],
            'code'=>['required','regex:/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/D'],
            'name'=>['required','string','max:160'],'name_en'=>['nullable','string','max:160'],
            'category'=>['nullable','string','max:120'],'description'=>['nullable','string','max:5000'],'description_en'=>['nullable','string','max:5000'],
            'price_mode'=>['required',Rule::in(['fixed','quote'])],
            'amount'=>['present','nullable','string','regex:/^(0|[1-9][0-9]{0,11})(\.[0-9]{1,2})?$/D'],
            'status'=>['required',Rule::in(['draft','ready','published','archived'])],
            'attributes'=>['present','array','max:20'],
            'revision'=>[$id===null?'prohibited':'required','integer','min:1','max:2147483646'],
        ]);
        if (($data['price_mode']==='fixed') !== ($data['amount']!==null)) throw ValidationException::withMessages(['amount'=>['Fixed price requires an amount; quotation must not have one.']]);
        if ($id===null && $data['status']==='archived') throw ValidationException::withMessages(['status'=>['New records cannot be archived.']]);
        return $this->mutation->run($request,'catalog.manage',function (User $actor) use ($kind,$data,$id) {
            $type = DB::table('catalog_types')->where('organization_id',$actor->organization_id)->where('kind',$kind)->where('id',$data['type_id'])->first();
            if (!$type) throw ValidationException::withMessages(['type_id'=>['Unknown type for this catalog.']]);
            $attrs = $this->validator->attributes(json_decode($type->definition,true,512,JSON_THROW_ON_ERROR),$data['attributes']);
            $existing = $id===null?null:DB::table('catalog_items')->where('organization_id',$actor->organization_id)->where('kind',$kind)->where('id',$id)->lockForUpdate()->first();
            if ($id!==null) {
                abort_unless($existing,404);
                abort_if((int)$existing->revision!==(int)$data['revision'],409,'Record changed; reload before saving.');
                if ((string)$existing->type_id!==(string)$type->id) throw ValidationException::withMessages(['type_id'=>['Changing a record type requires a reviewed migration.']]);
            }
            $currency = $existing?->currency_code ?? DB::table('organizations')->where('id',$actor->organization_id)->value('currency_code');
            $publishing = $data['status']==='published';
            $values = ['organization_id'=>$actor->organization_id,'kind'=>$kind,'type_id'=>$type->id,'code'=>strtoupper($data['code']),'name'=>$data['name'],'name_en'=>$data['name_en']??null,'category'=>$data['category']??null,'description'=>$data['description']??null,'description_en'=>$data['description_en']??null,'price_mode'=>$data['price_mode'],'amount'=>$data['amount'],'currency_code'=>$currency,'status'=>$data['status'],'published_at'=>$publishing?now():null,'published_by'=>$publishing?$actor->id:null,'attributes'=>json_encode((object)$attrs,JSON_THROW_ON_ERROR),'revision'=>$existing?(int)$existing->revision+1:1,'updated_at'=>now()];
            if ($existing) DB::table('catalog_items')->where('id',$existing->id)->update($values);
            else $id=DB::table('catalog_items')->insertGetId($values+['created_at'=>now()]);
            $this->audit->record($actor,$existing?'catalog.item.update':'catalog.item.create','catalog_item',(int)$id);
            // Publication changes are recorded separately from the ordinary edit so the approver stays traceable.
            if ($publishing !== ($existing?->status === 'published')) $this->audit->record($actor,$publishing?'catalog.item.publish':'catalog.item.unpublish','catalog_item',(int)$id);
            return response()->json(['data'=>$this->itemRow($this->counted(DB::table('catalog_items')->where('id',$id))->first())],$existing?200:201);
        });
    }
}
