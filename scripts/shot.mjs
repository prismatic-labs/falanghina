// Load a page in headless Chrome over the DevTools protocol, log console errors, save a full-page screenshot.
// usage: node shot.mjs <url> <out.png> [width] [jsBeforeShot]
import { spawn } from "node:child_process";
import { writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const [url, out, width = "1440", js = ""] = process.argv.slice(2);
const port = 9333 + Math.floor(Math.random() * 500);
const chrome = spawn("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", [
  "--headless=new", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist",
  `--remote-debugging-port=${port}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), "cdp-"))}`,
  `--window-size=${width},1000`, "--hide-scrollbars", "about:blank",
], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let target;
for (let k = 0; k < 50 && !target; k++) {
  await sleep(200);
  try { target = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === "page"); } catch {}
}
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener("open", r));
let id = 0; const pending = new Map();
ws.addEventListener("message", (m) => {
  const d = JSON.parse(m.data);
  if (d.id && pending.has(d.id)) { pending.get(d.id)(d.result ?? d); pending.delete(d.id); }
  if (d.method === "Runtime.exceptionThrown") console.log("EXCEPTION", JSON.stringify(d.params.exceptionDetails).slice(0, 600));
  if (d.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(d.params.type))
    console.log("CONSOLE", d.params.type, d.params.args.map((a) => a.value ?? a.description).join(" ").slice(0, 400));
  if (d.method === "Log.entryAdded" && d.params.entry.level === "error") console.log("LOG", d.params.entry.text.slice(0, 300), d.params.entry.url ?? "");
});
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
await send("Runtime.enable"); await send("Log.enable"); await send("Page.enable");
await send("Emulation.setDeviceMetricsOverride", { width: +width, height: 1000, deviceScaleFactor: 1, mobile: false });
await send("Page.navigate", { url });
await sleep(11000);
const ready = await send("Runtime.evaluate", { expression: "window.__ready === true" });
console.log("ready:", ready.result?.value);
if (js) { const r = await send("Runtime.evaluate", { expression: js, awaitPromise: true }); console.log("js:", JSON.stringify(r.result?.value ?? r.result?.description ?? r).slice(0, 300)); await sleep(3000); }
const metrics = await send("Page.getLayoutMetrics");
const h = Math.ceil(metrics.cssContentSize?.height ?? metrics.contentSize.height);
await send("Emulation.setDeviceMetricsOverride", { width: +width, height: h, deviceScaleFactor: 1, mobile: false });
await sleep(1500);
const shot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true });
writeFileSync(out, Buffer.from(shot.data, "base64"));
console.log("saved", out, "height", h);
ws.close(); chrome.kill();
process.exit(0);
