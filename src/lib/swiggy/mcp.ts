import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport, StreamableHTTPError } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { CallToolResultSchema, McpError, type CallToolResult, type Tool } from "@modelcontextprotocol/sdk/types.js";
import { mcpBaseUrl, SERVICES, swiggyMode, type Service } from "./config";
import { SwiggyError } from "./errors";
import { withAccessToken } from "./oauth";
import type { SwiggyMode } from "./types";

/**
 * The only tools this app may call. MCP mode can only read addresses and products, so nothing in the
 * user's Swiggy account can change. Order and payment tools are left out of both modes on purpose.
 * Cart tools work only against the mock server; they set absolute state, so retrying them is safe.
 */
export const ALLOWED_TOOLS = {
  mock: { instamart: ["get_addresses", "search_products", "get_cart", "update_cart", "clear_cart"] },
  mcp: { instamart: ["get_addresses", "search_products"] },
} as const satisfies Record<SwiggyMode, Record<Service, readonly string[]>>;
type ToolName<S extends Service> = (typeof ALLOWED_TOOLS)["mock"][S][number];
const allowedTools = (service: Service): readonly string[] => ALLOWED_TOOLS[swiggyMode()][service];

const REQUEST_TIMEOUT = 25_000;
const MAX_ATTEMPTS = 3;
const MAX_INLINE_WAIT_SEC = 5;
const CLIENT_TTL = 10 * 60 * 1000;
const MAX_CLIENTS = 50;

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Backs off on 5xx, dropped connections and short 429 waits. */
export async function resilientFetch(url: string | URL, init?: RequestInit): Promise<Response> {
  for (let attempt = 1; ; attempt++) {
    const last = attempt >= MAX_ATTEMPTS || init?.method !== "POST";
    let delay = 500 * 2 ** (attempt - 1) * (1 + Math.random() * 0.3);
    try {
      const res = await fetch(url, { ...init, cache: "no-store", redirect: "error" });
      if (res.status === 429) {
        const seconds = Number(res.headers.get("retry-after")) || 30;
        if (last || seconds > MAX_INLINE_WAIT_SEC) {
          throw new SwiggyError("rate_limited", `Swiggy is busy. Please try again in ${seconds} seconds.`, seconds);
        }
        delay = seconds * 1000;
      } else if (res.status < 500 || last) {
        return res;
      }
      await res.body?.cancel();
    } catch (e) {
      if (last || e instanceof SwiggyError || init?.signal?.aborted) throw e;
    }
    await wait(delay);
  }
}

export function toSwiggyError(e: unknown): SwiggyError {
  if (e instanceof SwiggyError) return e;
  const auth = new SwiggyError("auth_required", "Your Swiggy sign-in has expired. Please connect again.");
  if (e instanceof StreamableHTTPError) {
    if (e.code === 401 || e.code === 419) return auth;
    if (e.code === 403) return new SwiggyError("forbidden", "Swiggy did not allow this action for your account.");
    if (e.code === 504) return new SwiggyError("timeout", "Swiggy took too long to respond. Please try again.");
  }
  if (e instanceof McpError) {
    // The SDK reuses -32001 for its own timeouts; Swiggy uses it for expired sign-ins.
    if (e.code === -32001) return /timed out/i.test(e.message) ? new SwiggyError("timeout", "Swiggy took too long to respond. Please try again.") : auth;
    if (e.code === -32003) return new SwiggyError("forbidden", "Swiggy did not allow this action for your account.");
    if (e.code === -32000 && !/connection closed/i.test(e.message)) return new SwiggyError("rate_limited", "Swiggy is busy. Please try again shortly.", 30);
  }
  return new SwiggyError("unavailable", "Swiggy is not reachable right now. Please try again.");
}

type Connection = { client: Client; tools: Map<string, Tool> };
type Cached = { connection: Promise<Connection>; at: number };

// Swiggy asks callers not to run a handshake per tool call, so connections are reused per user token.
const globalCache = globalThis as unknown as { __swiggyClients?: Map<string, Cached> };
const clients = (globalCache.__swiggyClients ??= new Map());

async function open(service: Service, accessToken: string): Promise<Connection> {
  const client = new Client({ name: "campus-food-companion", version: "1.0.0" });
  await client.connect(
    new StreamableHTTPClientTransport(new URL(mcpBaseUrl() + SERVICES[service].path), {
      requestInit: { headers: { Authorization: `Bearer ${accessToken}` } },
      fetch: resilientFetch,
    }),
    { timeout: REQUEST_TIMEOUT },
  );
  const tools = new Map<string, Tool>();
  let cursor: string | undefined;
  do {
    const page = await client.listTools(cursor ? { cursor } : undefined, { timeout: REQUEST_TIMEOUT });
    for (const t of page.tools) tools.set(t.name, t);
    cursor = page.nextCursor;
  } while (cursor);
  return { client, tools };
}

