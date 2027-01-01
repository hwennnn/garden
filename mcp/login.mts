import { randomUUID } from "node:crypto"
import { once } from "node:events"
import { createServer } from "node:http"
import {
  auth,
  extractWWWAuthenticateParams,
  type OAuthClientProvider,
  type OAuthDiscoveryState,
} from "@modelcontextprotocol/sdk/client/auth.js"
import type {
  OAuthClientInformationMixed,
  OAuthTokens,
} from "@modelcontextprotocol/sdk/shared/auth.js"
import type { FetchLike } from "@modelcontextprotocol/sdk/shared/transport.js"

export const endpoint = "https://garden.hwendev.com/mcp"

function trusted(url: URL) {
  return (
    url.origin === new URL(endpoint).origin ||
    (url.protocol === "https:" && url.hostname.endsWith(".cloudflareaccess.com") && !url.port)
  )
}

// One interactive SDK session. Only the loopback start page is shown to the operator.
export async function login(
  visit: (local: string) => void | Promise<void>,
  request: FetchLike = fetch,
) {
  const fetchFn: FetchLike = (url, options) => {
    if (!trusted(new URL(url))) throw Error("Unexpected OAuth origin")
    return request(url, { ...options, redirect: "error", signal: AbortSignal.timeout(15000) })
  }
  const challenge = await fetchFn(endpoint, { headers: { Accept: "text/event-stream" } })
  await challenge.body?.cancel()
  const discoveryParams = extractWWWAuthenticateParams(challenge)
  if (
    challenge.status !== 401 ||
    discoveryParams.resourceMetadataUrl?.origin !== new URL(endpoint).origin
  )
    throw Error("Expected an OAuth challenge with Garden resource metadata")

  let authorize: URL | undefined
  const state = randomUUID()
  const callback = Promise.withResolvers<string>()
  const server = createServer((req, res) => {
    res.setHeader("Cache-Control", "no-store")
    res.setHeader("Referrer-Policy", "no-referrer")
    if (req.method !== "GET" || req.headers.host !== "127.0.0.1:" + req.socket.localPort)
      return res.writeHead(403).end()
    const url = URL.parse(req.url ?? "/", "http://127.0.0.1")
    if (!url) return res.writeHead(400).end()
    if (url.pathname === "/" && authorize)
      return res.writeHead(302, { Location: authorize.href }).end()
    const code = url.searchParams.get("code")
    if (url.pathname !== "/callback" || url.searchParams.get("state") !== state || !code)
      return res.writeHead(400).end("Authorization incomplete.")
    res.end("Callback received. Return to the terminal.")
    callback.resolve(code)
  })
  server.listen(0, "127.0.0.1")
  await once(server, "listening")
  try {
    const address = server.address()
    if (!address || typeof address === "string") throw Error("Loopback unavailable")
    const start = "http://127.0.0.1:" + address.port
    const redirectUrl = start + "/callback"
    let info: OAuthClientInformationMixed | undefined
    let tokens: OAuthTokens | undefined
    let discovery: OAuthDiscoveryState | undefined
    let verifier = ""
    const provider: OAuthClientProvider = {
      redirectUrl,
      clientMetadata: {
        client_name: "Garden smoke",
        redirect_uris: [redirectUrl],
        token_endpoint_auth_method: "none",
        grant_types: ["authorization_code", "refresh_token"],
        response_types: ["code"],
      },
      state: () => state,
      clientInformation: () => info,
      saveClientInformation(value) {
        info = value
      },
      discoveryState: () => discovery,
      saveDiscoveryState(value) {
        const issuer = value.authorizationServerMetadata
        if (
          value.resourceMetadata?.resource !== endpoint ||
          !issuer?.registration_endpoint ||
          issuer.issuer !== value.authorizationServerUrl
        )
          throw Error("Unexpected OAuth discovery metadata")
        discovery = value
      },
      tokens: () => tokens,
      saveTokens(value) {
        tokens = value
      },
      codeVerifier: () => verifier,
      saveCodeVerifier(value) {
        verifier = value
      },
      redirectToAuthorization(url) {
        if (!trusted(url)) throw Error("Unexpected authorization origin")
        authorize = url
      },
    }
    const options = { serverUrl: endpoint, fetchFn, ...discoveryParams }
    if ((await auth(provider, options)) !== "REDIRECT") throw Error("Expected browser login")
    await visit(start)
    const timeout = setTimeout(() => callback.reject(Error("Login timed out")), 180000)
    try {
      const authorizationCode = await callback.promise
      if (
        (await auth(provider, { ...options, authorizationCode })) !== "AUTHORIZED" ||
        !tokens?.access_token
      )
        throw Error("Missing authorization")
      return tokens.access_token
    } finally {
      clearTimeout(timeout)
    }
  } finally {
    server.close()
  }
}
