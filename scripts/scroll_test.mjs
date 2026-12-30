// Scroll test: walk the story in small increments down and back up, log each step change: node scroll_test.mjs <url> <outdir> <lang> <unused> [w] [h]
import { spawn } from "node:child_process";
import { writeFileSync, mkdtempSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const [url, outdir, lang, list, width = "1440", height = "900"] = process.argv.slice(2);
mkdirSync(outdir, { recursive: true });
const port = 9333 + Math.floor(Math.random() * 500);
const chrome = spawn("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", [
  "--headless=new", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist",
  `--remote-debugging-port=${port}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), "cdp-"))}`, `--window-size=${width},${height}`, "--hide-scrollbars", "about:blank",
], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let target;
for (let k = 0; k < 50 && !target; k++) { await sleep(200); try { target = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === "page"); } catch {} }
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener("open", r));
let id = 0; const pending = new Map();
ws.addEventListener("message", (m) => {
  const d = JSON.parse(m.data);
  if (d.id && pending.has(d.id)) { pending.get(d.id)(d.result ?? d); pending.delete(d.id); }
  if (d.method === "Runtime.exceptionThrown") console.log("EXCEPTION", JSON.stringify(d.params.exceptionDetails).slice(0, 600));
  if (d.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(d.params.type)) console.log("CONSOLE", d.params.args.map((a) => a.value ?? a.description).join(" ").slice(0, 400));
});
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expression) => (await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true })).result?.value;
await send("Runtime.enable"); await send("Page.enable");
await send("Emulation.setDeviceMetricsOverride", { width: +width, height: +height, deviceScaleFactor: 1, mobile: +width < 700 });
if (process.env.BLOCK) { await send("Network.enable"); await send("Network.setBlockedURLs", { urls: ["*openfreemap*"] }); }
await send("Page.navigate", { url: url + "?lang=" + lang });
await sleep(8000);
console.log("ready:", await ev("window.__ready === true"));
const total = await ev("document.documentElement.scrollHeight - innerHeight");
const vh = await ev("innerHeight"), inc = Math.round(vh * 0.04);
let last = await ev("window.__story.step"), changes = [], downY = [];
for (let y = 0; y <= total; y += inc) {
  await ev(`window.scrollTo(0, ${y}); window.__story.pick(); 1`);
  const s = await ev("window.__story.step"); if (s !== last) { changes.push(`down ${(y / vh).toFixed(2)} ${last}->${s}`); downY.push(y); last = s; }
}
const down = changes.length;
for (let y = total; y >= 0; y -= inc) {
  await ev(`window.scrollTo(0, ${y}); window.__story.pick(); 1`);
  const s = await ev("window.__story.step"); if (s !== last) { changes.push(`up   ${(y / vh).toFixed(2)} ${last}->${s}`); last = s; }
}
// wiggle test: at every boundary, a 4% back-and-forth must never flip the view
let flips = 0;
const bounds = downY;
for (const b of bounds) {
  const y0 = b; await ev(`window.scrollTo(0, ${y0}); window.__story.pick(); 1`);
  const s0 = await ev("window.__story.step");
  for (const dy of [-inc, inc, -inc, inc]) { await ev(`window.scrollTo(0, ${y0 + dy}); window.__story.pick(); 1`); const now = await ev("window.__story.step"); if (now !== s0 && dy > 0) { flips++; console.log("flip at", b, s0, "->", now, "dy", dy); } }
}
console.log(changes.join("\n")); console.log("steps down:", down, "| flips on a 4% wiggle just past a change:", flips);
ws.close(); chrome.kill(); process.exit(0);
