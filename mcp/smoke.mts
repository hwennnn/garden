import assert from "node:assert/strict"
import { Client } from "@modelcontextprotocol/sdk/client/index.js"
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js"
import { z } from "zod"

const base = process.argv.includes("--public")
  ? "https://garden.hwendev.com"
  : "http://127.0.0.1:8787"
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
  await client.connect(new StreamableHTTPClientTransport(new URL(base + "/mcp")))
  const { tools } = await client.listTools()
  assert.equal(tools.length, 4)
  assert(tools.every((tool) => tool.annotations?.readOnlyHint))
  const results = await call("garden_search", { query: "Idempotency-Key" })
  const [{ slug, section, url, snippet }] = results
  assert.match(snippet, /Idempotency-Key/i)
  assert.equal(url, "https://garden.hwendev.com/backend/idempotency")
  assert.equal((await call("garden_read", { slug, section })).sections.length, 1)
  const page = await call("garden_read", { slug })
  assert(page.sections.length > 1)
  const related = await call("garden_related", { slug })
  assert(related.length > 0)
  const topics = await call("garden_topics")
  assert(topics.backend > 0)
  console.log({
    url,
    section,
    snippet,
    sections: page.sections.length,
    related: related[0],
    backend: topics.backend,
  })
} finally {
  await client.close()
}
