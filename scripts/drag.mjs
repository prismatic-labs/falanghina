// Drive the explorer with real mouse events over the DevTools protocol and report what the page shows.
// usage: node drag.mjs <url> <out.png>
import { spawn } from "node:child_process";
import { writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const [url, out] = process.argv.slice(2);
const port = 9333 + Math.floor(Math.random() * 500);
const chrome = spawn("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", [
  "--headless=new", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist",
  `--remote-debugging-port=${port}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), "cdp-"))}`, "--window-size=1440,1000", "--hide-scrollbars", "about:blank",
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
  if (d.method === "Log.entryAdded" && d.params.entry.level === "error" && !d.params.entry.url?.includes("favicon")) console.log("LOG", d.params.entry.text.slice(0, 300));
});
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expr) => (await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true })).result?.value;
await send("Runtime.enable"); await send("Log.enable"); await send("Page.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
await send("Page.navigate", { url });
await sleep(10000);
console.log("ready:", await ev("window.__ready === true"));
const mouse = (type, x, y, buttons = 1) => send("Input.dispatchMouseEvent", { type, x, y, button: "left", buttons, clickCount: 1 });
async function drag(x0, y0, x1, y1, steps = 14) {
  await mouse("mouseMoved", x0, y0, 0); await mouse("mousePressed", x0, y0);
  for (let k = 1; k <= steps; k++) { await mouse("mouseMoved", x0 + (x1 - x0) * k / steps, y0 + (y1 - y0) * k / steps); await sleep(16); }
  await mouse("mouseReleased", x1, y1); await sleep(400);
}
const STATE = `(() => { const c = document.querySelector(".quake-layer"); const d = c.toDataURL(); let h = 0; for (let i = 0; i < d.length; i += 3) h = (h * 31 + d.charCodeAt(i)) | 0;
  return [document.getElementById("countOut").textContent, document.getElementById("depOut").textContent, document.getElementById("periodOut").textContent, h].join(" | "); })()`;
const rect = async (sel) => ev(`(() => { const r = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; })()`);
await ev(`document.getElementById("explore").scrollIntoView(); window.scrollBy(0, 40); true`); await sleep(800);
console.log("start      ", await ev(STATE));
let [l, t, w, h] = await rect(".dual");
const cy = t + 11;
await drag(l + w - 8, cy, l + w * 0.4, cy); console.log("d1 -> 3 km ", await ev(STATE));
await drag(l + w * 0.4, cy, l + w + 30, cy); console.log("d1 back    ", await ev(STATE));
await drag(l + 8, cy, l + w * 0.3, cy); console.log("d0 -> 2 km ", await ev(STATE));
await drag(l + w * 0.3, cy, l - 30, cy); console.log("d0 back    ", await ev(STATE));
// both thumbs moved, then restored
await drag(l + w - 8, cy, l + w * 0.5, cy); await drag(l + 8, cy, l + w * 0.2, cy);
await drag(l + w * 0.5, cy, l + w + 30, cy); await drag(l + w * 0.2, cy, l - 30, cy); console.log("both back  ", await ev(STATE));
// brush on the timeline
await ev(`document.getElementById("timeline").scrollIntoView({block: "center"}); true`); await sleep(500);
[l, t, w, h] = await rect("#timeline");
await drag(l + 300, t + 120, l + 420, t + 120); console.log("brush      ", await ev(STATE));
await drag(l + 360, t + 120, l + 700, t + 120, 30); console.log("brush moved", await ev(STATE));
// render speed
console.log("ms per full redraw:", await ev(`(() => { const t0 = performance.now(); for (let k = 0; k < 20; k++) window.__dbg.renderView(); return ((performance.now() - t0) / 20).toFixed(1); })()`));
console.log("ms per redraw, all quakes:", await ev(`(() => { const s = window.__dbg.state, a = s.t0, b = s.t1; s.t0 = s.t1 = null; const t0 = performance.now(); for (let k = 0; k < 20; k++) window.__dbg.renderView(); const r = ((performance.now() - t0) / 20).toFixed(1); s.t0 = a; s.t1 = b; window.__dbg.renderView(); return r; })()`));
// play
await ev(`document.getElementById("play").click(); true`); await sleep(2500);
console.log("playing    ", await ev(STATE), await ev(`document.getElementById("mapDate").textContent`));
await ev(`document.getElementById("play").click(); true`); await sleep(500);
await ev(`document.getElementById("explore").scrollIntoView(); true`); await sleep(600);
const shot = await send("Page.captureScreenshot", { format: "png" });
writeFileSync(out, Buffer.from(shot.data, "base64"));
ws.close(); chrome.kill(); process.exit(0);
