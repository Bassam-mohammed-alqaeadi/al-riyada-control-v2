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
const {normalizeActivity,decodeActivity,filterActivity,filterActivityRange,groupByDay,MAX_ACTIVITY}=await load("../src/features/activity/model.ts")
const {formatDate,formatDateLtr}=await load("../src/lib/format.ts")
const {sanitizePreviewState}=await load("../src/features/catalog/preview-store.ts")
const {sanitizeBusinessState}=await load("../src/features/business/preview-store.ts")
test("dates for right-to-left text keep their marks and dates for numeric cells drop them",()=>{const value="2026-12-02T12:00:00Z";const rtl=formatDate(value,{dateStyle:"medium"});const ltr=formatDateLtr(value,{dateStyle:"medium"});assert.ok(rtl.includes("2026")&&rtl.includes("12")&&rtl.includes("02"));assert.equal(ltr,rtl.replace(/\u200f/g,""));assert.equal(/\u200f/.test(ltr),false);assert.match(ltr,/^\d{2}\/\d{2}\/\d{4}$/)})
test("preferences validate invalid values and versions",()=>{assert.deepEqual(normalizePreferences({theme:"bad",searchHistory:"false"}),defaults);assert.equal(decodePreferences("{"),null);assert.equal(decodePreferences('{"version":2}'),null);assert.equal(normalizePreferences({searchHistory:false}).searchHistory,false)})
test("recent route whitelist, uniqueness, limit and ordering",()=>{const allowed=Array.from({length:12},(_,i)=>"/"+i);assert.equal(sanitizeRecentRoutes([...allowed,"/unknown"],allowed).length,8);assert.deepEqual(rememberRoute(["/1","/2"],"/2",allowed),["/2","/1"]);assert.deepEqual(sanitizeRecentRoutes(["/unknown",42],allowed),[])})
const schema={version:1,key:"demo",sections:[{key:"basic",label:{ar:"أساسي"},fields:[{key:"name",kind:"text",label:{ar:"اسم"},required:true,maxLength:5},{key:"count",kind:"integer",label:{ar:"عدد"},min:0,max:10},{key:"enabled",kind:"boolean",label:{ar:"نشط"}},{key:"option",kind:"select",label:{ar:"خيار"},options:[{value:"one",label:{ar:"أول"}}]}]}]}
test("schema rejects unknown kinds, duplicate and reserved keys",()=>{assert.ok(parseFormDefinition(schema));for(const patch of [{kind:"script"},{key:"constructor"},{key:"count"}]){const copy=structuredClone(schema);Object.assign(copy.sections[0].fields[0],patch);assert.equal(parseFormDefinition(copy),null)}})
test("value validation distinguishes false and zero from empty",()=>{assert.deepEqual(validateValues(schema,{name:"abc",count:0,enabled:false,option:"one"}),{});assert.ok(validateValues(schema,initialValues(schema)).name);assert.ok(validateValues(schema,{name:"abcdef",count:11,enabled:"false",option:"bad",extra:1}).extra);assert.ok(validateValues(schema,{name:"abc",count:NaN}).count)})

const {validateView,queryRows}=await load("../src/lib/dynamic-ui/view-runtime.ts")
test("view rejects unregistered and duplicate columns",()=>{const column={field:"name",label:{ar:"اسم"}};const view={version:1,key:"v",kind:"table",columns:[column]};assert.ok(validateView(view,schema));assert.equal(validateView({...view,columns:[column,column]},schema),false);assert.equal(validateView({...view,columns:[{...column,field:"private"}]},schema),false)})
test("view search, sorting and pagination are deterministic",()=>{const view={version:1,key:"v",kind:"table",columns:[{field:"count",label:{ar:"عدد"}}]};const rows=[{id:"1",values:{count:10}},{id:"2",values:{count:2}},{id:"3",values:{count:null}}];const q={search:"",sortField:"count",direction:"asc",page:1,pageSize:2};assert.deepEqual(queryRows(rows,view,q).rows.map(r=>r.id),["2","1"]);assert.equal(queryRows(rows,view,{...q,page:99}).page,2);assert.equal(queryRows(rows,view,{...q,search:"10"}).total,1);assert.equal(queryRows(rows,view,{...q,pageSize:NaN}).lastPage,1)})
test("unknown hostile value keys are reported safely",()=>{const errors=validateValues(schema,JSON.parse('{"name":"abc","__proto__":1}'));assert.equal(Object.hasOwn(errors,"__proto__"),true)})

