import { z } from "zod"
import { exportJWK, generateKeyPair, SignJWT, type JWTPayload } from "jose"
import { cloudflareAccess } from "./access.mts"
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { once } from "node:events"
import { createServer, request } from "node:http"
import { test } from "node:test"
import { Client } from "@modelcontextprotocol/sdk/client/index.js"
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js"
import { Garden, origin, terms } from "./garden.mts"
import { Catalog, interval, publication } from "./publication.mts"
import { endpoint, login } from "./login.mts"
import { httpServer } from "./server.mts"
import { smoke } from "./smoke.mts"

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

test("Quartz folder and home links count in both directions", async () => {
  const path = "paths/career-and-interviews"
  const pages = [
    { slug: "index", links: [] },
    { slug: "career/index", links: ["career/resumes", path] },
    { slug: "career/resumes", links: [] },
    { slug: path, links: ["career/", "/"] },
  ]
  const publication = Object.fromEntries(
    pages.map((page) => [page.slug, { ...fixture.index, tags: [], ...page }]),
  )
  const garden = await Garden.build(JSON.stringify(publication), embed)
  try {
    const related = (slug: string) => garden.related(slug, 5)?.map((page) => page.slug)
    assert.deepEqual(related("career/index"), [path, "career/resumes"])
    assert.deepEqual(related(path), ["career/index", "index"])
    assert.deepEqual(related("index"), [path])
  } finally {
    garden.db.close()
  }
})

async function listen(server: ReturnType<typeof httpServer>) {
  server.listen(0, "127.0.0.1")
  await once(server, "listening")
  const address = server.address()
  assert(address && typeof address !== "string")
  return { server, url: new URL("http://127.0.0.1:" + address.port + "/mcp") }
}

test("development requires one explicit local mode outside production", () => {
  for (const args of [[], ["--local", "--container"], ["--container", "--local"], ["--local"]]) {
    const run = spawnSync(process.execPath, ["main.mts", ...args], {
      env: { NODE_ENV: "production" },
      encoding: "utf8",
      timeout: 5000,
    })
    assert.equal(run.status, 1)
    assert.match(run.stderr, args.length === 1 ? /disabled in production/ : /Choose --local/)
  }
})

test("production is locked without OAuth even on loopback, while internal health works", async (t) => {
  const catalog = new Catalog(embed)
  await catalog.refresh(async () => raw)
  t.after(() => catalog.current()?.db.close())
  const { server, url } = await listen(httpServer(catalog))
  t.after(() => {
    server.close()
  })
  const health = await fetch(new URL("/health", url))
  assert.equal(health.status, 200)
  assert.deepEqual(await health.json(), { ...catalog.health(), mcpEnabled: false })
  for (const method of ["GET", "POST", "DELETE"]) {
    const reply = await fetch(url, {
      method,
      headers: { authorization: "Bearer fixture", "cf-access-jwt-assertion": "fixture" },
    })
    assert.equal(reply.status, 503)
    assert.equal(await reply.text(), "")
  }
  assert.equal(await fromProxy(url, "/health"), 404)
  assert.equal(await fromProxy(url, "/mcp"), 503)
})

const settings = {
  CF_ACCESS_ISSUER: "https://fixture.cloudflareaccess.com",
  CF_ACCESS_AUD: "a".repeat(64),
  GARDEN_OWNER_EMAIL: "reader@example.test",
}
const assertionHeader = "cf-access-jwt-assertion"

function fromProxy(url: URL, path: string, assertion?: string) {
  return new Promise<number>((resolve, reject) => {
    const headers = {
      host: new URL(origin).host,
      origin,
      ...(assertion ? { [assertionHeader]: assertion } : {}),
    }
    const req = request(url, { path, headers }, (res) => {
      res.resume()
      resolve(res.statusCode!)
    })
    req.on("error", reject)
    req.end()
  })
}

async function signer(kid: string) {
  const { privateKey, publicKey } = await generateKeyPair("RS256")
  const jwk = { ...(await exportJWK(publicKey)), kid, alg: "RS256" }
  const sign = (claims: JWTPayload = {}) =>
    new SignJWT({
      iss: settings.CF_ACCESS_ISSUER,
      aud: [settings.CF_ACCESS_AUD],
      sub: "human",
      type: "app",
      email: settings.GARDEN_OWNER_EMAIL,
      exp: Math.floor(Date.now() / 1000) + 300,
      ...claims,
    })
      .setProtectedHeader({ alg: "RS256", kid })
      .sign(privateKey)
  return { jwk, sign }
}

test("Access requires complete deployment settings and a trusted team origin", () => {
  assert.equal(cloudflareAccess({}), undefined)
  for (const invalid of [
    { CF_ACCESS_ISSUER: "https://fixture.cloudflareaccess.com.invalid" },
    { CF_ACCESS_ISSUER: "https://fixture.cloudflareaccess.com/path" },
    { CF_ACCESS_ISSUER: "http://fixture.cloudflareaccess.com" },
    { CF_ACCESS_AUD: "" },
    { GARDEN_OWNER_EMAIL: "*" },
  ])
    assert.equal(cloudflareAccess({ ...settings, ...invalid }), undefined)
})

