import { randomBytes } from "node:crypto";

export const MOCK_PORT = 4010;

/** Settings for the public demo. Mock mode is fixed here, so no environment variable can switch it to Swiggy. */
export function demoSettings(env: Record<string, string | undefined>) {
  const port = Number(env.PORT || 3000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("PORT must be a number between 1 and 65535.");
  if (port === MOCK_PORT) throw new Error(`PORT cannot be ${MOCK_PORT}: the private mock server uses it.`);
  return {
    port,
    env: {
      ...env,
      NODE_ENV: "production" as const,
      SWIGGY_MODE: "mock",
      SWIGGY_MCP_BASE_URL: `http://localhost:${MOCK_PORT}`,
      // Render provides RENDER_EXTERNAL_URL. APP_BASE_URL wins, for a custom domain.
      APP_BASE_URL: env.APP_BASE_URL || env.RENDER_EXTERNAL_URL || `http://localhost:${port}`,
      // New on every start. The mock forgets its sign-ins on a restart anyway, so nothing needs to be stored.
      SWIGGY_SESSION_SECRET: randomBytes(32).toString("hex"),
    },
  };
}
