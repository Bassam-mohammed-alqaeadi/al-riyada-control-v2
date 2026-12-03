import test from "node:test"
import assert from "node:assert/strict"
import ts from "typescript"
import fs from "node:fs"
async function load(path){
 const source=fs.readFileSync(new URL(path,import.meta.url),"utf8")
 const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText
 return import("data:text/javascript;base64,"+Buffer.from(js).toString("base64"))
}
const {normalizePreferences,decodePreferences,defaults}=await load("../src/lib/preferences/definition.ts")
const {sanitizeRecentRoutes,rememberRoute}=await load("../src/lib/recent-searches.ts")
const {parseFormDefinition,validateValues,initialValues}=await load("../src/lib/dynamic-ui/validation.ts")
test("preferences validate invalid values and versions",()=>{assert.deepEqual(normalizePreferences({theme:"bad",searchHistory:"false"}),defaults);assert.equal(decodePreferences("{"),null);assert.equal(decodePreferences('{"version":2}'),null);assert.equal(normalizePreferences({searchHistory:false}).searchHistory,false)})
test("recent route whitelist, uniqueness, limit and ordering",()=>{const allowed=Array.from({length:12},(_,i)=>"/"+i);assert.equal(sanitizeRecentRoutes([...allowed,"/unknown"],allowed).length,8);assert.deepEqual(rememberRoute(["/1","/2"],"/2",allowed),["/2","/1"]);assert.deepEqual(sanitizeRecentRoutes(["/unknown",42],allowed),[])})
const schema={version:1,key:"demo",sections:[{key:"basic",label:{ar:"أساسي"},fields:[{key:"name",kind:"text",label:{ar:"اسم"},required:true,maxLength:5},{key:"count",kind:"integer",label:{ar:"عدد"},min:0,max:10},{key:"enabled",kind:"boolean",label:{ar:"نشط"}},{key:"option",kind:"select",label:{ar:"خيار"},options:[{value:"one",label:{ar:"أول"}}]}]}]}
test("schema rejects unknown kinds, duplicate and reserved keys",()=>{assert.ok(parseFormDefinition(schema));for(const patch of [{kind:"script"},{key:"constructor"},{key:"count"}]){const copy=structuredClone(schema);Object.assign(copy.sections[0].fields[0],patch);assert.equal(parseFormDefinition(copy),null)}})
test("value validation distinguishes false and zero from empty",()=>{assert.deepEqual(validateValues(schema,{name:"abc",count:0,enabled:false,option:"one"}),{});assert.ok(validateValues(schema,initialValues(schema)).name);assert.ok(validateValues(schema,{name:"abcdef",count:11,enabled:"false",option:"bad",extra:1}).extra);assert.ok(validateValues(schema,{name:"abc",count:NaN}).count)})

const {validateView,queryRows}=await load("../src/lib/dynamic-ui/view-runtime.ts")
test("view rejects unregistered and duplicate columns",()=>{const column={field:"name",label:{ar:"اسم"}};const view={version:1,key:"v",kind:"table",columns:[column]};assert.ok(validateView(view,schema));assert.equal(validateView({...view,columns:[column,column]},schema),false);assert.equal(validateView({...view,columns:[{...column,field:"private"}]},schema),false)})
test("view search, sorting and pagination are deterministic",()=>{const view={version:1,key:"v",kind:"table",columns:[{field:"count",label:{ar:"عدد"}}]};const rows=[{id:"1",values:{count:10}},{id:"2",values:{count:2}},{id:"3",values:{count:null}}];const q={search:"",sortField:"count",direction:"asc",page:1,pageSize:2};assert.deepEqual(queryRows(rows,view,q).rows.map(r=>r.id),["2","1"]);assert.equal(queryRows(rows,view,{...q,page:99}).page,2);assert.equal(queryRows(rows,view,{...q,search:"10"}).total,1);assert.equal(queryRows(rows,view,{...q,pageSize:NaN}).lastPage,1)})
test("unknown hostile value keys are reported safely",()=>{const errors=validateValues(schema,JSON.parse('{"name":"abc","__proto__":1}'));assert.equal(Object.hasOwn(errors,"__proto__"),true)})

const {validateType,validateDraft,validAmount,filterItems,validExternalUrl,videoEmbedUrl,mediaSrc,mediaKindFor,formatBytes}=await load("../src/features/catalog/model.ts")
const catalogType={id:"1",key:"synthetic",name:"Synthetic",version:1,fields:[{key:"count",label:"Count",kind:"integer",required:true},{key:"enabled",label:"Enabled",kind:"boolean",required:true}]}
const catalogDraft={type_id:"1",code:"A-1",name:"Synthetic",name_en:null,category:"Example",description:null,description_en:null,price_mode:"fixed",amount:"0.00",status:"draft",attributes:{count:0,enabled:false}}
test("catalog definitions reject duplicate or reserved keys and invalid choices",()=>{
 assert.equal(validateType("synthetic","Synthetic",catalogType.fields),null)
 assert.ok(validateType("constructor","Bad",[]))
 assert.ok(validateType("synthetic","Bad",[catalogType.fields[0],catalogType.fields[0]]))
 assert.ok(validateType("synthetic","Bad",[{key:"choice",label:"Choice",kind:"select",required:true,options:[]}]))
})
test("catalog values and decimal amounts reject invalid input without losing zero or false",()=>{
 assert.equal(validateDraft(catalogDraft,catalogType),null)
 for(const amount of ["-1","1e2","1.001","1000000000000","01"])assert.equal(validAmount(amount),false)
 assert.ok(validateDraft({...catalogDraft,attributes:{count:"0",enabled:false}},catalogType))
 assert.ok(validateDraft({...catalogDraft,attributes:{count:0,enabled:false,unknown:true}},catalogType))
 assert.ok(validateDraft({...catalogDraft,price_mode:"quote"},catalogType))
})
test("catalog preview filters status and searches code and category",()=>{
 const a={...catalogDraft,id:"1",currency_code:"YER",revision:1}
 const b={...a,id:"2",code:"B-2",status:"ready"}
 assert.deepEqual(filterItems([b,a],{q:"example",status:"draft",sort:"name"}).map(r=>r.id),["1"])
 assert.deepEqual(filterItems([b,a],{q:"",status:"",sort:"code"}).map(r=>r.id),["1","2"])
})