test("Access validates the human owner on every request and fails closed on key errors", async (t) => {
  const catalog = new Catalog(embed)
  await catalog.refresh(async () => raw)
  const { jwk, sign } = await signer("current")
  const otherKey = await signer("current")
  let offline = true
  const verify = cloudflareAccess(settings, async () => {
    if (offline) throw Error("private failure")
    return Response.json({ keys: [jwk] })
  })
  const { server, url } = await listen(httpServer(catalog, verify))
  t.after(() => {
    server.close()
    catalog.current()?.db.close()
  })
  const send = (assertion?: string) =>
    fetch(url, {
      method: "POST",
      headers: {
        ...(assertion ? { [assertionHeader]: assertion } : {}),
        "cf-access-authenticated-user-email": settings.GARDEN_OWNER_EMAIL,
        authorization: "Bearer fixture",
        "content-type": "application/json",
        accept: "application/json, text/event-stream",
      },
      body: "{",
    })
  const valid = await sign()
  assert.equal((await send()).status, 401)
  const unavailable = await send(valid)
  assert.equal(unavailable.status, 503)
  assert.equal(await unavailable.text(), "")
  offline = false
  for (const claims of [
    { iss: "https://other.cloudflareaccess.com" },
    { aud: ["b".repeat(64)] },
    { exp: 1 },
    { exp: undefined },
    { nbf: Math.floor(Date.now() / 1000) + 600 },
    { sub: "" },
    { type: "org" },
    { email: undefined },
    { common_name: "machine" },
  ])
    assert.equal((await send(await sign(claims))).status, 401)
  assert.equal((await send("malformed")).status, 401)
  assert.equal((await send(await otherKey.sign())).status, 401)
  assert.equal((await send(await sign({ email: "elsewhere@example.test" }))).status, 403)
  assert.equal((await send(valid)).status, 400)
  assert.equal(await fromProxy(url, "/mcp"), 401)
  assert.equal(await fromProxy(url, "/mcp", valid), 405)
  assert.equal(await fromProxy(url, "/health", valid), 404)
  assert.equal(await fromProxy(url, "/", valid), 404)
  assert.equal((await send()).status, 401)
})

test("the trusted certs endpoint is cached, bounded and reloads on rotation", async (t) => {
  const first = await signer("first")
  const next = await signer("next")
  t.mock.timers.enable({ apis: ["Date"], now: Date.now() })
  let reads = 0
  const verify = cloudflareAccess(settings, async (url, options) => {
    assert.equal(url, settings.CF_ACCESS_ISSUER + "/cdn-cgi/access/certs")
    assert.equal(options.redirect, "manual")
    assert(options.signal instanceof AbortSignal)
    reads++
    return Response.json({ keys: reads === 1 ? [first.jwk] : [next.jwk, first.jwk] })
  })!
  assert.equal(await verify(await first.sign()), 200)
  assert.equal(await verify(await first.sign()), 200)
  assert.equal(await verify(await next.sign()), 401)
  assert.equal(reads, 1)
  t.mock.timers.tick(31000)
  assert.equal(await verify(await next.sign()), 200)
  assert.equal(reads, 2)
  t.mock.timers.tick(601000)
  assert.equal(await verify(await next.sign()), 200)
  assert.equal(reads, 3)
})

