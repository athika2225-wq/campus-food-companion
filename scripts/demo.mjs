// npm run demo      -> mock mode: starts the simulated Swiggy server and the app together
// npm run demo:mcp  -> MCP mode: the app reads addresses and products from Swiggy's STAGING server
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const APP_PORT = 3000;
const MOCK_PORT = 4010;
const STAGING = "https://mcp-staging.swiggy.com";
const mode = process.argv[2] === "mcp" ? "mcp" : "mock";
let baseUrl = STAGING;

if (mode === "mock") {
  const [{ createMock }, { createDemoCatalog }, { PRODUCTS }, { INSTAMART_TERMS }] = await Promise.all([
    import("../tests/mock-swiggy.ts"), import("./demo-catalog.ts"), import("../src/data/grocery.ts"), import("../src/data/instamart-terms.ts"),
  ]);
  try {
    baseUrl = await createMock(createDemoCatalog(PRODUCTS, INSTAMART_TERMS)).listen(MOCK_PORT);
  } catch (e) {
    console.error(e.code === "EADDRINUSE" ? `Port ${MOCK_PORT} is busy. Is the demo already running in another window?` : e);
    process.exit(1);
  }
  console.log(`\n  MOCK MODE: simulated data from ${baseUrl}. Swiggy is not contacted.\n`);
} else {
  console.log(`\n  MCP MODE: read-only, staging only (${STAGING}). Needs staging access from Swiggy.\n  If sign-in fails, stop this and use: npm run demo\n`);
}

// Values set here win over .env.local.
const app = spawn(process.execPath, [fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url)), "dev", "-p", String(APP_PORT)], {
  cwd: fileURLToPath(new URL("..", import.meta.url)),
  stdio: "inherit",
  env: { ...process.env, SWIGGY_MODE: mode, SWIGGY_MCP_BASE_URL: baseUrl, APP_BASE_URL: `http://localhost:${APP_PORT}` },
});
app.on("exit", (code) => process.exit(code ?? 0));
process.on("exit", () => app.kill());
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => app.kill(signal));
