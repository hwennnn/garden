import fs from "node:fs"
import assert from "node:assert/strict"
import path from "node:path"

const index = JSON.parse(fs.readFileSync("public/static/contentIndex.json"))
const expected = Object.keys(JSON.parse(fs.readFileSync("release.json")))
  .filter((file) => file.startsWith("content/"))
  .map((file) => file.slice(8))
  .sort()
assert.deepEqual(
  Object.values(index)
    .map((entry) => entry.filePath)
    .sort(),
  expected,
)
for (const slug of Object.keys(index)) {
  const page = fs.readFileSync("public/" + slug + ".html", "utf8")
  assert(page.includes('rel="canonical"'), slug)
}
for (const file of fs.readdirSync("public", { recursive: true })) {
  if (!file.endsWith(".html")) continue
  const page = fs.readFileSync(path.join("public", file), "utf8")
  for (const [, href] of page.matchAll(/(?:href|src)="([^"]*)"/g)) {
    const url = new URL(
      href.replaceAll("&amp;", "&"),
      "https://garden.hwendev.com/" + file.slice(0, -5),
    )
    if (url.origin !== "https://garden.hwendev.com") continue
    const target = "public" + decodeURIComponent(url.pathname)
    assert(
      [target, target + ".html", path.join(target, "index.html")].some((p) =>
        fs.statSync(p, { throwIfNoEntry: false })?.isFile(),
      ),
      file + " → " + target,
    )
  }
}
for (const file of ["sitemap.xml", "index.xml", "static/sprout.svg", "archive/index.html"])
  assert(fs.existsSync("public/" + file))
console.log("Verified", expected.length, "published pages and local links")
