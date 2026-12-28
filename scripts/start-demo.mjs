// npm run start:demo -> the public demo: the production build plus the private mock server. Always mock mode.
// Run `npm run build` first. For presenting from a laptop, `npm run demo` still works as before.
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createMock } from "../tests/mock-swiggy.ts";
import { PRODUCTS } from "../src/data/grocery.ts";
import { INSTAMART_TERMS } from "../src/data/instamart-terms.ts";
import { createDemoCatalog } from "./demo-catalog.ts";
import { demoSettings, MOCK_PORT } from "./demo-settings.ts";

const path = (relative) => fileURLToPath(new URL(relative, import.meta.url));
const stop = (message) => { console.error(message); process.exit(1); };

if (!existsSync(path("../.next/BUILD_ID"))) stop("There is no production build yet. Run: npm run build");
let settings;
try {
  settings = demoSettings(process.env);
} catch (e) {
  stop(e.message);
}

// Listens on localhost only, so it cannot be reached from the internet.
const mock = createMock(createDemoCatalog(PRODUCTS, INSTAMART_TERMS));
try {
  await mock.listen(MOCK_PORT);
} catch (e) {
  stop(e.code === "EADDRINUSE" ? `Port ${MOCK_PORT} is busy. Is the demo already running in another window?` : e);
}
console.log(`\n  PUBLIC DEMO, MOCK MODE: simulated data only. Swiggy is not contacted.\n  Address: ${settings.env.APP_BASE_URL}\n`);

const app = spawn(process.execPath, [path("../node_modules/next/dist/bin/next"), "start", "-H", "0.0.0.0", "-p", String(settings.port)], {
  cwd: path(".."),
  stdio: "inherit",
  env: settings.env,
});

// Stop the app first so it can finish open requests, then the mock. Render allows 30 seconds.
let stopping = false;
const shutDown = (signal) => {
  if (stopping) return;
  stopping = true;
  app.kill(signal);
  setTimeout(() => app.kill("SIGKILL"), 20_000).unref();
};
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => shutDown(signal));
// On Linux, `npm run` can stop without passing the signal on. Without this, the demo would keep running on its own.
const parent = process.ppid;
setInterval(() => { if (process.ppid !== parent) shutDown("SIGTERM"); }, 250).unref();
app.on("error", (e) => stop(e.message));
app.on("exit", async (code) => {
  await mock.close();
  process.exit(stopping ? 0 : (code ?? 1)); // an unexpected stop is reported, so the host restarts the demo
});
process.on("exit", () => app.kill());
