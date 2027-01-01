import { createRemoteJWKSet, customFetch, errors, jwtVerify, type FetchImplementation } from "jose"
import { z } from "zod"

const config = z.object({
  CF_ACCESS_ISSUER: z
    .string()
    .regex(/^https:\/\/[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.cloudflareaccess\.com$/),
  CF_ACCESS_AUD: z.string().regex(/^[a-f0-9]{64}$/),
  GARDEN_OWNER_EMAIL: z.email(),
})

export type VerifyOwner = (assertion: string) => Promise<200 | 401 | 403>

export function cloudflareAccess(
  env: NodeJS.ProcessEnv,
  request?: FetchImplementation,
): VerifyOwner | undefined {
  const settings = config.safeParse(env)
  if (!settings.success) return
  const {
    CF_ACCESS_ISSUER: issuer,
    CF_ACCESS_AUD: audience,
    GARDEN_OWNER_EMAIL: owner,
  } = settings.data
  const keys = createRemoteJWKSet(new URL("/cdn-cgi/access/certs", issuer), {
    timeoutDuration: 3000,
    cacheMaxAge: 600000,
    cooldownDuration: 30000,
    [customFetch]: request,
  })
  return async (assertion) => {
    try {
      const { payload, protectedHeader } = await jwtVerify(assertion, keys, {
        algorithms: ["RS256"],
        issuer,
        audience,
        requiredClaims: ["exp", "sub", "email", "type"],
      })
      if (
        !protectedHeader.kid ||
        payload.type !== "app" ||
        typeof payload.sub !== "string" ||
        !payload.sub.trim() ||
        typeof payload.email !== "string" ||
        payload.common_name !== undefined
      )
        return 401
      return payload.email.toLowerCase() === owner.toLowerCase() ? 200 : 403
    } catch (error) {
      if (
        error instanceof errors.JWTClaimValidationFailed ||
        error instanceof errors.JWTExpired ||
        error instanceof errors.JWSInvalid ||
        error instanceof errors.JWTInvalid ||
        error instanceof errors.JOSEAlgNotAllowed ||
        error instanceof errors.JWSSignatureVerificationFailed ||
        error instanceof errors.JWKSNoMatchingKey ||
        error instanceof errors.JOSENotSupported
      )
        return 401
      throw error
    }
  }
}
