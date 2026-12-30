/* Campi Flegrei: a scrolling story in English and Italian. One set of dots moves from the map, under the ground and on to each chart.
   Map, 3D and side view are one camera at different angles, so the moves between them are true rotations.
   Data: data.json. Words: story-text.js. */
(async function () {
  const C = {
    ink: "#2B2228", sec: "#6B5F66", rule: "#DDD0D3", divider: "#EFE6E8", surface: "#FBF7F4", paper: "#FFFFFF",
    note: "#E2A600", quake: "#8E1F42", rain: "#3D7DB8", warm: "#B5802A", sand: "#E8BCCB", sandLine: "#C88BA1", grey: "#BFB3B8", coast: "#ADA0A5",
    halo: "rgba(251,247,244,0.92)", ring: "rgba(255,255,255,0.85)",
  };
  // ---------- language ----------
  const TXT = window.STORY_TEXT;
  // Italian unless the reader has picked English: a click, or ?lang= in the address, saves the choice for the other pages
  // the language choice is kept in localStorage when the browser allows it, and in the address
  const store = { get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* storage blocked */ } } };
  const Q = new URLSearchParams(location.search).get("lang");
  if (Q === "it" || Q === "en") store.set("falanghina-lang", Q);
  let LANG = Q || store.get("falanghina-lang") || "it";
  if (!TXT[LANG]) LANG = "it";
  const TOUCH = matchMedia("(hover: none)").matches; // phones and tablets: there is no hover, so a tap shows the details
  const touchKey = (k) => (innerWidth > 860 && TXT[LANG][k + "TouchWide"] !== undefined ? k + "TouchWide" : k + "Touch"); // the contents menu shows up to 860 px, the side markers above
  const T = (k, vars) => { let s = (TOUCH ? TXT[LANG][touchKey(k)] ?? TXT.en[touchKey(k)] : undefined) ?? TXT[LANG][k] ?? TXT.en[k] ?? k; if (vars && typeof s === "string") s = s.replace(/\{(\w+)\}/g, (_, v) => vars[v]); return s; };
  const NUM = {
    en: d3.formatLocale({ decimal: ".", thousands: ",", grouping: [3], currency: ["", ""] }),
    it: d3.formatLocale({ decimal: ",", thousands: ".", grouping: [3], currency: ["", ""] }),
  };
  const TIME = {
    en: d3.timeFormatLocale({ dateTime: "%x, %X", date: "%-m/%-d/%Y", time: "%-I:%M:%S %p", periods: ["AM", "PM"],
      days: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], shortDays: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
      months: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
      shortMonths: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] }),
    it: d3.timeFormatLocale({ dateTime: "%A %e %B %Y, %X", date: "%d/%m/%Y", time: "%H:%M:%S", periods: ["AM", "PM"],
      days: ["domenica", "lunedì", "martedì", "mercoledì", "giovedì", "venerdì", "sabato"], shortDays: ["dom", "lun", "mar", "mer", "gio", "ven", "sab"],
      months: ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"],
      shortMonths: ["gen", "feb", "mar", "apr", "mag", "giu", "lug", "ago", "set", "ott", "nov", "dic"] }),
  };
  const f1 = (v) => NUM[LANG].format(".1f")(v), fInt = (v) => NUM[LANG].format(",")(v), fKm = (v) => NUM[LANG].format(".1~f")(v);
  const fmtDay = (d) => TIME[LANG].utcFormat("%-d %b %Y")(d), fmtDayShort = (d) => TIME[LANG].utcFormat("%-d %b")(d), fmtTime = (d) => TIME[LANG].utcFormat("%-d %b %Y, %H:%M")(toLocal(d)) + (LANG === "it" ? " ora italiana" : " Italian time");
  const signed = (v) => (Math.abs(v) < 0.05 ? "" : v > 0 ? "+" : "−") + f1(Math.abs(v)); // no sign on a value that rounds to zero

  const DATA = await (await fetch("data.json?v=1798661029")).json();
  const $ = (id) => document.getElementById(id);
  const T0 = Date.UTC(2000, 0, 1);
  const toDate = (m) => new Date(T0 + m * 60000);
  const dayDate = (d) => new Date(T0 + d * 86400000);
  // Italian time. The weather comes in daily totals for Europe/Rome, so quake days, and the times shown, are Italian too:
  // UTC+1, and UTC+2 from the last Sunday of March to the last Sunday of October at 01:00 UTC (the EU rule, which covers all the years here)
  const DST = new Map();
  const romeOff = (m) => {
    const ms = T0 + m * 60000, y = new Date(ms).getUTCFullYear(); let r = DST.get(y);
    if (!r) { const last = (mo) => { const e = new Date(Date.UTC(y, mo + 1, 0)); return Date.UTC(y, mo, e.getUTCDate() - e.getUTCDay(), 1); }; r = [last(2), last(9)]; DST.set(y, r); }
    return ms >= r[0] && ms < r[1] ? 120 : 60;
  };
  const localDay = (m) => Math.floor((m + romeOff(m)) / 1440);
  const toLocal = (d) => new Date(+d + romeOff((+d - T0) / 60000) * 60000);
  const dateToDay = (s) => Math.round((Date.parse(s + "T00:00:00Z") - T0) / 86400000);
  const DPR = window.devicePixelRatio || 1, rad = Math.PI / 180;
  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  const diamondD = (x, y, h) => `M${x},${y - h}L${x + h},${y}L${x},${y + h}L${x - h},${y}Z`;
  const tip = $("tip");
  function showTip(e, html) {
    tip.innerHTML = html; tip.style.display = "block";
    const r = tip.getBoundingClientRect(); let x = e.clientX + 14, y = e.clientY + 14;
    if (x + r.width > innerWidth - 8) x = e.clientX - r.width - 14;
    if (y + r.height > innerHeight - 8) y = e.clientY - r.height - 14;
    tip.style.left = x + "px"; tip.style.top = y + "px";
  }
  const hideTip = () => { tip.style.display = "none"; };

  // ---------- data ----------
  const KX = 84.2, KY = 111.2, RITE = [40.8213, 14.1212];
  const DEPK = DATA.depUnit === "m" ? 1000 : 100; // depths are stored in metres (scripts/add_precision.py)
  const ZB = DATA.zones.bounds;
  const azOf = (x, y) => (Math.atan2(x, y) * 180 / Math.PI + 360) % 360;
  const zoneOf = (x, y) => {
    const az = azOf(x, y);
    for (let i = 0; i < 3; i++) { const lo = ZB[(i + 2) % 3], hi = ZB[i]; if (lo < hi ? az >= lo && az < hi : az >= lo || az < hi) return i; }
    return 0;
  };
  function decode(c) {
    const ev = {
      n: c.t.length, t: Int32Array.from(c.t), day: Int32Array.from(c.t, localDay),
      lat: Float64Array.from(c.lat, (v) => v / 1e4), lon: Float64Array.from(c.lon, (v) => v / 1e4),
      dep: Float32Array.from(c.dep, (v) => v / DEPK), mag: Float32Array.from(c.mag, (v) => v / 100),
      d0: dateToDay(c.start), d1: dateToDay(c.end),
    };
    ev.x = Float32Array.from(ev.lon, (v) => (v - RITE[1]) * KX); ev.y = Float32Array.from(ev.lat, (v) => (v - RITE[0]) * KY);
    ev.z = Int8Array.from(ev.x, (v, i) => zoneOf(v, ev.y[i]));
    return ev;
  }
  const TAN = decode(DATA.catalogues.tan), ING = decode(DATA.catalogues.ingv);
  const rainA = Float64Array.from(DATA.weather.rain, (v) => v / 10), tanomA = Float64Array.from(DATA.weather.tanom, (v) => v / 100), NDAY = rainA.length;
  const prefix = (a) => { const p = new Float64Array(a.length + 1); for (let i = 0; i < a.length; i++) p[i + 1] = p[i] + a[i]; return p; };
  const preRain = prefix(rainA), preTemp = prefix(tanomA);
  const win = (pre, d, a, b) => (d - b < 0 || d - a >= NDAY) ? NaN : pre[d - a + 1] - pre[d - b];

  // the dots: every quake of magnitude 0 or more in the detailed catalogue
  const P = []; for (let i = 0; i < TAN.n; i++) if (TAN.mag[i] >= 0) P.push(i);
  const N = P.length;
  const jit = Float32Array.from({ length: N }, () => (Math.random() - 0.5) * 0.09);
  // the diamonds, kind "md": magnitude 3 or more on the Osservatorio Vesuviano's scale,
  // placed where the detailed catalogue located them while it runs. Kind "ml": the detailed catalogue's own, for the size chart.
  const Y2024 = (Date.UTC(2024, 0, 1) - T0) / 60000, D = [];
  const add = (kind, E, k, t, day, mag, src) => D.push({ kind, t, day, mag, x: E.x[k], y: E.y[k], dep: E.dep[k], z: E.z[k], src });
  // which detailed-catalogue quake each of the Observatory's is: matched once, at full time precision, by scripts/add_precision.py.
  // A quake without a match (none, or two close candidates) keeps the location the Observatory gave it.
  const MATCH = { ov: new Map(DATA.match ? DATA.match.ov : []), ingv: new Map(DATA.match ? DATA.match.ingv : []) };
  // the Observatory's magnitudes throughout: its own catalogue for 2022 and 2023, the INGV event service from 2024
  const OV = decode(DATA.ov);
  const addOV = (E, j, m) => {
    const loc = m.get(j);
    add("md", loc === undefined ? E : TAN, loc === undefined ? j : loc, E.t[j], E.day[j], E.mag[j], "srcOV");
  };
  for (let j = 0; j < OV.n; j++) if (OV.mag[j] >= 3 && OV.t[j] < Y2024) addOV(OV, j, MATCH.ov);
  for (let j = 0; j < ING.n; j++) if (ING.mag[j] >= 3 && ING.t[j] >= Y2024) addOV(ING, j, MATCH.ingv);
  for (const i of P) if (TAN.mag[i] >= 3) add("ml", TAN, i, TAN.t[i], TAN.day[i], TAN.mag[i], "srcTan");
  D.sort((a, b) => a.mag - b.mag);
  const NQ = D.length;
  D.forEach((q) => { q.late = q.kind === "md" && q.day > TAN.d1; }); // after the detailed catalogue ends
  // the largest quake so far, labelled in the views that show depth
  const BIG = D.reduce((b, q, k) => (q.kind === "md" && (b < 0 || q.mag >= D[b].mag) ? k : b), -1);
  const BIG_STEPS = new Set(["under", "slice", "shape", "column", "side", "size", "time"]);

  // ---------- the ring: for each 30° of direction from the harbour, the middle of the quakes 1.5 to 3.6 km out ----------
  const RING = (() => {
    const bins = Array.from({ length: 12 }, () => ({ x: [], y: [], d: [] }));
    for (const i of P) {
      const r = Math.hypot(TAN.x[i], TAN.y[i]); if (r < 1.5 || r >= 3.6 || TAN.dep[i] >= 3.8) continue;
      const b = bins[Math.min(11, Math.floor(azOf(TAN.x[i], TAN.y[i]) / 30))]; b.x.push(TAN.x[i]); b.y.push(TAN.y[i]); b.d.push(TAN.dep[i]);
    }
    return bins.map((b) => ({ n: b.x.length, x: d3.median(b.x), y: d3.median(b.y), d: d3.median(b.d), top: d3.quantile(b.d, 0.05) }));
  })();
  // the gap: the direction along the ring with the fewest quakes (towards Monte Nuovo)
  const GAPK = d3.minIndex(RING, (p) => p.n), RINGN = d3.sum(RING, (p) => p.n);
  const ringDiam = d3.mean(d3.range(6), (k) => Math.hypot(RING[k].x - RING[k + 6].x, RING[k].y - RING[k + 6].y));
  // the direction far shallower than the rest is the column under Solfatara; the ring itself is a tilted plane through the others
  const colK = d3.minIndex(RING, (p) => p.d);
  const PLANE = (() => {
    const pts = RING.filter((p, k) => k !== colK), A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], v = [0, 0, 0];
    for (const p of pts) { const r = [1, p.x, p.y]; for (let i = 0; i < 3; i++) { v[i] += r[i] * p.d; for (let j = 0; j < 3; j++) A[i][j] += r[i] * r[j]; } }
    const det = (m) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
    const D0 = det(A), c = [0, 1, 2].map((i) => det(A.map((row, r) => row.map((x, j) => (j === i ? v[r] : x)))) / D0);
    return (x, y) => c[0] + c[1] * x + c[2] * y;
  })();
  const RING3 = RING.map((p) => ({ x: p.x, y: p.y, d: PLANE(p.x, p.y) }));
  const northK = d3.maxIndex(RING3, (p) => p.y), southK = d3.minIndex(RING3, (p) => p.y);

  // ---------- facts used in the text, formatted in the reader's language when filled ----------
  const F = {};
  (() => {
    let ring = 0; const zn = [0, 0, 0], zd = [[], [], []], h22 = [], h24 = [];
    const a22 = dateToDay("2022-01-01"), b22 = dateToDay("2022-07-01"), a24 = dateToDay("2024-07-01"), b24 = dateToDay("2025-01-01");
    const y22 = [dateToDay("2022-01-01"), dateToDay("2023-01-01")], y24 = [dateToDay("2024-01-01"), dateToDay("2025-01-01")];
    let below4 = 0, sN = 0, sK = 0, dN = 0, dK = 0, sNE = 0, deep = 0, dN2 = 0, cN = 0, w22 = 0, w24 = 0; const layer = new Array(8).fill(0);
    for (const i of P) {
      const r = Math.hypot(TAN.x[i], TAN.y[i]), dep = TAN.dep[i], day = TAN.day[i];
      zn[TAN.z[i]]++; zd[TAN.z[i]].push(dep);
      if (day >= a22 && day < b22) h22.push(dep); if (day >= a24 && day < b24) h24.push(dep);
      if (TAN.z[i] === 2) { if (day >= y22[0] && day < y22[1]) w22++; if (day >= y24[0] && day < y24[1]) w24++; }
      if (dep < 1.5) { sN++; if (TAN.mag[i] >= 3) sK++; if (TAN.z[i] === 0) sNE++; } else { dN++; if (TAN.mag[i] >= 3) dK++; }
      if (dep >= 3.7) deep++; if (dep > 2) { dN2++; if (r < 1) cN++; }
      if (dep < 4) layer[Math.floor(dep / 0.5)]++; else below4++;
    }
    const big = D.filter((q) => q.kind === "md" && q.mag >= 4), mjj = big.filter((q) => { const m = dayDate(q.day).getUTCMonth(); return m >= 4 && m <= 6; });
    // the yearly average temperature by period, for the temperature card
    const tYear = (a, b) => d3.mean(DATA.annual.years.map((y, k) => (y >= a && y <= b ? DATA.annual.temp[k] : NaN)).filter((v) => !isNaN(v)));
    Object.assign(F, { below4, zn, zmed: zd.map((a) => d3.median(a)), dep22: d3.median(h22), dep24: d3.median(h24), sN, sK, dN, dK, sNE, deep, dN2, cN, layer, n4: big.length, n4s: mjj.length, w22, w24, t70: tYear(1970, 1979), t20: tYear(2020, 2025) });
  })();
  let SLAB = 0; // top of the lit layer in the slice step, km
  const FILLS = {
    nAll: () => fInt(N), nNeg: () => fInt(TAN.n - N), gapN: () => fInt(RING[GAPK].n), ringN: () => fInt(RINGN), ringD: () => fInt(Math.round(ringDiam)) + " km",
    n_ne: () => fInt(F.zn[0]), n_e: () => fInt(F.zn[1]), n_w: () => fInt(F.zn[2]),
    d_ne: () => f1(F.zmed[0]) + " km", d_e: () => f1(F.zmed[1]) + " km", d_w: () => f1(F.zmed[2]) + " km",
    ringTop: () => f1(RING3[northK].d) + " km", ringBot: () => f1(RING3[southK].d) + " km", colTop: () => f1(RING[colK].top) + " km", dN2: () => fInt(F.dN2), cN: () => fInt(F.cN),
    deep: () => fInt(F.deep), shallowNE: () => Math.round(100 * F.sNE / F.sN) + "%",
    sN: () => fInt(F.sN), sK: () => fInt(F.sK), dN: () => fInt(F.dN), dK: () => fInt(F.dK), ratio: () => Math.round((F.dK / F.dN) / (F.sK / F.sN)),
    dep22: () => f1(F.dep22) + " km", dep24: () => f1(F.dep24) + " km", n4: () => F.n4, n4s: () => F.n4s,
    sqN: () => (SQ ? SQ.pos.size : ""), below4: () => fInt(F.below4), sqR: () => (SQ ? SQ.wet : ""), sqL: () => (SQ ? SQ.dry : ""), sqM: () => (SQ && SQ.mid ? T("sqMid", { n: SQ.mid }) : ""),
    w22: () => fInt(F.w22), w24: () => fInt(F.w24),
    rainMar: () => fInt(Math.round(win(preRain, dateToDay("2025-03-13"), 1, 30))) + " mm", rainJun: () => fInt(Math.round(win(preRain, dateToDay("2025-06-30"), 1, 30))) + " mm",
    t70: () => f1(F.t70) + " °C", t20: () => f1(F.t20) + " °C",
    d4N: () => fInt(daysData().qs.length), dWet: () => fInt(daysData().wetN), dExp: () => fInt(Math.round(daysData().base * daysData().qs.length)), dBase: () => Math.round(daysData().base * 100) + "%",
    q8384: () => fInt(DATA.annual.q3[DATA.annual.years.indexOf(1983)] + DATA.annual.q3[DATA.annual.years.indexOf(1984)]), q25: () => fInt(DATA.annual.q3[DATA.annual.years.indexOf(2025)]),
    youngW: () => fInt(Math.round(d3.max(RIM.young, (p) => p[0]) - d3.min(RIM.young, (p) => p[0]))) + " km",
    slab: () => T("slab", { a: fKm(SLAB), b: fKm(SLAB + 0.5), n: fInt(F.layer[Math.round(SLAB / 0.5)]) }),
  };
  const fill = (key) => document.querySelectorAll(`[data-fill="${key}"]`).forEach((el) => { el.innerHTML = FILLS[key](); });
  function applyText() {
    document.documentElement.lang = LANG; document.title = T("title");
    document.querySelectorAll("[data-i18n]").forEach((el) => { el.innerHTML = T(el.dataset.i18n); });
    for (const k in FILLS) fill(k);
    buildToc();
    document.querySelectorAll(".lang button").forEach((b) => { b.classList.toggle("on", b.dataset.lang === LANG); b.setAttribute("aria-pressed", String(b.dataset.lang === LANG)); });
    document.querySelectorAll(".step").forEach((s) => s.classList.toggle("active", s.dataset.step === step));
    markChapter(step);
  }

  const TOC = [["ch_map", ["intro", "ring", "caldera", "ne", "east", "west"]], ["ch_under", ["under", "slice", "shape", "column", "core", "side"]], ["ch_time", ["size", "time"]], ["ch_weather", ["calendar", "square", "annual", "tannual", "days"]]];
  const tocBtn = document.querySelector(".toc-btn"), tocEl = document.getElementById("toc");
  function buildToc() {
    if (!tocEl) return;
    tocEl.innerHTML = TOC.map(([ch, list]) => `<div class="toc-group"><p class="toc-ch">${T(ch)}</p>${list.map((k) => `<a href="#${k}" data-go="${k}">${T("t_" + k)}</a>`).join("")}</div>`).join("")
      + `<p class="toc-more"><a href="explore.html">${T("nav_explore")}</a><a href="research.html">${T("nav_research")}</a></p>`;
    // the rail at the side: one diamond per step, a wider gap between chapters, the title when you point at it
    const rail = document.querySelector(".rail");
    if (rail) rail.innerHTML = TOC.map(([, list]) => list.map((k, j) => `<a href="#${k}" data-go="${k}" class="${j ? "" : "rail-first"}" aria-label="${T("t_" + k)}"><span class="rail-d"></span><span class="rail-t">${T("t_" + k)}</span></a>`).join("")).join("");
    document.querySelectorAll(".toc a[data-go], .rail a[data-go]").forEach((a) => a.addEventListener("click", (e) => { e.preventDefault(); closeToc(); navTo(a.dataset.go); if (e.detail) a.blur(); })); // a mouse click leaves no title showing
    if (step) markChapter(step);
  }
  const closeToc = () => { if (tocEl) { tocEl.hidden = true; tocBtn.setAttribute("aria-expanded", "false"); } };
  if (tocBtn) {
    tocBtn.addEventListener("click", (e) => { e.stopPropagation(); const open = tocEl.hidden; tocEl.hidden = !open; tocBtn.setAttribute("aria-expanded", String(open)); });
    document.addEventListener("click", (e) => { if (!tocEl.hidden && !tocEl.contains(e.target)) closeToc(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeToc(); });
  }
  var STEPS_READY = false;
  function markChapter(name) {
    const c = ({ intro: "intro", ring: "intro", caldera: "intro", ne: "intro", east: "intro", west: "intro", under: "under", slice: "under", shape: "under", column: "under", core: "under", side: "under", size: "size", time: "size", calendar: "calendar", square: "calendar", annual: "calendar", tannual: "calendar", days: "calendar" })[name];
    document.querySelectorAll(".chapters a").forEach((a) => a.classList.toggle("on", a.dataset.go === c));
    document.querySelectorAll(".toc a[data-go], .rail a[data-go]").forEach((a) => { a.classList.toggle("on", a.dataset.go === name); if (a.dataset.go === name) a.setAttribute("aria-current", "step"); else a.removeAttribute("aria-current"); });
    // each step has its own address, so a link opens on that view
    if (step && STEPS_READY) history.replaceState(null, "", location.pathname + location.search + (name === "intro" ? "" : "#" + name));
  }

  // ---------- the stage ----------
  const stage = $("stage"), canvas = $("dots"), ctx = canvas.getContext("2d"), ann = d3.select("#ann"), annBack = d3.select("#annBack"), smap = $("smap");
  let W = 0, H = 0, PHONE = false; // PHONE: the one-column layout of story.css (up to 860 px), where the card covers the lower part of the screen
  let OFFLINE = false;
  async function pickStyle() {
    const url = "https://tiles.openfreemap.org/styles/positron";
    try { const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), 6000); const r = await fetch(url, { signal: ctl.signal }); clearTimeout(to); if (r.ok) return url; } catch (e) { /* offline */ }
    OFFLINE = true;
    return { version: 8, sources: {}, layers: [{ id: "bg", type: "background", paint: { "background-color": "#F3EEEC" } }] };
  }
  const BOUNDS = [[14.06, 40.785], [14.19, 40.858]];
  // on phones the card covers the lower half, so the map is framed tighter, in the space above it
  const BOUNDS_PHONE = [[14.08, 40.79], [14.185, 40.85]];
  const fitMap = () => (PHONE ? map.fitBounds(BOUNDS_PHONE, { padding: { top: 16, bottom: Math.round(H * 0.45), left: 10, right: 10 }, animate: false }) : map.fitBounds(BOUNDS, { padding: 40, animate: false }));
  // Without WebGL MapLibre cannot start. The story then uses a fixed Web Mercator frame fitted to the same bounds,
  // and draws its own coastline (the OFFLINE path), so every step still works.
  function flatMap() {
    let fit = { s: 1, ox: 0, oy: 0 };
    return {
      resize() {}, on(ev, fn) { if (ev === "load") setTimeout(fn, 0); },
      fitBounds(b, o) {
        const p = typeof o.padding === "number" ? { top: o.padding, bottom: o.padding, left: o.padding, right: o.padding } : o.padding;
        const x0 = mercX(b[0][0]), x1 = mercX(b[1][0]), y0 = mercY(b[1][1]), y1 = mercY(b[0][1]);
        const w = W - p.left - p.right, h = H - p.top - p.bottom, s = Math.min(w / (x1 - x0), h / (y1 - y0));
        fit = { s, ox: p.left + (w - s * (x1 - x0)) / 2 - s * x0, oy: p.top + (h - s * (y1 - y0)) / 2 - s * y0 };
      },
      project: ([lon, lat]) => ({ x: fit.ox + fit.s * mercX(lon), y: fit.oy + fit.s * mercY(lat) }),
    };
  }
  let map;
  try { map = new maplibregl.Map({ container: "smap", style: await pickStyle(), bounds: BOUNDS, fitBoundsOptions: { padding: 40 }, interactive: false, attributionControl: { compact: true } }); }
  catch (err) { console.warn("no WebGL, plain map:", err.message); OFFLINE = true; map = flatMap(); }
  const mercX = (lon) => (lon + 180) / 360;
  const mercY = (lat) => { const s = Math.sin(lat * Math.PI / 180); return 0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI); };
  let PJ = null;
  function setProjection() {
    const A = map.project([14.0, 40.75]), B = map.project([14.25, 40.9]);
    const ax = mercX(14.0), ay = mercY(40.75), sx = (B.x - A.x) / (mercX(14.25) - ax), sy = (B.y - A.y) / (mercY(40.9) - ay);
    PJ = (lon, lat) => [A.x + (mercX(lon) - ax) * sx, A.y + (mercY(lat) - ay) * sy];
  }
  const PKm = (x, y) => PJ(RITE[1] + x / KX, RITE[0] + y / KY);
  function size() {
    W = stage.clientWidth; H = stage.clientHeight; PHONE = matchMedia("(max-width: 860px)").matches;
    canvas.width = W * DPR; canvas.height = H * DPR; canvas.style.width = W + "px"; canvas.style.height = H + "px";
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ann.attr("width", W).attr("height", H); annBack.attr("width", W).attr("height", H);
    map.resize(); fitMap(); setProjection();
  }

  // ---------- the camera: x east, y north, d depth, all in km from Pozzuoli harbour ----------
  // yaw turns the ground, pitch tips it (0 = from above, 90 = from the side); world point t sits at screen (ox, oy)
  function camTop() { const [ox, oy] = PJ(RITE[1], RITE[0]); return { yaw: 0, pitch: 0, s: PKm(1, 0)[0] - ox, ox, oy, tx: 0, ty: 0, td: 0 }; }
  // on phones the cards cover the lower half of the screen, so the 3D views sit higher and shrink to fit the width
  function fitW(cam) {
    if (!PHONE) return cam;
    cam = { ...cam, oy: Math.min(cam.oy, H * 0.3) };
    const pad = 84, right = 16, pr = projector({ ...cam, s: 1, ox: 0, oy: 0 }), o = [0, 0];
    let lo = Infinity, hi = -Infinity;
    for (const [x, y] of CORNERS) { pr(x, y, 0, o); lo = Math.min(lo, o[0]); hi = Math.max(hi, o[0]); }
    if (cam.ox + cam.s * lo >= pad && cam.ox + cam.s * hi <= W - right) return cam;
    const s = Math.min(cam.s, (W - pad - right) / (hi - lo));
    return { ...cam, s, ox: pad - s * lo + Math.max(0, W - pad - right - s * (hi - lo)) / 2 };
  }
  const CAMS = {
    under: () => fitW({ yaw: 28, pitch: 60, s: Math.min(W / 11.6, H / 8.4), ox: W * 0.52, oy: H * 0.42, tx: 0.3, ty: -0.2, td: 1.8 }),
    slice: () => fitW({ yaw: 18, pitch: 44, s: Math.min(W / 11.6, H / 9), ox: W * 0.52, oy: H * 0.42, tx: 0.3, ty: -0.2, td: 2 }),
    shape: () => fitW({ yaw: -78, pitch: 70, s: Math.min(W / 9.6, H / 7.4), ox: W * 0.5, oy: H * 0.44, tx: 0.2, ty: -0.2, td: 2.2 }),
    core: () => fitW({ yaw: -30, pitch: 32, s: Math.min(W / 9.6, H / 7.6), ox: W * 0.5, oy: H * 0.36, tx: 0.2, ty: -0.3, td: 2.4 }),
    side: () => fitW({ yaw: 0, pitch: 90, s: Math.min((W - 170) / 8.4, (H - 230) / 4.4), ox: W * 0.5 + 40, oy: 120, tx: 0, ty: 0, td: 0 }),
    // the map from above, zoomed out to both caldera rims; on phones in the space above the card
    caldera: () => {
      const x0 = -6.9, x1 = 8.6, y0 = -5.2, y1 = 9.0, top = 40, bot = PHONE ? H * 0.47 : 30, side = 24;
      const s = Math.min((W - 2 * side) / (x1 - x0), (H - top - bot) / (y1 - y0));
      return { yaw: 0, pitch: 0, s, ox: W / 2, oy: top + (H - top - bot) / 2, tx: (x0 + x1) / 2, ty: (y0 + y1) / 2, td: 0 };
    },
  };
  function projector(cam) {
    const cy = Math.cos(cam.yaw * rad), sy = Math.sin(cam.yaw * rad), cp = Math.cos(cam.pitch * rad), sp = Math.sin(cam.pitch * rad);
    return (x, y, d, out) => {
      x -= cam.tx; y -= cam.ty; const h = cam.td - d;
      out[0] = cam.ox + cam.s * (x * cy - y * sy); out[1] = cam.oy - cam.s * ((x * sy + y * cy) * cp + h * sp); return out;
    };
  }
  const yawGap = (a, b) => ((b - a + 540) % 360) - 180;
  function lerpCam(a, b, u) { const o = {}; for (const k in a) o[k] = a[k] + (b[k] - a[k]) * u; o.yaw = a.yaw + yawGap(a.yaw, b.yaw) * u; return o; }
  // the basemap shows only when the camera is at the map's own angle and scale
  function mapOp(cam) {
    const t = camTop();
    return clamp01(1 - cam.pitch / 9) * clamp01(1 - Math.abs(yawGap(cam.yaw, 0)) / 5) * clamp01(1 - Math.abs(cam.s / t.s - 1) * 5) * clamp01(1 - Math.hypot(cam.ox - t.ox, cam.oy - t.oy) / 60);
  }

  // ---------- the ground: a box at the surface, the coast, a depth ruler at the box's left corner ----------
  const BOX = { x0: -3.9, x1: 3.9, y0: -3.5, y1: 3.1 };
  const CORNERS = [[BOX.x0, BOX.y0], [BOX.x1, BOX.y0], [BOX.x1, BOX.y1], [BOX.x0, BOX.y1]];
  let RULER = CORNERS[3];
  const leftCorner = (cam) => { const pr = projector(cam), o = [0, 0]; let best = null, bx = Infinity; for (const c of CORNERS) { pr(c[0], c[1], 0, o); if (o[0] < bx - 0.5) { bx = o[0]; best = c; } } return best; };
  const COAST = [];
  for (const c of DATA.coast) {
    let run = [];
    for (let k = 0; k < c.length; k += 2) {
      const x = c[k] / 100, y = c[k + 1] / 100;
      if (x >= BOX.x0 && x <= BOX.x1 && y >= BOX.y0 && y <= BOX.y1) run.push([x, y]); else { if (run.length > 1) COAST.push(run); run = []; }
    }
    if (run.length > 1) COAST.push(run);
  }
  const COAST_ALL = DATA.coast.map((c) => { const run = []; for (let k = 0; k < c.length; k += 2) run.push([c[k] / 100, c[k + 1] / 100]); return run; });
  // the caldera rims, parts on land only (Vitale and Isaia 2014, traced from the map in Sparice and others 2024): young = 15,000 years ago, old = 39,000
  const RIM = {};
  for (const k of ["young", "old"]) { const c = DATA.rims[k], run = []; for (let j = 0; j < c.length; j += 2) run.push([c[j] / 100, c[j + 1] / 100]); RIM[k] = run; }
  const NAPLES = [(14.2681 - RITE[1]) * KX, (40.8518 - RITE[0]) * KY];
  function drawCaldera(cam, a) {
    if (a < 0.02) return;
    const pr = projector(cam), o = [0, 0];
    const path = (run) => { ctx.beginPath(); run.forEach(([x, y], k) => { pr(x, y, 0, o); k ? ctx.lineTo(o[0], o[1]) : ctx.moveTo(o[0], o[1]); }); };
    ctx.save(); ctx.globalAlpha = a; ctx.lineJoin = "round"; ctx.lineCap = "round";
    ctx.strokeStyle = C.coast; ctx.lineWidth = 1.4; for (const run of COAST_ALL) { path(run); ctx.stroke(); }
    // the ring of quakes, as on the map before
    const ring = RING.map((p) => pr(p.x, p.y, 0, [0, 0])), line = d3.line().curve(d3.curveCatmullRomClosed.alpha(0.5)).context(ctx);
    ctx.beginPath(); line(ring); ctx.strokeStyle = C.ring; ctx.lineWidth = 6; ctx.stroke();
    ctx.beginPath(); line(ring); ctx.strokeStyle = C.ink; ctx.lineWidth = 2.4; ctx.stroke();
    // the two rims: long dashes for the younger, dots for the older, each named along its northern edge
    for (const [k, dash, key, below] of [["young", [9, 6], "rimYoung", true], ["old", [1, 6], "rimOld", false]]) {
      ctx.setLineDash(dash); ctx.lineWidth = k === "old" ? 2.6 : 2; ctx.strokeStyle = C.ink; path(RIM[k]); ctx.stroke(); ctx.setLineDash([]);
      // centred on the flat northern stretch, below the line for the inner rim and above it for the outer one
      const top = d3.max(RIM[k], (p) => p[1]), along = RIM[k].filter((p) => p[1] > top - 0.4), mx = (d3.min(along, (p) => p[0]) + d3.max(along, (p) => p[0])) / 2;
      // a label wider than that stretch breaks after its comma onto a second line
      ctx.font = FONT; ctx.textBaseline = "middle";
      const span = pr(d3.max(along, (p) => p[0]), top, 0, [0, 0])[0] - pr(d3.min(along, (p) => p[0]), top, 0, [0, 0])[0], text = T(key);
      const lines = ctx.measureText(text).width > span + 30 ? text.split(/(?<=,) /) : [text];
      pr(mx, top, 0, o);
      lines.forEach((t, j) => haloText(t, o[0], o[1] + (below ? 20 + 15 * j : -14 - 15 * (lines.length - 1 - j)), "center", C.ink, C.halo));
    }
    ctx.font = FONT; ctx.textBaseline = "middle";
    // the bay, the harbour, and Naples off to the east
    pr(-0.2, -3.6, 0, o); ctx.font = "italic " + FONT; haloText(T("bay"), o[0], o[1], "center", C.sec, C.halo); ctx.font = FONT;
    pr(0, 0, 0, o); const h = 4;
    ctx.beginPath(); ctx.moveTo(o[0], o[1] - h); ctx.lineTo(o[0] + h, o[1]); ctx.lineTo(o[0], o[1] + h); ctx.lineTo(o[0] - h, o[1]); ctx.closePath();
    ctx.fillStyle = C.surface; ctx.fill(); ctx.strokeStyle = C.ink; ctx.lineWidth = 1.3; ctx.stroke();
    haloText(T("harbour"), o[0] + 8, o[1], "left", C.ink, C.halo);
    pr(NAPLES[0], NAPLES[1], 0, o);
    if (o[0] < W - 12) haloText(T("naples"), o[0], o[1], "center", C.sec, C.halo);
    else haloText(T("naples") + " →", W - 12, o[1], "right", C.sec, C.halo);
    ctx.restore();
  }
  const PLACES = DATA.places.map((p) => ({ name: p.name, x: (p.lon - RITE[1]) * KX, y: (p.lat - RITE[0]) * KY }));
  const placeName = (n) => (n === "Pozzuoli harbour" ? T("harbour") : n);
  const FONT = "12.5px 'IBM Plex Sans', system-ui, sans-serif";
  function haloText(text, x, y, align = "left", color = C.ink, haloCol = C.halo) {
    ctx.textAlign = align; ctx.lineWidth = 4; ctx.lineJoin = "round"; ctx.strokeStyle = haloCol; ctx.strokeText(text, x, y); ctx.fillStyle = color; ctx.fillText(text, x, y);
  }
  function polyAt(pr, d, o) { ctx.beginPath(); CORNERS.forEach(([x, y], k) => { pr(x, y, d, o); k ? ctx.lineTo(o[0], o[1]) : ctx.moveTo(o[0], o[1]); }); ctx.closePath(); }
  function drawGround(cam, a, slabA) {
    const pr = projector(cam), o = [0, 0];
    ctx.save(); ctx.lineJoin = "round";
    if (a > 0.02) {
      ctx.globalAlpha = a; ctx.strokeStyle = C.rule; ctx.lineWidth = 1; polyAt(pr, 0, o); ctx.stroke();
      ctx.strokeStyle = C.coast; ctx.lineWidth = 1.4; ctx.beginPath();
      for (const run of COAST) run.forEach(([x, y], k) => { pr(x, y, 0, o); k ? ctx.lineTo(o[0], o[1]) : ctx.moveTo(o[0], o[1]); });
      ctx.stroke();
    }
    if (slabA > 0.02) { // the lit layer, as a sheet at its middle depth
      ctx.globalAlpha = slabA * 0.35; ctx.fillStyle = C.sand; polyAt(pr, SLAB + 0.25, o); ctx.fill();
      ctx.globalAlpha = slabA * 0.8; ctx.strokeStyle = C.sandLine; ctx.lineWidth = 1; ctx.stroke();
    }
    ctx.restore();
  }
  function drawRuler(cam, a, slabA) {
    if (a < 0.02) return;
    if (TURNABLE.has(step) && projector(cam)(RULER[0], RULER[1], 0, [0, 0])[0] < 72) RULER = leftCorner(cam);
    const pr = projector(cam), o = [0, 0], [rx, ry] = RULER, top = pr(rx, ry, 0, [0, 0]), bot = pr(rx, ry, 4, [0, 0]);
    ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = C.ink; ctx.lineWidth = 1.3; ctx.font = FONT; ctx.textBaseline = "middle";
    ctx.beginPath(); ctx.moveTo(top[0], top[1]); ctx.lineTo(bot[0], bot[1]); ctx.stroke();
    if (slabA > 0.02) {
      const s0 = pr(rx, ry, SLAB, [0, 0]), s1 = pr(rx, ry, SLAB + 0.5, [0, 0]);
      ctx.globalAlpha = a * slabA; ctx.strokeStyle = C.quake; ctx.lineWidth = 6; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(s0[0], s0[1]); ctx.lineTo(s1[0], s1[1]); ctx.stroke();
      ctx.lineCap = "butt"; ctx.globalAlpha = a; ctx.strokeStyle = C.ink; ctx.lineWidth = 1.3;
    }
    for (let d = 0; d <= 4; d++) {
      pr(rx, ry, d, o); ctx.beginPath(); ctx.moveTo(o[0] - 5, o[1]); ctx.lineTo(o[0], o[1]); ctx.stroke();
      haloText(d === 0 ? T("surface") : T("km", { d }), o[0] - 9, o[1], "right", d === 0 || d === 4 ? C.ink : C.sec, C.halo);
      ctx.strokeStyle = C.ink; ctx.lineWidth = 1.3;
    }
    ctx.restore();
  }
  function drawPlaces(cam, a) {
    a *= clamp01((78 - cam.pitch) / 22); if (a < 0.02) return;
    const pr = projector(cam), o = [0, 0];
    ctx.save(); ctx.globalAlpha = a; ctx.font = FONT; ctx.textBaseline = "middle";
    for (const p of PLACES) {
      pr(p.x, p.y, 0, o); const h = 4;
      ctx.beginPath(); ctx.moveTo(o[0], o[1] - h); ctx.lineTo(o[0] + h, o[1]); ctx.lineTo(o[0], o[1] + h); ctx.lineTo(o[0] - h, o[1]); ctx.closePath();
      ctx.fillStyle = C.surface; ctx.fill(); ctx.strokeStyle = C.ink; ctx.lineWidth = 1.3; ctx.stroke();
      haloText(placeName(p.name), o[0] + 8, o[1]);
    }
    ctx.restore();
  }
  // the tilted ring traced through the quakes (R.ring), the column under Solfatara (R.col), the quiet cylinder under the harbour (R.core)
  function drawRing(cam, R) {
    if (R.ring < 0.02 && R.col < 0.02 && R.core < 0.02) return;
    const pr = projector(cam), o = [0, 0];
    ctx.save(); ctx.font = FONT; ctx.textBaseline = "middle"; ctx.lineJoin = "round";
    if (R.core > 0.02) {
      ctx.globalAlpha = R.core; ctx.setLineDash([4, 5]); ctx.strokeStyle = C.ink; ctx.lineWidth = 1.3;
      const top = pr(0, 0, 0, [0, 0]), c2 = pr(0, 0, 2, [0, 0]);
      ctx.beginPath(); ctx.moveTo(top[0], top[1]); ctx.lineTo(c2[0], c2[1]); ctx.stroke();
      for (const d of [2, 4]) { ctx.beginPath(); for (let j = 0; j <= 64; j++) { const t = (j / 64) * 2 * Math.PI; pr(Math.cos(t), Math.sin(t), d, o); j ? ctx.lineTo(o[0], o[1]) : ctx.moveTo(o[0], o[1]); } ctx.stroke(); }
      const cy = Math.cos(cam.yaw * rad), sy = Math.sin(cam.yaw * rad);
      for (const k of [1, -1]) { const p0 = pr(k * cy, -k * sy, 2, [0, 0]), p1 = pr(k * cy, -k * sy, 4, [0, 0]); ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.stroke(); }
      ctx.setLineDash([]);
      const lab = pr(-sy, -cy, 4, [0, 0]); haloText(T("coreLab", { n: fInt(F.cN) }), lab[0], lab[1] + 18, "center");
    }
    if (R.ring > 0.02) {
      const pts = RING3.map((p) => pr(p.x, p.y, p.d, [0, 0])), line = d3.line().curve(d3.curveCatmullRomClosed.alpha(0.5)).context(ctx);
      ctx.globalAlpha = R.ring;
      ctx.beginPath(); line(pts); ctx.strokeStyle = C.ring; ctx.lineWidth = 6; ctx.stroke();
      ctx.beginPath(); line(pts); ctx.strokeStyle = C.ink; ctx.lineWidth = 2.4; ctx.stroke();
      ctx.globalAlpha = clamp01((R.ring - 0.5) * 2);
      if (ctx.globalAlpha > 0.02) for (const [k, key] of [[northK, "ringTopLab"], [southK, "ringBotLab"]]) {
        const [x, y] = pts[k]; ctx.beginPath(); ctx.arc(x, y, 4.5, 0, 2 * Math.PI); ctx.fillStyle = C.surface; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = C.ink; ctx.stroke();
        const right = x >= cam.ox; haloText(T(key, { d: f1(RING3[k].d) + " km" }), x + (right ? 10 : -10), y, right ? "left" : "right");
      }
    }
    if (R.col > 0.02) {
      const col = RING[colK], c0 = pr(col.x, col.y, col.top, [0, 0]), c1 = pr(col.x, col.y, RING3[colK].d, [0, 0]);
      ctx.globalAlpha = R.col; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(c0[0], c0[1]); ctx.lineTo(c1[0], c1[1]);
      ctx.strokeStyle = C.ring; ctx.lineWidth = 6; ctx.stroke(); ctx.strokeStyle = C.ink; ctx.lineWidth = 2.4; ctx.stroke(); ctx.lineCap = "butt";
      haloText(T("columnLab"), c0[0], c0[1] - 14, "center");
    }
    ctx.restore();
  }

  // ---------- chart layouts (the steps that are not camera views) ----------
  // on phones the card covers the lower half of the screen, so the charts take the upper half
  const M = () => (PHONE ? { l: 70, r: 22, t: 66, b: Math.round(H * 0.56) } : { l: 84, r: 56, t: 70, b: 78 });
  const depthY = () => { const m = M(); return d3.scaleLinear().domain([0, 6]).range([m.t, H - m.b]); };
  const timeX = () => { const m = M(); return d3.scaleUtc().domain([Date.UTC(2022, 0, 1), Date.UTC(2027, 0, 1)]).range([m.l, W - m.r]); };
  const magX = () => { const m = M(); return d3.scaleLinear().domain([0, 4.8]).range([m.l, W - m.r]); };
  const dotR = (mag) => 1.1 + Math.max(0, mag) * 0.55;
  const diaH = (mag) => 3.2 + (mag - 3) * 3.2;

  function blank() { return { x: new Float32Array(N), y: new Float32Array(N), ab: new Float32Array(N), ag: new Float32Array(N), dx: new Float32Array(NQ), dy: new Float32Array(NQ), da: new Float32Array(NQ), map: 0, geo: 0, ring: 0, col: 0, core: 0, slab: 0, big: 0, hollow: 0, cal: 0 }; }
  // the caldera view: every dot, no diamonds, so the rings stay readable
  function lookCaldera(L) { P.forEach((i, k) => { L.ab[k] = 0.5; }); }
  function look(zone, base = 0.5) {
    return (L) => {
      P.forEach((i, k) => { if (zone === undefined) L.ab[k] = base; else if (TAN.z[i] === zone) L.ab[k] = 0.6; else L.ag[k] = 0.35; });
      D.forEach((q, k) => { L.da[k] = q.kind !== "md" ? 0 : zone === undefined || q.z === zone ? 1 : 0.12; });
    };
  }
  function lookSlab(L) {
    const a = SLAB, b = SLAB + 0.5;
    P.forEach((i, k) => { const d = TAN.dep[i]; if (d >= a && d < b) L.ab[k] = 0.85; else L.ag[k] = 0.14; });
    D.forEach((q, k) => { L.da[k] = q.kind !== "md" ? 0 : q.dep >= a && q.dep < b ? 1 : 0.1; });
  }
  // the column: quakes in the column's 30-degree direction, 1.1 to 2.7 km out, shallower than the ring there
  const inCol = (x, y, d) => { const r = Math.hypot(x, y); return r >= 1.1 && r < 2.7 && Math.min(11, Math.floor(azOf(x, y) / 30)) === colK && d < RING3[colK].d + 0.3; };
  function lookColumn(L) {
    P.forEach((i, k) => { if (inCol(TAN.x[i], TAN.y[i], TAN.dep[i])) L.ab[k] = 0.75; else L.ag[k] = 0.2; });
    D.forEach((q, k) => { L.da[k] = q.kind !== "md" ? 0 : inCol(q.x, q.y, q.dep) || k === BIG ? 1 : 0.12; }); // the 4.7, which the card names, stays lit
  }
  function lookDeep(L) {
    P.forEach((i, k) => { if (TAN.dep[i] > 2) L.ab[k] = 0.5; else L.ag[k] = 0.16; });
    D.forEach((q, k) => { L.da[k] = q.kind !== "md" ? 0 : q.dep > 2 ? 1 : 0.12; });
  }
  function place(L, cam) {
    const pr = projector(cam), o = [0, 0];
    P.forEach((i, k) => { pr(TAN.x[i], TAN.y[i], TAN.dep[i], o); L.x[k] = o[0]; L.y[k] = o[1]; });
    D.forEach((q, k) => { pr(q.x, q.y, q.dep, o); L.dx[k] = o[0]; L.dy[k] = o[1]; });
  }
  function calGeom() {
    const m = M(), years = [2022, 2023, 2024, 2025, 2026], rowH = Math.min(118, (H - m.t - m.b) / years.length);
    const x = d3.scaleLinear().domain([0, 366]).range([m.l, W - m.r]);
    return { x, rowH, m, rows: years.map((yv, r) => ({ y: yv, a: dateToDay(`${yv}-01-01`), top: m.t + r * rowH, lane: m.t + r * rowH + 26, base: m.t + r * rowH + rowH - 12 })) };
  }
  // weather square: each day with a quake of magnitude 3 or more, against the ordinary days within 45 days (as in the explorer)
  let SQ = null;
  function squareGeom() {
    const m = M(), side = Math.min(W - m.l - m.r, H - m.t - m.b), x0 = m.l + (W - m.l - m.r - side) / 2, y0 = m.t;
    const x = d3.scaleLinear().domain([0, 1]).range([x0 + 18, x0 + side - 18]), y = d3.scaleLinear().domain([0, 1]).range([y0 + side - 48, y0 + 48]);
    if (!SQ) {
      const lo = TAN.d0, hi = Math.min(ING.d1, NDAY - 1), best = new Map();
      D.forEach((q, k) => { if (q.kind === "md" && q.day >= lo && q.day <= hi) { const b = best.get(q.day); if (b === undefined || q.mag > D[b].mag) best.set(q.day, k); } });
      const rain = (d) => win(preRain, d, 1, 30), temp = (d) => win(preTemp, d, 1, 30) / 30, pos = new Map(), byK = new Map();
      // compared in whole tenths of a millimetre and hundredths of a degree, so that equal totals tie exactly
      const rk = (d) => Math.round(rain(d) * 10), tk = (d) => Math.round(win(preTemp, d, 1, 30) * 100);
      for (const [d, k] of best) {
        let n = 0, rb = 0, tb = 0; const r0 = rain(d), t0 = temp(d), rq = rk(d), tq = tk(d);
        for (let j = Math.max(lo, d - 45); j <= Math.min(hi, d + 45); j++) {
          if (best.has(j)) continue; const rj = rk(j), tj = tk(j); n++;
          rb += rj < rq ? 1 : rj === rq ? 0.5 : 0; tb += tj < tq ? 1 : tj === tq ? 0.5 : 0;
        }
        const p = { k, px: rb / n, py: tb / n, r0, t0, rb, tb, n }; pos.set(d, p); byK.set(k, p);
      }
      // a day exactly on a dividing line belongs to neither side
      const c = { ww: 0, wc: 0, dw: 0, dc: 0 }; let wet = 0, dry = 0, mid = 0;
      for (const p of pos.values()) {
        const sx = Math.sign(2 * p.rb - p.n), sy = Math.sign(2 * p.tb - p.n);
        if (sx > 0) wet++; else if (sx < 0) dry++; else mid++;
        if (sx && sy) c[(sx > 0 ? "w" : "d") + (sy > 0 ? "w" : "c")]++;
      }
      SQ = { pos, byK, c, wet, dry, mid };
    }
    return { x, y, x0, y0, side, ...SQ };
  }
  const LAYOUT = {
    size: () => {
      const L = blank(), y = depthY(), x = magX();
      P.forEach((i, k) => { L.x[k] = x(TAN.mag[i] + jit[k]); L.y[k] = y(TAN.dep[i]); L.ab[k] = 0.38; });
      // filled: the detailed catalogue's own magnitudes; hollow: the stronger quakes after it ends, on the Observatory's scale
      D.forEach((q, k) => { L.dx[k] = x(Math.min(q.mag, 4.8)); L.dy[k] = y(q.dep); L.da[k] = q.kind === "ml" || q.late ? 1 : 0; });
      L.hollow = 1;
      return L;
    },
    time: () => {
      const L = blank(), y = depthY(), x = timeX();
      P.forEach((i, k) => { L.x[k] = x(T0 + TAN.t[i] * 60000); L.y[k] = y(TAN.dep[i]); L.ab[k] = 0.38; });
      D.forEach((q, k) => { L.dx[k] = x(T0 + q.t * 60000); L.dy[k] = y(q.dep); L.da[k] = q.kind === "md" ? 1 : 0; });
      return L;
    },
    calendar: () => {
      const L = blank(), cal = calGeom(), tl = timeX(), y = depthY();
      P.forEach((i, k) => { L.x[k] = tl(T0 + TAN.t[i] * 60000); L.y[k] = y(TAN.dep[i]); });
      D.forEach((q, k) => {
        const r = cal.rows[dayDate(q.day).getUTCFullYear() - 2022];
        if (!r || q.kind !== "md") { L.dx[k] = tl(T0 + q.t * 60000); L.dy[k] = y(q.dep); return; }
        L.dx[k] = cal.x(q.day - r.a + 0.5); L.dy[k] = r.lane; L.da[k] = q.mag >= 4 ? 1 : 0.5; // the card counts the quakes of magnitude 4 or more
      });
      return L;
    },
    square: () => {
      const L = LAYOUT.calendar(), sq = squareGeom();
      L.da.fill(0);
      for (const p of sq.pos.values()) { L.dx[p.k] = sq.x(p.px); L.dy[p.k] = sq.y(p.py); L.da[p.k] = 1; }
      L.ab.fill(0); return L;
    },
    annual: () => { const L = LAYOUT.square(); L.da.fill(0); return L; },
    tannual: () => LAYOUT.annual(),
    days: () => LAYOUT.annual(),
  };
  // every step: a camera view or a chart layout
  const STEPS = {
    intro: { cam: camTop, look: look() }, ring: { cam: camTop, look: look() }, caldera: { cam: CAMS.caldera, look: lookCaldera },
    ne: { cam: camTop, look: look(0) }, east: { cam: camTop, look: look(1) }, west: { cam: camTop, look: look(2) },
    under: { cam: CAMS.under, look: look(undefined, 0.5) }, slice: { cam: CAMS.slice, look: lookSlab }, shape: { cam: CAMS.shape, look: look(undefined, 0.38) },
    column: { cam: CAMS.shape, look: lookColumn }, core: { cam: CAMS.core, look: lookDeep },
    side: { cam: CAMS.side, look: look(undefined, 0.38) },
    size: { layout: LAYOUT.size }, time: { layout: LAYOUT.time }, calendar: { layout: LAYOUT.calendar }, square: { layout: LAYOUT.square }, annual: { layout: LAYOUT.annual }, tannual: { layout: LAYOUT.tannual }, days: { layout: LAYOUT.days },
    end: { cam: camTop, look: look() },
  };
  const TURNABLE = new Set(["under", "slice", "shape", "column", "core"]), SWAYS = new Set(["under", "shape", "column", "core"]);
  function target(name) {
    const S = STEPS[name];
    if (S.layout) { const L = S.layout(); L.big = BIG_STEPS.has(name) ? 1 : 0; return { L, cam: null }; }
    const cam = S.cam(), L = blank(); S.look(L); place(L, cam); L.map = mapOp(cam); L.geo = 1 - L.map;
    L.ring = name === "shape" ? 1 : name === "column" || name === "core" ? 0.3 : 0; L.col = name === "column" ? 1 : 0; L.core = name === "core" ? 1 : 0; L.slab = name === "slice" ? 1 : 0; L.big = BIG_STEPS.has(name) ? 1 : 0; L.cal = name === "caldera" ? 1 : 0;
    return { L, cam };
  }

  // ---------- drawing ----------
  const cur = blank(); cur.map = 1;
  let camNow = null, groundCam = null; // camNow: the camera when the dots sit where it puts them; groundCam: the one the ground is drawn from
  let QT = null;
  function draw() {
    ctx.clearRect(0, 0, W, H);
    smap.style.opacity = cur.map;
    if (OFFLINE && groundCam && cur.map > 0.02) {
      const pr = projector(groundCam), o = [0, 0];
      ctx.save(); ctx.globalAlpha = cur.map; ctx.strokeStyle = C.coast; ctx.lineWidth = 1.4; ctx.lineJoin = "round"; ctx.beginPath();
      for (const run of COAST_ALL) run.forEach(([x, y], k) => { pr(x, y, 0, o); k ? ctx.lineTo(o[0], o[1]) : ctx.moveTo(o[0], o[1]); });
      ctx.stroke(); ctx.restore();
    }
    // in the caldera view the 3D box, ruler and place names give way to the whole coast and the rims
    const noBox = 1 - clamp01(cur.cal * 3);
    if (groundCam) drawGround(groundCam, cur.geo * 0.9 * noBox, cur.slab);
    if (groundCam) drawCaldera(groundCam, cur.cal);
    const blue = Array.from({ length: 8 }, () => new Path2D()), grey = Array.from({ length: 8 }, () => new Path2D());
    let anyB = false, anyG = false;
    for (let k = 0; k < N; k++) {
      const x = cur.x[k], y = cur.y[k];
      if (x < -10 || x > W + 10 || y < -10 || y > H + 10) continue;
      const r = dotR(TAN.mag[P[k]]);
      if (cur.ab[k] > 0.02) { const p = blue[Math.min(7, Math.floor(cur.ab[k] * 8))]; p.moveTo(x + r, y); p.arc(x, y, r, 0, 2 * Math.PI); anyB = true; }
      if (cur.ag[k] > 0.02) { const p = grey[Math.min(7, Math.floor(cur.ag[k] * 8))]; p.moveTo(x + r, y); p.arc(x, y, r, 0, 2 * Math.PI); anyG = true; }
    }
    if (anyG) { ctx.fillStyle = C.grey; grey.forEach((p, b) => { ctx.globalAlpha = (b + 0.5) / 8; ctx.fill(p); }); }
    if (anyB) { ctx.fillStyle = C.quake; blue.forEach((p, b) => { ctx.globalAlpha = (b + 0.5) / 8; ctx.fill(p); }); }
    ctx.save(); ctx.shadowColor = "rgba(43,34,40,0.3)"; ctx.shadowBlur = 4; ctx.fillStyle = C.quake; ctx.strokeStyle = C.surface; ctx.lineWidth = 1.5;
    for (let k = 0; k < NQ; k++) {
      if (cur.da[k] < 0.02) continue;
      const h = diaH(D[k].mag), x = cur.dx[k], y = cur.dy[k]; ctx.globalAlpha = cur.da[k];
      const hol = D[k].late && cur.hollow > 0.5; if (hol) { ctx.fillStyle = C.paper; ctx.strokeStyle = C.quake; ctx.lineWidth = 1.8; }
      ctx.beginPath(); ctx.moveTo(x, y - h); ctx.lineTo(x + h, y); ctx.lineTo(x, y + h); ctx.lineTo(x - h, y); ctx.closePath(); ctx.fill(); ctx.stroke();
      if (hol) { ctx.fillStyle = C.quake; ctx.strokeStyle = C.surface; ctx.lineWidth = 1.5; }
    }
    ctx.restore(); ctx.globalAlpha = 1;
    if (groundCam) { drawRing(groundCam, cur); drawRuler(groundCam, cur.geo * noBox, cur.slab); drawPlaces(groundCam, cur.geo * noBox); }
    drawBig();
    QT = null;
  }
  // only the magnitude, above and to the right of the diamond as in the calendar; date and depth are in the tooltip
  function drawBig() {
    if (BIG < 0 || cur.big < 0.02) return;
    const a = cur.big * clamp01((cur.da[BIG] - 0.3) / 0.6); if (a < 0.02) return;
    const q = D[BIG], x = cur.dx[BIG], y = cur.dy[BIG], h = diaH(q.mag), text = f1(q.mag);
    ctx.save(); ctx.globalAlpha = a; ctx.font = "600 12px 'IBM Plex Sans', system-ui, sans-serif"; ctx.textBaseline = "alphabetic";
    const left = x + h + 3 + ctx.measureText(text).width > W - 8;
    haloText(text, left ? x - h - 3 : x + h + 3, y - h + 2, left ? "right" : "left");
    ctx.restore();
  }

  // ---------- moving: a camera turn when both ends are camera views, otherwise every dot flies to its new place ----------
  let anim = null, step = null;
  const delay = Float32Array.from({ length: N }, () => Math.random() * 380);
  const ddelay = Float32Array.from({ length: NQ }, () => 200 + Math.random() * 300);
  // readers who ask for less motion get the next view at once
  const RM = matchMedia("(prefers-reduced-motion: reduce)").matches, ease = d3.easeCubicInOut, DUR = RM ? 1 : 1100, DUR_CAM = RM ? 1 : 1500;
  const snap = () => ({ x: cur.x.slice(), y: cur.y.slice(), ab: cur.ab.slice(), ag: cur.ag.slice(), dx: cur.dx.slice(), dy: cur.dy.slice(), da: cur.da.slice(), map: cur.map, geo: cur.geo, ring: cur.ring, col: cur.col, core: cur.core, slab: cur.slab, big: cur.big, hollow: cur.hollow, cal: cur.cal });
  function lerpArr(out, a, b, u) { for (let k = 0; k < out.length; k++) out[k] = a[k] + (b[k] - a[k]) * u; }
  function frame(now) {
    if (!anim) return;
    const t = now - anim.t0; let done;
    const F0 = anim.from, F1 = anim.to;
    if (anim.kind === "cam") {
      const dur = anim.dur || DUR_CAM, u = ease(clamp01(t / dur)); done = t >= dur;
      const cam = lerpCam(anim.c0, anim.c1, u);
      lerpArr(cur.ab, F0.ab, F1.ab, u); lerpArr(cur.ag, F0.ag, F1.ag, u); lerpArr(cur.da, F0.da, F1.da, u);
      place(cur, cam); cur.map = mapOp(cam); cur.geo = 1 - cur.map; camNow = groundCam = cam;
      for (const f of ["ring", "col", "core", "slab", "big", "hollow", "cal"]) cur[f] = F0[f] + (F1[f] - F0[f]) * u;
    } else {
      done = true;
      for (let k = 0; k < N; k++) {
        let u = (t - delay[k]) / DUR; if (u < 1) done = false; u = ease(clamp01(u));
        cur.x[k] = F0.x[k] + (F1.x[k] - F0.x[k]) * u; cur.y[k] = F0.y[k] + (F1.y[k] - F0.y[k]) * u;
        cur.ab[k] = F0.ab[k] + (F1.ab[k] - F0.ab[k]) * u; cur.ag[k] = F0.ag[k] + (F1.ag[k] - F0.ag[k]) * u;
      }
      for (let k = 0; k < NQ; k++) {
        let u = (t - ddelay[k]) / DUR; if (u < 1) done = false; u = ease(clamp01(u));
        cur.dx[k] = F0.dx[k] + (F1.dx[k] - F0.dx[k]) * u; cur.dy[k] = F0.dy[k] + (F1.dy[k] - F0.dy[k]) * u; cur.da[k] = F0.da[k] + (F1.da[k] - F0.da[k]) * u;
      }
      const u = ease(clamp01(t / (DUR + 300)));
      for (const f of ["map", "geo", "ring", "col", "core", "slab", "big", "hollow", "cal"]) cur[f] = F0[f] + (F1[f] - F0[f]) * u;
      if (done) camNow = anim.cam;
    }
    draw();
    if (!done) { requestAnimationFrame(frame); return; }
    const slabAt = anim.slabAt; anim = null;
    if (step === "slice" && slabAt !== SLAB) relight(); else if (SWAYS.has(step)) startIdle();
  }
  function buildAnn(name, cam, instant) {
    for (const layer of [ann, annBack]) layer.selectAll("g.step-ann").interrupt().transition().duration(instant ? 0 : 250).style("opacity", 0).remove();
    const g = ann.append("g").attr("class", "step-ann").style("opacity", 0), gb = annBack.append("g").attr("class", "step-ann").style("opacity", 0);
    ANN[name](g, cam, gb);
    return [g, gb];
  }
  let fade = null;
  function shareCam(name) {
    step = name; hideTip();
    const { L } = target(name), gs = buildAnn(name, camNow, false);
    gs.forEach((g) => g.transition().delay(300).duration(400).style("opacity", 1));
    document.querySelectorAll(".step").forEach((s) => s.classList.toggle("active", s.dataset.step === name));
    markChapter(name);
    fade = { from: snap(), to: L, t0: performance.now(), dur: 700 };
    requestAnimationFrame(fadeFrame);
    if (SWAYS.has(name)) startIdle();
  }
  function fadeFrame(now) {
    if (!fade) return;
    const u = ease(clamp01((now - fade.t0) / fade.dur)), F0 = fade.from, F1 = fade.to;
    lerpArr(cur.ab, F0.ab, F1.ab, u); lerpArr(cur.ag, F0.ag, F1.ag, u); lerpArr(cur.da, F0.da, F1.da, u);
    for (const f of ["ring", "col", "core", "big"]) cur[f] = F0[f] + (F1[f] - F0[f]) * u;
    if (!idle || over || u >= 1) draw();
    if (u < 1) requestAnimationFrame(fadeFrame); else fade = null;
  }
  function goTo(name, instant = false) {
    if (!STEPS[name]) return;
    if (!instant && step && step !== name && TURNABLE.has(step) && TURNABLE.has(name) && STEPS[step].cam === STEPS[name].cam && camNow && !anim) { shareCam(name); return; }
    fade = null;
    step = name; stopIdle(); hideTip(); dragged = false;
    if (name === "slice") SLAB = slabFromScroll(), fill("slab");
    const { L, cam } = target(name);
    if (cam && TURNABLE.has(name)) RULER = leftCorner(cam); else if (cam && name === "side") RULER = CORNERS[3];
    stage.classList.toggle("turnable", TURNABLE.has(name));
    const gs = buildAnn(name, cam, instant);
    document.querySelectorAll(".step").forEach((s) => s.classList.toggle("active", s.dataset.step === name));
    markChapter(name);
    if (instant) { if (cam) groundCam = cam; Object.assign(cur, L); camNow = cam; draw(); gs.forEach((g) => g.style("opacity", 1)); anim = null; if (SWAYS.has(name)) startIdle(); return; }
    const turning = cam && camNow;
    gs.forEach((g) => g.transition().delay(turning ? DUR_CAM - 300 : 650).duration(500).style("opacity", 1));
    if (turning) anim = { kind: "cam", c0: { ...camNow }, c1: cam, from: snap(), to: L, t0: performance.now(), slabAt: SLAB };
    else { groundCam = cam || camNow || groundCam; camNow = null; anim = { kind: "morph", from: snap(), to: L, cam, t0: performance.now(), slabAt: SLAB }; }
    requestAnimationFrame(frame);
  }
  // the slice step: scrolling moves the lit layer down, half a kilometre at a time
  function slabFromScroll() {
    const r = document.querySelector('[data-step="slice"]').getBoundingClientRect();
    const p = clamp01((innerHeight * 0.5 - r.top) / r.height);
    return Math.min(7, Math.floor(clamp01((p - 0.04) / 0.86) * 8)) * 0.5;
  }
  function relight() {
    if (step !== "slice" || anim || !camNow) return;
    const L = blank(); lookSlab(L); L.slab = 1; L.geo = cur.geo; L.map = cur.map;
    anim = { kind: "cam", c0: { ...camNow }, c1: { ...camNow }, from: snap(), to: L, t0: performance.now(), dur: 320, slabAt: SLAB };
    requestAnimationFrame(frame);
  }
  addEventListener("scroll", () => {
    if (step !== "slice") return;
    const s = slabFromScroll(); if (s === SLAB) return;
    SLAB = s; fill("slab"); relight();
  }, { passive: true });

  // ---------- turning the 3D views: they sway slowly until you drag them ----------
  let idle = null, dragged = false, drag = null, over = false;
  function startIdle() { if (dragged || idle || !camNow || !SWAYS.has(step)) return; idle = { base: { ...camNow }, tau: 0, last: performance.now() }; requestAnimationFrame(idleFrame); }
  function stopIdle() { idle = null; }
  function idleFrame(now) {
    if (!idle || !SWAYS.has(step) || anim || drag) { idle = null; return; }
    const dt = Math.min(64, now - idle.last); idle.last = now;
    if (!over) {
      idle.tau += dt / 1000;
      const ramp = d3.easeCubicInOut(clamp01(idle.tau / 3));
      camNow = groundCam = { ...idle.base, yaw: idle.base.yaw + 24 * Math.sin(idle.tau * 0.32) * ramp };
      place(cur, camNow); draw();
    }
    requestAnimationFrame(idleFrame);
  }
  stage.addEventListener("pointerdown", (e) => {
    if (!TURNABLE.has(step) || anim || !camNow) return;
    stopIdle(); dragged = true; hideTip();
    drag = { x: e.clientX, y: e.clientY, cam: { ...camNow } }; stage.setPointerCapture(e.pointerId); stage.classList.add("dragging");
  });
  const endDrag = (e) => { if (!drag) return; drag = null; stage.classList.remove("dragging"); try { stage.releasePointerCapture(e.pointerId); } catch (err) { /* already released */ } };
  stage.addEventListener("pointerup", endDrag); stage.addEventListener("pointercancel", endDrag);
  let dragRaf = 0;
  function dragTo(e) {
    camNow = groundCam = { ...drag.cam, yaw: drag.cam.yaw + (e.clientX - drag.x) * 0.4, pitch: Math.max(0, Math.min(90, drag.cam.pitch - (e.clientY - drag.y) * 0.3)) };
    if (!dragRaf) dragRaf = requestAnimationFrame(() => { dragRaf = 0; place(cur, camNow); cur.map = mapOp(camNow); cur.geo = 1 - cur.map; draw(); });
  }

  // ---------- hover ----------
  stage.addEventListener("pointerenter", () => { over = true; });
  // a finger has no hover: on touch screens a tap shows the nearest quake, and scrolling hides it again
  let downAt = null;
  stage.addEventListener("pointerdown", (e) => { downAt = { x: e.clientX, y: e.clientY }; });
  stage.addEventListener("pointerleave", (e) => { over = false; if (e.pointerType !== "touch") hideTip(); });
  stage.addEventListener("pointermove", (e) => {
    if (drag) { dragTo(e); return; }
    if (e.pointerType !== "touch") inspect(e);
  });
  stage.addEventListener("click", (e) => {
    if (!TOUCH || (downAt && Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 10)) return;
    if (!(e.target.classList && e.target.classList.contains("tipmark"))) inspect(e);
  });
  if (TOUCH) addEventListener("scroll", hideTip, { passive: true });
  function inspect(e) {
    if (anim || (e.target.classList && e.target.classList.contains("tipmark"))) return;
    const b = stage.getBoundingClientRect(), px = e.clientX - b.left, py = e.clientY - b.top;
    let best = null, bd = TOUCH ? 22 : 12;
    for (let k = NQ - 1; k >= 0; k--) { if (cur.da[k] < 0.5) continue; const d = Math.hypot(cur.dx[k] - px, cur.dy[k] - py); if (d < bd) { bd = d; best = k; } }
    if (best !== null) {
      const q = D[best]; let extra = "";
      const p = step === "square" && SQ && SQ.byK.get(best);
      if (p) extra = "<br>" + T("tipRain", { mm: fInt(Math.round(p.r0)), k: Math.round(p.rb), n: p.n }) + "<br>" + T("tipTemp", { t: signed(p.t0), k: Math.round(p.tb), n: p.n });
      showTip(e, `<b>${fmtTime(toDate(q.t))}</b><br>${T("tipMag", { m: f1(q.mag), d: f1(q.dep) })}${extra}<br><span class="k">${T(q.src)}</span>`); return;
    }
    if (!QT) QT = d3.quadtree().x((k) => cur.x[k]).y((k) => cur.y[k]).addAll(d3.range(N).filter((k) => cur.ab[k] > 0.2));
    const k = QT.find(px, py, TOUCH ? 14 : 6);
    if (k === undefined) { hideTip(); return; }
    const i = P[k]; showTip(e, `<b>${fmtTime(toDate(TAN.t[i]))}</b><br>${T("tipMag", { m: f1(TAN.mag[i]), d: f1(TAN.dep[i]) })}`);
  }

  // ---------- annotations, one drawer per step: g sits over the dots, gb under them ----------
  const halo = (sel) => sel.attr("class", "halo-paper");
  function places(g) {
    for (const p of DATA.places) {
      const [x, y] = PJ(p.lon, p.lat);
      g.append("path").attr("d", diamondD(x, y, 4)).attr("fill", C.surface).attr("stroke", C.ink).attr("stroke-width", 1.3);
      halo(g.append("text").attr("x", x + 8).attr("y", y + 4)).style("fill", C.ink).style("font-size", "12.5px").text(placeName(p.name));
    }
  }
  function keyLine(g, text) {
    if (PHONE) { // on phones: under the chart, above the card, wrapped to the width
      const t = halo(g.append("text").attr("x", 16).attr("y", H - M().b + 64)).style("font-size", "12px");
      let line = t.append("tspan").attr("x", 16), words = [];
      for (const w of text.split(" ")) {
        line.text([...words, w].join(" "));
        if (words.length && line.node().getComputedTextLength() > W - 32) { line.text(words.join(" ")); words = [w]; line = t.append("tspan").attr("x", 16).attr("dy", 15).text(w); }
        else words.push(w);
      }
      return;
    }
    const t = halo(g.append("text").attr("x", 20).attr("y", H - 18)).style("font-size", "12.5px").text(text);
    // one line higher when it would run under the map credits
    const at = smap.querySelector(".maplibregl-ctrl-attrib"), aw = at ? at.getBoundingClientRect().width : 0;
    if (20 + t.node().getComputedTextLength() > W - aw - 20) t.attr("y", H - 44);
  }
  function hint(g, text) { halo(g.append("text").attr("x", W / 2).attr("y", H - 22).attr("text-anchor", "middle")).style("fill", C.ink).style("font-size", "13px").text(text); }
  function axisLeftDepth(g) {
    const y = depthY(), m = M();
    g.append("g").attr("class", "axis").attr("transform", `translate(${m.l - 8},0)`).call(d3.axisLeft(y).ticks(6).tickSizeOuter(0));
    g.append("text").attr("transform", `translate(${PHONE ? 16 : m.l - 62},${(m.t + H - m.b) / 2}) rotate(-90)`).attr("text-anchor", "middle").attr("class", "chart-label").text(T("depthLabel"));
  }
  function sector(g, z) {
    places(g);
    const [cx, cy] = PJ(RITE[1], RITE[0]);
    for (const b of [ZB[(z + 2) % 3], ZB[z]]) {
      const a = b * rad, [ex, ey] = PKm(6 * Math.sin(a), 6 * Math.cos(a));
      g.append("line").attr("x1", cx).attr("y1", cy).attr("x2", ex).attr("y2", ey).attr("stroke", C.ink).attr("stroke-width", 1.2).attr("stroke-dasharray", "4 5");
    }
    const top = D.filter((q) => q.kind === "md" && q.z === z).reduce((a, b) => (b.mag > a.mag ? b : a));
    const [qx, qy] = PKm(top.x, top.y), right = qx < W * 0.65;
    halo(g.append("text").attr("x", qx + (right ? 1 : -1) * (diaH(top.mag) + 6)).attr("y", qy + 4).attr("text-anchor", right ? "start" : "end"))
      .style("fill", C.ink).style("font-size", "13px").text(T("largest", { m: f1(top.mag), date: fmtDay(dayDate(top.day)) }));
  }
  const ANN = {
    intro: (g) => { places(g); keyLine(g, T("keyIntro")); },
    ring: (g) => {
      const pts = RING.map((p) => PKm(p.x, p.y)), line = d3.line().curve(d3.curveCatmullRomClosed.alpha(0.5));
      g.append("path").attr("d", line(pts)).attr("fill", "none").attr("stroke", C.surface).attr("stroke-opacity", 0.85).attr("stroke-width", 6);
      g.append("path").attr("d", line(pts)).attr("fill", "none").attr("stroke", C.ink).attr("stroke-width", 2.4);
      // a yellow circle on the stretch of the ring with the fewest quakes, centred halfway across the band the ring is traced in
      const az = (GAPK + 0.5) * Math.PI / 6, gx = 2.55 * Math.sin(az), gy = 2.55 * Math.cos(az), [cx, cy] = PKm(gx, gy), cr = Math.abs(PKm(gx + 0.8, gy)[0] - cx);
      g.append("circle").attr("cx", cx).attr("cy", cy).attr("r", cr).attr("fill", C.note).attr("fill-opacity", 0.14).attr("stroke", C.note).attr("stroke-width", 2.5);
      places(g);
      halo(g.append("text").attr("x", cx).attr("y", cy - cr - 16).attr("text-anchor", "middle")).style("fill", C.ink).style("font-size", "13px").text(T("gapLabel"));
      const wk = d3.minIndex(pts, (p) => p[0]), [wx, wy] = pts[wk];
      const rl = halo(g.append("text").attr("x", wx - 14).attr("y", wy + 4).attr("text-anchor", "end")).style("fill", C.ink).style("font-size", "13px").text(T("ringLabel", { d: FILLS.ringD() }));
      if (wx - 14 - rl.node().getComputedTextLength() < 8) { // no room on the left: centre it under the ring
        const [sx, sy] = pts[d3.maxIndex(pts, (p) => p[1])]; rl.attr("x", sx).attr("y", sy + 20).attr("text-anchor", "middle");
      }
      const [hx, hy] = PJ(RITE[1], RITE[0]);
      // a second line of the harbour's own label: the harbour point is the GNSS station that recorded the largest uplift
      const ul = halo(g.append("text").attr("x", hx + 8).attr("y", hy + 20)).style("fill", C.sec).style("font-size", "12px").text(T("risenMost"));
      const over = hx + 8 + ul.node().getComputedTextLength() - (W - 8); if (over > 0) ul.attr("x", hx + 8 - over);
    },
    ne: (g) => sector(g, 0), east: (g) => sector(g, 1), west: (g) => sector(g, 2),
    under: (g) => hint(g, T("drag")),
    slice: (g) => hint(g, T("drag")),
    shape: (g) => hint(g, T("drag")), column: (g) => hint(g, T("drag")), core: (g) => hint(g, T("drag")),
    side: (g, cam, gb) => {
      const pr = projector(cam), a = pr(BOX.x0, 0, 3.7, [0, 0]), b = pr(BOX.x1, 0, 4.4, [0, 0]);
      gb.append("rect").attr("x", a[0]).attr("y", a[1]).attr("width", b[0] - a[0]).attr("height", b[1] - a[1]).attr("fill", C.sand).attr("opacity", 0.45).attr("rx", 4);
      halo(g.append("text").attr("x", b[0] - 10).attr("y", a[1] + 20).attr("text-anchor", "end")).style("fill", C.ink).style("font-size", "13px").text(T("noQuakes"));
      const w = pr(BOX.x0, 0, 0, [0, 0]), e = pr(BOX.x1, 0, 0, [0, 0]);
      g.append("text").attr("x", w[0]).attr("y", w[1] - 14).text(T("west"));
      g.append("text").attr("x", e[0]).attr("y", e[1] - 14).attr("text-anchor", "end").text(T("east"));
      const hb = pr(0, 0, 0, [0, 0]);
      g.append("path").attr("d", diamondD(hb[0], hb[1], 4)).attr("fill", C.surface).attr("stroke", C.ink).attr("stroke-width", 1.3);
      g.append("text").attr("x", hb[0]).attr("y", hb[1] - 14).attr("text-anchor", "middle").style("fill", C.ink).text(T("harbour"));
    },
    size: (g, cam, gb) => {
      axisLeftDepth(g);
      const y = depthY(), x = magX(), m = M();
      gb.append("rect").attr("x", m.l).attr("y", y(0)).attr("width", W - m.l - m.r).attr("height", y(1.5) - y(0)).attr("fill", C.sand).attr("opacity", 0.4).attr("rx", 4);
      g.append("g").attr("class", "axis").attr("transform", `translate(0,${H - m.b + 8})`).call(d3.axisBottom(x).ticks(10).tickFormat(NUM[LANG].format(".1f")).tickSizeOuter(0));
      g.append("text").attr("x", (m.l + W - m.r) / 2).attr("y", H - m.b + 46).attr("text-anchor", "middle").attr("class", "chart-label").text(T(W < 700 ? "magLabelShort" : "magLabel")); // on phones the card explains the two kinds of diamonds
      g.append("line").attr("x1", m.l).attr("x2", W - m.r).attr("y1", y(1.5)).attr("y2", y(1.5)).attr("stroke", C.ink).attr("stroke-dasharray", "6 4");
      gb.append("line").attr("x1", x(3)).attr("x2", x(3)).attr("y1", y(0)).attr("y2", y(6)).attr("stroke", C.rule);
      halo(g.append("text").attr("x", x(3) + 6).attr("y", y(6) - 6)).text(T("mag3"));
      halo(g.append("text").attr("x", W - m.r - 8).attr("y", y(0) + 22).attr("text-anchor", "end")).style("fill", C.ink).style("font-size", "13px").text(T("shallower"));
      halo(g.append("text").attr("x", W - m.r - 8).attr("y", y(1.5) + 22).attr("text-anchor", "end")).style("fill", C.ink).style("font-size", "13px").text(T("deeper"));
    },
    time: (g, cam, gb) => {
      axisLeftDepth(g);
      const x = timeX(), m = M(), y = depthY();
      g.append("g").attr("class", "axis").attr("transform", `translate(0,${H - m.b + 8})`).call(d3.axisBottom(x).ticks(d3.utcYear.every(1)).tickSizeOuter(0));
      const xe = x(T0 + (TAN.d1 + 1) * 86400000);
      gb.append("line").attr("x1", xe).attr("x2", xe).attr("y1", m.t - 10).attr("y2", y(6)).attr("stroke", C.rule).attr("stroke-dasharray", "3 4");
      const te = halo(g.append("text").attr("x", xe + 8).attr("y", m.t - 2)).style("font-size", "12.5px").text(T("tanEnds"));
      if (xe + 8 + te.node().getComputedTextLength() > W - 6) te.attr("x", xe - 8).attr("text-anchor", "end"); // on narrow screens it ends at the line
    },
    calendar: (g, cam, gb) => {
      const cal = calGeom(), weeks = [];
      cal.rows.forEach((r) => {
        // the band marks May to July, the months the card names
        const end = dateToDay(`${r.y + 1}-01-01`) - r.a, may = dateToDay(`${r.y}-05-01`) - r.a, aug = dateToDay(`${r.y}-08-01`) - r.a;
        gb.append("rect").attr("x", cal.x(may)).attr("y", r.top + 4).attr("width", cal.x(aug) - cal.x(may)).attr("height", cal.rowH - 8).attr("fill", C.ink).attr("opacity", 0.05);
        gb.append("line").attr("x1", cal.x(0)).attr("x2", cal.x(end)).attr("y1", r.base).attr("y2", r.base).attr("stroke", C.rule);
        g.append("text").attr("x", cal.m.l - 12).attr("y", r.top + cal.rowH / 2 + 5).attr("text-anchor", "end").style("font-size", "15px").style("fill", C.ink).text(r.y);
        for (let s = 0; s < end; s += 7) { let tot = 0; for (let d = r.a + s; d < r.a + Math.min(s + 7, end); d++) if (d < NDAY) tot += rainA[d]; weeks.push({ r, s, e: Math.min(s + 7, end), tot }); }
      });
      const yr = d3.scaleLinear().domain([0, d3.max(weeks, (w) => w.tot)]).range([0, cal.rowH * 0.42]);
      gb.append("g").selectAll("rect").data(weeks).join("rect").attr("x", (w) => cal.x(w.s) + 0.5).attr("width", (w) => Math.max(1, cal.x(w.e) - cal.x(w.s) - 1.5))
        .attr("y", (w) => w.r.base - yr(w.tot)).attr("height", (w) => yr(w.tot)).attr("rx", 1).attr("fill", C.rain).attr("opacity", 0.85);
      const mon = TIME[LANG].utcFormat("%b"), narrow = (cal.x(366) - cal.x(0)) / 12 < 34; // a month narrower than a short name gets its initial
      d3.range(12).forEach((k) => {
        const a = dateToDay(`2023-${String(k + 1).padStart(2, "0")}-01`) - dateToDay("2023-01-01");
        const mjj = k >= 4 && k <= 6; // May to July, as the band below
        g.append("text").attr("x", cal.x(a + 15)).attr("y", cal.m.t - 10).attr("text-anchor", "middle").style("fill", mjj ? C.ink : C.sec).style("font-weight", mjj ? 600 : null)
          .text(narrow ? T("monthInitials")[k] : mon(new Date(Date.UTC(2023, k, 1))));
      });
      keyLine(g, T("keyCal"));
      // a label that would touch the one before it in the same row goes below its diamond
      let prevX = -Infinity, prevRow = null;
      const labelFrom = PHONE ? 4.4 : 4; // on phones only the strongest get a number, so the labels do not crowd each other
      for (const q of D.filter((d) => d.kind === "md" && d.mag >= labelFrom).sort((a, b) => a.day - b.day)) {
        const r = cal.rows[dayDate(q.day).getUTCFullYear() - 2022]; if (!r) continue;
        const x = cal.x(q.day - r.a + 0.5) + diaH(q.mag) + 3, below = r === prevRow && x - prevX < 26;
        halo(g.append("text").attr("x", x).attr("y", below ? r.lane + diaH(q.mag) + 11 : r.lane - diaH(q.mag) + 2)).style("fill", C.ink).style("font-size", "12px").text(f1(q.mag));
        if (!below) { prevX = x; prevRow = r; }
      }
    },
    square: (g, cam, gb) => {
      const sq = squareGeom(), { x0, y0, side } = sq;
      gb.append("rect").attr("x", x0).attr("y", y0).attr("width", side).attr("height", side).attr("fill", C.paper).attr("stroke", C.rule).attr("rx", 8);
      gb.append("line").attr("x1", sq.x(0.5)).attr("x2", sq.x(0.5)).attr("y1", y0).attr("y2", y0 + side).attr("stroke", C.rule).attr("stroke-dasharray", "4 4");
      gb.append("line").attr("x1", x0).attr("x2", x0 + side).attr("y1", sq.y(0.5)).attr("y2", sq.y(0.5)).attr("stroke", C.rule).attr("stroke-dasharray", "4 4");
      // on a narrow square only the counts: the axes already say which corner is drier or warmer
      const words = side >= 420;
      const corner = (cx, cy, anchor, n, lab) => {
        if (!words) lab = "";
        const t = g.append("text").attr("x", cx).attr("y", cy).attr("text-anchor", anchor);
        if (anchor === "start") { t.append("tspan").style("font-size", "22px").style("fill", C.ink).text(n); t.append("tspan").attr("dx", 6).style("font-size", "12.5px").text(lab); }
        else { t.append("tspan").style("font-size", "12.5px").text(lab); t.append("tspan").attr("dx", 6).style("font-size", "22px").style("fill", C.ink).text(n); }
      };
      corner(x0 + 14, y0 + 30, "start", sq.c.dw, T("dw")); corner(x0 + side - 14, y0 + 30, "end", sq.c.ww, T("ww"));
      corner(x0 + 14, y0 + side - 14, "start", sq.c.dc, T("dc")); corner(x0 + side - 14, y0 + side - 14, "end", sq.c.wc, T("wc"));
      g.append("text").attr("x", x0).attr("y", y0 + side + 20).text(T("drier"));
      g.append("text").attr("x", x0 + side).attr("y", y0 + side + 20).attr("text-anchor", "end").text(T("wetter"));
      g.append("text").attr("x", x0 + side / 2).attr("y", y0 + side + 40).attr("text-anchor", "middle").attr("class", "chart-label").text(T("sqX"));
      g.append("text").attr("transform", `translate(${x0 - 12},${y0 + side}) rotate(-90)`).text(T("cooler"));
      g.append("text").attr("transform", `translate(${x0 - 12},${y0 + side / 2}) rotate(-90)`).attr("text-anchor", "middle").attr("class", "chart-label").text(T("sqY"));
      g.append("text").attr("transform", `translate(${x0 - 12},${y0}) rotate(-90)`).attr("text-anchor", "end").text(T("warmer"));
      // the two quakes of 4.6 in 2025 that the card compares
      for (const day of [dateToDay("2025-03-13"), dateToDay("2025-06-30")]) {
        const p = sq.pos.get(day); if (!p) continue;
        const px = sq.x(p.px), py = sq.y(p.py), h = diaH(D[p.k].mag), right = px < x0 + side * 0.7;
        halo(g.append("text").attr("x", px + (right ? h + 6 : -h - 6)).attr("y", py + 4).attr("text-anchor", right ? "start" : "end")).style("fill", C.ink).style("font-size", "12.5px").text(`${f1(D[p.k].mag)}, ${fmtDay(dayDate(day))}`);
      }
    },
    annual: (g) => annualChart(g, "rain"),
    tannual: (g) => annualChart(g, "temp"),
    days: (g) => daysChart(g),
    caldera: () => {}, // drawn on the canvas with the dots, so it moves with the camera
    end: (g) => places(g),
  };
  // rain or temperature per year since 1940, with the four uplift periods shaded and, underneath on the same years, the quakes of magnitude 3 or more
  function annualChart(g, kind) {
    const temp = kind === "temp", phone = PHONE, m = M(), yrs = DATA.annual.years, vals = temp ? DATA.annual.temp : DATA.annual.rain, q3 = DATA.annual.q3;
    const L = phone ? 54 : m.l, R = phone ? W - 14 : W - m.r - 90, top = m.t + (phone ? 10 : 20), bot = phone ? Math.round(H * 0.47) : H - m.b, fs = phone ? "11px" : null;
    const qh = Math.round(Math.min(150, Math.max(64, (bot - top) * 0.24))), qTop = bot - qh, mBot = qTop - 34;
    const x = d3.scaleBand().domain(yrs).range([L, R]).padding(0.22), cx = (d) => x(d) + x.bandwidth() / 2;
    const hd = phone ? 72 : 44; // room for the period labels, two rows on phones
    const y = (temp ? d3.scaleLinear().domain([d3.min(vals) - 0.2, d3.max(vals) + 0.2]) : d3.scaleLinear().domain([0, d3.max(vals) * 1.05])).range([mBot, top + hd]).nice();
    const yq = d3.scaleLinear().domain([0, d3.max(q3)]).range([bot, qTop + 8]).nice();
    const eps = [[1950, 1952, "ep1"], [1969, 1972, "ep2"], [1982, 1984, "ep3"], [2005, 2025, "ep4"]];
    const rowEnd = [-Infinity, -Infinity];
    for (const [a, b, key] of eps) {
      const [lab, up] = T(key), xa = x(a) - x.step() * 0.1, xb = x(b) + x.bandwidth() + x.step() * 0.1;
      g.append("rect").attr("x", xa).attr("y", top).attr("width", xb - xa).attr("height", bot - top).attr("fill", C.sand).attr("opacity", 0.5).attr("rx", 3);
      const t1 = g.append("text").attr("x", xa + 5).attr("y", top + 16).style("fill", C.ink).style("font-size", fs).text(lab);
      const t2 = g.append("text").attr("x", xa + 5).attr("y", top + 30).style("font-size", fs).text(up);
      // a label that would run off the right edge ends at the band's right side instead, and one that would touch the label before it moves down a row
      const w = Math.max(t1.node().getComputedTextLength(), t2.node().getComputedTextLength()), end = xa + 5 + w > W - 6, left = end ? xb - 5 - w : xa + 5;
      if (end) [t1, t2].forEach((t) => t.attr("x", xb - 5).attr("text-anchor", "end"));
      let row = phone ? rowEnd.findIndex((e) => left >= e + 8) : 0; if (row < 0) row = 1; // the first row with room
      rowEnd[row] = Math.max(rowEnd[row], left + w);
      if (row) [t1, t2].forEach((t) => t.attr("y", +t.attr("y") + 28));
    }
    // the weather
    g.append("g").attr("class", "axis").attr("transform", `translate(${L},0)`).call(d3.axisLeft(y).ticks(phone ? 4 : 5).tickFormat(NUM[LANG].format(temp ? ".1~f" : ",")).tickSizeOuter(0));
    g.append("text").attr("transform", `translate(${phone ? 11 : L - 52},${(top + hd + mBot) / 2}) rotate(-90)`).attr("text-anchor", "middle").attr("class", "chart-label").style("font-size", fs).text(T(temp ? "tempYear" : "rainYear"));
    const tip = (e, d) => { const v = vals[yrs.indexOf(d)]; showTip(e, `<b>${d}</b><br>${temp ? T("tipYearTemp", { t: f1(v) }) : T("tipYearRain", { mm: fInt(v) })}`); };
    if (temp) g.selectAll(".dot").data(yrs).join("circle").attr("class", "dot tipmark").attr("cx", cx).attr("cy", (d, k) => y(vals[k])).attr("r", phone ? 2.8 : 3.4).attr("fill", C.warm).attr("stroke", C.surface).attr("stroke-width", 1).style("pointer-events", "all").on("pointermove", tip).on("pointerleave", hideTip).on("click", TOUCH ? tip : null);
    else g.selectAll(".bar").data(yrs).join("rect").attr("class", "bar tipmark").attr("x", (d) => x(d)).attr("width", x.bandwidth()).attr("rx", 1).attr("y", (d, k) => y(vals[k])).attr("height", (d, k) => y(0) - y(vals[k])).attr("fill", C.rain).attr("opacity", 0.7).style("pointer-events", "all").on("pointermove", tip).on("pointerleave", hideTip).on("click", TOUCH ? tip : null);
    const pts = []; for (let k = 4; k < yrs.length - 5; k++) pts.push([cx(yrs[k]), y(d3.mean(vals.slice(k - 4, k + 6)))]);
    g.append("path").attr("d", d3.line()(pts)).attr("fill", "none").attr("stroke", C.ink).attr("stroke-width", phone ? 2 : 2.5);
    const last = pts[pts.length - 1];
    if (phone) g.append("text").attr("x", R).attr("y", top + hd + 14).attr("text-anchor", "end").style("fill", C.ink).style("font-size", fs).text(T("avg10"));
    else g.append("text").attr("x", R + 8).attr("y", last[1] + 4).style("fill", C.ink).text(T("avg10"));
    // the quakes, from 1983, when the catalogue begins
    g.append("g").attr("class", "axis").attr("transform", `translate(${L},0)`).call(d3.axisLeft(yq).ticks(2).tickFormat(NUM[LANG].format(",")).tickSizeOuter(0));
    g.append("text").attr("x", L).attr("y", qTop - 6).style("fill", C.ink).style("font-size", fs).text(T("q3Title"));
    const k0 = q3.findIndex((v) => v !== null), xn0 = x(yrs[0]), xn1 = x(yrs[k0 - 1]) + x.bandwidth();
    g.append("rect").attr("x", xn0).attr("y", qTop + 8).attr("width", xn1 - xn0).attr("height", bot - qTop - 8).attr("fill", C.grey).attr("opacity", 0.18).attr("rx", 3);
    const nc = g.append("text").attr("x", (xn0 + xn1) / 2).attr("y", (qTop + 8 + bot) / 2 - 3).attr("text-anchor", "middle").style("font-size", fs);
    T("noCat").forEach((s, k) => nc.append("tspan").attr("x", (xn0 + xn1) / 2).attr("dy", k ? "1.25em" : 0).text(s));
    const qd = yrs.filter((d, k) => q3[k] !== null), qv = (d) => q3[yrs.indexOf(d)];
    g.selectAll(".qbar").data(qd.filter((d) => qv(d) > 0)).join("rect").attr("x", (d) => x(d)).attr("width", x.bandwidth()).attr("rx", 1).attr("y", (d) => yq(qv(d))).attr("height", (d) => bot - yq(qv(d))).attr("fill", C.quake);
    const qtip = (e, d) => { const v = qv(d); showTip(e, `<b>${d}</b><br>${v ? T("tipQ3", { n: v }) : T("tipQ3none")}${d === yrs[k0] ? `<br><span class="k">${T("q3From")}</span>` : ""}`); };
    g.selectAll(".qhit").data(qd).join("rect").attr("class", "tipmark").attr("x", (d) => x(d) - x.step() * 0.11).attr("width", x.step()).attr("y", qTop).attr("height", qh).attr("fill", "transparent").style("pointer-events", "all").on("pointermove", qtip).on("pointerleave", hideTip).on("click", TOUCH ? qtip : null);
    // the count at the top of each crisis
    for (const [a, b] of eps) {
      const ys = qd.filter((d) => d >= a && d <= b && qv(d) > 0); if (!ys.length) continue;
      const d = ys.reduce((p, c) => (qv(c) > qv(p) ? c : p));
      g.append("text").attr("x", cx(d)).attr("y", yq(qv(d)) - 4).attr("text-anchor", "middle").style("fill", C.ink).style("font-size", fs).text(fInt(qv(d)));
    }
    // 2026 is past the weather record, so its count sits beside the chart
    if (!phone) {
      const d26 = dateToDay("2026-01-01"); let n26 = 0; for (let i = 0; i < ING.n; i++) if (ING.day[i] >= d26 && ING.mag[i] >= 3 - 1e-6) n26++;
      const t = g.append("text").attr("x", R + 8).attr("y", Math.max(qTop + 20, yq(n26) + 4));
      t.append("tspan").style("fill", C.ink).text(`2026: ${fInt(n26)}`); t.append("tspan").attr("x", R + 8).attr("dy", "1.25em").text(T("q3To", { d: fmtDayShort(dayDate(ING.d1)) }));
    }
    g.append("g").attr("class", "axis").attr("transform", `translate(0,${bot})`).call(d3.axisBottom(x).tickValues(yrs.filter((v) => v % (phone ? 20 : 10) === 0)).tickSizeOuter(0));
  }

  // spotlight: the 14 days before each quake of 4 or more, day by day: rain on the left, temperature against the normal for the date on the right
  let DAYS = null;
  function daysData() {
    if (DAYS) return DAYS;
    const byDay = new Map(); for (const e of D) if (e.kind === "md" && e.mag >= 4 - 1e-6) byDay.set(e.day, Math.max(byDay.get(e.day) || 0, e.mag));
    const qs = [...byDay].map(([day, mag]) => ({ day, mag })).sort((a, b) => a.day - b.day);
    // rain of 1 mm or more on the 2nd, 3rd or 4th day before
    const wet = (d) => rainA[d - 2] >= 1 || rainA[d - 3] >= 1 || rainA[d - 4] >= 1;
    const d0 = dateToDay("2023-06-01"); let n = 0, k = 0; for (let d = d0; d < NDAY; d++) { n++; if (wet(d)) k++; }
    DAYS = { qs, wetN: qs.filter((q) => wet(q.day)).length, base: k / n };
    return DAYS;
  }
  function daysChart(g) {
    const { qs } = daysData(), K = 14, phone = PHONE, m = M(), fs = phone ? "10.5px" : null;
    const labW = phone ? 84 : 140, gap = phone ? 16 : 40, x0 = (phone ? 6 : m.l - 30) + labW, right = phone ? W - 8 : W - m.r;
    const pw = (right - x0 - gap) / 2, cw = pw / K, top0 = m.t + (phone ? 40 : 52), foot = 60;
    // on a computer the rows grow until the cells are square, and the block sits in the middle of the free height
    const bot = (phone ? Math.round(H * 0.5) : H - m.b) - foot, rh = Math.min(phone ? 22 : cw, (bot - top0) / qs.length);
    const top = phone ? top0 : top0 + Math.max(0, (bot - top0 - rh * qs.length) / 2), yEnd = top + rh * qs.length;
    const rainC = d3.scaleSqrt().domain([0, 25]).range(["#E6EFF8", C.rain]).clamp(true);
    const tempC = d3.scaleLinear().domain([-5, 0, 5]).range(["#6F8FC4", "#F2EEEC", C.warm]).clamp(true);
    const fmtRow = (d) => TIME[LANG].utcFormat("%-d %b %y")(d);
    const panels = [{ x: x0, kind: "rain", title: T("daysRain") }, { x: x0 + pw + gap, kind: "temp", title: T("daysTemp") }];
    for (const p of panels) {
      // the title on one line, or two on phones
      const tl = phone ? p.title.split(", ") : [p.title];
      tl.forEach((s, k) => g.append("text").attr("x", p.x).attr("y", top - 10 - 13 * (tl.length - 1 - k)).style("fill", C.ink).style("font-size", fs).text(s));
      // the outer labels sit inside their panel, so the two panels' labels never meet
      for (const j of [0, 7, 13]) g.append("text").attr("x", j === 0 ? p.x + 1 : j === 13 ? p.x + pw - 1 : p.x + (j + 0.5) * cw).attr("y", yEnd + 14).attr("text-anchor", j === 0 ? "start" : j === 13 ? "end" : "middle").style("font-size", fs).text(`−${K - j}`);
    }
    g.append("text").attr("x", (x0 + right) / 2).attr("y", yEnd + 30).attr("text-anchor", "middle").style("font-size", fs).text(T("daysAxis"));
    qs.forEach((q, r) => {
      const y = top + r * rh;
      g.append("text").attr("x", x0 - 8).attr("y", y + rh / 2 + 4).attr("text-anchor", "end").style("fill", C.ink).style("font-size", fs).text(`${fmtRow(dayDate(q.day))} · ${f1(q.mag)}`);
      for (const p of panels) for (let j = 0; j < K; j++) {
        const d = q.day - (K - j), v = p.kind === "rain" ? rainA[d] : tanomA[d], dry = p.kind === "rain" && v < 1; // a rainy day is 1 mm or more, as in the count below
        const tip = (e) => showTip(e, `<b>${fmtDay(dayDate(d))}</b><br>${K - j === 1 ? T("dayBefore1") : T("daysBefore", { n: K - j })}<br>${T("tipDayRain", { mm: f1(rainA[d]) })}<br>${T("tipDayTemp", { t: signed(tanomA[d]) })}`);
        g.append("rect").attr("class", "tipmark").attr("x", p.x + j * cw + 1).attr("y", y + 1).attr("width", cw - 2).attr("height", rh - 2).attr("rx", 2)
          .attr("fill", dry ? C.paper : p.kind === "rain" ? rainC(v) : tempC(v)).attr("stroke", dry ? C.divider : "none").style("pointer-events", "all").on("pointermove", tip).on("pointerleave", hideTip).on("click", TOUCH ? tip : null);
      }
    });
    // the days the text counts: the 4th, 3rd and 2nd day before
    g.append("rect").attr("x", panels[0].x + (K - 4) * cw).attr("y", top - 1).attr("width", 3 * cw).attr("height", yEnd - top + 2).attr("rx", 3)
      .attr("fill", "none").attr("stroke", C.ink).attr("stroke-width", 1.2).style("pointer-events", "none");
    // keys, under each panel
    const ky = yEnd + foot - 4, sw = phone ? 10 : 14;
    [[0, phone ? "<1" : T("daysDry")], [5, "5"], [25, "25+ mm"]].forEach(([v, lab], k) => {
      const x = panels[0].x + k * (pw / 3);
      g.append("rect").attr("x", x).attr("y", ky - sw + 3).attr("width", sw).attr("height", sw).attr("rx", 2).attr("fill", v ? rainC(v) : C.paper).attr("stroke", v ? "none" : C.divider);
      g.append("text").attr("x", x + sw + 4).attr("y", ky).style("font-size", fs).text(lab);
    });
    [[-4, phone ? "−4" : "−4 °C"], [0, "0"], [4, "+4 °C"]].forEach(([v, lab], k) => {
      const x = panels[1].x + k * (pw / 3);
      g.append("rect").attr("x", x).attr("y", ky - sw + 3).attr("width", sw).attr("height", sw).attr("rx", 2).attr("fill", tempC(v));
      g.append("text").attr("x", x + sw + 4).attr("y", ky).style("font-size", fs).text(lab);
    });
  }

  // ---------- language switch ----------
  function setLang(l) {
    if (!TXT[l] || l === LANG) return;
    LANG = l; store.set("falanghina-lang", l);
    // the address carries the language too, so a reload or a shared link keeps it (the step stays in the hash)
    const u = new URLSearchParams(location.search); u.set("lang", l); history.replaceState(null, "", location.pathname + "?" + u + location.hash);
    applyText();
    const gs = buildAnn(step, camNow || (STEPS[step].cam ? STEPS[step].cam() : null), true); gs.forEach((g) => g.style("opacity", 1));
    draw();
  }
  document.querySelectorAll(".lang button").forEach((b) => b.addEventListener("click", () => setLang(b.dataset.lang)));

  // ---------- scrolling ----------
  size();
  squareGeom();
  applyText();
  goTo("intro", true);
  const STEP_EL = [...document.querySelectorAll(".step")], CARD_EL = STEP_EL.map((el) => el.querySelector(".card"));
  let reading = 0, rq = 0, jumping = false;
  function pickStep() {
    rq = 0; if (jumping) return;
    // on phones the card sits at the bottom of the screen, so it takes over as soon as it is mostly in view
    const vh = innerHeight, n = STEP_EL.length, phone = innerWidth <= 860, fwd = phone ? 0.8 : 0.62, back = phone ? 0.45 : 0.38;
    while (reading + 1 < n && CARD_EL[reading + 1].getBoundingClientRect().top < fwd * vh) reading++;
    while (reading > 0 && CARD_EL[reading - 1].getBoundingClientRect().bottom > back * vh) reading--;
    const name = STEP_EL[reading].dataset.step;
    if (name !== step) goTo(name);
  }
  addEventListener("scroll", () => { if (!rq) rq = requestAnimationFrame(pickStep); }, { passive: true });
  // chapter links: glide to the chapter's first card, and change the picture once, when the page has stopped
  function navTo(name, instant = false) {
    const k = STEP_EL.findIndex((el) => el.dataset.step === name); if (k < 0) return;
    const r = CARD_EL[k].getBoundingClientRect(), y = Math.max(0, scrollY + r.top - (innerWidth <= 860 ? 0.55 : 0.4) * innerHeight);
    jumping = true; window.scrollTo({ top: y, behavior: instant ? "auto" : "smooth" });
    let lastY = -1, still = 0; const t0 = performance.now();
    const check = () => {
      still = Math.abs(scrollY - lastY) < 1 ? still + 1 : 0; lastY = scrollY;
      if (still >= 3 || performance.now() - t0 > 2500) { jumping = false; pickStep(); } else setTimeout(check, 60);
    };
    setTimeout(check, 120);
  }
  document.querySelectorAll(".chapters a").forEach((a) => a.addEventListener("click", (e) => { e.preventDefault(); navTo(a.dataset.go); }));
  // a link to a step (#ring) opens on that step
  const hashStep = decodeURIComponent(location.hash.slice(1));
  STEPS_READY = true;
  if (STEPS[hashStep] && hashStep !== "intro") navTo(hashStep, true); else pickStep();
  function relayout() { size(); squareGeom(); fill("sqN"); const s = step; step = null; anim = null; stopIdle(); camNow = null; goTo(s, true); }
  map.on("load", relayout);
  // the canvas draws its labels in IBM Plex Sans: lay out again once the font has arrived
  const BODY = "12.5px 'IBM Plex Sans'";
  if (document.fonts && !document.fonts.check(BODY)) document.fonts.load(BODY).then(relayout);
  let rz = null;
  addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(relayout, 200); });
  window.__ready = true;
  window.__story = { goTo, setLang, draw, cur, pick: pickStep, navTo, get step() { return step; }, get anim() { return anim; }, get slab() { return SLAB; } };
})().catch((e) => { console.error(e); document.body.insertAdjacentHTML("afterbegin", `<pre style="color:#8a3b30;padding:16px">${e.stack || e}</pre>`); });
