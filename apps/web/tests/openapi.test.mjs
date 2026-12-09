import { readFileSync } from "node:fs"
import { test } from "node:test"
import assert from "node:assert/strict"
import { load } from "js-yaml"

const source = readFileSync(new URL("../../../contracts/openapi.yaml", import.meta.url), "utf8")
const contract = load(source)
const methods = new Set(["get","post","put","patch","delete","head","options","trace"])

test("strict YAML rejects duplicate mappings", () => {
  assert.throws(() => load("paths:\n  /health: {}\n  /health: {}\n"), /duplicated mapping key/)
  assert.throws(() => load("components: {}\ncomponents: {}\n"), /duplicated mapping key/)
})

test("OpenAPI contains only unique documented operations and resolvable local references", () => {
  assert.equal(contract.openapi, "3.0.3")
  assert.ok(contract.paths && contract.components && contract.components.schemas)
  const ids = new Set()
  for (const [path, item] of Object.entries(contract.paths)) {
    assert.ok(path.startsWith("/"))
    for (const [method, op] of Object.entries(item)) {
      if (!methods.has(method)) continue
      assert.ok(op.operationId && !ids.has(op.operationId), "Duplicate or missing operationId: " + path)
      ids.add(op.operationId)
      assert.ok(op.responses && Object.keys(op.responses).some(code => /^2\d\d$/.test(code)))
      for (const [,name] of path.matchAll(/\{([^}]+)\}/g)) {
        assert.ok((op.parameters ?? []).some(p => p.in === "path" && p.name === name && p.required === true), "Missing path parameter: " + path)
      }
    }
  }
  function check(value) {
    if (!value || typeof value !== "object") return
    if (value.$ref) {
      assert.ok(value.$ref.startsWith("#/"), "Unexpected external reference")
      const target = value.$ref.slice(2).split("/").reduce((node, key) => node?.[key.replace(/~1/g,"/").replace(/~0/g,"~")], contract)
      assert.notEqual(target, undefined, "Unresolved reference: " + value.$ref)
    }
    for (const child of Object.values(value)) check(child)
  }
  check(contract)
})

test("contract and Laravel v1 route declarations agree by method and path", () => {
  const actual = []
  for (const file of ["api.php","web.php"]) {
    const php = readFileSync(new URL("../../api/routes/" + file, import.meta.url), "utf8")
    for (const [,method,path] of php.matchAll(/Route::(get|post|put|patch|delete)\('([^']+)'/g)) {
      actual.push(method.toUpperCase() + " /" + path.replace(/^\//,""))
    }
  }
  const declared = Object.entries(contract.paths).flatMap(([path, item]) =>
    Object.keys(item).filter(method => methods.has(method)).map(method => method.toUpperCase() + " " + path))
  assert.deepEqual(declared.sort(), actual.sort())
})
