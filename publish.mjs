import fs from "node:fs"
import { createHash } from "node:crypto"
import { execFileSync } from "node:child_process"
import yaml from "js-yaml"
import assert from "node:assert/strict"

const files = JSON.parse(fs.readFileSync("release.json"))
const allowed = new Set([...Object.keys(files), "release.json"])
const generated = new Set([
  ".git",
  "node_modules",
  "public",
  "quartz/.quartz-cache",
  "tsconfig.tsbuildinfo",
])
function scan(dir = "") {
  for (const entry of fs.readdirSync(dir || ".", { withFileTypes: true })) {
    const name = dir ? dir + "/" + entry.name : entry.name
    assert(!entry.isSymbolicLink(), "Symlink in release")
    if (generated.has(name)) continue
    if (entry.isDirectory()) scan(name)
    else assert(entry.isFile() && allowed.has(name), "Unreviewed file")
  }
}
scan()
if (fs.existsSync(".git")) {
  const paths = execFileSync("git", ["ls-files", "-z"], { encoding: "utf8" })
    .split("\0")
    .filter(Boolean)
  assert.deepEqual(new Set(paths), allowed, "Tracked tree differs from release")
  const entries = execFileSync("git", ["ls-files", "-s", "-z"], { encoding: "utf8" })
  for (const entry of entries.split("\0").filter(Boolean)) {
    const [, hash] = entry.split(" ")
    const path = entry.slice(entry.indexOf("\t") + 1)
    const data = fs.readFileSync(path)
    assert(/^100(644|755) /.test(entry))
    assert.equal(
      createHash("sha1")
        .update("blob " + data.length + "\0")
        .update(data)
        .digest("hex"),
      hash,
      "Index differs from reviewed files",
    )
  }
}
for (const [name, digest] of Object.entries(files)) {
  assert(!/(^|\/)(sources|inbox|drafts?|private|\.obsidian|\.git|\.env[^/]*)(\/|$)/i.test(name))
  const data = fs.readFileSync(name)
  assert.equal(
    createHash("sha256").update(data).digest("hex"),
    digest,
    "Review changed file: " + name,
  )
  if (!name.startsWith("content/")) continue
  const text = data.toString()
  const meta = text.match(/^---\n([\s\S]+?)\n---\n/)
  assert(name.endsWith(".md") && meta && !/<!--|%%/.test(text))
  const fields = yaml.load(meta[1])
  assert(
    Object.keys(fields).every((key) =>
      ["title", "date", "description", "tags", "aliases"].includes(key),
    ),
  )
  assert(fields.title && fields.date)
}
if (process.argv.includes("--check")) process.exit(0)
fs.rmSync("public", { recursive: true, force: true })
execFileSync(process.execPath, ["quartz/bootstrap-cli.mjs", "build", "--concurrency=2"], {
  stdio: "inherit",
  env: { ...process.env, TZ: "UTC" },
})

// Version Quartz's stylesheet after all emitters finish, before copying archived pages.
const cssVersion = createHash("sha256")
  .update(fs.readFileSync("public/index.css"))
  .digest("hex")
  .slice(0, 16)
for (const file of fs.readdirSync("public", { recursive: true })) {
  if (!file.endsWith(".html")) continue
  const path = "public/" + file
  const html = fs.readFileSync(path, "utf8")
  const versioned = html.replace(
    /<link href="(?:\/|(?:\.\.?\/)*)index\.css(?=" rel="stylesheet")/,
    "$&?v=" + cssVersion,
  )
  if (html === versioned && html.includes('http-equiv="refresh"')) continue
  assert(html !== versioned, "Missing Quartz stylesheet in " + file)
  fs.writeFileSync(path, versioned)
}

for (const name of Object.keys(files).filter((n) => n.startsWith("compat/"))) {
  const dest = "public/" + name.slice(7)
  assert(!fs.existsSync(dest), "Archive collision: " + dest)
  fs.mkdirSync(dest.slice(0, dest.lastIndexOf("/")), { recursive: true })
  fs.copyFileSync(name, dest)
}
