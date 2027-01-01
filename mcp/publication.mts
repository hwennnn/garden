import { Garden, origin } from "./garden.mts"
import type { Embed } from "./embed.mts"

export const interval = 5 * 60_000

export async function publication(request = fetch) {
  const response = await request(origin + "/static/contentIndex.json", {
    redirect: "error",
    signal: AbortSignal.timeout(20000),
    cache: "no-store",
  })
  if (
    response.status !== 200 ||
    !response.body ||
    !/^application\/json\b/i.test(response.headers.get("content-type") ?? "")
  )
    throw Error("Unexpected publication response")
  const chunks: Uint8Array[] = []
  let bytes = 0
  for await (const chunk of response.body) {
    bytes += chunk.length
    if (bytes > 5_000_000) throw Error("Publication too large")
    chunks.push(chunk)
  }
  return new TextDecoder("utf-8", { fatal: true }).decode(Buffer.concat(chunks))
}

export class Catalog {
  readonly embed: Embed
  private active?: Garden
  private checked = 0
  private failed = false

  constructor(embed: Embed) {
    this.embed = embed
  }

  current(now = Date.now()) {
    return now - this.checked < 12 * interval ? this.active : undefined
  }

  health() {
    return {
      ready: !!this.current(),
      failed: this.failed,
      checked: this.checked,
      pages: this.active?.pages.size ?? 0,
    }
  }

  async refresh(load = publication) {
    try {
      const previous = this.active
      const next = await Garden.build(await load(), this.embed, previous)
      this.active = next
      this.checked = Date.now()
      this.failed = false
      if (previous !== next) previous?.db.close()
    } catch {
      this.failed = true
      console.error("Garden refresh failed")
    }
  }
}
