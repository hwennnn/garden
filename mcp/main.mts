import { loadModel } from "./embed.mts"
import { Catalog, interval } from "./publication.mts"
import { httpServer } from "./server.mts"

const catalog = new Catalog(await loadModel())
const container = process.argv.includes("--container")
const server = httpServer(catalog, container).listen(8787, container ? "0.0.0.0" : "127.0.0.1")
async function poll() {
  await catalog.refresh()
  setTimeout(poll, interval)
}
process.on("SIGTERM", () => server.close(() => process.exit(0)))
await poll()
