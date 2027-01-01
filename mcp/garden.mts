import { createHash } from "node:crypto"
import { DatabaseSync } from "node:sqlite"
import { z } from "zod"
import type { Embed } from "./embed.mts"

export const origin = "https://garden.hwendev.com"
export const slug = z
  .string()
  .max(160)
  .regex(/^[a-zA-Z0-9()-]+(?:\/[a-zA-Z0-9()-]+)*$/)
  .refine((value) => !/(^|\/)(private|drafts?|inbox|sources)(\/|$)/i.test(value))
const publicText = z
  .string()
  .trim()
  .min(1)
  .refine(
    (value) => !/(?:file:\/\/|[a-z]:\\Users\\)/i.test(value) && !/\/(?:Users|home)\//.test(value),
  )
const article = z.object({
  slug,
  title: publicText.max(200),
  content: publicText.max(24000),
  tags: z.array(z.string().regex(/^[\w-]{1,64}$/)).max(16),
  links: z.array(z.string().max(256)).max(512),
  draft: z.literal(false).optional(),
  private: z.literal(false).optional(),
})

type Citation = { slug: string; title: string; url: string }
type Section = { section: string; text: string }
type Page = Citation & { tags: string[]; links: Set<string>; sections: Section[] }
type Passage = Citation & Section & { vector: Float32Array }
export const digest = (text: string) => createHash("sha256").update(text).digest("hex")

function linkSlug(link: string) {
  if (link === "/") return "index"
  return link.endsWith("/") ? link + "index" : link
}

function sections(content: string): Section[] {
  const result: Section[] = []
  const seen = new Map<string, number>()
  let rest = content
    .replace(/\n{3,}/g, "\n\n")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"')
    .replaceAll("&amp;", "&")
  while (rest) {
    let end = rest.length
    if (end > 700) {
      end = rest.lastIndexOf("\n", 700)
      if (end < 300) end = rest.lastIndexOf(" ", 700)
      if (end < 300) end = 700
    }
    const text = rest.slice(0, end).trim()
    rest = rest.slice(end).trimStart()
    const hash = digest(text).slice(0, 16)
    const count = seen.get(hash) ?? 0
    seen.set(hash, count + 1)
    result.push({ section: count ? hash + "-" + count : hash, text })
  }
  return result
}

const stop = new Set(
  "a an and are as at be but by can do does for from how i if in is it me my of on or should that the this to vs what when where which while who why with would you".split(
    " ",
  ),
)
export function terms(query: string) {
  const words =
    query
      .replace(/([a-z])([A-Z])/g, "$1 $2")
      .toLowerCase()
      .match(/[\p{L}\p{N}]+/gu) ?? []
  return [...new Set(words.filter((word) => !stop.has(word)))].slice(0, 16)
}

function bestPages(matches: Passage[]) {
  const pages = new Map<string, Passage>()
  for (const hit of matches) {
    if (!pages.has(hit.slug)) pages.set(hit.slug, hit)
    if (pages.size === 30) break
  }
  return [...pages.values()]
}

function fuse(lexical: Passage[], semantic: Passage[]) {
  const scores = new Map<string, number>()
  for (const list of [lexical, semantic]) {
    list.forEach(({ slug }, i) => {
      const weight = /(^|\/)index$/.test(slug) || slug.startsWith("paths/") ? 0.5 : 1
      scores.set(slug, (scores.get(slug) ?? 0) + weight / (4 + i))
    })
  }
  return bestPages(
    [...lexical, ...semantic].sort((a, b) => scores.get(b.slug)! - scores.get(a.slug)!),
  )
}

export class Garden {
  readonly pages = new Map<string, Page>()
  readonly topics = new Map<string, number>()
  readonly vectors = new Map<string, Float32Array>()
  readonly passages: Passage[] = []
  readonly db = new DatabaseSync(":memory:")
  readonly source: string
  embedded = 0

  private constructor(source: string) {
    this.source = source
    this.db.exec(
      "CREATE VIRTUAL TABLE search USING fts5(title, path, tags, body, tokenize='porter unicode61')",
    )
  }