for (const mode of ["local", "owner"])
  test(`SDK client uses all four tools in ${mode} mode`, async (t) => {
    const catalog = new Catalog(embed)
    await catalog.refresh(async () => raw)
    const { jwk, sign } = await signer("owner")
    const access =
      mode === "local"
        ? "local"
        : cloudflareAccess(settings, async () => Response.json({ keys: [jwk] }))
    const { server, url } = await listen(httpServer(catalog, access))
    const client = new Client({ name: "test", version: "1" })
    t.after(async () => {
      await client.close()
      server.close()
      catalog.current()?.db.close()
    })
    await client.connect(
      new StreamableHTTPClientTransport(url, {
        requestInit: { headers: mode === "local" ? {} : { [assertionHeader]: await sign() } },
      }),
    )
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

test("a fresh SDK client needs only the signed edge URL to discover and cite Garden", async (t) => {
  const catalog = new Catalog(async (text, query) => (query ? Float32Array.of(0, 0) : embed(text)))
  await catalog.refresh(async () => raw)
  const { jwk, sign } = await signer("discovery")
  const access = cloudflareAccess(settings, async () => Response.json({ keys: [jwk] }))
  const backend = await listen(httpServer(catalog, access))
  t.after(() => {
    backend.server.close()
    catalog.current()?.db.close()
  })

  // Simulate an owner who already signed in at Access. The client sees only the edge URL.
  const assertion = await sign()
  const edge = await listen(
    createServer((req, res) => {
      const upstream = request(
        backend.url,
        {
          method: req.method,
          path: req.url,
          headers: { ...req.headers, host: new URL(origin).host, [assertionHeader]: assertion },
        },
        (reply) => {
          res.writeHead(reply.statusCode!, reply.headers)
          reply.pipe(res)
        },
      )
      upstream.on("error", () => res.destroy())
      req.pipe(upstream)
    }),
  )
  t.after(() => {
    edge.server.close()
  })
  assert.deepEqual(await smoke(edge.url), {
    title: "Order retries",
    url: origin + "/backend/orders",
  })
})

test("rejects wrong authority, path, methods, batches and oversized requests", async (t) => {
  const catalog = new Catalog(embed)
  const { server, url } = await listen(httpServer(catalog, "local"))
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
  assert.equal(await send({ origin, host: new URL(origin).host }, "", "/mcp", "GET"), 403)
  assert.equal(await send({}, "", "/mcp", "GET"), 405)
  assert.equal(await send({}, "", "/mcp/"), 404)
  assert.equal(await send({}, "", "/health", "GET"), 200)
  assert.equal(await send({ "content-type": "text/plain" }), 415)
  assert.equal(await send({}, "x".repeat(16385)), 413)
  assert.equal(await send({ "content-length": "16385" }, "x".repeat(16385)), 413)
  assert.equal(await send({}, "[]"), 400)
  assert.equal(await send({}, "{"), 400)
})

test("the admission limit also bounds authorization work", async (t) => {
  let checks = 0
  const { server, url } = await listen(
    httpServer(new Catalog(embed), async () => {
      checks++
      return 401
    }),
  )
  t.after(() => {
    server.close()
  })
  const send = () => fetch(url, { headers: { [assertionHeader]: "fixture" } })
  for (let i = 0; i < 120; i++) assert.equal((await send()).status, 401)
  assert.equal((await send()).status, 429)
  assert.equal(checks, 120)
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
  const { server, url } = await listen(httpServer(catalog, "local"))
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

const metadata = origin + "/.well-known/cloudflare-access-protected-resource/mcp"
const issuer = settings.CF_ACCESS_ISSUER
function discovery(url: URL, registration: boolean) {
  if (url.href === endpoint)
    return new Response(null, {
      status: 401,
      headers: { "WWW-Authenticate": 'Bearer resource_metadata="' + metadata + '"' },
    })
  if (url.href === metadata)
    return Response.json({ resource: endpoint, authorization_servers: [issuer] })
  assert.equal(url.href, issuer + "/.well-known/oauth-authorization-server")
  return Response.json({
    issuer,
    authorization_endpoint: issuer + "/authorize",
    token_endpoint: issuer + "/token",
    registration_endpoint: registration ? issuer + "/register" : undefined,
    response_types_supported: ["code"],
    code_challenge_methods_supported: ["S256"],
    token_endpoint_auth_methods_supported: ["none"],
  })
}

test("the interactive smoke uses SDK discovery, PKCE and a state-checked loopback callback", async () => {
  let exchanged = false
  const token = await login(
    async (local) => {
      const start = await fetch(local, { redirect: "manual" })
      assert.equal(start.status, 302)
      const url = new URL(start.headers.get("location")!)
      assert.equal(url.origin, issuer)
      assert.equal(url.pathname, "/authorize")
      assert.equal(url.searchParams.get("code_challenge_method"), "S256")
      assert.equal(url.searchParams.get("resource"), endpoint)
      assert.equal(url.searchParams.get("redirect_uri"), local + "/callback")
      const callback = new URL(local + "/callback")
      callback.searchParams.set("code", "synthetic")
      assert.equal((await fetch(callback)).status, 400)
      callback.searchParams.set("state", url.searchParams.get("state")!)
      assert.equal((await fetch(callback)).status, 200)
    },
    async (input, init) => {
      const url = new URL(input)
      assert.equal(init?.redirect, "error")
      if (init?.method !== "POST") return discovery(url, true)
      assert.equal(url.origin, issuer)
      if (url.pathname === "/register")
        return Response.json({ ...JSON.parse(String(init?.body)), client_id: "synthetic" })
      assert.equal(url.pathname, "/token")
      const body = new URLSearchParams(String(init?.body))
      assert(body.has("code_verifier"))
      assert.equal(body.get("resource"), endpoint)
      exchanged = true
      return Response.json({ access_token: "synthetic", token_type: "Bearer" })
    },
  )
  assert(exchanged && token === "synthetic")
  await assert.rejects(
    login(
      () => assert.fail(),
      async () => new Response(null, { status: 200 }),
    ),
    /challenge/,
  )
})

test("the smoke client stops before registration if discovery is incomplete", async () => {
  await assert.rejects(
    login(
      () => assert.fail(),
      async (input, init) => {
        assert.notEqual(init?.method, "POST")
        return discovery(new URL(input), false)
      },
    ),
    /discovery metadata/,
  )
})