function connect(service: Service, accessToken: string): { key: string; connection: Promise<Connection> } {
  const key = `${service}:${createHash("sha256").update(accessToken).digest("hex")}`;
  const now = Date.now();
  for (const [k, v] of clients) if (now - v.at > CLIENT_TTL) clients.delete(k);
  const hit = clients.get(key);
  if (hit) return { key, connection: hit.connection };
  if (clients.size >= MAX_CLIENTS) clients.delete(clients.keys().next().value!);
  const connection = open(service, accessToken);
  clients.set(key, { connection, at: now });
  connection.catch(() => clients.delete(key));
  return { key, connection };
}

/** Compares what we are about to send with the schema Swiggy published for this signed-in user. */
export function assertMatchesSchema(tool: Tool | undefined, name: string, args: Record<string, unknown>) {
  if (!tool) throw new SwiggyError("tool_changed", `Swiggy does not offer "${name}" for your account.`);
  const known = Object.keys(tool.inputSchema.properties ?? {});
  const unknown = Object.keys(args).filter((k) => !known.includes(k));
  const missing = (tool.inputSchema.required ?? []).filter((k) => !(k in args));
  if (unknown.length || missing.length) {
    console.error("[swiggy] schema mismatch", JSON.stringify({ tool: name, unknown, missing }));
    throw new SwiggyError("tool_changed", `Swiggy has changed "${name}", so this app needs an update.`);
  }
}

type Json = Record<string, unknown>;
const isObject = (v: unknown): v is Json => typeof v === "object" && v !== null && !Array.isArray(v);

/** https://mcp.swiggy.com/builders/docs/build/read-tool-results.md */
export function readToolData(result: CallToolResult): Json {
  const block = result.content?.find((b) => b.type === "text");
  const text = block?.type === "text" ? block.text : undefined;
  let envelope: unknown;
  try {
    envelope = text ? JSON.parse(text) : undefined;
  } catch {
    // prose summary, not machine-readable
  }
  const structured = result.structuredContent;
  const failed = (p: unknown) => isObject(p) && p.success === false;
  if (result.isError || failed(structured) || failed(envelope)) {
    const error = (isObject(structured) && structured.error) || (isObject(envelope) && envelope.error) || text;
    const message = isObject(error) ? error.message : error;
    throw new SwiggyError("tool_error", (typeof message === "string" && message ? message : "Swiggy could not complete this request.").slice(0, 300));
  }
  const payload = isObject(structured) && Object.keys(structured).length > 0 ? structured : envelope;
  if (!isObject(payload)) throw new SwiggyError("unavailable", "Swiggy returned a response this app could not read.");
  return "success" in payload && isObject(payload.data) ? payload.data : payload;
}

export async function callTool<S extends Service>(service: S, name: ToolName<S>, args: Json = {}): Promise<Json> {
  if (!allowedTools(service).includes(name)) {
    throw new SwiggyError("forbidden", `"${name}" is switched off in ${swiggyMode()} mode.`);
  }
  return withAccessToken(service, async (token) => {
    const started = Date.now();
    const { key, connection } = connect(service, token);
    let status = "ok";
    try {
      const { client, tools } = await connection;
      assertMatchesSchema(tools.get(name), name, args);
      const result = await client.request({ method: "tools/call", params: { name, arguments: args } }, CallToolResultSchema, { timeout: REQUEST_TIMEOUT });
      return readToolData(result);
    } catch (e) {
      const error = toSwiggyError(e);
      status = error.code;
      if (error.code === "auth_required" || error.code === "unavailable") clients.delete(key);
      throw error;
    } finally {
      // No arguments, results or user details: those are personal data.
      console.info("[swiggy]", JSON.stringify({ event: "mcp_tool_call", id: randomUUID(), service, tool: name, ms: Date.now() - started, status }));
    }
  });
}

/** Names and input schemas exactly as the live server reports them, for checking the integration. */
export async function listLiveTools(service: Service) {
  return withAccessToken(service, async (token) => {
    try {
      const { tools } = await connect(service, token).connection;
      return [...tools.values()].map((t) => ({ name: t.name, usedByThisApp: allowedTools(service).includes(t.name), inputSchema: t.inputSchema }));
    } catch (e) {
      throw toSwiggyError(e);
    }
  });
}
