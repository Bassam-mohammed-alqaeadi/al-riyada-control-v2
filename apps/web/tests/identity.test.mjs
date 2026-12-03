import { test } from "node:test"
import assert from "node:assert/strict"
import ts from "typescript"
import { readFileSync } from "node:fs"

const source=readFileSync(new URL("../src/features/identity/api.ts",import.meta.url),"utf8")
const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText
const {identityUrl,profileIsValid,getIdentity,mutateIdentity,IdentityError}=await import("data:text/javascript;base64,"+Buffer.from(js).toString("base64"))

test("identity URLs are limited to fixed endpoints and bounded pagination",()=>{
  assert.equal(identityUrl("identity/users",2),"/identity-api/identity/users?page=2")
  assert.equal(identityUrl("organization/branches/123"),"/identity-api/organization/branches/123")
  for(const path of ["https://example.test","../health","auth/login?x=1","identity/users/0","identity/users/99999999999999999999","identity/users/%2e%2e","identity/audit/1"])assert.throws(()=>identityUrl(path))
  for(const page of [0,10001,NaN,1.5])assert.throws(()=>identityUrl("identity/users",page))
})
test("profile validation fails closed for missing or invalid session fields",()=>{
  const profile={id:"1",name:"Synthetic",email:"staff@example.test",organization_id:"1",permissions:["identity.user.read"],preferences:null,must_change_password:false}
  assert.equal(profileIsValid(profile),true)
  for(const value of [null,{}, {...profile,permissions:[42]}, {...profile,must_change_password:undefined}])assert.equal(profileIsValid(value),false)
})
test("write fetches CSRF and sends cookie credentials without automatic retry",async t=>{
  const calls=[]
  t.mock.method(globalThis,"fetch",async(url,options)=>{
    calls.push({url,options})
    return calls.length===1?Response.json({data:{csrf_token:"synthetic-token"}}):Response.json({data:{id:"1"}},{status:201})
  })
  await mutateIdentity("identity/roles","POST",{name:"Synthetic"})
  assert.equal(calls.length,2)
  assert.equal(calls[0].url,"/identity-api/auth/csrf")
  assert.equal(calls[1].options.credentials,"same-origin")
  assert.equal(calls[1].options.redirect,"error")
  assert.equal(calls[1].options.headers.get("X-CSRF-TOKEN"),"synthetic-token")
  assert.equal(calls[1].options.method,"POST")
})
test("HTTP failures and malformed responses fail closed",async t=>{
  t.mock.method(globalThis,"fetch",async()=>Response.json({error:{code:"UNAUTHENTICATED"}},{status:401}))
  await assert.rejects(getIdentity("auth/me"),e=>e instanceof IdentityError&&e.status===401)
  t.mock.restoreAll()
  t.mock.method(globalThis,"fetch",async()=>Response.json({notData:true}))
  await assert.rejects(getIdentity("auth/me"),e=>e instanceof IdentityError&&e.status===502)
})

test("catalog transport accepts bounded list filters and rejects arbitrary paths",()=>{
 assert.equal(identityUrl("catalog/product/items",2,{q:"a & b",status:"draft",sort:"code"}),"/identity-api/catalog/product/items?page=2&q=a+%26+b&status=draft&sort=code")
 assert.equal(identityUrl("catalog/bundle/items/12"),"/identity-api/catalog/bundle/items/12")
 for(const path of ["catalog/unknown/items","catalog/product/items/0","catalog/service/types/1","catalog/product/items?x=1"])assert.throws(()=>identityUrl(path))
 assert.throws(()=>identityUrl("catalog/product/items",1,{sort:"raw sql"}))
 assert.throws(()=>identityUrl("identity/users",1,{q:"a"}))
})
