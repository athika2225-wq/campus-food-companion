export type SwiggyErrorCode =
  | "not_configured"
  | "auth_required"
  | "bad_request"
  | "forbidden"
  | "cart_conflict"
  | "rate_limited"
  | "timeout"
  | "tool_error" // Swiggy understood the request and refused it (out of stock, unserviceable…)
  | "tool_changed" // a live tool is missing or its schema no longer matches what we send
  | "unavailable";

const HTTP_STATUS: Record<SwiggyErrorCode, number> = {
  not_configured: 503,
  auth_required: 401,
  bad_request: 400,
  forbidden: 403,
  cart_conflict: 409,
  rate_limited: 429,
  timeout: 504,
  tool_error: 422,
  tool_changed: 502,
  unavailable: 502,
};

export class SwiggyError extends Error {
  constructor(
    readonly code: SwiggyErrorCode,
    message: string,
    readonly retryAfterSec?: number,
  ) {
    super(message);
    this.name = "SwiggyError";
  }
  get status() {
    return HTTP_STATUS[this.code];
  }
}
