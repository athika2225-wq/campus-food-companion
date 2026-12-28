import "server-only";
import { randomBytes, timingSafeEqual } from "node:crypto";
import {
  exchangeAuthorization, refreshAuthorization, registerClient, startAuthorization,
} from "@modelcontextprotocol/sdk/client/auth.js";
import { InvalidClientError, InvalidGrantError, InvalidRequestError } from "@modelcontextprotocol/sdk/server/auth/errors.js";
import type { AuthorizationServerMetadata, OAuthTokens } from "@modelcontextprotocol/sdk/shared/auth.js";
import { callbackUrl, mcpBaseUrl, swiggyMode, type Service } from "./config";
import { SwiggyError } from "./errors";
import { readSession, takeLoginAttempt, writeLoginAttempt, writeSession, type SwiggySession } from "./session";

const SCOPE = "mcp:tools";
const REFRESH_WHEN_LESS_THAN = 24 * 60 * 60 * 1000; // Swiggy cannot refresh a token that has already expired
const oauthFetch = (url: string | URL, init?: RequestInit) => fetch(url, { ...init, signal: AbortSignal.timeout(15_000), cache: "no-store", redirect: "error" }); // never follow a redirect to another server

/** Same paths as Swiggy's /.well-known/oauth-authorization-server, on whichever server the mode allows. */
function server(): { url: string; metadata: AuthorizationServerMetadata } {
  const url = `${mcpBaseUrl()}/auth`;
  return {
    url,
    metadata: {
      issuer: url,
      authorization_endpoint: `${url}/authorize`,
      token_endpoint: `${url}/token`,
      registration_endpoint: `${url}/register`,
      response_types_supported: ["code"],
      grant_types_supported: ["authorization_code", "refresh_token"],
      code_challenge_methods_supported: ["S256"],
      token_endpoint_auth_methods_supported: ["none"],
    },
  };
}

const client = (clientId: string) => ({ client_id: clientId, token_endpoint_auth_method: "none" });

const toSession = (clientId: string, t: OAuthTokens): SwiggySession => ({
  clientId,
  accessToken: t.access_token,
  refreshToken: t.refresh_token,
  expiresAt: Date.now() + (t.expires_in ?? 3600) * 1000,
});

/** Only allow returning to a page inside this app. */
export function safeReturnTo(value: string | null): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || /[\\\x00-\x1f]/.test(value)) return "/cooksmart";
  return value;
}

/** Registers this app (RFC 7591), stores the PKCE verifier in an encrypted cookie, returns Swiggy's sign-in URL. */
export async function beginLogin(service: Service, returnTo: string): Promise<URL> {
  const { url, metadata } = server();
  const redirectUrl = callbackUrl();
  const state = randomBytes(32).toString("base64url");
  const registered = await registerClient(url, {
    metadata,
    clientMetadata: {
      client_name: process.env.SWIGGY_CLIENT_NAME || "Campus Food Companion",
      redirect_uris: [redirectUrl],
      grant_types: ["authorization_code", "refresh_token"],
      response_types: ["code"],
      token_endpoint_auth_method: "none",
      scope: SCOPE,
    },
    fetchFn: oauthFetch,
  });
  const { authorizationUrl, codeVerifier } = await startAuthorization(url, {
    metadata, clientInformation: client(registered.client_id), redirectUrl, scope: SCOPE, state,
  });
  await writeLoginAttempt({ service, state, codeVerifier, clientId: registered.client_id, returnTo });
  return authorizationUrl;
}

/**
 * Where to send the browser to sign in. MCP mode: Swiggy's own page, unchanged. Mock mode: this server visits the
 * mock's sign-in page itself, because on a public website the visitor's browser cannot reach the mock.
 */
export async function signInAddress(authorizationUrl: URL): Promise<URL> {
  if (swiggyMode() !== "mock") return authorizationUrl;
  const res = await fetch(authorizationUrl, { redirect: "manual", cache: "no-store", signal: AbortSignal.timeout(15_000) });
  const back = new URL(res.headers.get("location") ?? "", authorizationUrl);
  if (back.origin + back.pathname !== callbackUrl()) throw new Error("The mock server sent an unexpected sign-in reply");
  return back;
}

export type LoginResult = { returnTo: string; error?: "cancelled" | "expired" | "failed" };

export async function finishLogin(params: URLSearchParams): Promise<LoginResult> {
  const attempt = await takeLoginAttempt();
  if (!attempt) return { returnTo: "/cooksmart", error: "expired" };
  const { returnTo } = attempt;
  const got = Buffer.from(params.get("state") ?? "");
  const want = Buffer.from(attempt.state);
  if (got.length !== want.length || !timingSafeEqual(got, want)) return { returnTo, error: "failed" };
  if (params.get("error")) return { returnTo, error: params.get("error") === "access_denied" ? "cancelled" : "failed" };
  const code = params.get("code");
  if (!code) return { returnTo, error: "failed" };
  try {
    const { url, metadata } = server();
    const tokens = await exchangeAuthorization(url, {
      metadata, clientInformation: client(attempt.clientId), authorizationCode: code,
      codeVerifier: attempt.codeVerifier, redirectUri: callbackUrl(), fetchFn: oauthFetch,
    });
    await writeSession(attempt.service, toSession(attempt.clientId, tokens));
    return { returnTo };
  } catch (e) {
    console.error("[swiggy] token exchange failed:", (e as Error).name);
    return { returnTo, error: "failed" };
  }
}

const signInAgain = () => new SwiggyError("auth_required", "Your Swiggy sign-in has expired. Please connect again.");

async function renew(service: Service, session: SwiggySession): Promise<SwiggySession> {
  if (!session.refreshToken) throw signInAgain();
  const { url, metadata } = server();
  let tokens: OAuthTokens;
  try {
    tokens = await refreshAuthorization(url, {
      metadata, clientInformation: client(session.clientId), refreshToken: session.refreshToken, fetchFn: oauthFetch,
    });
  } catch (e) {
    const rejected = e instanceof InvalidGrantError || e instanceof InvalidRequestError || e instanceof InvalidClientError;
    throw rejected ? signInAgain() : new SwiggyError("unavailable", "Swiggy sign-in is not responding. Please try again.");
  }
  const next = toSession(session.clientId, tokens);
  await writeSession(service, next);
  return next;
}

/** Runs `fn` with a valid token: refreshes early, and once more if Swiggy answers "unauthorised". */
export async function withAccessToken<T>(service: Service, fn: (accessToken: string) => Promise<T>): Promise<T> {
  let session = await readSession(service);
  if (!session) throw new SwiggyError("auth_required", "Connect your Swiggy account to see live results.");
  try {
    const remaining = session.expiresAt - Date.now();
    if (remaining < REFRESH_WHEN_LESS_THAN) {
      try {
        session = await renew(service, session);
      } catch (e) {
        if (remaining <= 0) throw e; // otherwise the current token still works
      }
    }
    try {
      return await fn(session.accessToken);
    } catch (e) {
      if (!(e instanceof SwiggyError) || e.code !== "auth_required") throw e;
      session = await renew(service, session);
      return await fn(session.accessToken);
    }
  } catch (e) {
    if (e instanceof SwiggyError && e.code === "auth_required") await writeSession(service, null);
    throw e;
  }
}

export async function endSession(service: Service) {
  const session = await readSession(service);
  await writeSession(service, null);
  if (!session) return;
  try {
    await oauthFetch(`${server().url}/logout`, { method: "POST", headers: { Authorization: `Bearer ${session.accessToken}` } });
  } catch {
    // Best effort: the only copy of the token has already been deleted above.
  }
}
