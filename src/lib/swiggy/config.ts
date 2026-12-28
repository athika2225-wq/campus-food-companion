import "server-only";
import { SwiggyError } from "./errors";
import type { SwiggyMode } from "./types";

// Each Swiggy MCP server gets its own sign-in, its own cookie and its own MCP client.
export const SERVICES = {
  instamart: { path: "/im", cookie: "swiggy_im" },
} as const;
export type Service = keyof typeof SERVICES;

export const CALLBACK_PATH = "/api/swiggy/callback";
const MIN_SECRET_LENGTH = 32;
const isProd = () => process.env.NODE_ENV === "production";

/** Anything other than an explicit "mcp" means mock, so a typo can never reach Swiggy. */
export const swiggyMode = (): SwiggyMode => (process.env.SWIGGY_MODE === "mcp" ? "mcp" : "mock");

const STAGING_URL = "https://mcp-staging.swiggy.com";
const MOCK_URL = "http://localhost:4010";

/**
 * Tokens are sent here. Mock mode accepts only the machine the app runs on (in a production build, only the
 * demo's own mock address); MCP mode accepts only Swiggy's staging server.
 * Production (mcp.swiggy.com) is refused in both modes, and there is no fallback from one address to another.
 */
export function mcpBaseUrl(): string {
  const mcp = swiggyMode() === "mcp";
  const url = new URL(process.env.SWIGGY_MCP_BASE_URL || (mcp ? STAGING_URL : MOCK_URL));
  const isLocal = url.protocol === "http:" && url.hostname === "localhost";
  const allowed = mcp ? url.origin === STAGING_URL || (isLocal && process.env.NODE_ENV === "test") : isLocal && (!isProd() || url.origin === MOCK_URL);
  if (!allowed) {
    throw new SwiggyError("not_configured", mcp ? `MCP mode only connects to ${STAGING_URL}.` : "Mock mode only connects to the mock server on this computer.");
  }
  return url.origin;
}

/** Each mode has its own cookies, so a mock sign-in is never sent to Swiggy, or the other way round. */
export const cookieName = (service: Service) => `${SERVICES[service].cookie}_${swiggyMode()}`;

/** Public address of this app. Explicit rather than read from headers: Swiggy matches the callback URL exactly. */
export function appBaseUrl(): string {
  const raw = process.env.APP_BASE_URL || (isProd() ? "" : "http://localhost:3000");
  if (!raw) throw new SwiggyError("not_configured", "APP_BASE_URL is not set.");
  const url = new URL(raw);
  if (url.protocol !== "https:" && url.hostname !== "localhost") {
    throw new SwiggyError("not_configured", "APP_BASE_URL must use https (http is allowed only for localhost).");
  }
  return url.origin;
}

export const callbackUrl = () => appBaseUrl() + CALLBACK_PATH;

export function sessionSecret(): string {
  const secret = process.env.SWIGGY_SESSION_SECRET ?? "";
  if (secret.length < MIN_SECRET_LENGTH) {
    if (swiggyMode() === "mock") return "mock-mode-only: protects simulated sign-ins, never real tokens";
    throw new SwiggyError("not_configured", "SWIGGY_SESSION_SECRET is missing or too short.");
  }
  return secret;
}

export function isConfigured(): boolean {
  try {
    sessionSecret();
    appBaseUrl();
    mcpBaseUrl();
    return true;
  } catch {
    return false;
  }
}

export function parseService(value: string): Service {
  if (Object.hasOwn(SERVICES, value)) return value as Service;
  throw new SwiggyError("bad_request", "Unknown Swiggy service.");
}
