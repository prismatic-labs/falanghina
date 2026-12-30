// Screenshot chosen story steps: node story_some.mjs <url> <outdir> <lang> <step,step,...> [width] [height]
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
await send("Page.navigate", { url: url.includes("#") ? url.replace("#", "?lang=" + lang + "#") : url + "?lang=" + lang });
await sleep(8000);
console.log("ready:", await ev("window.__ready === true"));
for (const item of list.split(",")) {
  const [s, f] = item.split("@");
  if (s.startsWith("nav:")) await ev(`window.__story.navTo("${s.slice(4)}"); 1`);
  else if (s === "toc") await ev(`document.querySelector(".toc-btn").click(); 1`);
  else if (s.startsWith("tocgo:")) await ev(`document.querySelector('.toc a[data-go="${s.slice(6)}"]').click(); 1`);
  else if (s === "stay") await ev("1");
  else if (s.startsWith("railhover:")) { const r = await ev(`(() => { const b = document.querySelector('.rail a[data-go="${s.slice(10)}"] .rail-d').getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; })()`); await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: r[0], y: r[1] }); }
  else if (f) await ev(`(() => { const r = document.querySelector('[data-step="${s}"]').getBoundingClientRect(); window.scrollTo(0, scrollY + r.top + ${f} * r.height - innerHeight / 2); return 1; })()`);
  else await ev(`document.querySelector('[data-step="${s}"]').scrollIntoView({ block: "center" }); 1`);
  await sleep(3200);
  const shot = await send("Page.captureScreenshot", { format: "png" });
  writeFileSync(join(outdir, `${process.env.PREFIX || ""}${lang}_${s.replace(":", "-")}${f ? "_" + f : ""}.png`), Buffer.from(shot.data, "base64"));
  console.log(item, await ev("window.__story.step"));
}
ws.close(); chrome.kill(); process.exit(0);
