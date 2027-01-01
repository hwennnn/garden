import { z } from "zod"
import assert from "node:assert/strict"
import { once } from "node:events"
import { request } from "node:http"
import { test } from "node:test"
import { Client } from "@modelcontextprotocol/sdk/client/index.js"
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js"
import { Garden, origin, terms } from "./garden.mts"
import { Catalog, interval, publication } from "./publication.mts"
import { httpServer } from "./server.mts"

const zText = z.array(z.object({ type: z.literal("text"), text: z.string() }))
const fixture = {
  index: {
    slug: "index",
    title: "Home",
    content: "Start here",
    links: ["backend/orders"],
    tags: ["hub"],
  },
  "backend/orders": {
    slug: "backend/orders",
    title: "Order retries",
    content: "Use an Idempotency-Key.\n" + "Replay the response. ".repeat(48),
    links: ["backend/events"],
    tags: ["backend"],
    filePath: "forbidden.md",
  },
  "backend/events": {
    slug: "backend/events",
    title: "Outbox",
    content: "Keep the event and write together.",
    links: [],
    tags: ["backend"],
  },
}
const raw = JSON.stringify(fixture)
const embed = async (text: string) => Float32Array.from(text.includes("event") ? [1, 0] : [0, 1])

test("fixed feed, validated before replacement", async () => {
  const types = { "content-type": "application/json" }
  assert.equal(
    await publication(async (url, opts) => {
      assert.equal(url, origin + "/static/contentIndex.json")
      assert.equal(opts?.redirect, "error")
      return new Response(raw, { headers: types })
    }),
    raw,
  )
  for (const reply of [
    new Response(raw),
    new Response(null, { status: 304 }),
    new Response(new Uint8Array(5000001), { headers: types }),
    new Response(Uint8Array.of(255), { headers: types }),
  ]) {
    await assert.rejects(publication(async () => reply))
  }
  for (const bad of [
    "[]",
    "{}",
    raw.replace("Start here", ""),
    raw.replace("Start here", "file:///hidden"),
    raw.replace('"index","title"', '"other","title"'),
    raw.replaceAll("backend/orders", "../hidden"),
    raw.replaceAll("backend/orders", "drafts/orders"),
    raw.replace('"filePath"', '"draft":true,"filePath"'),
  ])
    await assert.rejects(Garden.build(bad, embed))
})

test("failed refresh retains the last good index for at most an hour, then recovers and removes pages", async () => {
  const catalog = new Catalog(async (text) => {
    if (text.includes("broken")) throw Error("model failed")
    return embed(text)
  })
  await catalog.refresh(async () => raw)
  const before = catalog.current()!
  assert.equal(before.pages.size, 3)
  await catalog.refresh(async () => raw)
  assert.equal(catalog.current(), before)
  await catalog.refresh(async () => raw.replace("Start here", "broken"))
  assert.equal(catalog.current(), before)
  assert.equal(catalog.health().failed, true)
  assert.equal(catalog.current(Date.now() + 12 * interval), undefined)
  const id = before.read("backend/orders")!.sections[0].section
  const refreshed = catalog.refresh(async () =>
    JSON.stringify({
      index: { ...fixture.index, title: "Updated" },
      "backend/orders": fixture["backend/orders"],
    }),
  )
  assert.equal(catalog.current(), before)
  await refreshed
  const after = catalog.current()!
  assert.equal(catalog.health().failed, false)
  assert.equal(after.embedded, 1)
  assert.equal(after.read("backend/events"), undefined)
  assert.equal(after.read("backend/orders", id)?.sections.length, 1)
  assert(!JSON.stringify(after.related("backend/orders", 5)).includes("backend/events"))
  assert.equal(after.rank(["outbox"], await embed("event")).hybrid.length, 0)
  after.db.close()
})

test("literal identifiers, question words, deduplication and independent semantic recall", async () => {
  const garden = await Garden.build(raw, embed)
  assert.deepEqual(terms("How do I use orderId_key?"), ["use", "order", "id", "key"])
  assert.deepEqual(terms("a ".repeat(20) + "!!!"), [])
  assert.equal(terms(Array.from({ length: 50 }, (_, i) => i).join(" ")).length, 16)
  const ranks = garden.rank(terms('Idempotency-Key" OR * NEAR( SELECT ; --'), await embed("event"))
  assert.equal(ranks.lexical[0].slug, "backend/orders")
  assert.equal(ranks.semantic[0].slug, "backend/events")
  assert.equal(ranks.hybrid.length, 2)
  assert.equal(garden.read("index")?.url, origin + "/")
  garden.db.close()
})

async function listen(catalog: Catalog) {
  const server = httpServer(catalog, true).listen(0, "127.0.0.1")
  await once(server, "listening")
  const address = server.address()
  assert(address && typeof address !== "string")
  return { server, url: new URL("http://127.0.0.1:" + address.port + "/mcp") }
}