const {validateDraft,validAmount,filterItems,attributeMatches,validExternalUrl,videoEmbedUrl,mediaSrc,mediaKindFor,formatBytes,mediaAlt,mediaThumb,videoPoster}=await load("../src/features/catalog/model.ts")
const catalogType={id:"1",key:"synthetic",name:"Synthetic",version:1,fields:[{key:"count",label:"Count",kind:"integer",required:true},{key:"enabled",label:"Enabled",kind:"boolean",required:true}]}
const catalogDraft={type_id:"1",code:"A-1",name:"Synthetic",name_en:null,category:null,description:null,description_en:null,price_mode:"fixed",amount:"0.00",status:"draft",attributes:{count:0,enabled:false}}
test("catalog values and decimal amounts reject invalid input without losing zero or false",()=>{
 assert.equal(validateDraft(catalogDraft,catalogType),null)
 for(const amount of ["-1","1e2","1.001","1000000000000","01"])assert.equal(validAmount(amount),false)
 assert.ok(validateDraft({...catalogDraft,attributes:{count:"0",enabled:false}},catalogType))
 assert.ok(validateDraft({...catalogDraft,attributes:{count:0,enabled:false,unknown:true}},catalogType))
 assert.ok(validateDraft({...catalogDraft,price_mode:"quote"},catalogType))
})
test("catalog items are validated against their category and its properties",()=>{
 assert.ok(validateDraft({...catalogDraft,type_id:"other"},catalogType))
 assert.ok(validateDraft({...catalogDraft,code:"bad code"},catalogType))
 assert.ok(validateDraft({...catalogDraft,attributes:{count:null,enabled:false}},catalogType))
 assert.equal(validateDraft({...catalogDraft,status:"published",description_en:"Description"},catalogType),null)
 assert.ok(validateDraft({...catalogDraft,status:"live"},catalogType))
 assert.ok(validateDraft({...catalogDraft,description_en:"x".repeat(5001)},catalogType))
 const select={key:"choice",label:"Choice",kind:"select",required:false,options:[{value:"option_1",label:"One"}]}
 assert.equal(attributeMatches(select,"option_1"),true)
 for(const value of ["option_2",1,true])assert.equal(attributeMatches(select,value),false)
 assert.equal(attributeMatches({...select,kind:"integer"},1.5),false)
 assert.equal(attributeMatches({...select,kind:"text"},null),true)
})
test("catalog list filters by status, category and category name",()=>{
 const a={...catalogDraft,id:"1",currency_code:"YER",revision:1}
 const b={...a,id:"2",code:"B-2",name:"آخر",status:"ready",type_id:"2"}
 const names={"1":"خزانات مياه","2":"فلاتر"}
 const base={status:"",category:"",sort:"newest"}
 assert.deepEqual(filterItems([b,a],{...base,q:"synthetic"},names).map(r=>r.id),["1"])
 assert.deepEqual(filterItems([b,a],{...base,q:"فلاتر"},names).map(r=>r.id),["2"])
 assert.deepEqual(filterItems([b,a],{...base,status:"draft"},names).map(r=>r.id),["1"])
 assert.deepEqual(filterItems([b,a],{...base,category:"2"},names).map(r=>r.id),["2"])
 assert.deepEqual(filterItems([b,a],{...base,sort:"name"},names).map(r=>r.id),["2","1"])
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

const settings=await load("../src/features/settings/model.ts")
const {defaultSettings,normalizeSettings,decodeSettings,HOME_SECTION_IDS,nextCategoryKey,nextPropertyKey,nextItemCode,validateCategory,validateCompany,validateWebsite,categoryType,statusSetting,visibleSections,visibleShortcuts,moveSetting}=settings
test("panel settings fall back safely and keep only valid data",()=>{
 const d=defaultSettings()
 assert.deepEqual(normalizeSettings(null),d)
 assert.deepEqual(normalizeSettings({version:2}),d)
 assert.equal(decodeSettings("{"),null)
 assert.equal(decodeSettings('{"version":3}'),null)
 const s=normalizeSettings({version:2,company:{name:"شركة",currency:"usd",phone:123},sections:[{id:"sales",visible:false},{id:"bogus",visible:true},{id:"sales",visible:true}],shortcuts:[{id:"coverage",visible:false}],coverage:["صنعاء",42,""],categories:{product:[{id:"c1",key:"product_cat_1",name:"خزانات",fields:[{key:"p_1",label:"السعة",kind:"text",required:true,showInList:true},{key:"Bad Key",label:"x",kind:"text",required:false}]}]},statuses:[{key:"ready",label:"جاهز",tone:"gold",available:false}],defaultStatus:"ready",website:{social:{facebook:"http://evil.test"},pages:[{id:"faq",visible:false}]}})
 assert.equal(s.company.name,"شركة")
 assert.equal(s.company.currency,"YER")
 assert.equal(s.company.phone,d.company.phone)
 assert.equal(s.sections.length,10)
 assert.equal(s.sections.find(x=>x.id==="analytics").visible,true)
 assert.equal(s.sections.find(x=>x.id==="activity").visible,true)
 assert.equal(s.sections.find(x=>x.id==="operations").visible,true)
 assert.equal(s.sections.find(x=>x.id==="sales").visible,false)
 assert.equal(s.sections.find(x=>x.id==="home").visible,true)
 assert.deepEqual(visibleShortcuts(s),["add-product","add-service","add-bundle","categories","company"])
 assert.deepEqual(s.coverage,["صنعاء"])
 assert.equal(s.categories.product.length,0)
 assert.equal(s.statuses.find(x=>x.key==="ready").label,"جاهز")
 assert.equal(s.statuses.find(x=>x.key==="ready").tone,"gold")
 assert.equal(s.statuses.find(x=>x.key==="ready").available,false)
 assert.equal(s.statuses.find(x=>x.key==="published").available,true)
 assert.equal(s.defaultStatus,"draft")
 assert.equal(s.website.social.facebook,"")
 assert.equal(s.website.pages.find(page=>page.id==="faq").visible,false)
 assert.equal(s.website.pages.find(page=>page.id==="home").visible,true)
 assert.equal(visibleSections(d).length,10)
 assert.equal(statusSetting(s,"ready").label,"جاهز")
})
test("settings saved before the confirmed contacts are migrated without losing what the owner entered",()=>{
 const d=defaultSettings()
 const old=decodeSettings(JSON.stringify({version:1,company:{name:"شركة",phone:"",whatsapp:"+967 700 000 000",email:"",address:""},website:{heroTitle:"عنواني",heroSubtitle:"",promise:"",steps:[]}}))
 assert.equal(old.version,2)
 assert.equal(old.company.name,"شركة")
 assert.equal(old.company.phone,d.company.phone)
 assert.equal(old.company.whatsapp,"+967 700 000 000")
 assert.equal(old.company.email,d.company.email)
 assert.equal(old.company.address,d.company.address)
 assert.equal(old.website.heroTitle,"عنواني")
 assert.equal(old.website.heroSubtitle,d.website.heroSubtitle)
 assert.equal(old.website.promise,d.website.promise)
 assert.deepEqual(old.website.steps,[])
 assert.deepEqual(old.website.why,[])
 // The confirmed contacts are part of a fresh configuration as well.
 assert.equal(d.company.phone,"+967 778 499 884")
 assert.equal(d.company.whatsapp,"+967 784 943 320")
 assert.equal(d.company.email,"alriyadapest@gmail.com")
 const why=normalizeSettings({version:2,website:{why:[{id:"w1",title:"معاينة قبل التنفيذ",description:"نحدد الإصابة أولاً"},{title:"بدون وصف"},{id:"w1",title:"مكرر",description:"x"}]}}).website.why
 assert.deepEqual(why,[{id:"w1",title:"معاينة قبل التنفيذ",description:"نحدد الإصابة أولاً"}])
 assert.ok(validateWebsite({...d.website,why:[{id:"w",title:"",description:"وصف"}]}))
 assert.equal(validateCompany({...d.company,hours:"السبت إلى الخميس، 8 صباحاً حتى 6 مساءً"}),null)
})
test("generated identifiers are unique, readable and satisfy the backend key rule",()=>{
 assert.match(nextCategoryKey("product",[]),/^[a-z][a-z0-9_]{0,63}$/)
 const categories=[{id:"1",key:"product_cat_1",name:"أ",description:"",demo:false,fields:[]},{id:"2",key:"product_cat_2",name:"ب",description:"",demo:false,fields:[]}]
 assert.equal(nextCategoryKey("product",categories),"product_cat_3")
 assert.equal(nextPropertyKey([{key:"p_1",label:"أ",kind:"text",required:false}]),"p_2")
 assert.equal(nextItemCode("product",[]),"PRD-0001")
 assert.equal(nextItemCode("product",[{code:"PRD-0001"},{code:"PRD-0007"},{code:"SRV-0009"}]),"PRD-0008")
 assert.equal(nextItemCode("service",[{code:"PRD-0001"}]),"SRV-0001")
 assert.equal(nextItemCode("bundle",[{code:"BND-0002"},{code:"bnd-0003"}]),"BND-0004")
})
test("category, company and website validation block duplicates and malformed values",()=>{
 const existing=[{id:"1",key:"product_cat_1",name:"خزانات مياه",description:"",demo:false,fields:[]}]
 assert.equal(validateCategory({name:"فلاتر",description:"",fields:[]},existing),null)
 assert.ok(validateCategory({name:"خزانات مياه",description:"",fields:[]},existing))
 assert.ok(validateCategory({name:"",description:"",fields:[]},existing))
 assert.ok(validateCategory({name:"جديد",description:"",fields:[{key:"p_1",label:"",kind:"text",required:false}]},existing))
 assert.ok(validateCategory({name:"جديد",description:"",fields:[{key:"p_1",label:"نوع",kind:"select",required:false,options:[]}]},existing))
 assert.ok(validateCategory({name:"جديد",description:"",fields:[{key:"p_1",label:"أ",kind:"text",required:false},{key:"p_1",label:"ب",kind:"text",required:false}]},existing))
 const company=defaultSettings().company
 assert.equal(validateCompany({...company,phone:"+967 700 000 000"}),null)
 assert.ok(validateCompany({...company,email:"bad"}))
 assert.ok(validateCompany({...company,currency:"usd"}))
 assert.ok(validateCompany({...company,name:""}))
 assert.equal(validateWebsite(defaultSettings().website),null)
 assert.ok(validateWebsite({...defaultSettings().website,social:{facebook:"http://evil.test",instagram:"",x:""}}))
 const list=[{id:"a"},{id:"b"},{id:"c"}]
 assert.deepEqual(moveSetting(list,"b",-1).map(x=>x.id),["b","a","c"])
 assert.equal(moveSetting(list,"a",-1),list)
 assert.equal(moveSetting(list,"c",1),list)
})

const {defaultTeam,normalizeTeam,decodeTeam,validateMember,accessFor,viewerName}=await load("../src/features/team/model.ts")
test("team permissions normalize and decide access per section",()=>{
 const team=normalizeTeam({version:1,members:[{id:"m1",name:"سارة",access:{sales:"edit",catalog:"view",bogus:"edit"}},{id:"m1",name:"dup"},{name:"no id"},{id:"m2",name:"",access:{}}],viewer:"m1"})
 assert.equal(team.members.length,1)
 assert.equal(team.members[0].access.sales,"edit")
 assert.equal(team.members[0].access.catalog,"view")
 assert.equal(team.members[0].access.customers,"none")
 assert.equal(team.members[0].active,true)
 assert.equal(accessFor(team,"sales"),"edit")
 assert.equal(accessFor(team,"catalog"),"view")
 assert.equal(accessFor(team,"home"),"view")
 assert.equal(accessFor(team,"customers"),"none")
 assert.equal(viewerName(team),"سارة")
 assert.equal(accessFor(defaultTeam(),"settings"),"edit")
 assert.equal(viewerName(defaultTeam()),null)
 const inactive=normalizeTeam({version:1,members:[{id:"m1",name:"سارة",active:false}],viewer:"m1"})
 assert.equal(inactive.viewer,null)
 assert.equal(accessFor(inactive,"sales"),"edit")
 assert.deepEqual(normalizeTeam({version:9}),defaultTeam())
 assert.equal(decodeTeam("{"),null)
 const member={name:"سارة",title:"مبيعات",phone:"+967 700 000 001",email:""}
 assert.equal(validateMember(member,[]),null)
 assert.ok(validateMember(member,team.members))
 assert.ok(validateMember({...member,name:""},[]))
 assert.ok(validateMember({...member,email:"bad"},[]))
})

const {nextReference,quoteTotal,whatsappUrl,money,validateCustomer,validateRequest,validateQuote,businessIsEmpty}=await load("../src/features/business/model.ts")
const {buildBusinessDemo}=await load("../src/features/business/preview-store.ts")
test("references, quote totals and WhatsApp links are deterministic and safe",()=>{
 assert.equal(nextReference("RQ",[]),"RQ-0001")
 assert.equal(nextReference("QT",[{reference:"QT-0003"},{reference:"RQ-0009"}]),"QT-0004")
 assert.equal(quoteTotal({lines:[{description:"a",qty:2,unit_price:"1500.50"},{description:"b",qty:1,unit_price:"10"}]}),3011)
 assert.equal(quoteTotal({lines:[{description:"a",qty:1,unit_price:"x"}]}),0)
 assert.equal(whatsappUrl("+967 700 000 001","مرحبا"),"https://wa.me/967700000001?text="+encodeURIComponent("مرحبا"))
 assert.equal(whatsappUrl("00 967 700 000 001","x"),"https://wa.me/967700000001?text=x")
 assert.equal(whatsappUrl("123","x"),null)
 assert.equal(money(125000,"YER"),"125,000 YER")
 assert.equal(money("bad","YER"),"—")
})
test("customer, request and quote validation rejects incomplete or invalid input",()=>{
 const customers=[{id:"c1",name:"عميل",kind:"individual",phone:"+967 700 000 001",area:"",notes:"",created_at:""}]
 assert.equal(validateCustomer({name:"جديد",kind:"company",phone:"+967 700 000 002",area:"",notes:""},customers),null)
 assert.ok(validateCustomer({name:"جديد",kind:"company",phone:"+967 700 000 001",area:"",notes:""},customers))
 assert.ok(validateCustomer({name:"جديد",kind:"company",phone:"700",area:"",notes:""},customers))
 assert.ok(validateCustomer({name:"جديد",kind:"other",phone:"+967 700 000 002",area:"",notes:""},customers))
 const request={customer_name:"عميل",phone:"+967 700 000 001",channel:"website",area:"",lines:[{name:"خزان",qty:1}],notes:"",status:"new"}
 assert.equal(validateRequest(request),null)
 assert.ok(validateRequest({...request,lines:[]}))
 assert.ok(validateRequest({...request,lines:[{name:"خزان",qty:0}]}))
 assert.ok(validateRequest({...request,channel:"fax"}))
 const quote={customer_name:"عميل",phone:"+967 700 000 001",lines:[{description:"خزان",qty:1,unit_price:"1000"}],status:"draft",valid_until:"2026-12-31",notes:""}
 assert.equal(validateQuote(quote),null)
 assert.ok(validateQuote({...quote,lines:[{description:"خزان",qty:1,unit_price:"-1"}]}))
 assert.ok(validateQuote({...quote,valid_until:"31-12-2026"}))
 assert.ok(validateQuote({...quote,status:"sent "}))
})
test("business demo data is labelled and internally consistent",()=>{
 const demo=buildBusinessDemo()
 assert.equal(businessIsEmpty(demo),false)
 for(const customer of demo.customers)assert.match(customer.name,/تجريبي/)
 for(const request of demo.requests){
  assert.match(request.reference,/^RQ-\d{4}$/)
  assert.ok(demo.customers.some(customer=>customer.id===request.customer_id))
  assert.equal(validateRequest({customer_name:request.customer_name,phone:request.phone,channel:request.channel,area:request.area,lines:request.lines,notes:request.notes,status:request.status}),null)
 }
 for(const quote of demo.quotes){
  assert.match(quote.reference,/^QT-\d{4}$/)
  assert.ok(Number.isFinite(quoteTotal(quote)))
  assert.equal(validateQuote({customer_name:quote.customer_name,phone:quote.phone,lines:quote.lines,status:quote.status,valid_until:quote.valid_until,notes:quote.notes}),null)
 }
})

const {buildDemoState,demoCategories,previewIsEmpty,updatePreview,previewSnapshot,clearPreview,clearDemoPreview,subscribePreview,isLocalDemoAsset}=await load("../src/features/catalog/preview-store.ts")
test("preview demo items are labelled, valid for their category and carry their media count",()=>{
 const state=buildDemoState()
 const categories=demoCategories()
 assert.equal(previewIsEmpty(state),false)
 for(const kind of ["product","service","bundle"]){
  const slice=state[kind]
  const codes=new Set()
  for(const item of slice.items){
   const category=categories[kind].find(entry=>entry.id===item.type_id)
   assert.ok(category)
   const draft={...item}
   for(const key of ["id","currency_code","revision","published_at","published_by","media_count"])delete draft[key]
   assert.equal(validateDraft(draft,categoryType(category)),null)
   assert.match(item.name,/تجريبي/)
   assert.match(item.code,/^(PRD|SRV|BND)-\d{4}$/)
   assert.equal(codes.has(item.code),false)
   codes.add(item.code)
   assert.equal(item.media_count,slice.media[item.id].length)
   assert.equal(item.status==="published",Boolean(item.published_at))
  }
  for(const category of categories[kind])assert.equal(category.demo,true)
 }
 assert.ok(state.product.items.length>=4)
 assert.ok(state.service.items.length>=3)
 assert.ok(state.bundle.items.length>=3)
})
test("preview store updates replace the slice, notify subscribers and reset to empty",()=>{
 assert.equal(previewIsEmpty(),true)
 let calls=0
 const unsubscribe=subscribePreview(()=>{calls++})
 const before=previewSnapshot()
 updatePreview("product",slice=>({...slice,items:[{...catalogDraft,id:"i1",currency_code:"YER",revision:1,media_count:0}]}))
 const after=previewSnapshot()
 assert.notEqual(before,after)
 assert.equal(before.product.items.length,0)
 assert.equal(after.product.items.length,1)
 assert.equal(after.service.items.length,0)
 assert.equal(calls,1)
 clearPreview()
 assert.equal(previewIsEmpty(),true)
 assert.equal(calls,2)
 unsubscribe()
 updatePreview("service",slice=>slice)
 assert.equal(calls,2)
})

test("website lists keep complete entries, honour stored empties and reject malformed values",()=>{
 const d=defaultSettings()
 assert.equal(d.website.steps.length,4)
 assert.equal(d.website.faq.length,3)
 assert.deepEqual(d.website.stats,[])
 assert.deepEqual(d.website.reviews,[])
 // A list that was never stored falls back to the default; a stored empty list stays empty.
 assert.deepEqual(normalizeSettings({version:2}).website.steps,d.website.steps)
 assert.deepEqual(normalizeSettings({version:2,website:{steps:[],faq:[]}}).website.steps,[])
 assert.deepEqual(normalizeSettings({version:2,website:{steps:[],faq:[]}}).website.faq,[])
 const s=normalizeSettings({version:2,website:{steps:[{id:"a",title:"عنوان",description:"وصف"},{title:"بدون معرف",description:"وصف"},{id:"a",title:"مكرر",description:"وصف"},{id:"b",title:"",description:"وصف"},42],faq:[{id:"f",question:"س",answer:"ج"}],stats:[{id:"s",value:"+10",label:"سنوات"}],reviews:[{id:"r",name:"عميل",text:"ممتاز",rating:9}],promise:"معاينة خلال 24 ساعة",safety:"مواد معتمدة"}})
 assert.deepEqual(s.website.steps,[{id:"a",title:"عنوان",description:"وصف"},{id:"e2",title:"بدون معرف",description:"وصف"}])
 assert.equal(s.website.faq.length,1)
 assert.equal(s.website.stats[0].value,"+10")
 assert.equal(s.website.reviews[0].rating,5)
 assert.equal(s.website.promise,"معاينة خلال 24 ساعة")
 assert.equal(s.website.safety,"مواد معتمدة")
 assert.equal(validateWebsite(d.website),null)
 assert.equal(validateWebsite({...d.website,steps:[],faq:[]}),null)
 assert.ok(validateWebsite({...d.website,promise:"x".repeat(161)}))
 assert.ok(validateWebsite({...d.website,steps:[{id:"a",title:"",description:"وصف"}]}))
 assert.ok(validateWebsite({...d.website,faq:[{id:"f",question:"س",answer:""}]}))
 assert.ok(validateWebsite({...d.website,reviews:[{id:"r",name:"عميل",text:"ممتاز",area:"",rating:0}]}))
})
test("home sections keep the owner's order and visibility and drop what they do not know",()=>{
 const d=defaultSettings()
 assert.deepEqual(d.website.homeSections,HOME_SECTION_IDS.map(id=>({id,visible:true})))
 // Settings saved before the sections could be arranged start with every section in its default place.
 assert.deepEqual(normalizeSettings({version:2}).website.homeSections,d.website.homeSections)
 assert.deepEqual(normalizeSettings({version:2,website:{homeSections:"none"}}).website.homeSections,d.website.homeSections)
 const stored=[{id:"faq",visible:true},{id:"bogus",visible:true},{id:"faq",visible:false},{id:"services",visible:false}]
 const list=normalizeSettings({version:2,website:{homeSections:stored}}).website.homeSections
 assert.equal(list.length,HOME_SECTION_IDS.length)
 assert.deepEqual(list.slice(0,2),[{id:"faq",visible:true},{id:"services",visible:false}])
 // A section added later takes its place at the end, and an unknown one is dropped.
 assert.deepEqual(list.slice(2).map(entry=>entry.id),HOME_SECTION_IDS.filter(id=>id!=="faq"&&id!=="services"))
 assert.ok(list.slice(2).every(entry=>entry.visible===true))
 assert.equal(new Set(list.map(entry=>entry.id)).size,list.length)
})

const site=await load("../src/features/site/model.ts")
const {sitePages,pageVisible,activePage,publishedItems,categoryViews,findCategoryView,itemViews,findItem,sortViews,priceLabel,formatAmount,propertyRows,excerpt,iconFor,telHref,mailHref,mapHref,buildSiteRequest,requestText,stepIssue,stepIssues,kindCount,areaCount,normalizeSearch,matchesQuery,visibleMedia,heroMedia,caseViews,slotMedia,SITE_HERO_SLOT,siteCaseSlot}=site
const siteItem=(id,type_id,status,extra={})=>({id,type_id,code:"X-1",name:"عنصر",name_en:null,category:null,description:null,description_en:null,price_mode:"quote",amount:null,currency_code:"YER",status,published_at:null,published_by:null,attributes:{},revision:1,media_count:0,...extra})
test("the visitor's order for a catalog list is stable and keeps unpriced items at the end",()=>{
 const view=(id,name,amount)=>({kind:"product",item:siteItem(id,"c1","published",amount===null?{}:{price_mode:"fixed",amount,name}),category:undefined,media:[]})
 const a=view("a","تفاح","30"),b=view("b","برتقال","10"),c=view("c","موز","20"),q=view("q","عسل",null),n=view("n","جوز","abc")
 const views=[a,b,c,q,n]
 assert.deepEqual(sortViews(views,"default"),views)
 assert.deepEqual(sortViews(views,"default").map(entry=>entry.item.id),["a","b","c","q","n"])
 const asc=sortViews(views,"price-asc").map(entry=>entry.item.id)
 const desc=sortViews(views,"price-desc").map(entry=>entry.item.id)
 assert.deepEqual(asc.slice(0,3),["b","c","a"])
 assert.deepEqual(desc.slice(0,3),["a","c","b"])
 // An item without a fixed price (or with an unreadable one) keeps its place at the end, in its own order.
 assert.deepEqual(asc.slice(3),["q","n"])
 assert.deepEqual(desc.slice(3),["q","n"])
 const byName=sortViews(views,"name").map(entry=>entry.item.name)
 assert.deepEqual([...byName].sort((first,second)=>first.localeCompare(second,"ar")),byName)
 assert.deepEqual(sortViews([], "price-asc"),[])
})
const demo=await load("../src/features/demo/content.ts")
const {DEMO_WORD,DEMO_PREFIX,DEMO_TEAM_PREFIX,DEMO_ACTIVITY_PREFIX,applyDemoSettings,stripDemoSettings,demoActivity,demoTeam,isDemoMember,isDemoActivity,settingsArePristine}=demo
test("demo content is labelled, fills only what is empty and is removed only when unchanged",()=>{
 const base=defaultSettings()
 assert.equal(settingsArePristine(base),true)
 const filled=applyDemoSettings(base)
 assert.equal(settingsArePristine(filled),false)
 assert.equal(validateCompany(filled.company),null)
 assert.equal(validateWebsite(filled.website),null)
 assert.deepEqual(normalizeSettings(filled),filled)
 for(const key of ["phone","whatsapp","email","address","name","tagline","currency"])assert.equal(filled.company[key],base.company[key])
 for(const value of [filled.website.heroTitle,filled.website.announcement,filled.website.about,filled.website.safety,filled.website.guarantee,filled.website.seoTitle,filled.website.seoDescription,filled.company.hours,filled.company.taxNote,filled.company.terms,...filled.coverage,...filled.website.why.flatMap(entry=>[entry.title,entry.description]),...filled.website.stats.flatMap(entry=>[entry.value,entry.label]),...filled.website.reviews.flatMap(entry=>[entry.name,entry.text])])assert.ok(value.includes(DEMO_WORD),value)
 for(const url of Object.values(filled.website.social))assert.match(url,/^https:\/\/example\.com\/demo-/)
 assert.deepEqual(stripDemoSettings(filled),base)
 // What the owner entered is neither overwritten nor removed.
 const own={...base,company:{...base.company,hours:"السبت إلى الخميس"},coverage:["منطقة المالك"],website:{...base.website,safety:"نص المالك",why:[{id:"own-1",title:"سبب المالك",description:"وصف المالك"}]}}
 const ownFilled=applyDemoSettings(own)
 assert.equal(ownFilled.company.hours,"السبت إلى الخميس")
 assert.deepEqual(ownFilled.coverage,["منطقة المالك"])
 assert.equal(ownFilled.website.safety,"نص المالك")
 assert.equal(ownFilled.website.why.length,1)
 assert.deepEqual(stripDemoSettings(ownFilled).website.why,own.website.why)
 // A demo text the owner edited stays when the demo is cleared.
 const edited=applyDemoSettings(base)
 edited.website.guarantee="نص الضمان كما عدّله المالك"
 edited.website.stats[0].value="3,000+"
 assert.equal(stripDemoSettings(edited).website.guarantee,"نص الضمان كما عدّله المالك")
 assert.equal(stripDemoSettings(edited).website.stats.length,1)
 assert.equal(stripDemoSettings(edited).website.stats[0].value,"3,000+")
})
test("demo team and activity are labelled and well formed",()=>{
 for(const member of demoTeam){assert.ok(member.id.startsWith(DEMO_TEAM_PREFIX));assert.ok(member.name.includes(DEMO_WORD));assert.equal(isDemoMember(member),true);assert.equal(validateMember(member,demoTeam.filter(entry=>entry.id!==member.id)),null)}
 assert.equal(isDemoMember({...demoTeam[0],name:"اسم آخر"}),false)
 assert.equal(normalizeTeam({version:1,members:demoTeam,viewer:null}).members.length,demoTeam.length)
 const now=new Date("2026-12-04T12:00:00.000Z")
 const entries=demoActivity(now)
 assert.equal(entries.length,12)
 for(const entry of entries){assert.ok(entry.id.startsWith(DEMO_ACTIVITY_PREFIX));assert.equal(isDemoActivity(entry),true);assert.ok(entry.summary.includes(DEMO_WORD))}
 assert.deepEqual(entries.map(entry=>entry.at),[...entries.map(entry=>entry.at)].sort().reverse())
 assert.equal(normalizeActivity({version:1,entries}).entries.length,12)
 assert.equal(groupByDay(entries,now).length,3)
 assert.equal(isDemoActivity({id:"x",at:now.toISOString(),actor:"مالك اللوحة",section:"data",action:"a",summary:""}),false)
})
test("the demo fills every part of the preview",()=>{
 const state=buildDemoState()
 assert.equal(state.product.items.length,4)
 assert.equal(state.service.items.length,10)
 assert.equal(state.bundle.items.length,5)
 for(const kind of ["product","service","bundle"])for(const item of state[kind].items)assert.ok(state[kind].media[item.id].length>=1,item.name)
 const business=buildBusinessDemo()
 assert.equal(business.customers.length,8)
 assert.equal(business.requests.length,10)
 assert.equal(business.quotes.length,6)
 for(const status of ["new","reviewing","quoted","done","cancelled"])assert.ok(business.requests.some(request=>request.status===status),status)
 for(const status of ["draft","sent","approved","rejected"])assert.ok(business.quotes.some(quote=>quote.status===status),status)
 const filled=applyDemoSettings(defaultSettings())
 assert.equal(filled.website.why.length,4)
 assert.equal(filled.website.stats.length,4)
 assert.equal(filled.website.reviews.length,3)
 assert.equal(filled.coverage.length,3)
 assert.equal(demoTeam.length,4)
})

const siteSettings={...defaultSettings(),categories:{
 product:[{id:"p1",key:"product_cat_1",name:"مبيدات منزلية",description:"",demo:false,fields:[{key:"p_1",label:"الشكل",kind:"select",required:true,options:[{value:"option_1",label:"بخاخ"}]},{key:"p_2",label:"مناسب للمنزل",kind:"boolean",required:false}]}],
 service:[{id:"s1",key:"service_cat_1",name:"مكافحة الصراصير",description:"",demo:false,fields:[]},{id:"s2",key:"service_cat_2",name:"صيانة الفلاتر",description:"",demo:false,fields:[]}],
 bundle:[],
}}
const siteState={
 product:{items:[siteItem("a","p1","published",{price_mode:"fixed",amount:"3500.00",attributes:{p_1:"option_1",p_2:false}}),siteItem("b","p1","draft")],media:{a:[{id:"m1",item_id:"a",media_kind:"image",source:"upload",url:"https://example.test/a.jpg",mime_type:"image/jpeg",size_bytes:null,title:null,title_en:null,sort_order:2},{id:"m2",item_id:"a",media_kind:"image",source:"upload",url:"https://example.test/b.jpg",mime_type:"image/jpeg",size_bytes:null,title:null,title_en:null,sort_order:1}]}},
 service:{items:[siteItem("c","s1","published"),siteItem("d","s2","ready")],media:{}},
 bundle:{items:[],media:{}},
}
test("public site shows only published items and only categories that have them",()=>{
 assert.deepEqual(publishedItems(siteState,"product").map(item=>item.id),["a"])
 assert.deepEqual(categoryViews(siteSettings,siteState,"service").map(view=>view.category.id),["s1"])
 assert.equal(categoryViews(siteSettings,siteState,"product")[0].items.length,1)
 assert.equal(findCategoryView(siteSettings,siteState,"service","s2"),undefined)
 assert.equal(findItem(siteSettings,siteState,"b"),undefined)
 assert.equal(findItem(siteSettings,siteState,"a").kind,"product")
 assert.equal(findItem(siteSettings,siteState,"c").category.name,"مكافحة الصراصير")
 assert.deepEqual(itemViews(siteSettings,siteState,"bundle"),[])
 // Media comes back in the owner's order, so the first image is the cover.
 assert.deepEqual(findItem(siteSettings,siteState,"a").media.map(entry=>entry.id),["m2","m1"])
 assert.equal(site.coverImage(findItem(siteSettings,siteState,"a").media).id,"m2")
})
test("prices, properties and counts are labelled for visitors",()=>{
 assert.equal(formatAmount("125000.00"),"125,000")
 assert.equal(formatAmount("32000.50"),"32,000.50")
 assert.equal(formatAmount("100.00"),"100")
 assert.equal(priceLabel(siteState.product.items[0],"YER",true),"3,500 YER")
 assert.equal(priceLabel(siteState.product.items[0],"YER",false),"السعر عند الطلب")
 assert.equal(priceLabel(siteState.service.items[0],"YER",true),"حسب الطلب")
 assert.equal(priceLabel(siteItem("x","p1","published",{price_mode:"fixed",amount:"1e3"}),"YER",true),"حسب الطلب")
 assert.deepEqual(propertyRows(siteSettings.categories.product[0],siteState.product.items[0]),[{label:"الشكل",value:"بخاخ"},{label:"مناسب للمنزل",value:"لا"}])
 assert.deepEqual(propertyRows(undefined,siteState.product.items[0]),[])
 assert.equal(excerpt("  نص   طويل ","50"),"نص طويل")
 assert.equal(excerpt("x".repeat(20),10).length,10)
 assert.equal(kindCount("service",1),"خدمة واحدة")
 assert.equal(kindCount("service",2),"خدمتان")
 assert.equal(kindCount("service",5),"5 خدمات")
 assert.equal(kindCount("product",15),"15 منتج")
 assert.equal(areaCount(2),"منطقتين")
})
test("catalog search ignores letter variants and looks at names, descriptions and categories",()=>{
 assert.equal(normalizeSearch("  مُكافَحة   الحَشَرات "),"مكافحه الحشرات")
 const view=findItem(siteSettings,siteState,"c")
 assert.equal(matchesQuery(view,"مكافحه"),true)
 assert.equal(matchesQuery(view,"الصراصير"),true)
 assert.equal(matchesQuery(view,"مكافحه الصراصير"),true)
 assert.equal(matchesQuery(view,"فلاتر"),false)
 assert.equal(matchesQuery(view,"   "),true)
 assert.equal(matchesQuery(findItem(siteSettings,siteState,"a"),"بخاخ"),false)
 assert.equal(mapHref("  "),null)
 assert.equal(mapHref("صنعاء، شارع الستين"),"https://www.google.com/maps/search/?api=1&query="+encodeURIComponent("صنعاء، شارع الستين"))
 assert.equal(telHref("+967 778 499 884"),"tel:+967778499884")
})
test("navigation follows the owner's page choices and highlights the current section",()=>{
 const hidden=normalizeSettings({version:2,website:{pages:[{id:"faq",visible:false}]}})
 assert.deepEqual(sitePages(hidden).map(page=>page.id),["home","about","products","services","bundles","contact"])
 assert.equal(pageVisible(hidden,"faq"),false)
 assert.equal(pageVisible(hidden,"home"),true)
 assert.equal(activePage("/"),"home")
 assert.equal(activePage("/about"),"about")
 assert.equal(activePage("/services/abc"),"services")
 assert.equal(activePage("/item/x"),null)
 assert.equal(activePage("/nope"),null)
})
test("category icons, contact links and website requests stay safe",()=>{
 assert.equal(iconFor("مكافحة الصراصير","service"),"bug")
 assert.equal(iconFor("مكافحة الفئران والقوارض","service"),"rat")
 assert.equal(iconFor("مكافحة الحمام","service"),"bird")
 assert.equal(iconFor("تعقيم الخزانات","service"),"droplets")
 assert.equal(iconFor("رش المبيدات","service"),"spray")
 assert.equal(iconFor("عقود سنوية","bundle"),"layers")
 assert.equal(iconFor("شيء آخر","product"),"package")
 assert.equal(iconFor("شيء آخر","service"),"shield")
 assert.equal(telHref("+967 700 000 001"),"tel:+967700000001")
 assert.equal(telHref("123"),null)
 assert.equal(telHref("javascript:alert(1)"),null)
 assert.equal(mailHref("info@example.test"),"mailto:info@example.test")
 assert.equal(mailHref("bad"),null)
 const request=buildSiteRequest({name:"  سارة ",phone:" +967 700 000 001 ",area:" صنعاء ",notes:" ",lines:[{name:" خدمة ",qty:2}]})
 assert.deepEqual(request,{customer_id:null,customer_name:"سارة",phone:"+967 700 000 001",channel:"website",area:"صنعاء",lines:[{name:"خدمة",qty:2}],notes:"",status:"new"})
 assert.equal(validateRequest(request),null)
 assert.match(requestText({reference:"RQ-0001",lines:[{name:"خدمة",qty:2}]},"الريادة"),/RQ-0001/)
 const empty={name:"",phone:"",area:"",notes:"",lines:[]}
 assert.equal(stepIssue(1,empty),"اختر عنصراً واحداً على الأقل، أو اكتب ما تحتاجه.")
 assert.equal(stepIssue(2,{...empty,phone:"+967 700 000 001",lines:[{name:"x",qty:1}]}),"أدخل اسمك.")
 assert.equal(stepIssue(2,{...empty,name:"س",phone:"12",lines:[{name:"x",qty:1}]}),"أدخل رقم هاتف صحيحاً مع رمز الدولة.")
 assert.equal(stepIssue(3,empty),null)
 assert.deepEqual(stepIssues(2,{...empty,lines:[{name:"x",qty:1}]}),[{field:"name",message:"أدخل اسمك."},{field:"phone",message:"أدخل رقم هاتف صحيحاً مع رمز الدولة."}])
 assert.deepEqual(stepIssues(1,{...empty,name:"س",phone:"+967 700 000 001"}),[{field:"items",message:"اختر عنصراً واحداً على الأقل، أو اكتب ما تحتاجه."}])
 assert.deepEqual(stepIssues(2,{...empty,name:"س",phone:"+967 700 000 001",lines:[{name:"x",qty:1}]}),[])
})
test("activity log keeps only well-formed entries, filters and groups them",()=>{
 const entry={id:"a1",at:"2026-12-04T08:00:00.000Z",actor:"مالك اللوحة",section:"sales",action:"تغيير حالة طلب",summary:"RQ-0001"}
 const state=normalizeActivity({version:1,entries:[entry,{id:"a2",at:"not a date",actor:"x",section:"sales",action:"y"},{id:"a3",at:"2026-12-04T09:00:00.000Z",actor:"",section:"sales",action:"y"},{...entry,action:"مكرر"},{id:"a4",at:"2026-12-04T09:00:00.000Z",actor:"x",section:"bogus",action:"y"},{id:"a5",at:"2026-12-04T09:00:00.000Z",actor:"سالم",section:"team",action:"إضافة عضو",summary:42}]})
 assert.deepEqual(state.entries.map(x=>x.id),["a1","a5"])
 assert.equal(state.entries[1].summary,"")
 assert.equal(decodeActivity('{"version":2}'),null)
 assert.equal(decodeActivity("not json"),null)
 assert.equal(normalizeActivity({version:1,entries:Array.from({length:MAX_ACTIVITY+25},(_,i)=>({...entry,id:"x"+i}))}).entries.length,MAX_ACTIVITY)
 assert.equal(filterActivity(state.entries,"rq-0001","","").length,1)
 assert.equal(filterActivity(state.entries,"","team","").length,1)
 assert.equal(filterActivity(state.entries,"","","سالم").length,1)
 assert.equal(filterActivity(state.entries,"","sales","سالم").length,0)
 const groups=groupByDay(state.entries,new Date("2026-12-04T12:00:00.000Z"))
 assert.equal(groups.length,1)
 assert.equal(groups[0].label,"اليوم")
 assert.equal(groups[0].entries.length,2)
})
// --- TRACK 4: catalog table sort + activity date range ---
test("catalog table sort orders by name and price, keeps unpriced items at the bottom, and orders by status",()=>{
 const items=[
  {id:"1",name:"ب",price_mode:"fixed",amount:"200",status:"published"},
  {id:"2",name:"أ",price_mode:"quote",amount:null,status:"draft"},
  {id:"3",name:"ج",price_mode:"fixed",amount:"50",status:"archived"},
 ]
 const order=["draft","ready","published","archived"]
 const value=(item,key)=>key==="item"?item.name:key==="price"?(item.price_mode==="fixed"&&item.amount?Number(item.amount):null):key==="status"?order.indexOf(item.status):""
 assert.deepEqual(sortRows(items,{key:"item",direction:"asc"},value).map(item=>item.id),["2","1","3"])
 assert.deepEqual(sortRows(items,{key:"price",direction:"asc"},value).map(item=>item.id),["3","1","2"])
 assert.deepEqual(sortRows(items,{key:"price",direction:"desc"},value).map(item=>item.id),["1","3","2"])
 assert.deepEqual(sortRows(items,{key:"status",direction:"asc"},value).map(item=>item.id),["2","1","3"])
 assert.deepEqual(sortRows(items,null,value).map(item=>item.id),["1","2","3"])
})
test("activity date range keeps both ends, ignores a half-filled range, and never hides the log without one",()=>{
 const entries=[
  {id:"d1",at:"2026-12-01T08:00:00.000Z",actor:"x",section:"sales",action:"a",summary:""},
  {id:"d2",at:"2026-12-04T08:00:00.000Z",actor:"x",section:"sales",action:"a",summary:""},
  {id:"d3",at:"2026-12-10T08:00:00.000Z",actor:"x",section:"sales",action:"a",summary:""},
 ]
 assert.deepEqual(filterActivityRange(entries,{from:"2026-12-01",to:"2026-12-04"}).map(entry=>entry.id),["d1","d2"])
 assert.deepEqual(filterActivityRange(entries,{from:"2026-12-04",to:"2026-12-04"}).map(entry=>entry.id),["d2"])
 assert.deepEqual(filterActivityRange(entries,{from:"2026-12-20",to:"2026-12-25"}),[])
 assert.deepEqual(filterActivityRange(entries,null).map(entry=>entry.id),["d1","d2","d3"])
 assert.deepEqual(filterActivityRange(entries,{from:"",to:""}).map(entry=>entry.id),["d1","d2","d3"])
 assert.deepEqual(filterActivityRange(entries,{from:"not-a-day",to:"also-bad"}).map(entry=>entry.id),["d1","d2","d3"])
 assert.deepEqual(filterActivityRange(entries,{from:"2026-12-04",to:""}).map(entry=>entry.id),["d2","d3"])
})
test("stored catalog and sales data are validated before use",()=>{
 const demo=buildDemoState()
 assert.ok(sanitizePreviewState(demo))
 assert.equal(sanitizePreviewState(null),null)
 assert.equal(sanitizePreviewState({product:{items:[],media:{}}}),null)
 const dirty=structuredClone(demo)
 const first=dirty.product.items[0]
 dirty.product.items[0].status="hacked"
 dirty.product.items[1].price_mode="fixed"
 dirty.product.items[1].amount=null
 dirty.product.media[first.id]=[{id:"m1",item_id:first.id,media_kind:"image",source:"external",url:"javascript:alert(1)",sort_order:1},{id:"m2",item_id:first.id,media_kind:"image",source:"upload",url:"data:image/svg+xml;utf8,<svg/>",sort_order:2}]
 const clean=sanitizePreviewState(dirty)
 assert.equal(clean.product.items.length,demo.product.items.length-2)
 assert.deepEqual(clean.product.media[first.id].map(x=>x.id),["m2"])
 assert.equal(clean.service.items.length,demo.service.items.length)
 const sales=buildBusinessDemo()
 assert.ok(sanitizeBusinessState(sales))
 assert.equal(sanitizeBusinessState({customers:[],requests:"x",quotes:[]}),null)
 const dirtySales=structuredClone(sales)
 dirtySales.requests[0].status="bogus"
 dirtySales.quotes[0].lines[0].qty=0
 dirtySales.customers[0].phone=""
 const cleanSales=sanitizeBusinessState(dirtySales)
 assert.equal(cleanSales.requests.length,sales.requests.length-1)
 assert.equal(cleanSales.quotes.length,sales.quotes.length-1)
 assert.equal(cleanSales.customers.length,sales.customers.length-1)
})

// ---------- M13: pictures and videos of items and of the website ----------
const m13Picture=(id,slot,order,kind="image")=>({id,item_id:slot,media_kind:kind,source:"upload",url:"https://example.test/"+id+".jpg",mime_type:"image/jpeg",size_bytes:null,title:null,title_en:null,sort_order:order})
test("media switches: the whole site and each item decide what visitors see",()=>{
 const media=[m13Picture("i1","a",1),m13Picture("v1","a",2,"video"),m13Picture("d1","a",3,"document")]
 const item=siteItem("a","p1","published")
 const base=defaultSettings()
 assert.deepEqual(visibleMedia(base,item,media).map(entry=>entry.id),["i1","v1","d1"])
 assert.deepEqual(visibleMedia({...base,website:{...base.website,showGallery:false}},item,media).map(entry=>entry.id),["v1","d1"])
 assert.deepEqual(visibleMedia({...base,website:{...base.website,showVideos:false}},item,media).map(entry=>entry.id),["i1","d1"])
 assert.deepEqual(visibleMedia(base,{...item,show_images:false},media).map(entry=>entry.id),["v1","d1"])
 assert.deepEqual(visibleMedia(base,{...item,show_videos:false},media).map(entry=>entry.id),["i1","d1"])
 assert.deepEqual(visibleMedia({...base,website:{...base.website,showGallery:false,showVideos:false}},item,media).map(entry=>entry.id),["d1"])
 // A card shows the first picture the owner left visible; without one it shows the icon.
 assert.equal(site.coverImage(visibleMedia(base,{...item,show_images:false},media)),undefined)
 assert.equal(site.coverImage(visibleMedia(base,item,media)).id,"i1")
})
test("website media places: the hero and the before/after cases",()=>{
 const state={product:{items:[],media:{}},service:{items:[],media:{}},bundle:{items:[],media:{}}}
 state.service.media[SITE_HERO_SLOT]=[m13Picture("h1",SITE_HERO_SLOT,1)]
 state.service.media[siteCaseSlot("c1")]=[m13Picture("c1a",siteCaseSlot("c1"),2),m13Picture("c1b",siteCaseSlot("c1"),1),m13Picture("c1c",siteCaseSlot("c1"),3)]
 state.service.media[siteCaseSlot("c2")]=[m13Picture("c2a",siteCaseSlot("c2"),1)]
 const base=defaultSettings()
 const settings={...base,website:{...base.website,cases:[{id:"c1",title:"حالة أولى",text:""},{id:"c2",title:"حالة ثانية",text:"وصف"}]}}
 assert.equal(heroMedia(settings,state).id,"h1")
 assert.equal(heroMedia({...settings,website:{...settings.website,showHeroMedia:false}},state),undefined)
 assert.equal(heroMedia(settings,{product:{items:[],media:{}},service:{items:[],media:{}},bundle:{items:[],media:{}}}),undefined)
 // The first picture in the owner's order is «before» and the second is «after»; a third picture is not used,
 // and a case with one picture is not shown.
 assert.deepEqual(caseViews(settings,state).map(view=>({id:view.id,before:view.before.id,after:view.after.id})),[{id:"c1",before:"c1b",after:"c1a"}])
 assert.deepEqual(caseViews({...settings,website:{...settings.website,showWorks:false}},state),[])
 // The works page is in the menu only when it has a case with both pictures.
 assert.equal(sitePages(settings).some(page=>page.id==="works"),true)
 assert.equal(sitePages(settings,state).some(page=>page.id==="works"),true)
 assert.equal(sitePages({...settings,website:{...settings.website,cases:[]}},state).some(page=>page.id==="works"),false)
 assert.equal(sitePages({...settings,website:{...settings.website,showWorks:false}},state).some(page=>page.id==="works"),false)
 assert.equal(sitePages({...settings,website:{...settings.website,pages:settings.website.pages.map(page=>page.id==="works"?{...page,visible:false}:page)}},state).some(page=>page.id==="works"),false)
 assert.equal(activePage("/works"),"works")
 assert.deepEqual(slotMedia(state,siteCaseSlot("c1")).map(entry=>entry.id),["c1b","c1a","c1c"])
})
test("pictures are described for visitors who cannot see them",()=>{
 const picture={...m13Picture("p","a",1),title:"عبوة",alt:"  ",thumb_url:"https://example.test/thumb.jpg",poster_url:null}
 assert.equal(mediaAlt(picture,"اسم العنصر"),"عبوة")
 assert.equal(mediaAlt({...picture,title:null,alt:"وصف المالك"},"اسم العنصر"),"وصف المالك")
 assert.equal(mediaAlt({...picture,title:null,alt:null},"اسم العنصر"),"اسم العنصر")
 assert.equal(mediaThumb(picture),"https://example.test/thumb.jpg")
 assert.equal(mediaThumb({...picture,thumb_url:null}),"https://example.test/p.jpg")
 assert.equal(videoPoster({...picture,media_kind:"video",url:"https://www.youtube.com/watch?v=abc123"}),"https://i.ytimg.com/vi/abc123/hqdefault.jpg")
 assert.equal(videoPoster({...picture,media_kind:"video",url:"https://example.test/clip.mp4",poster_url:"https://example.test/poster.jpg"}),"https://example.test/poster.jpg")
 assert.equal(videoPoster({...picture,media_kind:"video",url:"https://example.test/clip.mp4"}),null)
})
test("stored media keeps descriptions and previews only as pictures, and items remember their switches",()=>{
 const demo=buildDemoState()
 const dirty=structuredClone(demo)
 const item=dirty.product.items[0]
 item.show_images=false
 dirty.product.media[item.id][0].alt="وصف"
 dirty.product.media[item.id][0].thumb_url="data:image/jpeg;base64,AAA"
 dirty.product.media[item.id][0].poster_url="javascript:alert(1)"
 dirty.service.media["site-hero"][0].thumb_url="data:text/html,<script>"
 const clean=sanitizePreviewState(dirty)
 assert.equal(clean.product.items[0].show_images,false)
 assert.equal(clean.product.items[0].show_videos,true)
 assert.equal(clean.product.media[item.id][0].alt,"وصف")
 assert.equal(clean.product.media[item.id][0].thumb_url,"data:image/jpeg;base64,AAA")
 assert.equal(clean.product.media[item.id][0].poster_url,null)
 assert.equal(clean.service.media["site-hero"][0].thumb_url,null)
 // Items stored before the switches existed show everything they have.
 assert.equal(sanitizePreviewState(buildDemoState()).product.items[0].show_images,true)
})
test("website settings keep the media switches and the before/after cases",()=>{
 const d=defaultSettings()
 for(const key of ["showGallery","showVideos","showHeroMedia","showWorks"])assert.equal(d.website[key],true,key)
 assert.deepEqual(d.website.cases,[])
 const stored=normalizeSettings({version:2,website:{showGallery:false,showVideos:false,cases:[{id:"c1",title:"حالة",text:"وصف"},{id:"c2",title:"",text:"بلا عنوان"},{id:"c1",title:"مكرر",text:""}],pages:[{id:"home",visible:true}]}})
 assert.equal(stored.website.showGallery,false)
 assert.equal(stored.website.showVideos,false)
 assert.equal(stored.website.showHeroMedia,true)
 assert.deepEqual(stored.website.cases,[{id:"c1",title:"حالة",text:"وصف"}])
 // A page that was never stored is visible; the works page is one of them.
 assert.equal(stored.website.pages.find(page=>page.id==="works").visible,true)
 assert.equal(validateWebsite({...d.website,cases:[{id:"c1",title:"",text:""}]})!==null,true)
 assert.equal(validateWebsite({...d.website,cases:[{id:"c1",title:"عنوان",text:"x".repeat(301)}]})!==null,true)
 assert.equal(validateWebsite({...d.website,cases:[{id:"c1",title:"عنوان",text:"وصف"}]}),null)
})
test("demo pictures fill the website's own places, and clearing the demo keeps what the owner entered",()=>{
 const demo=buildDemoState()
 assert.equal(demo.service.media["site-hero"].length,1)
 assert.equal(demo.service.media["site-case-demo-case-1"].length,2)
 assert.equal(demo.service.media["site-case-demo-case-1"][0].sort_order,1)
 const filled=applyDemoSettings(defaultSettings())
 assert.equal(filled.website.cases.length,2)
 for(const entry of filled.website.cases){assert.ok(entry.id.startsWith(DEMO_PREFIX));assert.ok(entry.title.includes(DEMO_WORD));assert.ok(entry.text.includes(DEMO_WORD))}
 assert.deepEqual(stripDemoSettings(filled).website.cases,[])
 // The demo cases are the only ones shown with the demo pictures.
 assert.deepEqual(caseViews(filled,demo).map(view=>view.id),["demo-case-1","demo-case-2"])
 assert.equal(settingsArePristine(filled),false)
 // Clearing removes the demo rows and the demo pictures only.
 clearPreview()
 const ownHero=m13Picture("own-hero",SITE_HERO_SLOT,1)
 updatePreview("product",slice=>({...slice,items:[siteItem("own","p1","draft")],media:{own:[m13Picture("own-1","own",1)]}}))
 updatePreview("service",()=>demo.service)
 updatePreview("service",slice=>({...slice,media:{...slice.media,[SITE_HERO_SLOT]:[ownHero]}}))
 clearDemoPreview()
 const after=previewSnapshot()
 assert.deepEqual(after.product.items.map(item=>item.id),["own"])
 assert.deepEqual(after.product.media.own.map(entry=>entry.id),["own-1"])
 assert.equal(after.service.items.length,0)
 assert.deepEqual(after.service.media[SITE_HERO_SLOT].map(entry=>entry.id),["own-hero"])
 assert.deepEqual(Object.keys(after.service.media),[SITE_HERO_SLOT])
 // The preview is not empty while it holds the owner's hero picture, so the demo is never loaded over it.
 assert.equal(previewIsEmpty(),false)
 clearPreview()
 assert.equal(previewIsEmpty(),true)
})
test("demo covers are local files under /demo/, and only those relative paths survive validation",()=>{
 for(const url of ["/demo/svc-cockroaches.webp","/demo/case1-after.webp"])assert.equal(isLocalDemoAsset(url),true)
 for(const url of ["/storage/catalog/1.jpg","/demo/../etc/passwd","/demo/x.png","/demo/x.webp?x=1","demo/svc-cockroaches.webp","https://example.test/a.jpg","javascript:alert(1)"])assert.equal(isLocalDemoAsset(url),false)
 const demo=buildDemoState()
 const local=[]
 for(const kind of ["product","service","bundle"])for(const list of Object.values(demo[kind].media))for(const entry of list)if(entry.url.startsWith("/demo/"))local.push(entry.url)
 assert.ok(local.length>0)
 for(const url of new Set(local))assert.ok(fs.existsSync(new URL("../public/demo/"+url.slice("/demo/".length),import.meta.url)),url)
 // The demo state itself survives the stored-state validation, so a saved preview keeps its pictures.
 assert.ok(sanitizePreviewState(demo))
 const dirty=structuredClone(demo)
 const first=dirty.product.items[0]
 dirty.product.media[first.id]=[{id:"m1",item_id:first.id,media_kind:"image",source:"external",url:"/storage/catalog/1.jpg",sort_order:1},{id:"m2",item_id:first.id,media_kind:"image",source:"upload",url:"/demo/prd-spray.webp",sort_order:2}]
 assert.deepEqual(sanitizePreviewState(dirty).product.media[first.id].map(x=>x.id),["m2"])
})

// ---- M14: the interactive tools of the site ----
const {matchCoverage,guideServices,estimateTotal,requestHref,trackHref,findRequest,normalizeReference,phoneKey,splitStatValue,formatStatNumber,insectsOnPage,matchesText}=site
const m14State={...siteState,
 service:{items:[siteItem("c","s1","published",{price_mode:"fixed",amount:"12000.00"}),siteItem("e","s2","published"),siteItem("d","s2","ready")],media:{}},
 bundle:{items:[siteItem("g","b1","published",{price_mode:"fixed",amount:"48000.00"}),siteItem("h","b1","published")],media:{}},
}
test("the coverage check answers from the owner's list only",()=>{
 assert.equal(matchCoverage(["أمانة العاصمة","حضرموت"],"أمانة العاصمة"),"أمانة العاصمة")
 assert.equal(matchCoverage(["أمانة العاصمة"],"  أمانة   العاصمة "),"أمانة العاصمة")
 assert.equal(matchCoverage(["أمانة العاصمة"],"العاصمة"),null)
 assert.equal(matchCoverage(["أمانة العاصمة"],""),null)
 assert.equal(matchCoverage([],"صنعاء"),null)
})
test("the service guide offers published services of the chosen category, priced ones first",()=>{
 const views=itemViews(siteSettings,m14State,"service")
 assert.deepEqual(guideServices(views,"s1",false).map(view=>view.item.id),["c"])
 assert.deepEqual(guideServices(views,"s2",false).map(view=>view.item.id),["e"])
 assert.deepEqual(guideServices(views,null,false).map(view=>view.item.id),["c","e"])
 assert.deepEqual(guideServices(views,null,true).map(view=>view.item.id),["c"])
 assert.deepEqual(guideServices(views,"s2",true),[])
 assert.equal(estimateTotal(m14State.bundle.items[0],3),144000)
 assert.equal(estimateTotal(m14State.bundle.items[1],3),null)
 assert.equal(estimateTotal(m14State.bundle.items[0],0),null)
 assert.equal(estimateTotal(m14State.bundle.items[0],2.5),null)
 assert.equal(requestHref({item:"c",qty:2,area:" حي السبعين "}),"/request?"+new URLSearchParams({item:"c",qty:"2",area:"حي السبعين"}).toString())
 assert.equal(requestHref({}),"/request")
 assert.equal(requestHref({item:"c",qty:1}),"/request?item=c")
})
test("request tracking needs both the reference and the phone number",()=>{
 const requests=[{id:"r1",reference:"RQ-0001",customer_id:null,customer_name:"عميل",phone:"+967 700 000 001",channel:"website",area:"",lines:[{name:"خدمة",qty:1}],notes:"",status:"new",created_at:"2026-12-01T10:00:00.000Z"}]
 assert.equal(findRequest(requests,"RQ-0001","+967 700 000 001").id,"r1")
 assert.equal(findRequest(requests,"rq 0001","700000001").id,"r1")
 // Arabic-Indic digits on an Arabic keyboard: ٠٠٩٦٧ ٧٠٠٠٠٠٠٠١ and RQ-٠٠٠١.
 assert.equal(findRequest(requests,"RQ-"+"\u0660".repeat(3)+"\u0661","\u0660\u0660\u0669\u0666\u0667"+"\u0667"+"\u0660".repeat(7)+"\u0661").id,"r1")
 assert.equal(findRequest(requests,"RQ-0001","700000002"),null)
 assert.equal(findRequest(requests,"RQ-0002","700000001"),null)
 assert.equal(findRequest(requests,"","700000001"),null)
 assert.equal(findRequest(requests,"RQ-0001","123"),null)
 assert.equal(normalizeReference(" rq-00 01 "),"RQ0001")
 assert.equal(phoneKey("00967 700 000 001"),"700000001")
 assert.equal(trackHref("RQ-0001"),"/track?ref=RQ-0001")
 assert.equal(trackHref(),"/track")
})
test("a figure keeps everything around its number when a counter moves the number",()=>{
 const a=splitStatValue("1,200+ (تجريبي)")
 assert.deepEqual([a.prefix,a.value,a.decimals,a.group,a.arabic,a.suffix],["",1200,0,",",false,"+ (تجريبي)"])
 assert.equal(formatStatNumber(600,a),"600")
 assert.equal(formatStatNumber(1200,a),"1,200")
 const b=splitStatValue("٤.٩")
 assert.deepEqual([b.value,b.decimals,b.arabic],[4.9,1,true])
 assert.equal(formatStatNumber(2.5,b),"٢.٥")
 const c=splitStatValue("24/7")
 assert.equal(c.value,24)
 assert.equal(c.suffix,"/7")
 assert.equal(splitStatValue("تأسست 2011").prefix,"تأسست ")
 assert.equal(splitStatValue("100%").value,100)
 assert.equal(splitStatValue("خدمة"),null)
 assert.equal(splitStatValue("1.200.000"),null)
})
test("the interactive switches and the insects are stored as the owner set them",()=>{
 const d=defaultSettings()
 for(const key of ["showGuide","showCoverageCheck","showBundleCalculator","showCounters","showReviewsCarousel","showFaqSearch","showTracking"])assert.equal(d.website[key],true,key)
 assert.equal(d.website.insects,"calm")
 assert.deepEqual(d.website.insectPages,["home"])
 const stored=normalizeSettings({version:2,website:{showGuide:false,showTracking:false,showCounters:"yes",insects:"wild",insectPages:["faq","faq","nope","about"]}})
 assert.equal(stored.website.showGuide,false)
 assert.equal(stored.website.showTracking,false)
 assert.equal(stored.website.showCounters,true)
 assert.equal(stored.website.showFaqSearch,true)
 assert.equal(stored.website.insects,"calm")
 assert.deepEqual(stored.website.insectPages,["about","faq"])
 const off=normalizeSettings({version:2,website:{insects:"off",insectPages:[]}})
 assert.equal(off.website.insects,"off")
 assert.deepEqual(off.website.insectPages,[])
 assert.equal(insectsOnPage(d,"home",false),true)
 assert.equal(insectsOnPage(d,"home",true),false)
 assert.equal(insectsOnPage(d,"about",false),false)
 assert.equal(insectsOnPage(off,"home",false),false)
 assert.equal(insectsOnPage({...d,website:{...d.website,insects:"active"}},"home",false),true)
 assert.equal(insectsOnPage(d,null,false),false)
})
test("the question search matches the words of a question or of its answer",()=>{
 assert.equal(matchesText("كيف أطلب خدمة أو منتجاً؟","اطلب خدمه"),true)
 assert.equal(matchesText("كيف أطلب خدمة أو منتجاً؟","منتج"),true)
 assert.equal(matchesText("كيف أطلب خدمة أو منتجاً؟","سعر"),false)
 assert.equal(matchesText("أي نص","  "),true)
})

// ---- M15: the figures behind the charts, the table helpers, the notifications and the search ----
const at=(year,month,day)=>new Date(year,month-1,day,12).toISOString()
const {dayKey,addDays,daysBetween,resolvePeriod,withinRange,placement,change,rate,quoteValue,dailySeries,countBy,sumBy,topBy,conversion,summarize,totalsToRows,MAX_RANGE_DAYS}=await load("../src/features/analytics/model.ts")
test("a period is a whole number of calendar days and the period before it has the same length",()=>{
 const now=new Date(2026,11,5,10,30)
 const month=resolvePeriod("30d",now)
 assert.deepEqual([month.from,month.to,month.days],["2026-11-06","2026-12-05",30])
 assert.deepEqual([month.previousFrom,month.previousTo,daysBetween(month.previousFrom,month.previousTo)],["2026-10-07","2026-11-05",30])
 assert.deepEqual([resolvePeriod("7d",now).from,resolvePeriod("90d",now).from],["2026-11-29","2026-09-07"])
 assert.equal(addDays("2026-01-01",-1),"2025-12-31")
 assert.equal(dayKey("bad"),"")
 assert.equal(daysBetween("2026-12-05","2026-12-01"),0)
 // A custom range is repaired, never refused.
 const swapped=resolvePeriod("custom",now,{from:"2026-12-01",to:"2026-11-20"})
 assert.deepEqual([swapped.from,swapped.to,swapped.days],["2026-11-20","2026-12-01",12])
 assert.equal(resolvePeriod("custom",now,{from:"2026-12-01",to:"2027-03-01"}).to,"2026-12-05")
 assert.equal(resolvePeriod("custom",now,{from:"2020-01-01",to:"2026-12-05"}).days,MAX_RANGE_DAYS)
 assert.equal(resolvePeriod("custom",now,{from:"bad",to:""}).days,30)
})
test("placement, change and rate never invent a figure",()=>{
 const period=resolvePeriod("30d",new Date(2026,11,5,12))
 assert.equal(placement(at(2026,12,5),period),"current")
 assert.equal(placement(at(2026,11,6),period),"current")
 assert.equal(placement(at(2026,11,5),period),"previous")
 assert.equal(placement(at(2026,10,7),period),"previous")
 assert.equal(placement(at(2026,10,6),period),null)
 assert.equal(placement("not a date",period),null)
 assert.equal(withinRange(at(2026,12,5),{from:"2026-12-05",to:"2026-12-05"}),true)
 assert.deepEqual(change(5,0),{value:5,previous:0,percent:null})
 assert.deepEqual(change(15,10),{value:15,previous:10,percent:50})
 assert.deepEqual(change(5,10),{value:5,previous:10,percent:-50})
 assert.equal(rate(1,3),33.3)
 assert.equal(rate(0,0),0)
})
test("the daily series keeps every day, with the same day of the previous period beside it",()=>{
 const period=resolvePeriod("7d",new Date(2026,11,5,12))
 const series=dailySeries([at(2026,12,5),at(2026,12,5),at(2026,12,1),at(2026,11,28),at(2026,10,1),"bad"],period)
 assert.equal(series.length,7)
 assert.deepEqual(series.map(point=>point.value),[0,0,1,0,0,0,2])
 assert.deepEqual(series.map(point=>point.previous),[0,0,0,0,0,0,1])
 assert.deepEqual([series[0].key,series[6].key],["2026-11-29","2026-12-05"])
})
test("breakdowns keep the chosen order, rank by figure and count their records",()=>{
 const rows=[{k:"b",v:2},{k:"a",v:5},{k:"b",v:3},{k:"c",v:1}]
 const labels={a:"أ",b:"ب",c:"ج"}
 assert.deepEqual(countBy(rows,row=>row.k,key=>labels[key]??key,["c","a","b"]).map(total=>total.key),["c","a","b"])
 assert.deepEqual(countBy(rows,row=>row.k,key=>labels[key]??key,["c","a"]).map(total=>[total.key,total.value,total.count]),[["c",1,1],["a",1,1],["b",2,2]])
 assert.deepEqual(sumBy(rows,row=>row.k,row=>row.v,key=>labels[key]).map(total=>[total.key,total.value,total.count]),[["b",5,2],["a",5,1],["c",1,1]])
 assert.deepEqual(topBy(rows,row=>row.k,row=>row.v,key=>labels[key],2).map(total=>total.key),["a","b"])
 assert.deepEqual(topBy([],row=>row.k,row=>row.v,key=>key,0),[])
 assert.deepEqual(totalsToRows([{key:"a",label:"أ",value:1,count:1}]),[["أ",1,1]])
})
test("the request funnel counts a later stage as having reached the earlier ones and leaves cancelled requests out",()=>{
 const requests=[{status:"new"},{status:"reviewing"},{status:"quoted"},{status:"done"},{status:"done"},{status:"cancelled"}]
 assert.deepEqual(conversion(requests,key=>key).map(stage=>[stage.key,stage.value,stage.rate]),[["new",5,100],["reviewing",4,80],["quoted",3,60],["done",2,40]])
 assert.deepEqual(conversion([],key=>key).map(stage=>stage.rate),[0,0,0,0])
})
test("the headline figures compare the period with the one before it and quote values follow the lines",()=>{
 const period=resolvePeriod("30d",new Date(2026,11,5,12))
 const quote=(status,created_at,lines)=>({status,created_at,lines})
 const business={
  requests:[{status:"new",created_at:at(2026,12,1)},{status:"done",created_at:at(2026,12,2)},{status:"cancelled",created_at:at(2026,12,3)},{status:"done",created_at:at(2026,11,1)}],
  quotes:[quote("approved",at(2026,12,1),[{qty:2,unit_price:"1500"},{qty:1,unit_price:"250.50"}]),quote("draft",at(2026,12,2),[{qty:1,unit_price:"100"}]),quote("sent",at(2026,11,1),[{qty:1,unit_price:"1000"}])],
  customers:[{created_at:at(2026,12,1)},{created_at:at(2026,11,1)}],
 }
 const summary=summarize(business,period)
 assert.deepEqual(summary.requests,{value:3,previous:1,percent:200})
 assert.deepEqual(summary.quotes,{value:2,previous:1,percent:100})
 assert.deepEqual(summary.quoteValue,{value:3350.5,previous:1000,percent:235})
 assert.equal(summary.approvedValue,3250.5)
 assert.equal(summary.doneRate,50)
 assert.deepEqual(summary.newCustomers,{value:1,previous:1,percent:0})
 assert.equal(quoteValue({lines:[{qty:3,unit_price:"0"}]}),0)
 assert.equal(quoteValue({lines:[{qty:3,unit_price:"bad"}]}),0)
})

const {PAGE_SIZES,compareCells,sortRows,pageRows,toggleSort}=await load("../src/features/panel/table.ts")
test("sorting compares numbers, ISO dates and Arabic text, and keeps empty cells at the bottom",()=>{
 const rows=[{n:10,t:"ب",d:"2026-12-02",e:""},{n:2,t:"أ",d:"2026-11-30",e:"x"},{n:null,t:"ج",d:"2026-12-10",e:null}]
 const value=(row,key)=>row[key]
 assert.deepEqual(sortRows(rows,{key:"n",direction:"asc"},value).map(row=>row.n),[2,10,null])
 assert.deepEqual(sortRows(rows,{key:"n",direction:"desc"},value).map(row=>row.n),[10,2,null])
 assert.deepEqual(sortRows(rows,{key:"d",direction:"asc"},value).map(row=>row.d),["2026-11-30","2026-12-02","2026-12-10"])
 assert.deepEqual(sortRows(rows,{key:"t",direction:"asc"},value).map(row=>row.t),["أ","ب","ج"])
 assert.deepEqual(sortRows(rows,{key:"e",direction:"asc"},value).map(row=>row.e),["x","",null])
 assert.deepEqual(sortRows(rows,null,value),rows)
 assert.equal(sortRows(rows,{key:"n",direction:"asc"},value)===rows,false)
 assert.equal(compareCells(3,10)<0,true)
 assert.equal(compareCells(true,false)>0,true)
})
test("paging clamps the page into range and reports what is shown",()=>{
 const rows=Array.from({length:23},(_,index)=>index+1)
 const first=pageRows(rows,1,10)
 assert.deepEqual([first.rows[0],first.rows.length,first.from,first.to,first.lastPage,first.total],[1,10,1,10,3,23])
 const last=pageRows(rows,99,10)
 assert.deepEqual([last.page,last.rows[0],last.rows.length,last.from,last.to],[3,21,3,21,23])
 const empty=pageRows([],1,10)
 assert.deepEqual([empty.rows.length,empty.from,empty.to,empty.lastPage],[0,0,0,1])
 for(const size of [0,-5,1.5,NaN,1000])assert.equal(pageRows(rows,1,size).size,PAGE_SIZES[0])
 assert.deepEqual(toggleSort(null,"a"),{key:"a",direction:"asc"})
 assert.deepEqual(toggleSort({key:"a",direction:"asc"},"a"),{key:"a",direction:"desc"})
 assert.deepEqual(toggleSort({key:"a",direction:"desc"},"a"),null)
 assert.deepEqual(toggleSort({key:"a",direction:"asc"},"b"),{key:"b",direction:"asc"})
})

const {buildNotifications,mergeNotifications,unreadCount,markRead,markAllRead,dismiss,normalizeNotifications,decodeNotifications,relativeTime,defaultNotifications}=await load("../src/features/notifications/model.ts")
const noticeRequest=(id,status,created_at)=>({id,reference:"RQ-00"+id,customer_name:"عميل "+id,status,created_at,lines:[{name:"خدمة",qty:1}]})
const noticeQuote=(id,status,created_at,valid_until)=>({id,reference:"QT-00"+id,customer_name:"عميل "+id,status,created_at,valid_until,lines:[]})
test("notifications list what the data calls for, most urgent first, and only for the sections the member may open",()=>{
 const now=new Date(2026,11,5,12)
 const business={customers:[],requests:[noticeRequest("1","new",at(2026,12,5)),noticeRequest("2","new",at(2026,12,3)),noticeRequest("3","reviewing",at(2026,12,4))],quotes:[noticeQuote("1","sent",at(2026,11,20),"2026-12-07"),noticeQuote("2","sent",at(2026,11,20),"2026-12-01"),noticeQuote("3","draft",at(2026,12,2),"2026-12-20"),noticeQuote("4","approved",at(2026,11,20),"2026-12-01")]}
 const all=buildNotifications({business,unpublished:3,can:()=>true,now})
 assert.deepEqual(all.map(entry=>entry.id),["request-1","request-2","expiry-2","expiry-1","quote-3","catalog-unpublished"])
 assert.deepEqual(all.map(entry=>entry.tone),["gold","warn","danger","warn","info","neutral"])
 assert.equal(all[0].href,"/admin/sales?tab=requests&open=RQ-001")
 assert.equal(buildNotifications({business,unpublished:3,can:section=>section==="sales",now}).some(entry=>entry.kind==="catalog"),false)
 assert.deepEqual(buildNotifications({business:{customers:[],requests:[],quotes:[]},unpublished:0,can:()=>true,now}),[])
 assert.deepEqual(buildNotifications({business,unpublished:0,can:()=>false,now}),[])
})
test("the notification history keeps what was read, hides what was dismissed and does not change when nothing did",()=>{
 const now=new Date(2026,11,5,12)
 const current=[{id:"a",kind:"request",tone:"gold",title:"أ",text:"ن",href:"/admin/sales"},{id:"b",kind:"quote",tone:"info",title:"ب",text:"ن",href:"/admin/sales"}]
 const first=mergeNotifications(defaultNotifications(),current,now)
 assert.deepEqual(first.items.map(entry=>[entry.id,entry.read]),[["a",false],["b",false]])
 assert.equal(mergeNotifications(first,current,now),first)
 const read=markRead(first,"a")
 assert.deepEqual(read.items.map(entry=>entry.read),[true,false])
 assert.equal(markRead(read,"a"),read)
 assert.equal(unreadCount(read,current),1)
 // What is only in the history no longer counts: the bell shows the unread rows of the current list.
 assert.equal(unreadCount(read,[]),0)
 assert.equal(unreadCount(read,[current[0]]),0)
 const gone=dismiss(read,"b")
 assert.deepEqual(gone.items.map(entry=>[entry.id,entry.read,entry.dismissed]),[["a",true,false],["b",false,true]])
 assert.equal(dismiss(gone,"b"),gone)
 assert.equal(unreadCount(gone,current),0)
 assert.equal(unreadCount(gone,[current[0]]),0)
 const allRead=markAllRead(gone)
 assert.deepEqual(allRead.items.map(entry=>entry.read),[true,false])
 assert.equal(markAllRead(allRead),allRead)
 // A hidden notification comes back unread when what it says changes.
 const back=mergeNotifications(gone,[current[0],{...current[1],title:"ب جديد"}],now)
 assert.deepEqual(back.items.map(entry=>[entry.title,entry.read,entry.dismissed]),[["أ",true,false],["ب جديد",false,false]])
 const changed=mergeNotifications(first,[{...current[1],title:"ب جديد"}],now)
 assert.deepEqual(changed.items.map(entry=>[entry.title,entry.read]),[["ب جديد",false],["أ",false]])
 assert.equal(mergeNotifications(changed,[{...current[1],title:"ب جديد"},current[0]],now),changed)
 const kept=mergeNotifications(read,[{...current[0],title:"أ جديد"}],now)
 assert.deepEqual(kept.items.map(entry=>[entry.title,entry.read]),[["أ",true],["ب",false]])
 const again=mergeNotifications(changed,[current[0],{...current[1],title:"ب جديد"},{id:"c",kind:"catalog",tone:"neutral",title:"ج",text:"ن",href:"/admin/catalog"}],new Date(2026,11,4,12))
 assert.deepEqual(again.items.map(entry=>[entry.id,entry.read]),[["a",false],["b",false],["c",false]])
})
test("a stored notification history drops anything that does not fit the record shape",()=>{
 const stored={version:1,items:[
  {id:"a",kind:"request",tone:"gold",title:"أ",text:"ن",href:"/admin/sales",at:"2026-12-01T10:00:00.000Z",read:true},
  {id:"a",kind:"request",tone:"gold",title:"مكرر",text:"ن",href:"/admin/sales",at:"2026-12-01T10:00:00.000Z",read:false},
  {id:"b",kind:"quote",tone:"info",title:"ب",text:"ن",href:"https://evil.example",at:"2026-12-01T10:00:00.000Z",read:false},
  {id:"c",kind:"script",tone:"info",title:"ج",text:"ن",href:"/admin/sales",at:"2026-12-01T10:00:00.000Z",read:false},
  {id:"d",kind:"quote",tone:"info",title:"د",text:"ن",href:"/admin/sales",at:"not a date",read:false},
  {id:"e",kind:"catalog",tone:"neutral",title:"هـ",text:"ن",href:"/admin/catalog",at:"2026-12-02T10:00:00.000Z",read:false,dismissed:true},
 ]}
 const state=normalizeNotifications(stored)
 assert.deepEqual(state.items.map(entry=>entry.id),["a","e"])
 assert.equal(state.items[0].read,true)
 assert.equal(state.items[0].dismissed,false)
 assert.equal(state.items[1].dismissed,true)
 assert.deepEqual(normalizeNotifications({version:2,items:[]}),defaultNotifications())
 assert.deepEqual(normalizeNotifications(null),defaultNotifications())
 assert.equal(decodeNotifications("{"),null)
 assert.equal(decodeNotifications(JSON.stringify(stored)).items.length,2)
})
test("relative time reads naturally in Arabic",()=>{
 const now=new Date(2026,11,5,12)
 const ago=seconds=>new Date(now.getTime()-seconds*1000).toISOString()
 const day=24*3600
 assert.equal(relativeTime(ago(30),now),"الآن")
 assert.equal(relativeTime(ago(60),now),"منذ دقيقة")
 assert.equal(relativeTime(ago(120),now),"منذ دقيقتين")
 assert.equal(relativeTime(ago(5*60),now),"منذ 5 دقائق")
 assert.equal(relativeTime(ago(30*60),now),"منذ 30 دقيقة")
 assert.equal(relativeTime(ago(3600),now),"منذ ساعة")
 assert.equal(relativeTime(ago(3*3600),now),"منذ 3 ساعات")
 assert.equal(relativeTime(ago(day),now),"منذ يوم")
 assert.equal(relativeTime(ago(2*day),now),"منذ يومين")
 assert.equal(relativeTime(ago(5*day),now),"منذ 5 أيام")
 assert.equal(relativeTime(ago(14*day),now),"منذ أسبوعين")
 assert.equal(relativeTime(ago(35*day),now),"منذ شهر")
 assert.equal(relativeTime(ago(90*day),now),"منذ 3 أشهر")
 assert.equal(relativeTime("bad",now),"الآن")
})

const {normalizeSearch:normalizeTerm,matchesSearch,compactSearch}=await load("../src/lib/search.ts")
test("search ignores letter forms, diacritics and digit shapes, and matches every word in any order",()=>{
 assert.equal(normalizeTerm("  أَلْإِبْرَةُ  "),"الابره")
 assert.equal(matchesSearch("طلب جديد RQ-0001","rq-0001"),true)
 assert.equal(matchesSearch("شركة الريادة","الرياده شركه"),true)
 assert.equal(matchesSearch("شركة الريادة","الريادة للخدمات"),false)
 assert.equal(matchesSearch("أي نص",""),true)
 assert.equal(matchesSearch("خدمة ١٢٣","123"),true)
 assert.equal(compactSearch("RQ-0001"),"rq0001")
 assert.equal(compactSearch("778 499 884"),"778499884")
 assert.equal(matchesSearch("+967 778 499 884","778499884"),false)
 assert.equal(compactSearch("+967 778 499 884").includes(compactSearch("778 499 884")),true)
})

// ---- M16: a panel the owner arranges — the order and visibility of cards and columns ----
const {arrange,defaultArrangement,emptyArrangement,isDefaultArrangement,withHidden,withMoved}=await load("../src/features/panel/arrangement.ts")
test("an arrangement keeps the identifiers it does not know and never hides a locked one",()=>{
 const items=[{id:"a"},{id:"b"},{id:"c"},{id:"d"}]
 const arranged=arrange(items,item=>item.id,{order:["c","unknown","a"],hidden:["b","c"]},item=>item.id==="c")
 assert.deepEqual(arranged.map(entry=>entry.id),["c","a","b","d"])
 assert.deepEqual(arranged.map(entry=>entry.hidden),[false,false,true,false])
 assert.deepEqual(arranged.map(entry=>entry.locked),[true,false,false,false])
 assert.deepEqual(arrange(items,item=>item.id,undefined).map(entry=>entry.id),["a","b","c","d"])
})
test("moving and hiding an identifier keep the rest of the arrangement",()=>{
 const ids=["a","b","c"]
 assert.deepEqual(withMoved(emptyArrangement,ids,"c",0).order,["c","a","b"])
 assert.deepEqual(withMoved(emptyArrangement,ids,"a",1).order,["b","a","c"])
 assert.deepEqual(withMoved({order:["c","a","b"],hidden:["b"]},ids,"a",2),{order:["c","b","a"],hidden:["b"]})
 assert.deepEqual(withMoved(emptyArrangement,ids,"a",99).order,["b","c","a"])
 assert.equal(withMoved(emptyArrangement,ids,"unknown",0),emptyArrangement)
 assert.deepEqual(withHidden({order:["a"],hidden:["b"]},"c",true),{order:["a"],hidden:["b","c"]})
 assert.deepEqual(withHidden({order:["a"],hidden:["b","c"]},"b",false),{order:["a"],hidden:["c"]})
 assert.deepEqual(defaultArrangement(ids),{order:["a","b","c"],hidden:[]})
 assert.equal(isDefaultArrangement(undefined,ids),true)
 assert.equal(isDefaultArrangement(emptyArrangement,ids),true)
 assert.equal(isDefaultArrangement({order:["b","a","c"],hidden:[]},ids),false)
 assert.equal(isDefaultArrangement({order:[],hidden:["a"]},ids),false)
 assert.equal(isDefaultArrangement({order:[],hidden:["unknown"]},ids),true)
})
test("preferences keep the arrangement of cards and columns within their limits",()=>{
 const value=normalizePreferences({home:{order:["a","a","b",5,"x".repeat(60)],hidden:["b"]},tables:{good:{order:["c"],hidden:[]},"BAD KEY":{order:["x"]},empty:{order:[],hidden:[]}},sideWidth:5000})
 assert.deepEqual(value.home,{order:["a","b"],hidden:["b"]})
 assert.deepEqual(Object.keys(value.tables),["good"])
 assert.equal(value.sideWidth,760)
 assert.equal(normalizePreferences({sideWidth:"wide"}).sideWidth,480)
 assert.equal(normalizePreferences({sideWidth:10}).sideWidth,360)
 assert.equal(Object.keys(normalizePreferences({tables:[]}).tables).length,0)
 assert.deepEqual(normalizePreferences({home:"none"}).home,{order:[],hidden:[]})
})

// ---- TRACK 3 (UI round): display limits and hero buttons are owner settings, saved in this browser ----
const {DISPLAY_LIMITS,DEFAULT_DISPLAY_LIMITS,DEFAULT_HERO_PRIMARY_LABEL,DEFAULT_HERO_SECONDARY_LABEL,HERO_CTA_TARGETS}=settings
const {displayLimit,heroButtons,heroTargetAvailable}=site
test("display limits keep the old numbers by default and clamp what the owner types",()=>{
 const d=defaultSettings()
 assert.deepEqual(d.website.displayLimits,DEFAULT_DISPLAY_LIMITS)
 assert.deepEqual(DEFAULT_DISPLAY_LIMITS,{homeProducts:4,homeBundles:3,homeFaq:5,quickLinks:6})
 // Settings saved before display limits existed take the defaults, so the site looks the same as before.
 assert.deepEqual(normalizeSettings({version:2,website:{}}).website.displayLimits,DEFAULT_DISPLAY_LIMITS)
 assert.deepEqual(normalizeSettings({version:2}).website.displayLimits,DEFAULT_DISPLAY_LIMITS)
 const stored=normalizeSettings({version:2,website:{displayLimits:{homeProducts:0,homeBundles:99,homeFaq:2.5,quickLinks:"6"}}}).website.displayLimits
 assert.deepEqual(stored,{homeProducts:1,homeBundles:12,homeFaq:5,quickLinks:6})
 const kept=normalizeSettings({version:2,website:{displayLimits:{homeProducts:8,homeBundles:1,homeFaq:10,quickLinks:2}}}).website.displayLimits
 assert.deepEqual(kept,{homeProducts:8,homeBundles:1,homeFaq:10,quickLinks:2})
 for(const [key,rule] of Object.entries(DISPLAY_LIMITS)){
  assert.ok(rule.min>=1&&rule.max>=rule.min&&rule.default>=rule.min&&rule.default<=rule.max,key)
 }
 // A v1 file keeps what the owner entered and gains the default limits.
 const old=decodeSettings(JSON.stringify({version:1,company:{name:"شركة"},website:{heroTitle:"عنواني"}}))
 assert.equal(old.website.heroTitle,"عنواني")
 assert.deepEqual(old.website.displayLimits,DEFAULT_DISPLAY_LIMITS)
})
test("hero buttons keep their defaults, accept only pages of this site, and hide an empty second button",()=>{
 const d=defaultSettings()
 assert.equal(d.website.heroPrimaryLabel,DEFAULT_HERO_PRIMARY_LABEL)
 assert.equal(d.website.heroPrimaryTarget,"/request")
 assert.equal(d.website.heroSecondaryLabel,DEFAULT_HERO_SECONDARY_LABEL)
 assert.equal(d.website.heroSecondaryTarget,"/services")
 assert.deepEqual([...HERO_CTA_TARGETS],["/request","/services","/products","/bundles","/contact","/faq","/about","/works","/track"])
 const stored=normalizeSettings({version:2,website:{heroPrimaryLabel:"",heroPrimaryTarget:"https://evil.test",heroSecondaryLabel:"x".repeat(41),heroSecondaryTarget:"/nope"}}).website
 assert.equal(stored.heroPrimaryLabel,DEFAULT_HERO_PRIMARY_LABEL)
 assert.equal(stored.heroPrimaryTarget,"/request")
 assert.equal(stored.heroSecondaryLabel,"")
 assert.equal(stored.heroSecondaryTarget,"/services")
 const custom=normalizeSettings({version:2,website:{heroPrimaryLabel:"تواصل معنا",heroPrimaryTarget:"/contact",heroSecondaryLabel:"",heroSecondaryTarget:"/bundles"}}).website
 assert.equal(custom.heroPrimaryLabel,"تواصل معنا")
 assert.equal(custom.heroPrimaryTarget,"/contact")
 assert.equal(custom.heroSecondaryLabel,"")
 assert.equal(custom.heroSecondaryTarget,"/bundles")
 assert.ok(validateWebsite({...d.website,heroPrimaryLabel:"",heroPrimaryTarget:"/request"}))
 assert.ok(validateWebsite({...d.website,heroPrimaryLabel:"x".repeat(41)}))
 assert.ok(validateWebsite({...d.website,heroPrimaryTarget:"/evil"}))
 assert.ok(validateWebsite({...d.website,heroSecondaryLabel:"x".repeat(41)}))
 assert.ok(validateWebsite({...d.website,displayLimits:{...d.website.displayLimits,homeProducts:0}}))
 assert.ok(validateWebsite({...d.website,displayLimits:{...d.website.displayLimits,homeFaq:11}}))
 assert.ok(validateWebsite({...d.website,displayLimits:{...d.website.displayLimits,quickLinks:2.5}}))
 assert.equal(validateWebsite({...d.website,displayLimits:{...d.website.displayLimits,homeProducts:12,homeBundles:1,homeFaq:10,quickLinks:1}}),null)
})
test("saved settings round-trip through storage and the home page reads the owner's limits and buttons",()=>{
 const changed=normalizeSettings({version:2,website:{displayLimits:{homeProducts:2,homeBundles:1,homeFaq:1,quickLinks:1},heroPrimaryLabel:"اطلب الآن",heroPrimaryTarget:"/request",heroSecondaryLabel:"",heroSecondaryTarget:"/services"}})
 // What the store writes to localStorage (JSON) reads back identical: a reload keeps the owner's choices.
 assert.deepEqual(decodeSettings(JSON.stringify(changed)),changed)
 assert.equal(displayLimit(changed,"homeProducts"),2)
 assert.equal(displayLimit(changed,"homeBundles"),1)
 assert.equal(displayLimit(changed,"homeFaq"),1)
 assert.equal(displayLimit(changed,"quickLinks"),1)
 assert.equal(displayLimit(defaultSettings(),"homeProducts"),4)
 const buttons=heroButtons(changed,siteState)
 assert.deepEqual(buttons.primary,{label:"اطلب الآن",href:"/request"})
 assert.equal(buttons.secondary,null)
 // The second button shows only when it has words and its page has something published.
 const withServices={...siteSettings,website:{...siteSettings.website,heroSecondaryLabel:"تصفح الخدمات",heroSecondaryTarget:"/services"}}
 assert.deepEqual(heroButtons(withServices,siteState).secondary,{label:"تصفح الخدمات",href:"/services"})
 assert.equal(heroButtons(withServices,{...siteState,service:{items:[],media:{}}}).secondary,null)
 assert.equal(heroTargetAvailable(defaultSettings(),siteState,"/products"),true)
 assert.equal(heroTargetAvailable(defaultSettings(),siteState,"/bundles"),false)
 assert.equal(heroTargetAvailable(defaultSettings(),siteState,"/works"),false)
 assert.equal(heroTargetAvailable(defaultSettings(),siteState,"/request"),true)
 assert.equal(heroTargetAvailable(defaultSettings(),siteState,"/contact"),true)
})


// ---- UI-ROUND motion (Track 2): transition names and the reduced-motion gate ----
// The helpers live in a client file (it imports react and next/navigation), which the data: URL loader cannot
// resolve, and the helpers themselves use no import: this block loads only them, with the file's import lines
// dropped before transpiling. The rest of the module has no top-level side effect.
async function loadPure(path){
 const source=fs.readFileSync(new URL(path,import.meta.url),"utf8")
 const stripped=source.split("\n").filter(line=>!/^import\s/.test(line)).join("\n")
 const js=ts.transpileModule(stripped,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText
 return import("data:text/javascript;base64,"+Buffer.from(js).toString("base64"))
}
const {itemTransitionName,motionReduced,viewTransitionAllowed}=await loadPure("../src/features/site/use-reveal.ts")
test("card -> detail transition names are unique per item and part",()=>{
 assert.equal(itemTransitionName("abc","image"),"item-image-abc")
 assert.equal(itemTransitionName("abc","title"),"item-title-abc")
 assert.notEqual(itemTransitionName("abc","image"),itemTransitionName("def","image"))
 assert.notEqual(itemTransitionName("abc","image"),itemTransitionName("abc","title"))
})
test("motion is reduced by the device setting or the panel setting",()=>{
 assert.equal(motionReduced({deviceReduced:false,setting:"system"}),false)
 assert.equal(motionReduced({deviceReduced:true,setting:"system"}),true)
 assert.equal(motionReduced({deviceReduced:false,setting:"reduced"}),true)
 assert.equal(motionReduced({deviceReduced:true,setting:"reduced"}),true)
})
test("a card -> detail transition runs only with the API and motion on",()=>{
 assert.equal(viewTransitionAllowed({supported:true,reducedMotion:false}),true)
 assert.equal(viewTransitionAllowed({supported:false,reducedMotion:false}),false)
 assert.equal(viewTransitionAllowed({supported:true,reducedMotion:true}),false)
})

test("P0 preview demo load and clear preserve owner records and their dependencies", async () => {
 const store = await load("../src/features/business/preview-store.ts")
 const demo = store.buildBusinessDemo()
 const owned = { ...demo.quotes[0], id: "owner-quote", reference: "QT-9000" }
 const customer = { ...demo.customers[0], id: "owner-customer", name: "عميل حقيقي" }
 store.replaceBusiness({ customers: [...demo.customers, customer], requests: demo.requests, quotes: [...demo.quotes, owned] })
 const before = structuredClone(store.businessSnapshot())
 store.loadBusinessDemo()
 assert.deepEqual(store.businessSnapshot(), before)
 store.clearBusinessDemo()
 assert.deepEqual(store.businessSnapshot().quotes, [owned])
 assert.ok(store.businessSnapshot().customers.some(entry => entry.id === customer.id))
 assert.ok(store.businessSnapshot().requests.some(entry => entry.id === owned.request_id))
 assert.ok(store.businessSnapshot().customers.some(entry => entry.id === owned.customer_id))
 store.clearBusiness()
})

test("P0 live tracking accepts Arabic digits and translates server statuses", () => {
 assert.equal(site.publicRequestPhone(" ٠٠٩٦٧ ٧٧٧١٢٣٤٥٦ "), "00967 777123456")
 assert.equal(site.publicRequestPhone("۰۱۲۳۴۵۶۷۸۹"), "0123456789")
 assert.equal(site.publicRequestReference(" rq abcdefg٢٣٤ "), "RQ-ABCDEFG234")
 assert.equal(site.publicRequestReference("RQ-ABC!DEFG234"), "RQ-ABC!DEFG234")
 assert.deepEqual(site.publicRequestStatuses, ["new","contacted","in_progress","completed"])
 for (const status of [...site.publicRequestStatuses, "cancelled", "unknown"]) assert.match(site.publicRequestStatusLabel(status), /[\u0600-\u06ff]/)
})

test("connected panel exposes only API-backed sections permitted by the real profile", async () => {
 const {liveAdminSections,liveAdminAccess}=await load("../src/features/admin/live-access.ts")
 const profile={permissions:["catalog.read","requests.read"],must_change_password:false}
 assert.deepEqual(liveAdminSections(profile),["catalog","sales"])
 assert.equal(liveAdminAccess(profile,"customers"),false)
 assert.equal(liveAdminAccess(profile,"settings"),false)
 assert.deepEqual(liveAdminSections({...profile,permissions:["requests.read"]}),["sales"])
 assert.deepEqual(liveAdminSections({...profile,must_change_password:true}),[])
})
