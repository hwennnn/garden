import { readFileSync } from "node:fs"
import { digest, Garden, terms } from "./garden.mts"
import { loadModel } from "./embed.mts"
import { publication } from "./publication.mts"
import suite from "./cases.json" with { type: "json" }

const raw = process.argv[2] ? readFileSync(process.argv[2], "utf8") : await publication()
if (digest(raw) !== suite.sha256)
  throw Error("Publication differs from frozen suite. Supply the matching public JSON.")
const start = performance.now()
const embed = await loadModel()
const garden = await Garden.build(raw, embed)
const indexed = performance.now()
const unchanged = await Garden.build(raw, embed, garden)
const refreshed = performance.now()
const data = JSON.parse(raw)
data.index.content += "\nRefresh probe."
const changed = await Garden.build(JSON.stringify(data), embed, unchanged)
console.log({
  pages: garden.pages.size,
  sections: garden.passages.length,
  initialMs: indexed - start,
  unchangedMs: refreshed - indexed,
  editedMs: performance.now() - refreshed,
  reembedded: changed.embedded,
  sqliteBytes: garden.db
    .prepare("SELECT page_count * page_size AS bytes FROM pragma_page_count(),pragma_page_size()")
    .get()?.bytes,
})
changed.db.close()
const times: number[] = []
const counts = new Map<string, number[]>()
for (const [kind, query, ...expected] of suite.cases) {
  if (expected.some((slug) => !garden.pages.has(slug))) throw Error("Missing expected page")
  const t = performance.now()
  const rankings = garden.rank(terms(query), await embed(query, true))
  times.push(performance.now() - t)
  const scores = counts.get(kind) ?? [0, 0, 0, 0]
  scores[3]++
  const ranks = Object.values(rankings).map((list, i) => {
    const rank = list.slice(0, 5).findIndex((hit) => expected.includes(hit.slug)) + 1
    const hit = expected.length ? rank > 0 : list.length === 0
    if (hit) scores[i]++
    return hit ? rank || "empty" : "miss"
  })
  counts.set(kind, scores)
  console.log("|", [query, ...ranks].join(" | "), "|")
}
times.sort((a, b) => a - b)
console.log(counts, {
  p50Ms: times[Math.ceil(times.length * 0.5) - 1],
  p95Ms: times[Math.ceil(times.length * 0.95) - 1],
  peakKiB: process.resourceUsage().maxRSS,
})
garden.db.close()