test("SDK Streamable HTTP client discovers and uses all four read-only tools", async (t) => {
  const catalog = new Catalog(embed)
  await catalog.refresh(async () => raw)
  const { server, url } = await listen(catalog)
  const client = new Client({ name: "test", version: "1" })
  t.after(async () => {
    await client.close()
    server.close()
    catalog.current()?.db.close()
  })
  await client.connect(new StreamableHTTPClientTransport(url))
  const { tools } = await client.listTools()
  assert.deepEqual(tools.map((tool) => tool.name).sort(), [
    "garden_read",
    "garden_related",
    "garden_search",
    "garden_topics",
  ])
  assert(tools.every((tool) => tool.annotations?.readOnlyHint))
  const call = async (name: string, args: Record<string, unknown>) => {
    const result = await client.callTool({ name, arguments: args })
    assert(!result.isError, JSON.stringify(result.content))
    const [part] = zText.parse(result.content)
    assert(!part.text.includes("forbidden"))
    return JSON.parse(part.text)
  }
  const results = await call("garden_search", { query: "Idempotency-Key", limit: 1 })
  assert.equal(results.length, 1)
  assert.match(results[0].snippet, /Idempotency-Key/)
  const [{ slug, section, url: citation }] = results
  assert.equal(citation, origin + "/backend/orders")
  assert.deepEqual(await call("garden_search", { query: "***" }), [])
  assert.equal((await call("garden_read", { slug, section })).sections.length, 1)
  assert.equal((await call("garden_read", { slug })).sections.length, 2)
  assert.equal((await call("garden_related", { slug }))[0].slug, "backend/events")
  assert.deepEqual(await call("garden_topics", {}), { backend: 2, hub: 1 })
  for (const args of [
    { slug: "../bad" },
    { slug: "https://other.invalid" },
    { slug, section: "1234567890abcdef" },
    { slug: "unknown" },
    { slug, url: "extra" },
  ])
    assert((await client.callTool({ name: "garden_read", arguments: args })).isError)
  for (const args of [{ query: "x".repeat(257) }, { query: "  " }, { query: "x", limit: 11 }])
    assert((await client.callTool({ name: "garden_search", arguments: args })).isError)
})

test("rejects wrong authority, path, methods, batches and oversized or excessive requests", async (t) => {
  const catalog = new Catalog(embed)
  const { server, url } = await listen(catalog)
  t.after(() => {
    server.close()
    catalog.current()?.db.close()
  })
  const send = (
    headers: Record<string, string> = {},
    body = "{}",
    path = "/mcp",
    method = "POST",
  ) =>
    new Promise<number>((resolve, reject) => {
      const req = request(
        url,
        { path, method, headers: { "content-type": "application/json", ...headers } },
        (res) => {
          res.resume()
          resolve(res.statusCode!)
        },
      )
      req.on("error", reject)
      req.write(body)
      req.end()
    })
  assert.equal(await send(), 503)
  await catalog.refresh(async () => raw)
  assert.equal(await send({ host: "untrusted.invalid" }), 403)
  assert.equal(await send({ origin: "null" }), 403)
  assert.equal(await send({ origin: origin + ".invalid", host: new URL(origin).host }), 403)
  assert.equal(await send({ origin, host: new URL(origin).host }, "", "/mcp", "GET"), 405)
  assert.equal(await send({}, "", "/mcp/"), 404)
  assert.equal(await send({}, "", "/health", "GET"), 200)
  assert.equal(await send({ "content-type": "text/plain" }), 415)
  assert.equal(await send({}, "x".repeat(16385)), 413)
  assert.equal(await send({ "content-length": "16385" }, "x".repeat(16385)), 413)
  assert.equal(await send({}, "[]"), 400)
  assert.equal(await send({}, "{"), 400)
  for (let i = 0; i < 117; i++) assert.equal(await send({}, "null"), 400)
  assert.equal(await send({}, "null"), 429)
})

test("bounds simultaneous requests and keeps internal errors out of tool replies", async (t) => {
  const pending = Promise.withResolvers<void>()
  const started = Promise.withResolvers<void>()
  let queries = 0
  const catalog = new Catalog(async (text, query) => {
    if (!query) return embed(text)
    if (++queries === 4) started.resolve()
    await pending.promise
    throw Error("internal details")
  })
  await catalog.refresh(async () => raw)
  const { server, url } = await listen(catalog)
  t.after(() => {
    pending.resolve()
    server.close()
    catalog.current()?.db.close()
  })
  const send = () =>
    fetch(url, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        accept: "application/json, text/event-stream",
      },
      body: JSON.stringify({
        jsonrpc: "2.0",
        method: "tools/call",
        id: 1,
        params: { name: "garden_search", arguments: { query: "order" } },
      }),
    })
  const requests = Array.from({ length: 4 }, send)
  await Promise.race([
    started.promise,
    new Promise((_, reject) =>
      setTimeout(() => reject(Error("Missing concurrent calls")), 5000).unref(),
    ),
  ])
  assert.equal((await send()).status, 429)
  pending.resolve()
  for (const reply of await Promise.all(requests)) {
    const text = await reply.text()
    assert.match(text, /Search unavailable/)
    assert.doesNotMatch(text, /internal details/)
  }
})
