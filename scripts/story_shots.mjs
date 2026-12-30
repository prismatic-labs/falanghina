// Scroll the story step by step in headless Chrome and save a viewport screenshot of each step,
// plus frames in the middle of the map-to-3D turn and after a real mouse drag in the 3D step.
// usage: node story_shots.mjs <url> <outdir> [width] [height]
import { spawn } from "node:child_process";
import { writeFileSync, mkdtempSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const [url, outdir, width = "1440", height = "900"] = process.argv.slice(2);
mkdirSync(outdir, { recursive: true });
const port = 9333 + Math.floor(Math.random() * 500);
const chrome = spawn("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", [
  "--headless=new", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist",
  `--remote-debugging-port=${port}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), "cdp-"))}`,
  `--window-size=${width},${height}`, "--hide-scrollbars", "about:blank",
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
});
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expression) => (await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true })).result?.value;
const shot = async (name) => { const s = await send("Page.captureScreenshot", { format: "png" }); writeFileSync(join(outdir, name + ".png"), Buffer.from(s.data, "base64")); };
await send("Runtime.enable"); await send("Page.enable");
await send("Emulation.setDeviceMetricsOverride", { width: +width, height: +height, deviceScaleFactor: 1, mobile: +width < 700 });
await send("Page.navigate", { url });
await sleep(9000);
console.log("ready:", await ev("window.__ready === true"));
await shot("00_top");
const steps = await ev("[...document.querySelectorAll('.step')].map((s) => s.dataset.step)");
const go = (s) => ev(`document.querySelector('[data-step="${s}"]').scrollIntoView({ block: "center" }); true`);
let n = 1;
const goFrac = (s, f) => ev(`(() => { const el = document.querySelector('[data-step="${s}"]'); const r = el.getBoundingClientRect(); window.scrollTo(0, scrollY + r.top + ${f} * r.height - innerHeight / 2); return true; })()`);
for (const s of steps) {
  if (s === "slice") {
    for (const f of [0.12, 0.55, 0.8]) { await goFrac(s, f); await sleep(2600); console.log("slice", f, "slab", await ev("window.__story.slab")); await shot(`${String(n).padStart(2, "0")}_slice_${f}`); }
    n++; continue;
  }
  await go(s);
  if (s === "under") { await sleep(700); await shot(`${String(n).padStart(2, "0")}_${s}_turning`); }
  await sleep(2600);
  console.log(s, "->", await ev("window.__story.step"), "anim:", await ev("!!window.__story.anim"));
  await shot(`${String(n++).padStart(2, "0")}_${s}`);
  if (s === "under") {
    const t = await ev("(() => { const t0 = performance.now(); for (let k = 0; k < 10; k++) window.__story.draw(); return (performance.now() - t0) / 10; })()");
    console.log("draw ms", t.toFixed(1));
    const b = await ev("(() => { const r = document.getElementById('stage').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()");
    await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: b[0], y: b[1] });
    await send("Input.dispatchMouseEvent", { type: "mousePressed", x: b[0], y: b[1], button: "left", clickCount: 1 });
    for (let k = 1; k <= 20; k++) { await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: b[0] + k * 12, y: b[1] - k * 3, button: "left", buttons: 1 }); await sleep(30); }
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: b[0] + 240, y: b[1] - 60, button: "left", clickCount: 1 });
    await sleep(400);
    await shot(`${String(n - 1).padStart(2, "0")}_${s}_dragged`);
  }
}
// scroll back up from the end to the side view, to see the reverse moves
await go("side"); await sleep(3000); await shot("99_back_to_side");
// Italian
await ev("window.__story.setLang('it'); true");
for (const s of ["ring", "shape", "square", "annual"]) { await go(s); await sleep(3000); await shot(`it_${s}`); }
await ev("window.scrollTo(0, 0); true"); await sleep(1500); await shot("it_top");
ws.close(); chrome.kill();
process.exit(0);