test("catalog accepts the published status and a bounded English description",()=>{
 assert.equal(validateDraft({...catalogDraft,status:"published",description_en:"Description"},catalogType),null)
 assert.ok(validateDraft({...catalogDraft,status:"live"},catalogType))
 assert.ok(validateDraft({...catalogDraft,description_en:"x".repeat(5001)},catalogType))
})
test("external media links require HTTPS without credentials and known embeds are derived",()=>{
 assert.equal(validExternalUrl("https://example.test/a.jpg"),true)
 for(const url of ["http://example.test/a.jpg","https://user:pass@example.test/a.jpg","javascript:alert(1)","https://example.test/a b.jpg","x".repeat(501),"not a url"])assert.equal(validExternalUrl(url),false)
 assert.equal(videoEmbedUrl("https://www.youtube.com/watch?v=dQw4w9WgXcQ"),"https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ")
 assert.equal(videoEmbedUrl("https://youtu.be/dQw4w9WgXcQ"),"https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ")
 assert.equal(videoEmbedUrl("https://vimeo.com/123456789"),"https://player.vimeo.com/video/123456789")
 for(const url of ["https://www.youtube.com/watch?v=bad","https://evil.example/embed/abc","http://youtube.com/watch?v=dQw4w9WgXcQ","/storage/catalog/1.mp4"])assert.equal(videoEmbedUrl(url),null)
})
test("uploaded media is proxied same-origin while external and preview sources pass through",()=>{
 assert.equal(mediaSrc({url:"/api/v1/media/catalog/1/product/2/photo.png"}),"/identity-media/catalog/1/product/2/photo.png")
 assert.equal(mediaSrc({url:"/api/v1/media/catalog/1/product 2/a b.png"}),"/identity-media/catalog/1/product%202/a%20b.png")
 assert.equal(mediaSrc({url:"/storage/catalog/1/product/2/photo.png"}),"/storage/catalog/1/product/2/photo.png")
 assert.equal(mediaSrc({url:"https://example.test/a.jpg"}),"https://example.test/a.jpg")
 assert.equal(mediaSrc({url:"blob:http://localhost/abc"}),"blob:http://localhost/abc")
 assert.equal(mediaKindFor("IMAGE/PNG"),"image")
 assert.equal(mediaKindFor("video/quicktime"),"video")
 assert.equal(mediaKindFor("application/pdf"),"document")
 assert.equal(mediaKindFor("text/html"),null)
 assert.equal(formatBytes(null),"")
 assert.equal(formatBytes(512),"512 بايت")
 assert.equal(formatBytes(2048),"2.0 ك.ب")
 assert.equal(formatBytes(1572864),"1.5 م.ب")
})

const {buildDemoState,previewIsEmpty,updatePreview,previewSnapshot,clearPreview,subscribePreview}=await load("../src/features/catalog/preview-store.ts")
test("preview demo records are labelled, valid for their type and carry their media count",()=>{
 const state=buildDemoState()
 assert.equal(previewIsEmpty(state),false)
 for(const kind of ["product","service","bundle"]){
  const slice=state[kind]
  assert.ok(slice.types.length>=1)
  for(const item of slice.items){
   const draft={...item}
   for(const key of ["id","currency_code","revision","published_at","published_by","media_count"]) delete draft[key]
   assert.equal(validateDraft(draft,slice.types.find(type=>type.id===item.type_id)),null)
   assert.match(item.name,/تجريبي/)
   assert.match(item.code,/^DEMO-/)
   assert.equal(item.media_count,slice.media[item.id].length)
   assert.equal(item.status==="published",Boolean(item.published_at))
  }
 }
 assert.ok(state.product.items.length>=4)
 assert.ok(state.service.items.length>=3)
})
test("preview store updates replace the slice, notify subscribers and reset to empty",()=>{
 assert.equal(previewIsEmpty(),true)
 let calls=0
 const unsubscribe=subscribePreview(()=>{calls++})
 const before=previewSnapshot()
 updatePreview("product",slice=>({...slice,types:[{id:"t",key:"demo",name:"Demo",version:1,fields:[]}]}))
 const after=previewSnapshot()
 assert.notEqual(before,after)
 assert.equal(before.product.types.length,0)
 assert.equal(after.product.types.length,1)
 assert.equal(after.service.types.length,0)
 assert.equal(calls,1)
 clearPreview()
 assert.equal(previewIsEmpty(),true)
 assert.equal(calls,2)
 unsubscribe()
 updatePreview("service",slice=>slice)
 assert.equal(calls,2)
})
