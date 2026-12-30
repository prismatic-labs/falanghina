/* Campi Flegrei earthquakes and the weather. Data: data.json (built by scripts/prep_site.py). */
(async function () {
  const C = {
    ink: "#2B2228", sec: "#6B5F66", rule: "#DDD0D3", divider: "#EFE6E8", surface: "#FBF7F4", paper: "#FFFFFF",
    quake: "#8E1F42", deep: "#4A0F2A", shallow: "#CF6D8C", rain: "#3D7DB8", rainText: "#2F689C",
    sand: "#E8BCCB", faint: "#DCD2D5", coast: "#ADA0A5", warm: "#B5802A", grey: "#BFB3B8",
  };
  const LANG = window.CF_LANG || "it", TT = (en, it) => (LANG === "it" ? it : en);
  if (LANG === "it") {
    d3.formatDefaultLocale({ decimal: ",", thousands: ".", grouping: [3], currency: ["", " €"] });
    d3.timeFormatDefaultLocale({ dateTime: "%A %e %B %Y, %X", date: "%d/%m/%Y", time: "%H:%M:%S", periods: ["AM", "PM"],
      days: ["domenica", "lunedì", "martedì", "mercoledì", "giovedì", "venerdì", "sabato"], shortDays: ["dom", "lun", "mar", "mer", "gio", "ven", "sab"],
      months: ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"],
      shortMonths: ["gen", "feb", "mar", "apr", "mag", "giu", "lug", "ago", "set", "ott", "nov", "dic"] });
  }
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
  const fmtDay = d3.utcFormat("%-d %b %Y");
  const fmtMonth = d3.utcFormat("%b %Y");
  const fmtTime = (d) => d3.utcFormat("%-d %b %Y, %H:%M")(toLocal(d)) + TT(" Italian time", " ora italiana");
  const f1 = d3.format(".1f"), fInt = d3.format(",");
  const signed = (v) => (Math.abs(v) < 0.05 ? "" : v > 0 ? "+" : "−") + f1(Math.abs(v)); // a true minus sign, none on a value that rounds to zero
  const DPR = window.devicePixelRatio || 1;

  // ---------- tooltip and small helpers ----------
  const tip = $("tip");
  function showTip(e, html) {
    tip.innerHTML = html; tip.style.display = "block";
    const pad = 14, r = tip.getBoundingClientRect();
    let x = e.clientX + pad, y = e.clientY + pad;
    if (x + r.width > innerWidth - 8) x = e.clientX - r.width - pad;
    if (y + r.height > innerHeight - 8) y = e.clientY - r.height - pad;
    tip.style.left = x + "px"; tip.style.top = y + "px";
  }
  const hideTip = () => { tip.style.display = "none"; };
  const diamondPath = (ctx, x, y, h) => { ctx.moveTo(x, y - h); ctx.lineTo(x + h, y); ctx.lineTo(x, y + h); ctx.lineTo(x - h, y); ctx.closePath(); };
  const diamondD = (x, y, h) => `M${x},${y - h}L${x + h},${y}L${x},${y + h}L${x - h},${y}Z`;
  const fill = (key, html) => document.querySelectorAll(`[data-fill="${key}"]`).forEach((el) => { el.innerHTML = html; });
  function layer(el, W, H) {
    // a canvas with an svg on top, both W x H, inside el
    el.innerHTML = ""; el.classList.add("stack"); el.style.height = H + "px";
    const canvas = d3.select(el).append("canvas").attr("width", W * DPR).attr("height", H * DPR).style("width", W + "px").style("height", H + "px").node();
    const ctx = canvas.getContext("2d"); ctx.scale(DPR, DPR);
    const svg = d3.select(el).append("svg").attr("width", W).attr("height", H);
    return { canvas, ctx, svg };
  }
  function segGroup(attr, onPick) {
    document.querySelectorAll(`[${attr}]`).forEach((b) => b.addEventListener("click", () => { setSeg(attr, b.getAttribute(attr)); onPick(b.getAttribute(attr)); }));
  }
  function setSeg(attr, val) {
    document.querySelectorAll(`[${attr}]`).forEach((x) => { const on = x.getAttribute(attr) === String(val); x.classList.toggle("on", on); x.setAttribute("aria-checked", on); });
  }

  // ---------- geometry and clusters ----------
  const KX = 84.2, KY = 111.2, RITE = [40.8213, 14.1212];
  const DEPK = DATA.depUnit === "m" ? 1000 : 100; // depths are stored in metres (scripts/add_precision.py)
  const ZB = DATA.zones.bounds, ZNAME = TT(DATA.zones.names, ["Nord-est", "Est", "Ovest"]), ZLONG = TT(DATA.zones.long, ["sotto la Solfatara e Pisciarelli", "lungo la costa verso Bagnoli", "sotto il golfo e il Monte Nuovo"]);
  const placeName = (n) => (n === "Pozzuoli harbour" ? TT(n, "Porto di Pozzuoli") : n);
  function zoneOf(x, y) {
    const az = (Math.atan2(x, y) * 180 / Math.PI + 360) % 360;
    for (let i = 0; i < 3; i++) {
      const lo = ZB[(i + 2) % 3], hi = ZB[i];
      if (lo < hi ? az >= lo && az < hi : az >= lo || az < hi) return i;
    }
    return 0;
  }
  const mercX = (lon) => (lon + 180) / 360;
  const mercY = (lat) => { const s = Math.sin(lat * Math.PI / 180); return 0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI); };

  // ---------- data ----------
  const CATS = {};
  for (const [k, c] of Object.entries(DATA.catalogues)) {
    const n = c.t.length, ev = {
      key: k, n, t: Int32Array.from(c.t), day: Int32Array.from(c.t, localDay),
      lat: Float64Array.from(c.lat, (v) => v / 1e4), lon: Float64Array.from(c.lon, (v) => v / 1e4),
      dep: Float32Array.from(c.dep, (v) => v / DEPK), mag: Float32Array.from(c.mag, (v) => v / 100),
      d0: dateToDay(c.start), d1: dateToDay(c.end),
    };
    ev.x = Float32Array.from(ev.lon, (v) => (v - RITE[1]) * KX);
    ev.y = Float32Array.from(ev.lat, (v) => (v - RITE[0]) * KY);
    ev.z = Int8Array.from(ev.x, (v, i) => zoneOf(v, ev.y[i]));
    ev.mx = Float64Array.from(ev.lon, mercX); ev.my = Float64Array.from(ev.lat, mercY);
    ev.year = Int16Array.from(ev.day, (v) => dayDate(v).getUTCFullYear());
    ev.ord = Uint32Array.from(d3.range(n).sort((a, b) => ev.mag[a] - ev.mag[b] || a - b));
    CATS[k] = ev;
  }
  const TAN = CATS.tan, ING = CATS.ingv;
  const rainA = Float64Array.from(DATA.weather.rain, (v) => v / 10);
  const tanomA = Float64Array.from(DATA.weather.tanom, (v) => v / 100);
  const ND = rainA.length;
  const prefix = (a) => { const p = new Float64Array(a.length + 1); for (let i = 0; i < a.length; i++) p[i + 1] = p[i] + a[i]; return p; };
  const preRain = prefix(rainA), preTemp = prefix(tanomA);
  // total over the days a..b before day d (0 = the day itself)
  const win = (pre, d, a, b) => (d - b < 0 || d - a >= ND) ? NaN : pre[d - a + 1] - pre[d - b];

  // quakes of magnitude 2.5 or more on the Osservatorio Vesuviano's scale: its own catalogue for 2022 and 2023, the INGV
  // event service from 2024. Each is placed where the detailed catalogue located it while that catalogue runs.
  const OVC = (() => {
    const c = DATA.ov, ev = { n: c.t.length, t: Int32Array.from(c.t), day: Int32Array.from(c.t, localDay), lat: Float64Array.from(c.lat, (v) => v / 1e4), lon: Float64Array.from(c.lon, (v) => v / 1e4), dep: Float32Array.from(c.dep, (v) => v / DEPK), mag: Float32Array.from(c.mag, (v) => v / 100) };
    ev.x = Float32Array.from(ev.lon, (v) => (v - RITE[1]) * KX); ev.y = Float32Array.from(ev.lat, (v) => (v - RITE[0]) * KY);
    ev.z = Int8Array.from(ev.x, (v, i) => zoneOf(v, ev.y[i])); ev.year = Int16Array.from(ev.day, (v) => dayDate(v).getUTCFullYear());
    return ev;
  })();
  const CAND = [], Y2024 = (Date.UTC(2024, 0, 1) - T0) / 60000;
  // which detailed-catalogue quake each of the Observatory's is: matched once, at full time precision, by scripts/add_precision.py (the story uses the same)
  const MATCH = { ov: new Map(DATA.match ? DATA.match.ov : []), ingv: new Map(DATA.match ? DATA.match.ingv : []) };
  const ingAt = new Map();
  for (let j = 0; j < ING.n; j++) { const b = ingAt.get(ING.t[j]); if (b === undefined || ING.mag[j] > ING.mag[b]) ingAt.set(ING.t[j], j); }
  const near = (m, t) => { for (const dt of [0, -1, 1]) { const b = m.get(t + dt); if (b !== undefined) return b; } return null; };
  for (let j = 0; j < OVC.n; j++) {
    if (OVC.mag[j] < 2.5 || OVC.t[j] >= Y2024) continue;
    const m = MATCH.ov.get(j), loc = m === undefined ? null : m, ing = loc === null ? near(ingAt, OVC.t[j]) : null;
    if (loc === null && ing === null) continue; // the map can only point at quakes it holds
    const [cat, i] = loc !== null ? ["tan", loc] : ["ingv", ing], E = loc !== null ? TAN : OVC, k = loc !== null ? loc : j;
    CAND.push({ cat, i, src: "ov", t: OVC.t[j], day: OVC.day[j], mag: OVC.mag[j], dep: E.dep[k], x: E.x[k], y: E.y[k], z: E.z[k], year: OVC.year[j] });
  }
  for (let j = 0; j < ING.n; j++) {
    if (ING.mag[j] < 2.5 || ING.t[j] < Y2024) continue;
    const m = MATCH.ingv.get(j), loc = m === undefined ? null : m;
    const E = loc === null ? ING : TAN, k = loc === null ? j : loc;
    CAND.push({ cat: "ingv", i: j, src: "ov", t: ING.t[j], day: ING.day[j], mag: ING.mag[j], dep: E.dep[k], x: E.x[k], y: E.y[k], z: E.z[k], year: ING.year[j] });
  }
  const STORY_LO = TAN.d0, STORY_HI = Math.min(ING.d1, ND - 1);
  const qTip = (q) => `<b>${fmtTime(toDate(q.t))}</b><br>${TT(`Magnitude ${f1(q.mag)}, ${f1(q.dep)} km deep`, `Magnitudo ${f1(q.mag)}, profondità ${f1(q.dep)} km`)}<br><span class="k">${TT("Osservatorio Vesuviano magnitude", "magnitudo dell'Osservatorio Vesuviano")}</span>`;

  // ================= 1. calendar =================
  const CAL = {};
  function drawCalendar() {
    const el = $("calendar"); el.innerHTML = "";
    const years = [2022, 2023, 2024, 2025, 2026];
    const W = el.clientWidth, m = { l: 56, r: 40, t: 26, b: 4 }, rowH = 96, H = m.t + years.length * rowH + m.b;
    const svg = d3.select(el).append("svg").attr("width", W).attr("height", H);
    const x = d3.scaleLinear().domain([0, 366]).range([m.l, W - m.r]);
    const weeks = years.map((y) => {
      const a = dateToDay(`${y}-01-01`), b = dateToDay(`${y + 1}-01-01`), out = [];
      for (let s = a; s < b; s += 7) { let tot = 0; for (let d = s; d < Math.min(s + 7, b); d++) if (d < ND) tot += rainA[d]; out.push({ s: s - a, e: Math.min(s + 7, b) - a, tot }); }
      return out;
    });
    const yr = d3.scaleLinear().domain([0, d3.max(weeks.flat(), (w) => w.tot)]).range([0, 40]);
    const mStart = d3.range(13).map((k) => dateToDay(k < 12 ? `2023-${String(k + 1).padStart(2, "0")}-01` : "2024-01-01") - dateToDay("2023-01-01"));
    // a month narrower than a short name gets its initial
    const narrow = (x(366) - x(0)) / 12 < 34;
    const mNames = narrow ? TT("JFMAMJJASOND", "GFMAMGLASOND").split("") : d3.range(12).map((k) => d3.utcFormat("%b")(new Date(Date.UTC(2023, k, 1))));
    mNames.forEach((nm, k) => svg.append("text").attr("x", x((mStart[k] + mStart[k + 1]) / 2)).attr("y", 14).attr("text-anchor", "middle").text(nm));
    CAL.rows = years.map((y, r) => {
      const top = m.t + r * rowH, base = top + 86, lane = top + 24, a = dateToDay(`${y}-01-01`);
      const apr = dateToDay(`${y}-04-01`) - a, oct = dateToDay(`${y}-10-01`) - a, end = dateToDay(`${y + 1}-01-01`) - a;
      for (const [s0, s1] of [[0, apr], [oct, end]]) svg.append("rect").attr("x", x(s0)).attr("y", top + 4).attr("width", x(s1) - x(s0)).attr("height", rowH - 8).attr("fill", C.rain).attr("opacity", 0.08);
      mStart.slice(0, 12).forEach((d) => svg.append("line").attr("x1", x(d)).attr("x2", x(d)).attr("y1", top + 4).attr("y2", top + rowH - 4).attr("stroke", C.divider));
      svg.append("line").attr("x1", x(0)).attr("x2", x(end)).attr("y1", base).attr("y2", base).attr("stroke", C.rule);
      svg.append("text").attr("x", m.l - 12).attr("y", top + 52).attr("text-anchor", "end").style("font-size", "15px").style("fill", C.ink).text(y);
      svg.append("g").selectAll("rect").data(weeks[r]).join("rect")
        .attr("x", (w) => x(w.s) + 0.5).attr("width", (w) => Math.max(1, x(w.e) - x(w.s) - 1.5)).attr("rx", 1)
        .attr("y", (w) => base - yr(w.tot)).attr("height", (w) => yr(w.tot)).attr("fill", C.rain).attr("opacity", 0.85)
        .on("pointermove", (e, w) => showTip(e, TT(`<b>Week from ${fmtDay(dayDate(a + w.s))}</b><br>${f1(w.tot)} mm of rain`, `<b>Settimana dal ${fmtDay(dayDate(a + w.s))}</b><br>${f1(w.tot)} mm di pioggia`))).on("pointerleave", hideTip);
      return { y, a, lane };
    });
    CAL.x = x; CAL.g = svg.append("g"); CAL.lab = svg.append("g");
    // share of rain in October to March, over the same years
    let wet = 0, tot = 0;
    for (let d = dateToDay("2022-01-01"); d < ND; d++) { const mo = dayDate(d).getUTCMonth(); tot += rainA[d]; if (mo <= 2 || mo >= 9) wet += rainA[d]; }
    CAL.rainShare = Math.round(100 * wet / tot);
    // the note on summers, counted from the data so it stays right when the data grow
    const q4 = CAND.filter((q) => q.mag >= 4 - 1e-6 && q.year >= 2022).sort((a, b) => a.day - b.day);
    if (q4.length) {
      const summer = q4.filter((q) => { const mo = dayDate(q.day).getUTCMonth(); return mo >= 4 && mo <= 6; }).length;
      const lastDay = d3.max(CAND, (q) => q.day);
      const summers = d3.range(2022, 2040).filter((y) => dateToDay(`${y}-05-01`) > q4[0].day && dateToDay(`${y}-08-01`) <= lastDay).length;
      const NUM = TT(["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty"],
        ["nessuna", "una", "due", "tre", "quattro", "cinque", "sei", "sette", "otto", "nove", "dieci", "undici", "dodici", "tredici", "quattordici", "quindici", "sedici", "diciassette", "diciotto", "diciannove", "venti"]);
      const word = (n) => (n < NUM.length ? NUM[n] : fInt(n)), cap = (s) => s[0].toUpperCase() + s.slice(1);
      const first = d3.utcFormat("%B %Y")(dayDate(q4[0].day));
      fill("calNote", TT(`${cap(word(summer))} of the ${word(q4.length)} quakes of magnitude 4 or more came between May and July. The first came in ${first}, so there are only ${word(summers)} summers to compare, and the pattern was noticed after looking at the data. It is too early to tell whether it holds.`,
        `${cap(word(summer))} delle ${word(q4.length)} scosse di magnitudo 4 o più sono arrivate tra maggio e luglio. La prima è di ${first}: ci sono solo ${word(summers)} estati da confrontare, e lo schema è stato notato dopo aver visto i dati. È presto per dire se si ripete.`));
    }
    updateCalendar();
  }
  function updateCalendar() {
    const S = +$("calMag").value; $("calOut").textContent = f1(S);
    const qs = CAND.filter((q) => q.mag >= S - 1e-6 && q.year >= 2022 && q.year <= 2026).sort((a, b) => a.mag - b.mag);
    const pos = (q) => { const r = CAL.rows[q.year - 2022]; return [CAL.x(q.day - r.a + 0.5), r.lane]; };
    const h = (q) => 3 + (q.mag - 2.5) * 2.9;
    CAL.g.selectAll("path").data(qs, (q) => q.cat + q.i).join("path")
      .attr("d", (q) => { const [cx, cy] = pos(q); return diamondD(cx, cy, h(q)); })
      .attr("fill", C.quake).attr("stroke", C.surface).attr("stroke-width", 1.2).style("cursor", "pointer")
      .on("pointermove", (e, q) => showTip(e, qTip(q) + `<br><span class="k">${TT("click to see it on the map", "clicca per vederla sulla mappa")}</span>`))
      .on("pointerleave", hideTip).on("click", (e, q) => { hideTip(); focusQuake(q); });
    CAL.lab.selectAll("text").data(qs.filter((q) => q.mag >= 4.3), (q) => q.cat + q.i).join("text")
      .attr("x", (q) => pos(q)[0] + h(q) + 3).attr("y", (q) => pos(q)[1] - h(q) + 3).style("font-size", "12px").style("fill", C.ink).text((q) => f1(q.mag));
    const wet = qs.filter((q) => { const mo = dayDate(q.day).getUTCMonth(); return mo <= 2 || mo >= 9; }).length;
    fill("calText", qs.length ? TT(`<b>${wet}</b> of the <b>${qs.length}</b> came in the shaded months, October to March, which get ${CAL.rainShare}% of the rain.`, `<b>${wet}</b> delle <b>${qs.length}</b> sono arrivate nei mesi evidenziati, da ottobre a marzo, che ricevono il ${CAL.rainShare}% della pioggia.`) : TT("No quakes this strong yet.", "Ancora nessuna scossa così forte."));
  }

  // ================= 2. weather before strong quakes =================
  const SQ = {};
  function drawSquare() {
    const el = $("square"); el.innerHTML = "";
    const byDay = new Map();
    for (const q of CAND) if (q.mag >= 3 && q.day >= STORY_LO && q.day <= STORY_HI) { const b = byDay.get(q.day); if (!b || q.mag > b.mag) byDay.set(q.day, q); }
    SQ.days = [...byDay.values()].sort((a, b) => a.mag - b.mag); SQ.isS = new Set(byDay.keys());
    const S = Math.min(el.clientWidth, 540), m = { l: 40, r: 14, t: 14, b: S - 54 < 420 ? 74 : 56 }, side = S - m.l - m.r;
    SQ.narrow = side < 420; // the axis label takes two lines
    const svg = d3.select(el).append("svg").attr("width", S).attr("height", side + m.t + m.b);
    const x = d3.scaleLinear().domain([0, 1]).range([m.l + 12, m.l + side - 12]), y = d3.scaleLinear().domain([0, 1]).range([m.t + side - 44, m.t + 44]);
    const X0 = m.l, X1 = m.l + side, Y0 = m.t + side, Y1 = m.t;
    SQ.x = x; SQ.y = y;
    svg.append("rect").attr("x", X0).attr("y", Y1).attr("width", side).attr("height", side).attr("fill", C.paper).attr("stroke", C.rule).attr("rx", 6);
    svg.append("line").attr("x1", x(0.5)).attr("x2", x(0.5)).attr("y1", Y0).attr("y2", Y1).attr("stroke", C.rule).attr("stroke-dasharray", "4 4");
    svg.append("line").attr("x1", X0).attr("x2", X1).attr("y1", y(0.5)).attr("y2", y(0.5)).attr("stroke", C.rule).attr("stroke-dasharray", "4 4");
    // on a narrow square only the counts: the axes already say which corner is drier or warmer
    const words = side >= 420;
    const corner = (cx, cy, anchor, lab) => {
      if (!words) lab = "";
      const t = svg.append("text").attr("x", cx).attr("y", cy).attr("text-anchor", anchor);
      const n = t.append("tspan").style("font-size", "22px").style("fill", C.ink).style("font-family", "Space Grotesk, IBM Plex Sans, sans-serif");
      const l = t.append("tspan").style("font-size", "12.5px").attr("dx", 6).text(lab);
      if (anchor === "end") { n.remove(); t.append(() => n.node()); l.attr("dx", 0); n.attr("dx", 6); }
      return n;
    };
    SQ.c = {
      ww: corner(X1 - 12, Y1 + 28, "end", TT("wetter and warmer", "più piovoso e più caldo")), dw: corner(X0 + 12, Y1 + 28, "start", TT("drier and warmer", "più secco e più caldo")),
      wc: corner(X1 - 12, Y0 - 12, "end", TT("wetter and cooler", "più piovoso e più fresco")), dc: corner(X0 + 12, Y0 - 12, "start", TT("drier and cooler", "più secco e più fresco")),
    };
    SQ.g = svg.append("g");
    SQ.ring = svg.append("path").attr("fill", "none").attr("stroke", C.ink).attr("stroke-width", 1.8).style("pointer-events", "none");
    SQ.ex = SQ.days.length ? SQ.days[SQ.days.length - 1] : null;
    const bl = Y0 + 18;
    svg.append("text").attr("x", X0).attr("y", bl).text(TT("drier", "più secco"));
    svg.append("text").attr("x", X1).attr("y", bl).attr("text-anchor", "end").text(TT("wetter", "più piovoso"));
    SQ.xl = svg.append("text").attr("x", x(0.5)).attr("y", bl + 22).attr("text-anchor", "middle").attr("class", "chart-label");
    svg.append("text").attr("transform", `translate(${m.l - 10},${Y0}) rotate(-90)`).text(TT("cooler", "più fresco"));
    svg.append("text").attr("transform", `translate(${m.l - 10},${y(0.5)}) rotate(-90)`).attr("text-anchor", "middle").attr("class", "chart-label").text(TT("Temperature, same days", "Temperatura, stessi giorni"));
    svg.append("text").attr("transform", `translate(${m.l - 10},${Y1}) rotate(-90)`).attr("text-anchor", "end").text(TT("warmer", "più caldo"));
    fill("dayCount", fInt(SQ.days.length));
    updateSquare();
  }
  function updateSquare() {
    const N = +$("sqDays").value; $("sqOut").textContent = N;
    const rainN = (d) => win(preRain, d, 1, N), tempN = (d) => win(preTemp, d, 1, N) / N;
    // compared in whole tenths of a millimetre and hundredths of a degree, so that equal totals tie exactly
    const rk = (d) => Math.round(rainN(d) * 10), tk = (d) => Math.round(win(preTemp, d, 1, N) * 100);
    const pts = SQ.days.map((q) => {
      const d = q.day, r0 = rainN(d), t0 = tempN(d), rq = rk(d), tq = tk(d);
      let n = 0, rb = 0, tb = 0;
      for (let j = Math.max(STORY_LO, d - 45); j <= Math.min(STORY_HI, d + 45); j++) {
        if (SQ.isS.has(j)) continue;
        const rj = rk(j), tj = tk(j); n++;
        rb += rj < rq ? 1 : rj === rq ? 0.5 : 0; tb += tj < tq ? 1 : tj === tq ? 0.5 : 0;
      }
      return { q, px: rb / n, py: tb / n, sx: Math.sign(2 * rb - n), sy: Math.sign(2 * tb - n), r0, t0 };
    });
    // a day exactly on a dividing line belongs to no corner; say how many there are
    const mid = pts.filter((p) => !p.sx || !p.sy).length;
    const xa = TT(`Rain in the previous ${N} days`, `Pioggia nei ${N} giorni precedenti`), xb = TT("compared with the days around it", "rispetto ai giorni vicini") + (mid ? TT(` (${mid} on a dividing line)`, ` (${mid} su una linea di mezzo)`) : "");
    SQ.xl.text(null);
    if (SQ.narrow) [xa, xb].forEach((t, k) => SQ.xl.append("tspan").attr("x", SQ.xl.attr("x")).attr("dy", k ? "1.35em" : 0).text(t));
    else SQ.xl.text(`${xa}, ${xb}`);
    SQ.g.selectAll("path").data(pts, (p) => p.q.day).join("path")
      .attr("d", (p) => diamondD(SQ.x(p.px), SQ.y(p.py), 4.5 + (p.q.mag - 3) * 3))
      .attr("fill", C.quake).attr("stroke", C.surface).attr("stroke-width", 1.2).attr("opacity", 0.92).style("cursor", "pointer")
      .on("pointermove", (e, p) => { showTip(e, `<b>${fmtDay(dayDate(p.q.day))}</b>, ${TT("magnitude", "magnitudo")} ${f1(p.q.mag)}<br><span class="k">${TT("click to see it on the map", "clicca per vederla sulla mappa")}</span>`); if (SQ.ex !== p.q) { SQ.ex = p.q; drawExample(); } })
      .on("pointerleave", hideTip).on("click", (e, p) => { hideTip(); if (window.CF_TOUCH) { SQ.ex = p.q; drawExample(); } else focusQuake(p.q); }); // on a touch screen a tap shows the comparison below, which hovering shows elsewhere
    const cnt = (fx, fy) => pts.filter((p) => p.sx === (fx ? 1 : -1) && p.sy === (fy ? 1 : -1)).length;
    SQ.c.ww.text(cnt(1, 1)); SQ.c.dw.text(cnt(0, 1)); SQ.c.wc.text(cnt(1, 0)); SQ.c.dc.text(cnt(0, 0));
    SQ.pts = pts; drawExample();
  }
  function drawExample() {
    const q = SQ.ex; if (!q) return;
    const N = +$("sqDays").value, rainN = (d) => win(preRain, d, 1, N), tempN = (d) => win(preTemp, d, 1, N) / N;
    const rs = [], ts = [];
    for (let j = Math.max(STORY_LO, q.day - 45); j <= Math.min(STORY_HI, q.day + 45); j++) { if (SQ.isS.has(j)) continue; rs.push(rainN(j)); ts.push(tempN(j)); }
    const r0 = rainN(q.day), t0 = tempN(q.day), rb = rs.filter((v) => v < r0).length, tb = ts.filter((v) => v < t0).length;
    fill("sqDay", TT(`the magnitude ${f1(q.mag)} quake of ${fmtDay(dayDate(q.day))}`, `la scossa di magnitudo ${f1(q.mag)} del ${fmtDay(dayDate(q.day))}`));
    // plain sentences: the amount of rain, and how many comparison periods had less; the temperature against normal, and how many were cooler
    $("exRain").innerHTML = TT(`In the ${N} days before it, <b>${fInt(Math.round(r0))} mm</b> of rain fell. In <b>${rb}</b> of the ${rs.length} comparison periods (grey) it rained less.`,
      `Nei ${N} giorni precedenti sono caduti <b>${fInt(Math.round(r0))} mm</b> di pioggia. In <b>${rb}</b> dei ${rs.length} periodi di confronto (in grigio) ha piovuto meno.`);
    const tSay = t0 >= 0.05 ? TT(`The average temperature was <b>${f1(t0)} °C</b> above normal for the time of year.`, `La temperatura media ha superato di <b>${f1(t0)} °C</b> la norma del periodo.`)
      : t0 <= -0.05 ? TT(`The average temperature was <b>${f1(-t0)} °C</b> below normal for the time of year.`, `La temperatura media è stata inferiore di <b>${f1(-t0)} °C</b> alla norma del periodo.`)
      : TT("The average temperature was normal for the time of year.", "La temperatura media è stata nella norma del periodo.");
    $("exTemp").innerHTML = tSay + TT(` In <b>${tb}</b> of the ${ts.length} comparison periods it was cooler.`, ` In <b>${tb}</b> dei ${ts.length} periodi di confronto ha fatto più fresco.`);
    strip($("exRainSvg"), rs, r0, TT("drier", "più secco"), TT("wetter", "più piovoso"), q.mag);
    strip($("exTempSvg"), ts, t0, TT("cooler", "più fresco"), TT("warmer", "più caldo"), q.mag);
    const p = SQ.pts.find((v) => v.q === q);
    SQ.ring.attr("d", p ? diamondD(SQ.x(p.px), SQ.y(p.py), 4.5 + (q.mag - 3) * 3 + 4) : null);
  }
  function strip(el, vals, v0, lo, hi, mag) {
    const W = el.clientWidth || 600, H = 46, l = 14 + 7 * lo.length, r = 18 + 7 * hi.length; // room for the end labels in either language
    el.innerHTML = "";
    const svg = d3.select(el).append("svg").attr("width", W).attr("height", H);
    const ext = d3.extent([...vals, v0]); if (ext[0] === ext[1]) { ext[0] -= 1; ext[1] += 1; }
    const x = d3.scaleLinear().domain(ext).range([l, W - r]), mid = H / 2;
    svg.append("line").attr("x1", l).attr("x2", W - r).attr("y1", mid).attr("y2", mid).attr("stroke", C.divider);
    svg.selectAll("circle").data(vals).join("circle").attr("cx", (v) => x(v)).attr("cy", (v, k) => mid + (((k * 7919) % 11) - 5) * 2.6).attr("r", 3).attr("fill", C.grey).attr("opacity", 0.8);
    svg.append("path").attr("d", diamondD(x(v0), mid, 6 + Math.max(0, mag - 3) * 2)).attr("fill", C.quake).attr("stroke", C.surface).attr("stroke-width", 1.4);
    svg.append("text").attr("x", l - 8).attr("y", mid + 4).attr("text-anchor", "end").text(lo);
    svg.append("text").attr("x", W - r + 8).attr("y", mid + 4).text(hi);
  }

  // ================= 3. three clusters =================
  const ZN = { year: 0 };
  const MONTHS = d3.range(39).map((k) => Date.UTC(2022, k, 1));
  const monthIdx = (t) => { const d = toLocal(toDate(t)); return (d.getUTCFullYear() - 2022) * 12 + d.getUTCMonth(); };
  const tanM0 = []; for (let i = 0; i < TAN.n; i++) if (TAN.mag[i] >= 0) tanM0.push(i);
  function drawZones() {
    const el = $("zones"); el.innerHTML = "";
    // three columns side by side, or one column each when the CSS stacks them (narrow screens)
    const stacked = getComputedStyle(el).flexDirection === "column";
    const colW = stacked ? el.clientWidth : Math.floor((el.clientWidth - 2 * 36) / 3);
    // per-cluster month counts and size curves (whole detailed catalogue)
    const months = [0, 1, 2].map(() => new Int32Array(MONTHS.length));
    for (const i of tanM0) { const k = monthIdx(TAN.t[i]); if (k >= 0 && k < MONTHS.length) months[TAN.z[i]][k]++; }
    const mags = d3.range(0.5, 4.51, 0.1);
    const size = [0, 1, 2].map((z) => mags.map((mg) => tanM0.reduce((s, i) => s + (TAN.z[i] === z && TAN.mag[i] >= mg - 1e-6 ? 1 : 0), 0)));
    const mMax = d3.max(months, (a) => d3.max(a));
    ZN.cols = [0, 1, 2].map((z) => {
      const col = d3.select(el).append("div").attr("class", "zone-col").style("width", colW + "px");
      col.append("button").attr("type", "button").attr("class", "zone-name").html(`<b>${ZNAME[z]}</b>, ${ZLONG[z]}`)
        .on("click", () => { setZone(z); $("explore").scrollIntoView({ behavior: "smooth" }); });
      // plan view
      const PW = colW, PH = Math.round(colW * 0.82), plan = col.append("div").node(), L = layer(plan, PW, PH);
      const xs = d3.scaleLinear().domain([-4.6, 4.6]).range([0, PW]), span = 9.2 * PH / PW;
      const ys = d3.scaleLinear().domain([-span / 2 - 0.3, span / 2 - 0.3]).range([PH, 0]);
      L.svg.append("defs").append("clipPath").attr("id", `zc${z}`).append("rect").attr("width", PW).attr("height", PH).attr("rx", 6);
      const g = L.svg.append("g").attr("clip-path", `url(#zc${z})`);
      const line = d3.line().x((p) => xs(p[0])).y((p) => ys(p[1]));
      for (const c of DATA.coast) { const pts = []; for (let k = 0; k < c.length; k += 2) pts.push([c[k] / 100, c[k + 1] / 100]); g.append("path").attr("d", line(pts)).attr("fill", "none").attr("stroke", C.coast).attr("stroke-width", 1.2); }
      for (const b of [ZB[(z + 2) % 3], ZB[z]]) { const a = b * Math.PI / 180; g.append("line").attr("x1", xs(0)).attr("y1", ys(0)).attr("x2", xs(6 * Math.sin(a))).attr("y2", ys(6 * Math.cos(a))).attr("stroke", C.rule).attr("stroke-dasharray", "3 4"); }
      g.append("path").attr("d", diamondD(xs(0), ys(0), 4)).attr("fill", C.paper).attr("stroke", C.ink).attr("stroke-width", 1.3);
      L.svg.append("rect").attr("width", PW).attr("height", PH).attr("rx", 6).attr("fill", "none").attr("stroke", C.divider);
      const dg = g.append("g"), lab = g.append("g");
      if (z === 0) g.append("text").attr("x", xs(0) + 7).attr("y", ys(0) + 15).attr("class", "halo-paper").style("font-size", "11px").text(placeName("Pozzuoli harbour"));
      // depth
      const DW = colW, DH = 150, dm = { l: 34, r: 8, t: 22, b: 6 };
      const dsvg = col.append("svg").attr("width", DW).attr("height", DH);
      const dy = d3.scaleLinear().domain([0, 5]).range([dm.t, DH - dm.b]);
      dsvg.append("g").attr("class", "axis").attr("transform", `translate(${dm.l},0)`).call(d3.axisLeft(dy).ticks(5).tickSizeOuter(0));
      if (z === 0) dsvg.append("text").attr("x", dm.l).attr("y", 12).attr("class", "chart-label").text(TT("Depth where the quakes start, km", "Profondità di partenza, km"));
      const dbars = dsvg.append("g"), dmed = dsvg.append("g");
      // months
      const MW = colW, MH = 120, mm = { l: 34, r: 8, t: 24, b: 20 };
      const msvg = col.append("svg").attr("width", MW).attr("height", MH);
      const mx = d3.scaleBand().domain(d3.range(MONTHS.length)).range([mm.l, MW - mm.r]).paddingInner(0.18);
      const my = d3.scaleLinear().domain([0, mMax]).range([MH - mm.b, mm.t]).nice();
      msvg.append("g").attr("class", "axis").attr("transform", `translate(${mm.l},0)`).call(d3.axisLeft(my).ticks(3).tickFormat(d3.format("~s")).tickSizeOuter(0));
      msvg.append("g").attr("class", "axis").attr("transform", `translate(0,${MH - mm.b})`).call(d3.axisBottom(mx).tickValues([0, 12, 24, 36]).tickFormat((k) => 2022 + k / 12).tickSizeOuter(0));
      if (z === 0) msvg.append("text").attr("x", mm.l).attr("y", 12).attr("class", "chart-label").text(TT("Quakes per month, Jan 2022 to Mar 2025", "Terremoti al mese, gen 2022 - mar 2025"));
      const mbars = msvg.append("g").selectAll("rect").data(d3.range(MONTHS.length)).join("rect")
        .attr("x", (k) => mx(k)).attr("width", mx.bandwidth()).attr("y", (k) => my(months[z][k])).attr("height", (k) => my(0) - my(months[z][k])).attr("rx", 1).attr("fill", C.quake);
      msvg.append("rect").attr("x", mm.l).attr("y", mm.t).attr("width", MW - mm.l - mm.r).attr("height", MH - mm.t - mm.b).attr("fill", "transparent")
        .on("pointermove", (e) => {
          const k = Math.max(0, Math.min(MONTHS.length - 1, Math.floor((d3.pointer(e)[0] - mm.l) / mx.step())));
          ZN.cols.forEach((c) => c.mbars.attr("stroke", (j) => (j === k ? C.ink : null)).attr("stroke-width", 1.5));
          showTip(e, `<b>${fmtMonth(new Date(MONTHS[k]))}</b>` + [0, 1, 2].map((j) => `<br><span class="k">${ZNAME[j]}</span> ${fInt(months[j][k])} ${TT("quakes", "terremoti")}`).join(""));
        })
        .on("pointerleave", () => { hideTip(); ZN.cols.forEach((c) => c.mbars.attr("stroke", null)); });
      // size curves
      const SW = colW, SH = 150, sm = { l: 34, r: 8, t: 24, b: 30 };
      const ssvg = col.append("svg").attr("width", SW).attr("height", SH);
      const sx = d3.scaleLinear().domain([0.5, 4.5]).range([sm.l, SW - sm.r]);
      const sy = d3.scaleLog().domain([1, 20000]).range([SH - sm.b, sm.t]).clamp(true);
      ssvg.append("g").attr("class", "axis").attr("transform", `translate(${sm.l},0)`).call(d3.axisLeft(sy).tickValues([1, 10, 100, 1000, 10000]).tickFormat(d3.format("~s")).tickSizeOuter(0));
      ssvg.append("g").attr("class", "axis").attr("transform", `translate(0,${SH - sm.b})`).call(d3.axisBottom(sx).ticks(5).tickSizeOuter(0));
      ssvg.append("text").attr("x", (sm.l + SW - sm.r) / 2).attr("y", SH - 2).attr("text-anchor", "middle").text(TT("magnitude", "magnitudo"));
      if (z === 0) ssvg.append("text").attr("x", sm.l).attr("y", 12).attr("class", "chart-label").text(TT("Quakes of each size or larger", "Terremoti di ogni magnitudo o più"));
      const sline = d3.line().x((d, k) => sx(mags[k])).y((d) => sy(Math.max(d, 1))).defined((d) => d > 0);
      [0, 1, 2].filter((j) => j !== z).forEach((j) => ssvg.append("path").attr("d", sline(size[j])).attr("fill", "none").attr("stroke", C.faint).attr("stroke-width", 1.5));
      ssvg.append("path").attr("d", sline(size[z])).attr("fill", "none").attr("stroke", C.quake).attr("stroke-width", 2.2);
      const k25 = mags.findIndex((v) => v >= 2.5 - 1e-6);
      ssvg.append("circle").attr("cx", sx(2.5)).attr("cy", sy(size[z][k25])).attr("r", 3.5).attr("fill", C.quake);
      ssvg.append("text").attr("x", sx(2.5) + 7).attr("y", sy(size[z][k25]) - 6).style("fill", C.ink).text(TT(`${size[z][k25]} reached 2.5`, `${size[z][k25]} hanno raggiunto 2,5`));
      if (z === 0) ssvg.append("text").attr("x", SW - sm.r).attr("y", sm.t + 6).attr("text-anchor", "end").text(TT("grey: the other two clusters", "in grigio: gli altri due gruppi"));
      return { z, L, xs, ys, dg, lab, dbars, dmed, dy, dm, DW, mbars };
    });
    updateZones();
  }
  function updateZones() {
    const Y = ZN.year;
    const inYear = (yr) => !Y || yr === Y;
    // depth histograms (detailed catalogue)
    const nb = 20, hist = [0, 1, 2].map(() => new Float64Array(nb)), deps = [[], [], []];
    for (const i of tanM0) if (inYear(TAN.year[i])) { const z = TAN.z[i], b = Math.min(nb - 1, Math.floor(TAN.dep[i] / 0.25)); hist[z][b]++; deps[z].push(TAN.dep[i]); }
    const shares = hist.map((h, z) => Array.from(h, (v) => (deps[z].length ? v / deps[z].length : 0)));
    const sMax = d3.max(shares.flat()) || 1;
    for (const c of ZN.cols) {
      const z = c.z, { ctx } = c.L, W = c.L.canvas.width / DPR, H = c.L.canvas.height / DPR;
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = C.paper; ctx.beginPath(); ctx.roundRect(0, 0, W, H, 6); ctx.fill();
      const other = new Path2D(), mine = new Path2D();
      for (const i of tanM0) {
        if (!inYear(TAN.year[i])) continue;
        const px = c.xs(TAN.x[i]), py = c.ys(TAN.y[i]), p = TAN.z[i] === z ? mine : other;
        p.moveTo(px + 1.3, py); p.arc(px, py, 1.3, 0, 2 * Math.PI);
      }
      ctx.fillStyle = "rgba(191,179,184,0.45)"; ctx.fill(other);
      ctx.fillStyle = "rgba(142,31,66,0.30)"; ctx.fill(mine);
      const qs = CAND.filter((q) => q.z === z && inYear(q.year)).sort((a, b) => a.mag - b.mag);
      const h = (q) => 2.6 + (q.mag - 2.5) * 2.6;
      c.dg.selectAll("path").data(qs, (q) => q.cat + q.i).join("path")
        .attr("d", (q) => diamondD(c.xs(q.x), c.ys(q.y), h(q))).attr("fill", C.quake).attr("stroke", C.surface).attr("stroke-width", 1.1).style("cursor", "pointer")
        .on("pointermove", (e, q) => showTip(e, qTip(q) + `<br><span class="k">${TT("click to see it on the map", "clicca per vederla sulla mappa")}</span>`)).on("pointerleave", hideTip)
        .on("click", (e, q) => { hideTip(); focusQuake(q); });
      const top = qs.length ? qs[qs.length - 1] : null;
      const flip = (q) => c.xs(q.x) > W * 0.6;
      c.lab.selectAll("text").data(top ? [top] : []).join("text").attr("x", (q) => c.xs(q.x) + (flip(q) ? -1 : 1) * (h(q) + 4)).attr("y", (q) => c.ys(q.y) - h(q))
        .attr("text-anchor", (q) => (flip(q) ? "end" : "start")).attr("class", "halo-paper").style("fill", C.ink).style("font-size", "12px")
        .text((q) => TT(`largest ${f1(q.mag)}, ${fmtMonth(toDate(q.t))}`, `la più forte: ${f1(q.mag)}, ${fmtMonth(toDate(q.t))}`));
      // depth bars
      const dx = d3.scaleLinear().domain([0, sMax]).range([c.dm.l, c.DW - c.dm.r - 118]);
      c.dbars.selectAll("rect").data(shares[z]).join("rect").attr("x", c.dm.l + 1).attr("y", (v, k) => c.dy(k * 0.25) + 0.5).attr("height", c.dy(0.25) - c.dy(0) - 1.5)
        .attr("width", (v) => Math.max(0, dx(v) - c.dm.l)).attr("rx", 1.5).attr("fill", C.quake).attr("opacity", 0.85);
      const med = deps[z].length ? d3.median(deps[z]) : null;
      c.dmed.selectAll("*").remove();
      if (med === null) c.dmed.append("text").attr("x", c.dm.l + 10).attr("y", c.dy(2.5)).text(TT("the detailed catalogue ends in March 2025", "il catalogo dettagliato finisce a marzo 2025"));
      else {
        c.dmed.append("line").attr("x1", c.dm.l).attr("x2", c.DW - c.dm.r).attr("y1", c.dy(med)).attr("y2", c.dy(med)).attr("stroke", C.ink).attr("stroke-dasharray", "4 3");
        c.dmed.append("text").attr("x", c.DW - c.dm.r).attr("y", c.dy(med) - 5).attr("text-anchor", "end").style("fill", C.ink).text(TT(`half above ${f1(med)} km`, `metà sopra ${f1(med)} km`));
      }
      c.mbars.attr("opacity", (k) => (!Y || 2022 + Math.floor(k / 12) === Y ? 1 : 0.3));
    }
  }

  // ================= 4. depth and size =================
  const DM = { split: 1.5 };
  function drawDepthMag() {
    const el = $("depthmag"), W = el.clientWidth, H = 480, m = { l: 64, r: 24, t: 14, b: 50 };
    el.innerHTML = ""; el.classList.add("stack"); el.style.height = H + "px";
    const bg = d3.select(el).append("svg").attr("width", W).attr("height", H);
    const canvas = d3.select(el).append("canvas").attr("width", W * DPR).attr("height", H * DPR).style("width", W + "px").style("height", H + "px").node();
    const ctx = canvas.getContext("2d"); ctx.scale(DPR, DPR);
    const svg = d3.select(el).append("svg").attr("width", W).attr("height", H);
    const x = d3.scaleLinear().domain([0, 4.6]).range([m.l, W - m.r]), y = d3.scaleLinear().domain([0, 6]).range([m.t, H - m.b]);
    Object.assign(DM, { x, y, m, W });
    DM.shade = bg.append("rect").attr("x", m.l).attr("y", y(0)).attr("width", W - m.l - m.r).attr("fill", C.sand).attr("opacity", 0.35);
    const pts = [], small = new Path2D();
    for (const i of tanM0) {
      const px = x(TAN.mag[i]), py = y(Math.min(TAN.dep[i], 6)); pts.push([px, py, i]);
      if (TAN.mag[i] < 3) { small.moveTo(px + 1.6, py); small.arc(px, py, 1.6, 0, 2 * Math.PI); }
    }
    ctx.fillStyle = "rgba(142,31,66,0.34)"; ctx.fill(small);
    ctx.fillStyle = C.quake; ctx.strokeStyle = C.surface; ctx.lineWidth = 1.2;
    for (const i of tanM0) if (TAN.mag[i] >= 3) { ctx.beginPath(); diamondPath(ctx, x(TAN.mag[i]), y(Math.min(TAN.dep[i], 6)), 5.5); ctx.fill(); ctx.stroke(); }
    svg.append("g").attr("class", "axis").attr("transform", `translate(0,${H - m.b})`).call(d3.axisBottom(x).ticks(9).tickSizeOuter(0));
    svg.append("g").attr("class", "axis").attr("transform", `translate(${m.l},0)`).call(d3.axisLeft(y).ticks(6).tickSizeOuter(0));
    svg.append("text").attr("x", (m.l + W - m.r) / 2).attr("y", H - 8).attr("text-anchor", "middle").attr("class", "chart-label").text(TT("Magnitude", "Magnitudo"));
    svg.append("text").attr("transform", `translate(16,${(m.t + H - m.b) / 2}) rotate(-90)`).attr("text-anchor", "middle").attr("class", "chart-label").text(TT("Depth where the quake started, km", "Profondità di partenza, km"));
    svg.append("line").attr("x1", x(3)).attr("x2", x(3)).attr("y1", y(0)).attr("y2", y(6)).attr("stroke", C.rule);
    svg.append("text").attr("x", x(3) + 6).attr("y", y(6) - 8).text(TT("magnitude 3", "magnitudo 3"));
    DM.lab1 = svg.append("text").attr("text-anchor", "end").style("fill", C.ink).style("font-size", "14px");
    DM.lab2 = svg.append("text").attr("text-anchor", "end").style("fill", C.ink).style("font-size", "14px");
    // hover on dots; a click moves the line
    const qt = d3.quadtree().x((d) => d[0]).y((d) => d[1]).addAll(pts);
    const ring = svg.append("circle").attr("r", 8).attr("fill", "none").attr("stroke", C.ink).attr("stroke-width", 1.6).style("display", "none");
    svg.append("rect").attr("x", m.l).attr("y", m.t).attr("width", W - m.l - m.r).attr("height", H - m.t - m.b).attr("fill", "transparent")
      .on("pointermove", (e) => {
        const [px, py] = d3.pointer(e), d = qt.find(px, py, 7);
        if (!d) { ring.style("display", "none"); hideTip(); return; }
        ring.style("display", null).attr("cx", d[0]).attr("cy", d[1]);
        showTip(e, `<b>${fmtTime(toDate(TAN.t[d[2]]))}</b><br>${TT(`Magnitude ${f1(TAN.mag[d[2]])}, ${f1(TAN.dep[d[2]])} km deep`, `Magnitudo ${f1(TAN.mag[d[2]])}, profondità ${f1(TAN.dep[d[2]])} km`)}`);
      }).on("pointerleave", () => { ring.style("display", "none"); hideTip(); })
      .on("click", (e) => { DM.split = Math.max(0.3, Math.min(5.5, y.invert(d3.pointer(e)[1]))); updateSplit(); });
    // the draggable split line
    DM.handle = svg.append("g").style("cursor", "ns-resize")
      .call(d3.drag().on("drag", (e) => { DM.split = Math.max(0.3, Math.min(5.5, y.invert(e.y))); updateSplit(); hideTip(); }));
    DM.handle.append("rect").attr("x", m.l).attr("width", W - m.l - m.r).attr("y", -9).attr("height", 18).attr("fill", "transparent");
    DM.handle.append("line").attr("x1", m.l).attr("x2", W - m.r).attr("stroke", C.ink).attr("stroke-width", 1.5).attr("stroke-dasharray", "6 4");
    DM.handle.append("rect").attr("x", m.l + 8).attr("y", -11).attr("width", 118).attr("height", 22).attr("rx", 11).attr("fill", C.ink);
    DM.handleText = DM.handle.append("text").attr("x", m.l + 67).attr("y", 4.5).attr("text-anchor", "middle").style("fill", C.surface).style("font-size", "12.5px");
    updateSplit();
  }
  function updateSplit() {
    const s = DM.split, { y, m, W } = DM;
    let aN = 0, aK = 0, bN = 0, bK = 0;
    for (const i of tanM0) { if (TAN.dep[i] < s) { aN++; if (TAN.mag[i] >= 3) aK++; } else { bN++; if (TAN.mag[i] >= 3) bK++; } }
    const rate = (n, k) => (k ? TT(`${k} reached magnitude 3, about 1 in ${fInt(+(n / k).toPrecision(2))}`, `${k} hanno raggiunto magnitudo 3, circa 1 su ${fInt(+(n / k).toPrecision(2))}`) : TT("none reached magnitude 3", "nessuno ha raggiunto magnitudo 3"));
    DM.shade.attr("height", y(s) - y(0));
    DM.handle.attr("transform", `translate(0,${y(s)})`);
    DM.handleText.text(TT(`drag: ${f1(s)} km`, `trascina: ${f1(s)} km`));
    // on a phone the two summaries go under the chart, where they cannot cover the diamonds
    const narrow = W < 560;
    let rd = document.getElementById("dmRead");
    if (!rd) { rd = document.createElement("div"); rd.id = "dmRead"; rd.className = "dm-read"; $("depthmag").after(rd); }
    DM.lab1.style("display", narrow ? "none" : null); DM.lab2.style("display", narrow ? "none" : null);
    const room = y(s) - y(0) > 56;
    const y1 = room ? m.t + 22 : y(s) + 32, y2 = room ? Math.min(y(s) + 32, y(6) - 26) : y(s) + 76;
    const put = (t, yy, l1, l2) => {
      t.selectAll("*").remove(); t.attr("y", yy);
      t.append("tspan").attr("x", W - m.r - 10).text(l1);
      t.append("tspan").attr("x", W - m.r - 10).attr("dy", 18).style("fill", C.sec).style("font-size", "13px").text(l2);
    };
    const l1 = TT(`Shallower than ${f1(s)} km: ${fInt(aN)} quakes`, `A meno di ${f1(s)} km: ${fInt(aN)} terremoti`), l2 = TT(`${f1(s)} km or deeper: ${fInt(bN)} quakes`, `A ${f1(s)} km o più: ${fInt(bN)} terremoti`);
    put(DM.lab1, y1, l1, rate(aN, aK));
    put(DM.lab2, y2, l2, rate(bN, bK));
    rd.innerHTML = narrow ? `<p><b>${l1}</b><br>${rate(aN, aK)}</p><p><b>${l2}</b><br>${rate(bN, bK)}</p>` : "";
  }

  // ================= 5. rain or temperature since 1940 =================
  const ANN = { kind: "rain" };
  function drawAnnual() {
    const el = $("annual"); el.innerHTML = "";
    const temp = ANN.kind === "temp", yrs = DATA.annual.years, vals = temp ? DATA.annual.temp : DATA.annual.rain;
    const W = el.clientWidth, phone = W < 600, H = phone ? 428 : 460, m = { l: 56, r: phone ? 12 : 96, t: phone ? 78 : 50, b: 32 }, fs = phone ? "11px" : null;
    const q3 = DATA.annual.q3, qh = phone ? 80 : 100, qTop = H - m.b - qh, mBot = qTop - 34;
    const svg = d3.select(el).append("svg").attr("width", W).attr("height", H);
    const x = d3.scaleBand().domain(yrs).range([m.l, W - m.r]).padding(0.22);
    const y = (temp ? d3.scaleLinear().domain([d3.min(vals) - 0.2, d3.max(vals) + 0.2]) : d3.scaleLinear().domain([0, d3.max(vals) * 1.05])).range([mBot, m.t]).nice();
    const yq = d3.scaleLinear().domain([0, d3.max(q3)]).range([H - m.b, qTop + 8]).nice(), cx = (d) => x(d) + x.bandwidth() / 2;
    const eps = TT(phone ? [[1950, 1952, "1950-52", "+0.5 to 0.75 m"], [1969, 1972, "1969-72", "+1.7 m"], [1982, 1984, "1982-84", "+1.8 m"], [2005, 2025, "since 2005", "+1.4 m by 2024"]]
      : [[1950, 1952, "1950 to 52", "rose 0.5 to 0.75 m"], [1969, 1972, "1969 to 72", "rose 1.7 m"], [1982, 1984, "1982 to 84", "rose 1.8 m"], [2005, 2025, "2005 to now", "rose 1.4 m by end of 2024"]],
      [[1950, 1952, "1950-52", "+0,5-0,75 m"], [1969, 1972, "1969-72", "+1,7 m"], [1982, 1984, "1982-84", "+1,8 m"], [2005, 2025, "dal 2005", "+1,4 m a fine 2024"]]);
    const rowEnd = [-Infinity, -Infinity];
    for (const [a, b, lab, up] of eps) {
      const xa = x(a) - x.step() * 0.1, xb = x(b) + x.bandwidth() + x.step() * 0.1;
      const hd = phone ? 64 : 36; // the labels take two rows on phones
      svg.append("rect").attr("x", xa).attr("y", m.t - hd).attr("width", xb - xa).attr("height", H - m.b - m.t + hd).attr("fill", C.sand).attr("opacity", 0.5).attr("rx", 3);
      const t1 = svg.append("text").attr("x", xa + 5).attr("y", m.t - hd + 15).style("fill", C.ink).style("font-size", fs).text(lab);
      const t2 = svg.append("text").attr("x", xa + 5).attr("y", m.t - hd + 29).style("font-size", fs).text(up);
      // a label that would run off the right edge ends at the band's right side, and one that would touch the label before it moves down a row
      const w = Math.max(t1.node().getComputedTextLength(), t2.node().getComputedTextLength()), end = xa + 5 + w > W - 4, left = end ? xb - 5 - w : xa + 5;
      if (end) [t1, t2].forEach((t) => t.attr("x", xb - 5).attr("text-anchor", "end"));
      let row = phone ? rowEnd.findIndex((e) => left >= e + 8) : 0; if (row < 0) row = 1; // the first row with room
      rowEnd[row] = Math.max(rowEnd[row], left + w);
      if (row) [t1, t2].forEach((t) => t.attr("y", +t.attr("y") + 28));
    }
    svg.append("g").attr("class", "axis").attr("transform", `translate(${m.l},0)`).call(d3.axisLeft(y).ticks(5).tickFormat(d3.format(temp ? ".1~f" : ",")).tickSizeOuter(0))
      .call((g) => g.selectAll(".tick line").clone().attr("x2", W - m.l - m.r).attr("stroke", C.divider));
    svg.append("g").attr("class", "axis").attr("transform", `translate(0,${H - m.b})`).call(d3.axisBottom(x).tickValues(yrs.filter((v) => v % (phone ? 20 : 10) === 0)).tickSizeOuter(0));
    svg.append("text").attr("transform", `translate(13,${(m.t + mBot) / 2}) rotate(-90)`).style("font-size", fs).attr("text-anchor", "middle").text(temp ? TT("Average temperature per year, °C", "Temperatura media annua, °C") : TT("Rain per year, mm", "Pioggia annua, mm"));
    const tip = (e, d) => { const v = vals[yrs.indexOf(d)]; showTip(e, `<b>${d}</b><br>${temp ? `${f1(v)} °C ${TT("on average", "di media")}` : `${fInt(v)} ${TT("mm of rain", "mm di pioggia")}`}`); };
    if (temp) svg.selectAll(".dot").data(yrs).join("circle").attr("cx", (d) => x(d) + x.bandwidth() / 2).attr("cy", (d, k) => y(vals[k])).attr("r", 3.4)
      .attr("fill", C.warm).attr("stroke", C.surface).attr("stroke-width", 1).on("pointermove", tip).on("pointerleave", hideTip);
    else svg.selectAll(".bar").data(yrs).join("rect").attr("x", (d) => x(d)).attr("width", x.bandwidth()).attr("rx", 1)
      .attr("y", (d, k) => y(vals[k])).attr("height", (d, k) => y(0) - y(vals[k])).attr("fill", C.rain).attr("opacity", 0.7)
      .on("pointermove", tip).on("pointerleave", hideTip);
    const mean = d3.mean(vals);
    svg.append("line").attr("x1", m.l).attr("x2", W - m.r).attr("y1", y(mean)).attr("y2", y(mean)).attr("stroke", C.sec).attr("stroke-dasharray", "2 3");
    if (!phone) {
      svg.append("text").attr("x", W - m.r + 8).attr("y", y(mean) - 3).text(TT("average", "media"));
      svg.append("text").attr("x", W - m.r + 8).attr("y", y(mean) + 12).text(temp ? `${f1(mean)} °C` : `${fInt(Math.round(mean))} mm`);
    }
    // the quakes of magnitude 3 or more per year, on the same years, from 1983, when the catalogue begins
    svg.append("g").attr("class", "axis").attr("transform", `translate(${m.l},0)`).call(d3.axisLeft(yq).ticks(2).tickFormat(d3.format(",")).tickSizeOuter(0));
    svg.append("text").attr("x", m.l).attr("y", qTop - 6).style("fill", C.ink).style("font-size", fs).text(TT("Quakes of magnitude 3 or more per year", "Scosse di magnitudo 3 o più per anno"));
    const k0 = q3.findIndex((v) => v !== null), xn0 = x(yrs[0]), xn1 = x(yrs[k0 - 1]) + x.bandwidth();
    svg.append("rect").attr("x", xn0).attr("y", qTop + 8).attr("width", xn1 - xn0).attr("height", H - m.b - qTop - 8).attr("fill", C.grey).attr("opacity", 0.18).attr("rx", 3);
    const nc = svg.append("text").attr("x", (xn0 + xn1) / 2).attr("y", (qTop + 8 + H - m.b) / 2 - 3).attr("text-anchor", "middle").style("font-size", fs);
    TT(["no catalogue", "before 1983"], ["nessun catalogo", "prima del 1983"]).forEach((t, k) => nc.append("tspan").attr("x", (xn0 + xn1) / 2).attr("dy", k ? "1.25em" : 0).text(t));
    const qd = yrs.filter((d, k) => q3[k] !== null), qv = (d) => q3[yrs.indexOf(d)];
    svg.selectAll(".qbar").data(qd.filter((d) => qv(d) > 0)).join("rect").attr("x", (d) => x(d)).attr("width", x.bandwidth()).attr("rx", 1).attr("y", (d) => yq(qv(d))).attr("height", (d) => H - m.b - yq(qv(d))).attr("fill", C.quake);
    const qtip = (e, d) => { const v = qv(d); showTip(e, `<b>${d}</b><br>${v ? TT(`${v} quakes of magnitude 3 or more`, `${v} scosse di magnitudo 3 o più`) : TT("no quakes of magnitude 3 or more", "nessuna scossa di magnitudo 3 o più")}${d === yrs[k0] ? `<br><span class="k">${TT("the catalogue starts in May", "il catalogo comincia a maggio")}</span>` : ""}`); };
    svg.selectAll(".qhit").data(qd).join("rect").attr("x", (d) => x(d) - x.step() * 0.11).attr("width", x.step()).attr("y", qTop).attr("height", qh).attr("fill", "transparent").on("pointermove", qtip).on("pointerleave", hideTip);
    for (const [a, b] of eps) {
      const ys = qd.filter((d) => d >= a && d <= b && qv(d) > 0); if (!ys.length) continue;
      const d = ys.reduce((p, c) => (qv(c) > qv(p) ? c : p));
      svg.append("text").attr("x", cx(d)).attr("y", yq(qv(d)) - 4).attr("text-anchor", "middle").style("fill", C.ink).style("font-size", fs).text(fInt(qv(d)));
    }
    if (!phone) {
      // 2026 is past the weather record, so its count sits beside the chart
      const ing = DATA.catalogues.ingv, t26 = (Date.UTC(2026, 0, 1) - Date.UTC(2000, 0, 1)) / 60000;
      let n26 = 0; for (let i = 0; i < ing.t.length; i++) if (ing.t[i] >= t26 && ing.mag[i] >= 300) n26++;
      const t = svg.append("text").attr("x", W - m.r + 8).attr("y", Math.max(qTop + 20, yq(n26) + 4));
      t.append("tspan").style("fill", C.ink).text(`2026: ${fInt(n26)}`);
      t.append("tspan").attr("x", W - m.r + 8).attr("dy", "1.25em").text(TT("to ", "al ") + d3.utcFormat("%-d %b")(new Date(ing.end + "T00:00:00Z")));
    }
    ANN.path = svg.append("path").attr("fill", "none").attr("stroke", C.ink).attr("stroke-width", 2.5).attr("stroke-linejoin", "round");
    Object.assign(ANN, { x, y, yrs, vals });
    updateAnnual();
  }
  function updateAnnual() {
    const N = +$("annYears").value; $("annOut").textContent = N;
    const { x, y, yrs, vals } = ANN, a = Math.floor((N - 1) / 2), b = N - 1 - a, pts = [];
    for (let k = a; k < yrs.length - b; k++) pts.push([x(yrs[k]) + x.bandwidth() / 2, y(d3.mean(vals.slice(k - a, k + b + 1)))]);
    ANN.path.attr("d", N === 1 ? null : d3.line()(pts));
  }

  // ================= 6. explorer =================
  const depthColor = d3.scaleLinear().domain([0, 2, 4]).range([C.shallow, C.quake, C.deep]).interpolate(d3.interpolateRgb).clamp(true);
  const NB = 13, BIN = 0.35, binColor = d3.range(NB).map((b) => depthColor((b + 0.5) * BIN));
  const rS = d3.scaleLinear().domain([-1, 0, 1, 2, 3, 4.7]).range([1.1, 1.6, 2.3, 3.4, 5.2, 8.5]).clamp(true);
  const DEFAULT_MIN = { tan: 0, ingv: 1 };
  const state = { cat: "tan", zone: -1, minMag: 0, d0: 0, d1: 8, S: 3, t0: null, t1: null, axis: "we", log: true, win: 30, speed: 1 };
  const cur = () => CATS[state.cat];
  const passBase = (ev, i) => ev.mag[i] >= state.minMag - 1e-6 && (state.d0 <= 0 || ev.dep[i] >= state.d0) && (state.d1 >= 8 || ev.dep[i] <= state.d1) && (state.zone < 0 || ev.z[i] === state.zone);
  const inTime = (ev, i) => state.t0 === null || (ev.t[i] >= state.t0 && ev.t[i] <= state.t1);
  const quakeHTML = (ev, i) => `<b>${fmtTime(toDate(ev.t[i]))}</b><br>${TT(`Magnitude ${f1(ev.mag[i])}, ${f1(ev.dep[i])} km deep`, `Magnitudo ${f1(ev.mag[i])}, profondità ${f1(ev.dep[i])} km`)}<br><span class="k">${TT(`${ZNAME[ev.z[i]]} cluster`, `gruppo ${ZNAME[ev.z[i]]}`)}</span>`;
  const PLAY = { on: false, last: 0, raf: 0 };

  // the quakes that pass the filters, in order of magnitude
  const VIS = { idx: new Uint32Array(0), n: 0, strong: 0 };
  function computeVisible() {
    const ev = cur(); if (VIS.idx.length < ev.n) VIS.idx = new Uint32Array(ev.n);
    let k = 0, s = 0;
    for (let j = 0; j < ev.n; j++) { const i = ev.ord[j]; if (passBase(ev, i) && inTime(ev, i)) { VIS.idx[k++] = i; if (ev.mag[i] >= state.S) s++; } }
    VIS.n = k; VIS.strong = s;
  }
  function drawPoints(ctx, ev, W, H, project, out) {
    // draws the visible quakes; project(i) gives [x, y]; positions are kept in out for hovering
    ctx.clearRect(0, 0, W, H);
    const playing = PLAY.on, span = playing ? Math.max(1, state.t1 - state.t0) : 1;
    const ab = (i) => { if (!playing) return 0; const a = (state.t1 - ev.t[i]) / span; return a < 0.12 ? 0 : a < 0.35 ? 1 : a < 0.65 ? 2 : 3; };
    const ALPHA = playing ? [0.95, 0.7, 0.45, 0.25] : [0.72, 0.72, 0.72, 0.72];
    if (out.x.length < ev.n) { out.x = new Float32Array(ev.n); out.y = new Float32Array(ev.n); }
    // small quakes, batched by colour
    const paths = new Map();
    let m = VIS.n;
    for (let k = 0; k < VIS.n; k++) {
      const i = VIS.idx[k];
      if (ev.mag[i] >= 1.5 || ev.mag[i] >= state.S) { m = k; break; }
      const [px, py] = project(i); out.x[k] = px; out.y[k] = py;
      if (px < -10 || py < -10 || px > W + 10 || py > H + 10) continue;
      const key = Math.min(NB - 1, Math.floor(Math.max(0, ev.dep[i]) / BIN)) * 4 + ab(i);
      let p = paths.get(key); if (!p) { p = new Path2D(); paths.set(key, p); }
      const r = rS(ev.mag[i]); p.moveTo(px + r, py); p.arc(px, py, r, 0, 2 * Math.PI);
    }
    for (const [key, p] of paths) { ctx.globalAlpha = ALPHA[key % 4]; ctx.fillStyle = binColor[Math.floor(key / 4)]; ctx.fill(p); }
    // larger ones one by one, smallest first
    ctx.lineWidth = 0.8; ctx.strokeStyle = "rgba(255,255,255,0.9)";
    for (let k = m; k < VIS.n; k++) {
      const i = VIS.idx[k], [px, py] = project(i);
      out.x[k] = px; out.y[k] = py;
      if (ev.mag[i] >= state.S) continue;
      ctx.globalAlpha = ALPHA[ab(i)]; ctx.fillStyle = depthColor(ev.dep[i]);
      ctx.beginPath(); ctx.arc(px, py, rS(ev.mag[i]), 0, 2 * Math.PI); ctx.fill(); ctx.stroke();
    }
    // diamonds on top
    ctx.save(); ctx.shadowColor = "rgba(43,34,40,0.35)"; ctx.shadowBlur = 5; ctx.lineWidth = 1.6; ctx.strokeStyle = C.surface;
    for (let k = m; k < VIS.n; k++) {
      const i = VIS.idx[k]; if (ev.mag[i] < state.S) continue;
      ctx.globalAlpha = Math.max(0.6, ALPHA[ab(i)]); ctx.fillStyle = depthColor(ev.dep[i]);
      ctx.beginPath(); diamondPath(ctx, out.x[k], out.y[k], rS(ev.mag[i]) * 1.25 + 2); ctx.fill(); ctx.stroke();
    }
    ctx.restore(); ctx.globalAlpha = 1;
    out.n = VIS.n; out.qt = null;
  }
  function nearest(out, px, py, r) {
    if (!out.qt) out.qt = d3.quadtree().x((k) => out.x[k]).y((k) => out.y[k]).addAll(d3.range(out.n));
    const k = out.qt.find(px, py, r);
    return k === undefined ? null : VIS.idx[k];
  }

  // --- map, with the quakes drawn on a canvas of their own ---
  async function pickStyle() {
    const url = "https://tiles.openfreemap.org/styles/positron";
    try {
      const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), 6000);
      const r = await fetch(url, { signal: ctl.signal }); clearTimeout(to);
      if (r.ok) return url;
    } catch (e) { /* offline: plain background */ }
    return { version: 8, sources: {}, layers: [{ id: "bg", type: "background", paint: { "background-color": "#F3EEEC" } }] };
  }
  // Without WebGL MapLibre cannot start. The explorer then draws the coastline itself on a fixed frame at the starting view,
  // with the quakes on top: no zoom, but every other chart and control still works.
  function flatMap(id, center, zoom) {
    const el = $(id), places = [], bg = document.createElement("canvas");
    el.style.position = "relative"; el.style.background = "#F3EEEC"; bg.style.cssText = "position:absolute;left:0;top:0"; el.appendChild(bg);
    const sc = 512 * Math.pow(2, zoom), cx = mercX(center[0]), cy = mercY(center[1]);
    const project = ([lon, lat]) => ({ x: el.clientWidth / 2 + (mercX(lon) - cx) * sc, y: el.clientHeight / 2 + (mercY(lat) - cy) * sc });
    const paint = () => {
      const w = el.clientWidth, h = el.clientHeight; bg.width = w * DPR; bg.height = h * DPR; bg.style.width = w + "px"; bg.style.height = h + "px";
      const c = bg.getContext("2d"); c.setTransform(DPR, 0, 0, DPR, 0, 0); c.strokeStyle = "#ADA0A5"; c.lineWidth = 1.2;
      for (const run of DATA.coast) {
        c.beginPath();
        for (let k = 0; k < run.length; k += 2) { const p = project([RITE[1] + run[k] / 100 / KX, RITE[0] + run[k + 1] / 100 / KY]); if (k) c.lineTo(p.x, p.y); else c.moveTo(p.x, p.y); }
        c.stroke();
      }
      for (const [e, ll] of places) { const p = project(ll); e.style.left = p.x - 4 + "px"; e.style.top = p.y + "px"; }
    };
    const m = {
      project, getZoom: () => zoom, easeTo() {}, getContainer: () => el, getCanvasContainer: () => el, getCanvas: () => el,
      addControl(ctl) { const d = ctl.onAdd(m); Object.assign(d.style, { position: "absolute", left: "10px", top: "10px", zIndex: 5 }); el.appendChild(d); },
      addPlace(e, ll) { Object.assign(e.style, { position: "absolute", transform: "translateY(-50%)", zIndex: 2 }); el.appendChild(e); places.push([e, ll]); paint(); },
      on(ev, fn) {
        if (ev === "load") setTimeout(() => { paint(); fn(); }, 0);
        else if (ev === "resize") addEventListener("resize", () => { paint(); fn(); });
        else if (ev === "mousemove") el.addEventListener("mousemove", (e) => { const r = el.getBoundingClientRect(); fn({ point: { x: e.clientX - r.left, y: e.clientY - r.top }, originalEvent: e }); });
        else if (ev === "mouseout") el.addEventListener("mouseleave", fn);
      },
    };
    const note = document.createElement("div"); note.className = "map-date"; note.style.cssText = "top:auto;bottom:12px";
    note.textContent = TT("Simple map: this browser does not offer WebGL", "Mappa semplice: questo browser non offre WebGL"); el.appendChild(note);
    return m;
  }
  let map, FLAT = false;
  try { map = new maplibregl.Map({ container: "map", style: await pickStyle(), center: [14.128, 40.826], zoom: 12.3, attributionControl: { compact: true }, dragRotate: false, pitchWithRotate: false, touchPitch: false }); }
  catch (err) { console.warn("no WebGL, plain map:", err.message); FLAT = true; map = flatMap("map", [14.128, 40.826], 12.3); }
  if (!FLAT) { map.touchZoomRotate.disableRotation(); map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-left"); }
  map.addControl({
    onAdd() {
      const d = document.createElement("div"); d.className = "maplibregl-ctrl maplibregl-ctrl-group";
      const b = document.createElement("button"); b.type = "button"; b.className = "reset-btn"; b.textContent = TT("Reset map", "Ripristina la mappa");
      b.title = TT("Back to the start: every quake, every date, the whole caldera", "Torna all'inizio: ogni terremoto, ogni data, tutta la caldera"); b.addEventListener("click", () => resetAll());
      d.appendChild(b); return d;
    },
    onRemove() {},
  }, "top-left");
  const OV = { canvas: document.createElement("canvas"), x: new Float32Array(0), y: new Float32Array(0), n: 0, qt: null, zs: 1 };
  OV.canvas.className = "quake-layer"; map.getCanvasContainer().appendChild(OV.canvas); OV.ctx = OV.canvas.getContext("2d");
  const MA = [mercX(14.0), mercY(40.75)], MB = [mercX(14.25), mercY(40.9)];
  function sizeOverlay() {
    const c = map.getContainer(); OV.W = c.clientWidth; OV.H = c.clientHeight;
    OV.canvas.width = OV.W * DPR; OV.canvas.height = OV.H * DPR; OV.canvas.style.width = OV.W + "px"; OV.canvas.style.height = OV.H + "px";
  }
  sizeOverlay();
  for (const p of DATA.places) {
    const e = document.createElement("div"); e.className = "place"; e.innerHTML = `<i></i>${placeName(p.name)}`;
    if (FLAT) map.addPlace(e, [p.lon, p.lat]); else new maplibregl.Marker({ element: e, anchor: "left", offset: [-4, 0] }).setLngLat([p.lon, p.lat]).addTo(map);
  }
  const hlMap = document.createElement("div"); hlMap.className = "hl-ring"; hlMap.hidden = true; map.getContainer().appendChild(hlMap);
  function drawMap() {
    const ev = cur(), A = map.project([14.0, 40.75]), B = map.project([14.25, 40.9]);
    const sx = (B.x - A.x) / (MB[0] - MA[0]), sy = (B.y - A.y) / (MB[1] - MA[1]);
    const zs = Math.pow(2, (map.getZoom() - 12.3) * 0.45);
    OV.ctx.setTransform(DPR * zs, 0, 0, DPR * zs, 0, 0);
    drawPoints(OV.ctx, ev, OV.W / zs, OV.H / zs, (i) => [(A.x + (ev.mx[i] - MA[0]) * sx) / zs, (A.y + (ev.my[i] - MA[1]) * sy) / zs], OV);
    OV.zs = zs; placeHL();
  }
  map.on("move", drawMap); map.on("resize", () => { sizeOverlay(); drawMap(); });
  map.on("mousemove", (e) => {
    const i = nearest(OV, e.point.x / OV.zs, e.point.y / OV.zs, 8 / OV.zs);
    if (i === null) { hideTip(); map.getCanvas().style.cursor = ""; if (HL.i !== null) setHL(null); return; }
    map.getCanvas().style.cursor = "pointer"; showTip(e.originalEvent, quakeHTML(cur(), i)); setHL(i);
  });
  map.on("mouseout", () => { hideTip(); setHL(null); });

  // --- side view ---
  const XS = { x: new Float32Array(0), y: new Float32Array(0), n: 0, qt: null };
  function setupXsec() {
    const el = $("xsec"), W = el.clientWidth, H = 566, m = { l: 46, r: 14, t: 12, b: 40 };
    const L = layer(el, W, H); XS.L = L; XS.W = W; XS.H = H;
    const x = d3.scaleLinear().domain([-6, 6]).range([m.l, W - m.r]), y = d3.scaleLinear().domain([0, 6]).range([m.t, H - m.b]);
    XS.sx = x; XS.sy = y;
    L.svg.append("g").attr("class", "axis").attr("transform", `translate(0,${H - m.b})`).call(d3.axisBottom(x).ticks(7).tickSizeOuter(0));
    L.svg.append("g").attr("class", "axis").attr("transform", `translate(${m.l},0)`).call(d3.axisLeft(y).ticks(6).tickSizeOuter(0))
      .call((g) => g.selectAll(".tick line").clone().attr("x2", W - m.l - m.r).attr("stroke", C.divider));
    L.svg.append("text").attr("x", (m.l + W - m.r) / 2).attr("y", H - 6).attr("text-anchor", "middle")
      .text(state.axis === "we" ? TT("km west (left) to east (right) of Pozzuoli harbour", "km a ovest (sinistra) e a est (destra) del porto di Pozzuoli") : TT("km south (left) to north (right) of Pozzuoli harbour", "km a sud (sinistra) e a nord (destra) del porto di Pozzuoli"));
    L.svg.append("text").attr("transform", `translate(12,${(m.t + H - m.b) / 2}) rotate(-90)`).attr("text-anchor", "middle").text(TT("Depth, km", "Profondità, km"));
    L.svg.append("line").attr("x1", m.l).attr("x2", W - m.r).attr("y1", y(1.5)).attr("y2", y(1.5)).attr("stroke", C.rule).attr("stroke-dasharray", "4 3");
    L.svg.append("text").attr("x", W - m.r - 4).attr("y", y(1.5) - 5).attr("text-anchor", "end").text(TT("1.5 km", "1,5 km"));
    XS.hl = L.svg.append("circle").attr("r", 9).attr("fill", "none").attr("stroke", C.ink).attr("stroke-width", 1.8).style("display", "none");
    L.svg.on("pointermove", (e) => {
      const [px, py] = d3.pointer(e), i = nearest(XS, px, py, 8);
      if (i === null) { hideTip(); if (HL.i !== null) setHL(null); return; }
      showTip(e, quakeHTML(cur(), i)); setHL(i);
    }).on("pointerleave", () => { hideTip(); setHL(null); });
  }
  function drawXsec() {
    const ev = cur(), a = state.axis === "we" ? ev.x : ev.y;
    XS.L.ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    drawPoints(XS.L.ctx, ev, XS.W, XS.H, (i) => [XS.sx(a[i]), XS.sy(Math.min(ev.dep[i], 6))], XS);
  }

  // --- highlight shared by map and side view ---
  const HL = { i: null };
  function setHL(i) { HL.i = i; placeHL(); }
  function placeHL() {
    const i = HL.i, ev = cur();
    if (i === null) { hlMap.hidden = true; if (XS.hl) XS.hl.style("display", "none"); return; }
    const p = map.project([ev.lon[i], ev.lat[i]]);
    hlMap.hidden = false; hlMap.style.transform = `translate(${p.x - 11}px, ${p.y - 11}px)`;
    if (XS.hl) XS.hl.style("display", null).attr("cx", XS.sx(state.axis === "we" ? ev.x[i] : ev.y[i])).attr("cy", XS.sy(Math.min(ev.dep[i], 6)));
  }

  // --- timeline ---
  let daily = null;
  function computeDaily() {
    const ev = cur(), n = ev.d1 - ev.d0 + 1;
    const count = new Int32Array(n), maxMag = new Float32Array(n).fill(-99), strong = new Uint8Array(n);
    for (let i = 0; i < ev.n; i++) {
      const k = ev.day[i] - ev.d0; if (k < 0 || k >= n || !passBase(ev, i)) continue;
      count[k]++; if (ev.mag[i] > maxMag[k]) maxMag[k] = ev.mag[i]; if (ev.mag[i] >= state.S) strong[k] = 1;
    }
    daily = { n, count, maxMag, strong };
  }
  const TL = {};
  function drawTimeline() {
    const el = $("timeline"), W = el.clientWidth, m = { l: 58, r: 16 }, P = { q: { top: 40, h: 160 }, rain: { top: 230, h: 84 }, temp: { top: 344, h: 70 } };
    const H = P.temp.top + P.temp.h + 30, ev = cur(), n = daily.n;
    const { ctx, svg } = layer(el, W, H);
    const x = d3.scaleUtc().domain([dayDate(ev.d0), dayDate(ev.d1 + 1)]).range([m.l, W - m.r]); TL.x = x;
    const bw = (W - m.l - m.r) / n, qmax = d3.max(daily.count) || 1;
    const yq = (state.log ? d3.scaleSymlog().constant(1) : d3.scaleLinear()).domain([0, qmax]).range([P.q.top + P.q.h, P.q.top]);
    const yr = d3.scaleLinear().domain([0, d3.max(rainA.subarray(ev.d0, ev.d1 + 1)) || 1]).range([P.rain.top + P.rain.h, P.rain.top]);
    const t30 = new Float64Array(n); for (let k = 0; k < n; k++) t30[k] = win(preTemp, ev.d0 + k, 0, 29) / 30;
    const tm = Math.max(1, d3.max(t30, (v) => Math.abs(v)));
    const yt = d3.scaleLinear().domain([-tm, tm]).range([P.temp.top + P.temp.h, P.temp.top]).nice();
    const grid = (g) => g.selectAll(".tick line").clone().attr("x2", W - m.l - m.r).attr("stroke", C.divider);
    const qTicks = state.log ? [0, 1, 3, 10, 30, 100, 300, 1000, 3000].filter((v) => v <= qmax) : yq.ticks(4);
    svg.append("g").attr("class", "axis").attr("transform", `translate(${m.l},0)`).call(d3.axisLeft(yq).tickValues(qTicks).tickFormat(d3.format(",")).tickSizeOuter(0)).call(grid);
    svg.append("g").attr("class", "axis").attr("transform", `translate(${m.l},0)`).call(d3.axisLeft(yr).ticks(3).tickSizeOuter(0)).call(grid);
    svg.append("g").attr("class", "axis").attr("transform", `translate(${m.l},0)`).call(d3.axisLeft(yt).ticks(3).tickSizeOuter(0)).call(grid);
    svg.append("g").attr("class", "axis").attr("transform", `translate(0,${P.temp.top + P.temp.h})`).call(d3.axisBottom(x).ticks(W / 110).tickSizeOuter(0));
    svg.append("text").attr("class", "chart-label").attr("x", m.l).attr("y", 13).text(TT("Quakes per day (diamonds: days with a quake of the marked size)", "Terremoti al giorno (rombi: giorni con una scossa della magnitudo scelta)"));
    svg.append("text").attr("class", "chart-label").attr("x", m.l).attr("y", P.rain.top - 7).text(TT("Rain per day, mm", "Pioggia al giorno, mm"));
    svg.append("text").attr("class", "chart-label").attr("x", m.l).attr("y", P.temp.top - 7).text(TT("Temperature against normal for the time of year, 30-day average, °C", "Temperatura rispetto alla norma del periodo, media su 30 giorni, °C"));
    ctx.fillStyle = C.quake;
    for (let k = 0; k < n; k++) if (daily.count[k]) { const y0 = yq(daily.count[k]); ctx.fillRect(m.l + k * bw, y0, Math.max(bw - 0.3, 0.9), P.q.top + P.q.h - y0); }
    ctx.fillStyle = C.deep;
    for (let k = 0; k < n; k++) if (daily.strong[k]) { ctx.beginPath(); diamondPath(ctx, m.l + (k + 0.5) * bw, 28, 4); ctx.fill(); }
    ctx.fillStyle = C.rain;
    for (let k = 0; k < n; k++) { const r = rainA[ev.d0 + k]; if (r > 0.05) { const y0 = yr(r); ctx.fillRect(m.l + k * bw, y0, Math.max(bw - 0.3, 0.9), P.rain.top + P.rain.h - y0); } }
    ctx.strokeStyle = C.rule; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(m.l, yt(0)); ctx.lineTo(W - m.r, yt(0)); ctx.stroke();
    ctx.strokeStyle = C.sec; ctx.lineWidth = 1.5; ctx.beginPath();
    for (let k = 0; k < n; k++) { const px = m.l + (k + 0.5) * bw; k ? ctx.lineTo(px, yt(t30[k])) : ctx.moveTo(px, yt(t30[k])); }
    ctx.stroke();
    const rule = svg.append("line").attr("y1", 20).attr("y2", P.temp.top + P.temp.h).attr("stroke", C.ink).style("display", "none").style("pointer-events", "none");
    TL.brush = d3.brushX().extent([[m.l, 20], [W - m.r, P.temp.top + P.temp.h]]).on("brush end", (e) => {
      if (!e.sourceEvent) return;
      if (e.selection) {
        stopPlay();
        const [a, b] = e.selection.map((v) => +x.invert(v));
        state.t0 = Math.round((a - T0) / 60000); state.t1 = Math.round((b - T0) / 60000);
      } else if (e.type === "end") { state.t0 = state.t1 = null; stopPlay(); }
      scheduleView();
    });
    TL.gBrush = svg.append("g").attr("class", "brush").call(TL.brush);
    TL.gBrush.selectAll(".selection").attr("fill", C.quake).attr("fill-opacity", 0.1).attr("stroke", C.quake);
    moveBrush();
    svg.on("pointermove", (e) => {
      const [px] = d3.pointer(e, svg.node()), k = Math.floor((px - m.l) / bw);
      if (k < 0 || k >= n) { rule.style("display", "none"); hideTip(); return; }
      rule.style("display", null).attr("x1", px).attr("x2", px);
      const d = ev.d0 + k, mm = daily.maxMag[k] > -50 ? TT(`, largest magnitude ${f1(daily.maxMag[k])}`, `, magnitudo massima ${f1(daily.maxMag[k])}`) : "";
      showTip(e, `<b>${fmtDay(dayDate(d))}</b><br><span class="k">${TT("Quakes", "Terremoti")}</span> ${fInt(daily.count[k])}${mm}<br><span class="k">${TT("Rain", "Pioggia")}</span> ${f1(rainA[d])} mm` +
        `<br><span class="k">${TT("Temperature against normal, 30 days", "Temperatura rispetto alla norma, 30 giorni")}</span> ${signed(t30[k])} °C`);
    }).on("pointerleave", () => { rule.style("display", "none"); hideTip(); });
  }
  function moveBrush() {
    if (!TL.gBrush) return;
    TL.gBrush.call(TL.brush.move, state.t0 === null ? null : [TL.x(toDate(state.t0)), TL.x(toDate(state.t1))]);
  }

  // --- playback ---
  function startPlay() {
    const ev = cur(), start = ev.d0 * 1440, end = (ev.d1 + 1) * 1440;
    const span = state.t0 === null ? state.win * 1440 : state.t1 - state.t0;
    if (state.t0 === null || state.t1 >= end - 60) { state.t0 = start; state.t1 = start + span; }
    PLAY.on = true; $("play").textContent = TT("Pause", "Pausa"); $("play").classList.add("on"); PLAY.last = performance.now();
    PLAY.raf = requestAnimationFrame(tick);
  }
  function stopPlay() {
    if (!PLAY.on) return;
    PLAY.on = false; cancelAnimationFrame(PLAY.raf); $("play").textContent = TT("Play", "Riproduci"); $("play").classList.remove("on");
    scheduleView();
  }
  function tick(ts) {
    if (!PLAY.on) return;
    const dt = Math.min(80, Math.max(0, ts - PLAY.last)); PLAY.last = ts;
    const ev = cur(), end = (ev.d1 + 1) * 1440, total = end - ev.d0 * 1440;
    const span = state.t1 - state.t0, step = dt * total / 30000 * state.speed; // the whole catalogue in about 30 s at medium speed
    state.t1 = Math.min(end, state.t1 + step); state.t0 = state.t1 - span;
    moveBrush(); renderView();
    if (state.t1 >= end) stopPlay(); else PLAY.raf = requestAnimationFrame(tick);
  }

  // --- redraw scheduling ---
  function syncControls() {
    $("minMagOut").textContent = f1(state.minMag); $("minMag").value = state.minMag;
    $("d0").value = state.d0; $("d1").value = state.d1;
    $("depOut").textContent = TT(`${f1(state.d0)} to ${f1(state.d1)} km`, `da ${f1(state.d0)} a ${f1(state.d1)} km`);
    $("depFill").style.left = `${(state.d0 / 8) * 100}%`; $("depFill").style.width = `${((state.d1 - state.d0) / 8) * 100}%`;
    $("d0").style.zIndex = state.d0 > 7 ? 3 : 1;
    setSeg("data-cat", state.cat); setSeg("data-zone", state.zone); setSeg("data-s", state.S);
  }
  function syncReadouts() {
    $("countOut").innerHTML = TT(`<b>${fInt(VIS.n)}</b> quakes shown, <b>${fInt(VIS.strong)}</b> with diamonds`, `<b>${fInt(VIS.n)}</b> terremoti mostrati, <b>${fInt(VIS.strong)}</b> con il rombo`);
    const ev = cur(), md = $("mapDate");
    $("periodOut").textContent = state.t0 === null ? TT(`${fmtDay(dayDate(ev.d0))} to ${fmtDay(dayDate(ev.d1))}`, `dal ${fmtDay(dayDate(ev.d0))} al ${fmtDay(dayDate(ev.d1))}`) : TT(`${fmtDay(toDate(state.t0))} to ${fmtDay(toDate(state.t1))}`, `dal ${fmtDay(toDate(state.t0))} al ${fmtDay(toDate(state.t1))}`);
    $("resetTime").hidden = state.t0 === null;
    md.hidden = state.t0 === null; if (state.t0 !== null) md.textContent = TT(`${fmtDay(toDate(state.t0))} to ${fmtDay(toDate(state.t1))}`, `dal ${fmtDay(toDate(state.t0))} al ${fmtDay(toDate(state.t1))}`);
  }
  function renderView() { computeVisible(); drawMap(); drawXsec(); syncReadouts(); }
  let rafView = 0;
  function scheduleView() { if (!rafView) rafView = requestAnimationFrame(() => { rafView = 0; renderView(); }); }
  let rafAll = 0;
  function scheduleAll() {
    if (rafAll) return;
    rafAll = requestAnimationFrame(() => { rafAll = 0; syncControls(); drawLegend(); computeDaily(); drawTimeline(); renderView(); });
  }

  function drawLegend() {
    const L = d3.select("#legend").html("");
    const g1 = L.append("span"); g1.append("span").text(TT("Depth", "Profondità"));
    g1.append("span").attr("class", "ramp").style("background", `linear-gradient(to right, ${d3.range(0, 4.01, 0.5).map((d) => depthColor(d)).join(",")})`);
    g1.append("span").text(TT("shallow to 4 km and deeper", "da superficiale a 4 km e oltre"));
    const g2 = L.append("span"); g2.append("span").text(TT("Magnitude ", "Magnitudo "));
    const s2 = g2.append("svg").attr("width", 150).attr("height", 24);
    [0, 1, 2, 3].forEach((mg, k) => { const r = rS(mg), xx = 10 + k * 36; s2.append("circle").attr("cx", xx).attr("cy", 12).attr("r", r).attr("fill", C.quake).attr("opacity", 0.8); s2.append("text").attr("x", xx + r + 3).attr("y", 16).text(mg); });
    const g3 = L.append("span"); const s3 = g3.append("svg").attr("width", 20).attr("height", 20);
    s3.append("path").attr("d", "M10,2 L18,10 L10,18 L2,10 Z").attr("fill", C.quake).attr("stroke", C.surface).attr("stroke-width", 1.3);
    g3.append("span").text(TT(` magnitude ${f1(state.S)} or more`, ` magnitudo ${f1(state.S)} o più`));
    if (state.cat === "ingv") L.append("span").attr("class", "small").text(TT("INGV magnitudes before 2024 run lower than the Observatory's for the larger quakes.", "Prima del 2024 le magnitudo INGV delle scosse più forti sono più basse di quelle dell'Osservatorio."));
  }

  function setCat(k) {
    if (state.cat === k) return;
    state.cat = k; state.t0 = state.t1 = null; state.minMag = DEFAULT_MIN[k]; stopPlay(); setHL(null);
  }
  function setZone(z) { state.zone = +z; setHL(null); scheduleAll(); }
  function focusQuake(q) {
    stopPlay(); setCat(q.cat);
    const ev = cur();
    state.zone = -1; state.d0 = 0; state.d1 = 8; state.minMag = Math.min(state.minMag, Math.floor(ev.mag[q.i] * 10 + 1e-6) / 10); // the shown catalogue's own magnitude, so the quake stays visible
    state.t0 = Math.max(ev.d0 * 1440, q.t - 15 * 1440); state.t1 = Math.min((ev.d1 + 1) * 1440, q.t + 15 * 1440);
    syncControls(); drawLegend(); computeDaily(); drawTimeline(); renderView(); setHL(q.i);
    map.easeTo({ center: [ev.lon[q.i], ev.lat[q.i]], zoom: 12.6, duration: 900 });
    $("explore").scrollIntoView({ behavior: "smooth" });
  }

  // --- wiring ---
  segGroup("data-cat", (v) => { setCat(v); scheduleAll(); });
  segGroup("data-zone", (v) => setZone(v));
  segGroup("data-s", (v) => { state.S = +v; scheduleAll(); });
  segGroup("data-axis", (v) => { state.axis = v; setupXsec(); drawXsec(); placeHL(); });
  segGroup("data-win", (v) => {
    state.win = +v; const ev = cur(), start = ev.d0 * 1440, end = (ev.d1 + 1) * 1440;
    let t0 = state.t0 === null ? start : state.t0; const span = state.win * 1440;
    if (t0 + span > end) t0 = Math.max(start, end - span);
    state.t0 = t0; state.t1 = t0 + span; moveBrush(); scheduleView();
  });
  segGroup("data-speed", (v) => { state.speed = +v; });
  segGroup("data-zy", (v) => { ZN.year = +v; updateZones(); });
  $("minMag").addEventListener("input", (e) => { state.minMag = +e.target.value; scheduleAll(); });
  $("d0").addEventListener("input", (e) => { state.d0 = Math.min(+e.target.value, state.d1); scheduleAll(); });
  $("d1").addEventListener("input", (e) => { state.d1 = Math.max(+e.target.value, state.d0); scheduleAll(); });
  $("logScale").addEventListener("change", (e) => { state.log = e.target.checked; drawTimeline(); });
  $("play").addEventListener("click", () => (PLAY.on ? stopPlay() : startPlay()));
  $("resetTime").addEventListener("click", () => { stopPlay(); state.t0 = state.t1 = null; moveBrush(); scheduleView(); });
  function resetAll() {
    stopPlay(); setHL(null); Object.assign(state, { zone: -1, minMag: DEFAULT_MIN[state.cat], d0: 0, d1: 8, S: 3, t0: null, t1: null });
    map.easeTo({ center: [14.128, 40.826], zoom: 12.3, duration: 600 }); scheduleAll();
  }
  $("calMag").addEventListener("input", updateCalendar);
  $("sqDays").addEventListener("input", updateSquare);
  $("annYears").addEventListener("input", updateAnnual);
  document.querySelectorAll("[data-ak]").forEach((b) => b.addEventListener("click", () => {
    ANN.kind = b.dataset.ak;
    document.querySelectorAll("[data-ak]").forEach((o) => { o.classList.toggle("on", o === b); o.setAttribute("aria-checked", String(o === b)); });
    drawAnnual();
  }));
  let rz = null;
  const redrawAll = () => { drawCalendar(); drawSquare(); drawZones(); drawDepthMag(); drawAnnual(); setupXsec(); drawTimeline(); renderView(); };
  addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(redrawAll, 200); });
  // labels are placed by their measured width: draw again once IBM Plex Sans has arrived
  const BODY = "12px 'IBM Plex Sans'";
  if (document.fonts && !document.fonts.check(BODY)) document.fonts.load(BODY).then(redrawAll);

  function drawTests() {
    const tbl = d3.select("#tests").html("");
    const NAMES = TT({ R: "Rain, up to 90 days before", T: "Temperature against normal, 7 and 30 days", RT: "Rain, temperature and the two together", Q: "Rain minus evaporation, up to 120 days", season: "A yearly cycle" },
      { R: "Pioggia, fino a 90 giorni prima", T: "Temperatura rispetto alla norma, 7 e 30 giorni", RT: "Pioggia, temperatura ed entrambe insieme", Q: "Pioggia meno evaporazione, fino a 120 giorni", season: "Un ciclo annuale" });
    const TEST_IT = window.CF_TESTS_IT || {};
    const head = tbl.append("thead").append("tr");
    TT(["Data", "Period", "What was added", "Gain", "Random years, 95%", "Share"], ["Dati", "Periodo", "Cosa è stato aggiunto", "Guadagno", "Anni a caso, 95%", "Quota"]).forEach((h, k) => head.append("th").attr("class", k >= 3 ? "num" : null).text(h));
    const body = tbl.append("tbody");
    const span = (s) => { const [a, b] = s.split(" to "); return TT(`${fmtMonth(new Date(a))} to ${fmtMonth(new Date(b))}`, `${fmtMonth(new Date(a))} - ${fmtMonth(new Date(b))}`); };
    for (const sens of [false, true]) {
      const rows = DATA.tests.filter((t) => t.sens === sens && !t.unstable); if (!rows.length) continue;
      const left = [...new Set(DATA.tests.filter((t) => t.sens === sens && t.unstable).map((t) => t.name))];
      body.append("tr").attr("class", "group").append("td").attr("colspan", 6).text(sens ? TT("Sensitivity runs", "Analisi di sensibilità") : TT("Main runs", "Analisi principali"));
      let last = null;
      for (const t of rows) {
        const tr = body.append("tr"), first = t.name !== last; last = t.name;
        // a binary model counts days with at least one quake, not quakes
        const days = t.model.startsWith("binary");
        tr.append("td").text(first ? TT(`${t.name} (${fInt(t.events)} ${days ? "days with quakes" : "quakes"})`, `${TEST_IT[t.name] || t.name} (${fInt(t.events)} ${days ? "giorni con scosse" : "terremoti"})`) : "");
        tr.append("td").text(first ? span(t.span) : "");
        tr.append("td").text(NAMES[t.block]);
        tr.append("td").attr("class", "num").text(f1(t.gain));
        tr.append("td").attr("class", "num").text(f1(t.null95));
        tr.append("td").attr("class", "num" + (t.p < 0.05 ? " sig" : "")).text(d3.format(".3f")(t.p));
      }
      for (const nm of left) body.append("tr").append("td").attr("colspan", 6).attr("class", "small")
        .text(TT(`Left out: ${nm}. The fit was unstable (it put the yearly peak millions of times above the trough).`, `Escluso: ${TEST_IT[nm] || nm}. L'adattamento era instabile (metteva il picco annuale milioni di volte sopra il minimo).`));
    }
  }

  drawCalendar(); drawSquare(); drawZones(); drawDepthMag(); drawAnnual(); drawTests();
  setupXsec(); syncControls(); drawLegend(); computeDaily(); drawTimeline(); renderView();
  map.on("load", drawMap);
  window.__ready = true;
  window.__dbg = { state, VIS, map, renderView };
})().catch((e) => { console.error(e); document.body.insertAdjacentHTML("afterbegin", `<pre style="color:#8a3b30;padding:16px">${e.stack || e}</pre>`); });