  static async build(raw: string, embed: Embed, previous?: Garden) {
    const source = digest(raw)
    if (previous?.source === source) return previous
    const data = JSON.parse(raw)
    if (
      !data ||
      Array.isArray(data) ||
      !Object.hasOwn(data, "index") ||
      Object.keys(data).length > 1500
    )
      throw Error("Invalid publication")
    const garden = new Garden(source)
    try {
      const insert = garden.db.prepare(
        "INSERT INTO search(rowid,title,path,tags,body) VALUES(?,?,?,?,?)",
      )
      for (const [key, value] of Object.entries(data)) {
        const { slug, title, tags, links, content } = article.parse(value)
        if (slug !== key) throw Error("Mismatched slug")
        const url = origin + "/" + slug.replace(/(^|\/)index$/, "$1")
        const parts = sections(content)
        const citation = { slug, title, url }
        garden.pages.set(slug, {
          ...citation,
          tags,
          links: new Set(links.map(linkSlug)),
          sections: parts,
        })
        for (const tag of tags) garden.topics.set(tag, (garden.topics.get(tag) ?? 0) + 1)
        for (const part of parts) {
          if (garden.passages.length >= 10000) throw Error("Publication too large")
          const input = title + "\n" + part.text
          const hash = digest(input)
          let vector = previous?.vectors.get(hash) ?? garden.vectors.get(hash)
          if (!vector) {
            vector = await embed(input)
            garden.embedded++
          }
          garden.vectors.set(hash, vector)
          const row = garden.passages.push({ ...citation, ...part, vector })
          if (part === parts[0]) insert.run(row, title, slug, tags.join(" "), part.text)
          else insert.run(row, "", "", "", part.text)
        }
      }
      return garden
    } catch (error) {
      garden.db.close()
      throw error
    }
  }

  read(key: string, section?: string) {
    const page = this.pages.get(key)
    if (!page) return
    const { slug, title, url, tags, sections } = page
    const parts = section ? sections.filter((part) => part.section === section) : sections
    if (parts.length) return { slug, title, url, tags, sections: parts }
  }

  related(key: string, limit: number) {
    const source = this.pages.get(key)
    if (!source) return
    return [...this.pages.values()]
      .filter((page) => page !== source)
      .map(({ slug, title, url, tags, links }) => ({
        slug,
        title,
        url,
        score:
          Number(source.links.has(slug)) * 4 +
          Number(links.has(key)) * 2 +
          tags.filter((tag) => source.tags.includes(tag)).length,
      }))
      .filter((page) => page.score > 0)
      .sort((a, b) => b.score - a.score || a.slug.localeCompare(b.slug))
      .slice(0, limit)
      .map(({ slug, title, url }) => ({ slug, title, url }))
  }

  snippet(hit: Passage, query: string, words: string[]) {
    const { slug, title, url } = hit
    const literal = query.toLowerCase()
    const exact = this.pages
      .get(slug)!
      .sections.find((part) => part.text.toLowerCase().includes(literal))
    const { section, text } = exact ?? hit
    const lower = text.toLowerCase()
    const positions = (exact ? [literal] : words)
      .map((word) => lower.indexOf(word))
      .filter((i) => i >= 0)
    const first = positions.length ? Math.min(...positions) : 0
    const start = Math.max(0, Math.min(first - 60, text.length - 240))
    return {
      slug,
      title,
      url,
      section,
      snippet:
        (start ? "…" : "") +
        text.slice(start, start + 240).replace(/\s+/g, " ") +
        (start + 240 < text.length ? "…" : ""),
    }
  }

  rank(words: string[], vector: Float32Array) {
    const expression = words.map((word) => '"' + word + '"').join(" OR ")
    const rows = this.db
      .prepare(
        "SELECT rowid FROM search WHERE search MATCH ? ORDER BY bm25(search,10,5,2,1), rowid",
      )
      .all(expression)
    const lexical = bestPages(
      rows
        .map((row) => this.passages[Number(row.rowid) - 1])
        .filter((hit) => {
          if (words.length < 3) return true
          const text = (hit.slug + " " + hit.title + " " + hit.text).toLowerCase()
          return words.filter((word) => text.includes(word)).length >= 2
        }),
    )
    const semantic = bestPages(
      this.passages
        .map((hit) => {
          let cosine = 0
          for (let i = 0; i < vector.length; i++) cosine += vector[i] * hit.vector[i]
          return { hit, cosine }
        })
        .filter((match) => match.cosine >= 0.61)
        .sort((a, b) => b.cosine - a.cosine)
        .map((match) => match.hit),
    )
    return { lexical, semantic, hybrid: fuse(lexical, semantic) }
  }
}
