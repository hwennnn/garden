import { cloudflareAccess } from "./access.mts"
import { loadModel } from "./embed.mts"
import { Catalog, interval } from "./publication.mts"
import { httpServer } from "./server.mts"

const [mode, extra] = process.argv.slice(2)
if (extra !== undefined || (mode !== "--local" && mode !== "--container"))
  throw Error("Choose --local for loopback development or --container for production")
if (mode === "--local" && process.env.NODE_ENV === "production")
  throw Error("Local development is disabled in production")

const catalog = new Catalog(await loadModel())
const server =
  mode === "--local"
    ? httpServer(catalog, "local").listen(8787, "127.0.0.1")
    : httpServer(catalog, cloudflareAccess(process.env)).listen(8787, "0.0.0.0")
async function poll() {
  await catalog.refresh()
  setTimeout(poll, interval)
}
process.on("SIGTERM", () => server.close(() => process.exit(0)))
await poll()
