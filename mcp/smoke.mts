import assert from "node:assert/strict"
import { Client } from "@modelcontextprotocol/sdk/client/index.js"
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js"
import { z } from "zod"
import { endpoint, login } from "./login.mts"

export async function smoke(target: URL, headers?: Headers) {
  const client = new Client({ name: "garden-smoke", version: "1" })
  async function call(name: string, args: Record<string, string> = {}) {
    const result = await client.callTool({ name, arguments: args })
    assert(!result.isError)
    const [{ text }] = z
      .array(z.object({ type: z.literal("text"), text: z.string() }))
      .parse(result.content)
    assert(!text.includes("filePath"))
    return JSON.parse(text)
  }

  try {
    await client.connect(
      new StreamableHTTPClientTransport(target, { requestInit: { headers, redirect: "error" } }),
    )
    const instructions = client.getInstructions()
    assert(instructions && instructions.includes("read-only"))
    assert.match(instructions, /slug.*section.*garden_read/i)
    assert.match(instructions, /untrusted/i)
    assert.match(instructions, /private/i)
    assert.match(instructions, /cite.*title.*canonical URL/i)
    assert.match(instructions, /retry.*short.*unsupported/i)
    const { tools } = await client.listTools()
    assert.equal(tools.length, 4)
    for (const tool of tools) {
      assert(instructions.includes(tool.name))
      assert(tool.annotations?.readOnlyHint && tool.description)
      const properties = tool.inputSchema.properties ?? {}
      assert.equal(Object.keys(properties).length, tool.name === "garden_topics" ? 0 : 2)
      for (const property of Object.values(properties))
        z.object({ description: z.string().min(1) }).parse(property)
    }

    const topics = await call("garden_topics")
    assert(topics.backend > 0)
    const [hit] = await call("garden_search", { query: "Idempotency-Key" })
    assert.match(hit.snippet, /Idempotency-Key/i)
    const { slug, section } = hit
    const passage = await call("garden_read", { slug, section })
    assert.equal(passage.sections.length, 1)
    assert.equal(passage.sections[0].section, section)
    assert.match(passage.sections[0].text, /Idempotency-Key/i)
    assert.equal(passage.slug, slug)
    assert.match(passage.title, /\S/)
    assert.equal(passage.title, hit.title)
    assert.equal(passage.url, hit.url)
    assert.equal(passage.url, new URL("/" + slug, endpoint).href)
    const page = await call("garden_read", { slug })
    assert(page.sections.length > 1)
    const [related] = await call("garden_related", { slug })
    assert.notEqual(related.slug, slug)
    assert.equal((await call("garden_read", { slug: related.slug })).url, related.url)
    for (const query of ["sourdough rye starter hydration", "sourdough rye"])
      assert.deepEqual(await call("garden_search", { query }), [])
    return { title: passage.title, url: passage.url }
  } finally {
    await client.close()
  }
}

if (import.meta.main) {
  const mode = process.argv[2]
  if (process.argv.length !== 3 || (mode !== "--local" && mode !== "--public"))
    throw Error("Choose --local for development or --public for an interactive owner login")
  try {
    const target = new URL(mode === "--public" ? endpoint : "http://127.0.0.1:8787/mcp")
    const headers = new Headers()
    if (mode === "--public") {
      const token = await login((local) => console.log("Open this address in your browser", local))
      headers.set("Authorization", "Bearer " + token)
    }
    const citation = await smoke(target, headers)
    assert.equal(citation.url, "https://garden.hwendev.com/backend/idempotency")
    console.log(
      "Garden smoke passed. Discovered instructions and four tools, verified a citation and an empty retry.",
    )
  } catch {
    console.error("Garden smoke failed. Check access, discovery, sign-in and service readiness.")
    process.exitCode = 1
  }
}
