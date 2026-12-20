// "Sava – whole river" tab, shared by SprukK/Medno_Sava and SprukK/Sneberje (keep both copies identical).
// Uses from index.html: fetchAmpTable, BUCKET_MS, currentLang, SAVA_HIGHLIGHT = { node, label }.
(() => {
  const T = {
    sl: {
      tabSava: "Sava – celotna reka", locale: "sl-SI",
      mapTitle: "Sava od izvira do hrvaške meje",
      mapHelp: "Debelina reke = pretok · barva točke = vodostaj glede na zadnjih 7 dni (modro nizko → rdeče visoko) · ↑ ↓ = sprememba v zadnjih 3 urah",
      play: "▶ Predvajaj 7 dni", pause: "❚❚ Ustavi", now: "Zdaj", speed: "Hitrost",
      est: "ocena", noData: "ni podatka", source: "izvir", border: "Hrvaška →",
      dolinka: "Sava Dolinka", bohinjka: "Sava Bohinjka", rising: "narašča", falling: "upada",
      focus: "Izbrana lokacija", flow: "Pretok", level: "Vodostaj", trend: "Zadnje 3 h",
      loading: "Nalagam podatke 28 postaj ARSO …", failed: "Podatkov ARSO trenutno ni mogoče naložiti.",
      flowTitle: "Sava — pretok (m³/s)", tribTitle: "Pritoki — pretok (m³/s)", levelTitle: "Sava — vodostaj (cm)",
      tribNote: "Vsak pritok je prikazan z najbližjo postajo pred izlivom v Savo, ki meri pretok.",
      levelNote: "Vsaka postaja meri od svoje ničle — primerjajte gibanje, ne absolutnih vrednosti med postajami.",
      estNote: "Medno: ocena (Okroglo + Kokra + Sora), ker postaja ne pošilja podatkov.",
      zoomDay: "Dnevno (7 dni)", zoomHour: "Po urah (24 h)", zoom30m: "30 min (6 h)",
      zoomHint: "Povlecite levo/desno po grafu za premikanje po času.",
      yFlow: "Pretok (m³/s)", yLevel: "Vodostaj (cm)"
    },
    en: {
      tabSava: "Sava – whole river", locale: "en-GB",
      mapTitle: "The Sava from its sources to the Croatian border",
      mapHelp: "River width = flow · dot colour = water level vs. the last 7 days (blue low → red high) · ↑ ↓ = change over the last 3 hours",
      play: "▶ Play 7 days", pause: "❚❚ Pause", now: "Now", speed: "Speed",
      est: "estimate", noData: "no data", source: "source", border: "Croatia →",
      dolinka: "Sava Dolinka", bohinjka: "Sava Bohinjka", rising: "rising", falling: "falling",
      focus: "Selected location", flow: "Flow", level: "Level", trend: "Last 3 h",
      loading: "Loading 28 ARSO stations …", failed: "ARSO data can't be loaded right now.",
      flowTitle: "Sava — flow (m³/s)", tribTitle: "Tributaries — flow (m³/s)", levelTitle: "Sava — water level (cm)",
      tribNote: "Each tributary is shown by its nearest flow-measuring station above the confluence with the Sava.",
      levelNote: "Each station measures from its own gauge zero — compare trends, not absolute values between stations.",
      estNote: "Medno: estimate (Okroglo + Kokra + Sora) because the station is not reporting.",
      zoomDay: "Day to day (7d)", zoomHour: "Per hour (24h)", zoom30m: "Per 30 min (6h)",
      zoomHint: "Click and drag left/right on a chart to scrub back and forth.",
      yFlow: "Flow (m³/s)", yLevel: "Water level (cm)"
    }
  };

  // Sava, upstream → downstream, as a hand-laid schematic (x, y in map units; roughly geographic, spaced for readability).
  // kind g = Sava gauge, m = tributary mouth, c = Dolinka/Bohinjka confluence, p = shape point, e = border.
  // lp = label placement [dx, dy, text-anchor].
  const PATHS = {
    dolinka: [
      { k: "kranjska_gora", kind: "g", id: "H3014", name: "Kranjska Gora", x: 50, y: 70, lp: [-6, -46, "start"], src: true },
      { k: "jesenice", kind: "g", id: "H3060", name: "Jesenice", x: 200, y: 105, lp: [0, 26, "middle"] },
      { kind: "m", trib: "radovna", x: 240, y: 119 },
      { k: "blejski_most", kind: "g", id: "H3080", name: "Blejski most", x: 295, y: 145, lp: [0, -48, "middle"] }
    ],
    bohinjka: [
      { k: "savica", kind: "g", id: "H3260", name: "Savica", x: 45, y: 290, lp: [-4, 26, "start"], src: true },
      { k: "sveti_janez", kind: "g", id: "H3200", name: "Sveti Janez", x: 115, y: 285, lp: [0, -48, "middle"] },
      { k: "bodesce", kind: "g", id: "H3250", name: "Bodešče", x: 290, y: 215, lp: [-8, 26, "end"] }
    ],
    main: [
      { kind: "c", x: 325, y: 175 },
      { k: "radovljica", kind: "g", id: "H3420", name: "Radovljica", x: 345, y: 190, lp: [0, 28, "middle"] },
      { kind: "m", trib: "lipnica", x: 390, y: 205 },
      { kind: "m", trib: "trziska", x: 430, y: 218 },
      { k: "okroglo", kind: "g", id: "H3465", name: "Okroglo", x: 465, y: 228, lp: [10, -48, "start"] },
      { kind: "m", trib: "kokra", x: 505, y: 245 },
      { kind: "m", trib: "sora", x: 570, y: 318 },
      { k: "medno", kind: "g", id: "H3530", name: "Medno", x: 595, y: 335, lp: [0, 34, "middle"] },
      { k: "sentjakob", kind: "g", id: "H3570", name: "Šentjakob", x: 665, y: 372, lp: [0, -50, "middle"] },
      { kind: "m", trib: "ljubljanica", x: 695, y: 378 },
      { kind: "m", trib: "kamniska", x: 720, y: 375 },
      { k: "litija", kind: "g", id: "H3660", name: "Litija", x: 800, y: 388, lp: [0, 28, "middle"] },
      { kind: "m", trib: "medija", x: 855, y: 352 },
      { k: "hrastnik", kind: "g", id: "H3725", name: "Hrastnik", x: 895, y: 342, lp: [0, -50, "middle"] },
      { kind: "m", trib: "savinja", x: 935, y: 362 },
      { kind: "m", trib: "sopota", x: 955, y: 380 },
      { kind: "m", trib: "mirna", x: 1010, y: 420 },
      { kind: "m", trib: "sevnicna", x: 1030, y: 424 },
      { kind: "p", x: 1065, y: 465 },
      { kind: "m", trib: "krka", x: 1095, y: 498 },
      { k: "catez", kind: "g", id: "H3850", name: "Čatež", x: 1110, y: 503, lp: [-4, -50, "end"] },
      { k: "jesenice_dol", kind: "g", id: "H3900", name: "Jesenice na Dol.", x: 1140, y: 517, lp: [0, 28, "middle"] },
      { kind: "m", trib: "sotla", x: 1152, y: 520 },
      { kind: "e", x: 1172, y: 522 }
    ]
  };

  // Tributaries: nearest flow-measuring ARSO station above the confluence. dir/len draw the stub from the mouth (screen degrees).
  const TRIBS = {
    radovna: { id: "H3180", name: "Radovna", st: "Podhom", dir: -100, len: 48 },
    lipnica: { id: "H4025", name: "Lipnica", st: "Ovsiše", dir: -115, len: 45 },
    trziska: { id: "H4050", name: "Tržiška Bistrica", st: "Preska", dir: -80, len: 80 },
    kokra: { id: "H4155", name: "Kokra", st: "Kranj", dir: -30, len: 55 },
    sora: { id: "H4200", name: "Sora", st: "Suha", dir: 200, len: 60 },
    ljubljanica: { id: "H5078", name: "Ljubljanica", st: "Moste", dir: 100, len: 55 },
    kamniska: { id: "H4430", name: "Kamniška Bistrica", st: "Vir", dir: -80, len: 60 },
    medija: { id: "H4626", name: "Medija", st: "Zagorje", dir: -95, len: 90 },
    savinja: { id: "H6210", name: "Savinja", st: "Veliko Širje", dir: -70, len: 70 },
    sopota: { id: "H4650", name: "Sopota", st: "Žebnik", dir: 120, len: 45 },
    mirna: { id: "H4695", name: "Mirna", st: "Jelovec", dir: 100, len: 50 },
    sevnicna: { id: "H4706", name: "Sevnična", st: "Metni Vrh", dir: -70, len: 50 },
    krka: { id: "H7110", name: "Krka", st: "Gorenja Gomila", dir: 160, len: 70 },
    sotla: { id: "H4750", name: "Sotla", st: "Rakovec", dir: -80, len: 50 }
  };

  const GAUGES = [...PATHS.dolinka, ...PATHS.bohinjka, ...PATHS.main].filter(n => n.kind === "g");
  const SAVA_COLORS = ["#7dd3fc", "#38bdf8", "#0ea5e9", "#c4b5fd", "#a78bfa", "#818cf8", "#22d3ee", "#f59e0b",
    "#fb923c", "#22c55e", "#a3e635", "#f472b6", "#e879f9", "#ef4444"];
  const TRIB_COLORS = ["#a78bfa", "#f472b6", "#fb7185", "#fbbf24", "#c084fc", "#34d399", "#2dd4bf", "#fdba74",
    "#60a5fa", "#e879f9", "#bef264", "#f87171", "#5eead4", "#fcd34d"];
  GAUGES.forEach((g, i) => { g.color = SAVA_COLORS[i]; });
  Object.values(TRIBS).forEach((tr, i) => { tr.color = TRIB_COLORS[i]; });
  const savaOn = new Set(["radovljica", "okroglo", "medno", "sentjakob", "litija", "hrastnik", "catez", "jesenice_dol"]);
  const tribOn = new Set(["kokra", "sora", "ljubljanica", "kamniska", "savinja", "krka"]);

  // Geometry: plain lon/lat projection (Slovenia is small enough).
  const W = 1210, H = 600;
  const widthFor = q => (q == null ? 2 : 2 + Math.sqrt(Math.max(q, 0)) * 0.62);
  const HI = (typeof SAVA_HIGHLIGHT !== "undefined" && SAVA_HIGHLIGHT) || { node: "medno", label: "Medno" };

  let hist = [];          // [{ t, st: { key: { q, h } } }]
  let frames = [];        // per time index: { vals: { gaugeKey: { q, h, est } }, seg: { path: [q...] } }
  let levelRange = {};    // gaugeKey -> [min, max] over the 7 days
  let idx = 0, playing = null, speed = 1, loaded = false, loading = null;
  let zoom = "day", viewEnd = 0;
  const charts = {};
  const el = {};
  const t = () => T[currentLang] || T.sl;
  const svgNS = "http://www.w3.org/2000/svg";
  const mk = (tag, attrs = {}, parent) => {
    const e = document.createElementNS(svgNS, tag);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    if (parent) parent.appendChild(e);
    return e;
  };

  // ---------- data ----------
  async function loadData() {
    const now = Date.now();
    const grid = new Map();
    for (let ts = Math.floor((now - 7 * 864e5) / BUCKET_MS) * BUCKET_MS; ts <= now; ts += BUCKET_MS) grid.set(ts, { t: ts, st: {} });
    const all = [...GAUGES.map(g => [g.k, g.id]), ...Object.entries(TRIBS).map(([k, tr]) => [k, tr.id])];
    await Promise.all(all.map(async ([key, id]) => {
      const rows = (await Promise.all([fetchAmpTable(id, 7), fetchAmpTable(id, 1)])).flat();
      for (const r of rows) {
        const e = grid.get(Math.floor(r.t / BUCKET_MS) * BUCKET_MS);
        if (e && (r.flow_m3s != null || r.level_cm != null)) e.st[key] = { q: r.flow_m3s, h: r.level_cm };
      }
    }));
    const out = [...grid.values()];
    while (out.length && Object.keys(out[out.length - 1].st).length < 5) out.pop();
    // ARSO rows sometimes arrive a few minutes late: carry each value forward for up to 2 h.
    for (const [key] of all) for (const f of ["q", "h"]) {
      let last = null, age = 99;
      for (const e of out) {
        const v = e.st[key]?.[f];
        if (v != null) { last = v; age = 0; continue; }
        if (++age <= 4 && last != null) (e.st[key] ||= { q: null, h: null })[f] = last;
      }
    }
    return out;
  }

  // Walk a path: a Sava gauge resets the running flow to its measurement; a tributary mouth adds its flow.
  // Where a gauge has no flow (e.g. Medno) the running value is its estimate.
  function walk(path, startQ, st, vals) {
    let cur = startQ;
    const seg = [];
    for (const n of path) {
      if (n.kind === "g") {
        const v = st[n.k];
        if (v?.q != null) cur = v.q;
        const est = v?.q == null && n.k === "medno" && cur != null;
        vals[n.k] = { q: v?.q ?? (est ? cur : null), h: v?.h ?? null, est };
      } else if (n.kind === "m") {
        const q = st[n.trib]?.q;
        if (cur != null && q != null) cur += q;
      }
      seg.push(cur);
    }
    return { cur, seg };
  }

  function computeFrames() {
    frames = hist.map(({ st }) => {
      const vals = {};
      const d = walk(PATHS.dolinka, null, st, vals);
      const b = walk(PATHS.bohinjka, null, st, vals);
      const m = walk(PATHS.main, d.cur != null && b.cur != null ? d.cur + b.cur : null, st, vals);
      return { vals, seg: { dolinka: d.seg, bohinjka: b.seg, main: m.seg } };
    });
    levelRange = {};
    for (const g of GAUGES) {
      const hs = hist.map(h => h.st[g.k]?.h).filter(v => v != null);
      if (hs.length) levelRange[g.k] = [Math.min(...hs), Math.max(...hs)];
    }
  }

  // ---------- map ----------
  function levelColor(key, h) {
    const r = levelRange[key];
    if (h == null || !r) return "#475569";
    const p = Math.min(1, Math.max(0, (h - r[0]) / Math.max(r[1] - r[0], 30)));
    const stops = [[56, 189, 248], [250, 204, 21], [239, 68, 68]];
    const [a, b2, f] = p < 0.5 ? [stops[0], stops[1], p * 2] : [stops[1], stops[2], (p - 0.5) * 2];
    return `rgb(${a.map((c, i) => Math.round(c + (b2[i] - c) * f)).join(",")})`;
  }

  function trendOf(key, i) {
    const now = hist[i]?.st[key]?.h, prev = hist[Math.max(0, i - 6)]?.st[key]?.h;
    if (now == null || prev == null) return { s: "", c: "#94a3b8", d: null };
    const d = now - prev;
    return d > 3 ? { s: "↑", c: "#f87171", d } : d < -3 ? { s: "↓", c: "#4ade80", d } : { s: "→", c: "#94a3b8", d };
  }

  const fmtQ = q => (q == null ? "–" : q >= 100 ? Math.round(q).toString() : q.toFixed(1));

  function buildMap() {
    const svg = el.svg;
    svg.innerHTML = "";
    mk("rect", { x: 0, y: 0, width: W, height: H, fill: "#0b1222", rx: 12 }, svg);
    const gRiver = mk("g", {}, svg), gFlow = mk("g", {}, svg), gTrib = mk("g", {}, svg), gNodes = mk("g", {}, svg), gLab = mk("g", {}, svg);
    el.segs = {};
    el.flowSegs = {};
    for (const [name, path] of Object.entries(PATHS)) {
      const pts = name === "main" ? path : [...path, PATHS.main[0]];
      el.segs[name] = [];
      el.flowSegs[name] = [];
      for (let i = 0; i < pts.length - 1; i++) {
        const a = { x1: pts[i].x, y1: pts[i].y, x2: pts[i + 1].x, y2: pts[i + 1].y };
        el.segs[name].push(mk("line", { ...a, class: "sv-river" }, gRiver));
        el.flowSegs[name].push(mk("line", { ...a, class: "sv-flowline" }, gFlow));
      }
    }
    // river name tags
    mk("text", { x: 70, y: 100, class: "sv-rname" }, gLab).textContent = t().dolinka;
    mk("text", { x: 160, y: 292, class: "sv-rname" }, gLab).textContent = t().bohinjka;
    const bt = mk("text", { x: 1205, y: 592, class: "sv-rname", "text-anchor": "end" }, gLab);
    bt.textContent = t().border;

    el.tribs = {};
    for (const n of [...PATHS.dolinka, ...PATHS.main].filter(n => n.kind === "m")) {
      const tr = TRIBS[n.trib];
      const x0 = n.x, y0 = n.y;
      const rad = tr.dir * Math.PI / 180;
      const x1 = x0 + Math.cos(rad) * tr.len, y1 = y0 + Math.sin(rad) * tr.len;
      const line = mk("line", { x1, y1, x2: x0, y2: y0, class: "sv-trib" }, gTrib);
      const dot = mk("circle", { cx: x1, cy: y1, r: 4.5, class: "sv-tdot" }, gTrib);
      const anchor = Math.cos(rad) > 0.3 ? "start" : Math.cos(rad) < -0.3 ? "end" : "middle";
      const lx = x1 + Math.cos(rad) * 10 + (anchor === "middle" ? 0 : 0);
      const ly = y1 + Math.sin(rad) * 10 + (Math.sin(rad) > 0.3 ? 12 : Math.sin(rad) < -0.3 ? -14 : 4);
      const txt = mk("text", { x: lx, y: ly, "text-anchor": anchor, class: "sv-tlab" }, gLab);
      const tName = mk("tspan", { class: "sv-tname" }, txt);
      tName.textContent = tr.name + " ";
      const tVal = mk("tspan", {}, txt);
      el.tribs[n.trib] = { line, dot, tVal };
    }

    el.nodes = {};
    for (const g of GAUGES) {
      const x = g.x, y = g.y, isHi = g.k === HI.node;
      if (isHi) {
        const ring = mk("circle", { cx: x, cy: y, r: 14, class: "sv-hiring" }, gNodes);
        mk("animate", { attributeName: "r", values: "11;22;11", dur: "2.4s", repeatCount: "indefinite" }, ring);
        mk("animate", { attributeName: "opacity", values: "0.9;0.15;0.9", dur: "2.4s", repeatCount: "indefinite" }, ring);
      }
      const dot = mk("circle", { cx: x, cy: y, r: isHi ? 9 : 7, class: "sv-dot" + (isHi ? " sv-hidot" : "") }, gNodes);
      const [dx, dy, anchor] = g.lp;
      const txt = mk("text", { x: x + dx, y: y + dy, "text-anchor": anchor, class: "sv-lab" + (isHi ? " sv-hilab" : "") }, gLab);
      const l1 = mk("tspan", { x: x + dx, class: "sv-name" }, txt);
      l1.textContent = isHi && HI.label !== g.name ? `${HI.label} · ${g.name}` : g.name + (g.src ? ` (${t().source})` : "");
      const l2 = mk("tspan", { x: x + dx, dy: 15 }, txt);
      const l3 = mk("tspan", { x: x + dx, dy: 14 }, txt);
      el.nodes[g.k] = { dot, l2, l3 };
    }
  }

  function drawFrame(i) {
    const f = frames[i];
    if (!f) return;
    for (const [name, segs] of Object.entries(el.segs)) {
      segs.forEach((s, j) => {
        const q = f.seg[name][j];
        const w = widthFor(q).toFixed(1);
        s.setAttribute("stroke-width", w);
        el.flowSegs[name][j].setAttribute("stroke-width", Math.max(1, w * 0.22).toFixed(1));
      });
    }
    for (const [k, o] of Object.entries(el.tribs)) {
      const q = hist[i].st[k]?.q ?? null;
      o.line.setAttribute("stroke-width", widthFor(q).toFixed(1));
      o.tVal.textContent = q == null ? t().noData : `${fmtQ(q)} m³/s`;
    }
    for (const g of GAUGES) {
      const v = f.vals[g.k] || {}, o = el.nodes[g.k], tr = trendOf(g.k, i);
      o.dot.setAttribute("fill", levelColor(g.k, v.h));
      o.l2.textContent = v.q == null ? t().noData : `${v.est ? "~" : ""}${fmtQ(v.q)} m³/s${v.est ? ` (${t().est})` : ""}`;
      o.l3.textContent = v.h == null ? "" : `${Math.round(v.h)} cm ${tr.s}`;
      o.l3.setAttribute("fill", tr.c);
    }
    const L = t();
    el.time.textContent = new Date(hist[i].t).toLocaleString(L.locale, { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
    el.slider.value = i;
    el.cursor.setAttribute("x1", sparkX(i));
    el.cursor.setAttribute("x2", sparkX(i));
    // focus panel for the highlighted location
    const hv = f.vals[HI.node] || {}, htr = trendOf(HI.node, i);
    el.focusQ.textContent = hv.q == null ? "–" : `${hv.est ? "~" : ""}${fmtQ(hv.q)} m³/s`;
    el.focusQnote.textContent = hv.est ? L.est : "";
    el.focusH.textContent = hv.h == null ? "–" : `${Math.round(hv.h)} cm`;
    el.focusT.textContent = htr.d == null ? "–" : `${htr.s} ${htr.d > 0 ? "+" : ""}${Math.round(htr.d)} cm`;
    el.focusT.style.color = htr.c;
  }

  // sparkline of the highlighted location's flow, aligned with the slider
  const sparkX = i => (hist.length > 1 ? (i / (hist.length - 1)) * 1000 : 0);
  function buildSpark() {
    const s = el.spark;
    s.innerHTML = "";
    const qs = frames.map(f => f.vals[HI.node]?.q ?? null);
    const max = Math.max(1, ...qs.filter(v => v != null));
    let d = "";
    qs.forEach((q, i) => { if (q != null) d += `${d ? "L" : "M"}${sparkX(i).toFixed(1)},${(56 - (q / max) * 50).toFixed(1)}`; });
    mk("path", { d: d + `L${sparkX(qs.length - 1)},58L0,58Z`, fill: "rgba(245,158,11,0.18)", stroke: "none" }, s);
    mk("path", { d, fill: "none", stroke: "#f59e0b", "stroke-width": 2, "vector-effect": "non-scaling-stroke" }, s);
    // midnight ticks
    const L = t();
    hist.forEach((h, i) => {
      const dt = new Date(h.t);
      const loc = dt.toLocaleString("en-GB", { timeZone: "Europe/Ljubljana", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
      if (loc === "00:00") {
        mk("line", { x1: sparkX(i), x2: sparkX(i), y1: 0, y2: 58, stroke: "rgba(148,163,184,0.25)", "vector-effect": "non-scaling-stroke" }, s);
      }
    });
    el.cursor = mk("line", { y1: 0, y2: 58, stroke: "#f8fafc", "stroke-width": 2, "vector-effect": "non-scaling-stroke" }, s);
    el.days.innerHTML = "";
    hist.forEach((h, i) => {
      const loc = new Date(h.t).toLocaleString("en-GB", { timeZone: "Europe/Ljubljana", hour: "2-digit", hourCycle: "h23" });
      if (loc === "12" && new Date(h.t).getUTCMinutes() === 0) {
        const sp = document.createElement("span");
        sp.style.left = `${(i / (hist.length - 1)) * 100}%`;
        sp.textContent = new Date(h.t).toLocaleDateString(L.locale, { weekday: "short", day: "numeric" });
        el.days.appendChild(sp);
      }
    });
  }

  function setIdx(i) { idx = Math.max(0, Math.min(hist.length - 1, i)); drawFrame(idx); }

  function togglePlay() {
    if (playing) { clearInterval(playing); playing = null; }
    else {
      if (idx >= hist.length - 1) setIdx(0);
      playing = setInterval(() => {
        if (idx >= hist.length - 1) { togglePlay(); return; }
        setIdx(idx + 1);
      }, 140 / speed);
    }
    el.playBtn.textContent = playing ? t().pause : t().play;
  }

  // ---------- charts ----------
  const ZW = { day: null, hour: 48, "30m": 12 };

  function chipRow(container, items, on, onToggle) {
    container.innerHTML = "";
    for (const [key, label, color] of items) {
      const b = document.createElement("button");
      b.className = "filter-btn sv-chip" + (on.has(key) ? " active" : "");
      b.style.color = on.has(key) ? color : "";
      b.style.borderColor = on.has(key) ? color : "";
      b.innerHTML = `<span class="dot" style="background:${color}"></span><span></span>`;
      b.lastChild.textContent = label;
      b.onclick = () => { on.has(key) ? on.delete(key) : on.add(key); chipRow(container, items, on, onToggle); onToggle(); };
      container.appendChild(b);
    }
  }

  function lineChart(id, labels, datasets, yTitle, beginAtZero) {
    if (charts[id]) charts[id].destroy();
    charts[id] = new Chart(document.getElementById(id), {
      type: "line",
      data: { labels, datasets },
      options: {
        responsive: true, maintainAspectRatio: false, animation: false,
        interaction: { mode: "index", intersect: false },
        plugins: { legend: { display: false } },
        scales: {
          x: { ticks: { color: "#94a3b8", maxTicksLimit: 10 }, grid: { color: "rgba(148,163,184,0.1)" } },
          y: { beginAtZero, title: { display: true, text: yTitle, color: "#94a3b8" }, ticks: { color: "#94a3b8" }, grid: { color: "rgba(148,163,184,0.1)" } }
        }
      }
    });
  }

  const ds = (label, data, color, dashed) => ({
    label, data, borderColor: color, backgroundColor: color, borderWidth: 2, pointRadius: 0, tension: 0.2, spanGaps: true,
    ...(dashed ? { borderDash: [6, 4] } : {})
  });

  function renderCharts() {
    if (!hist.length) return;
    const L = t(), total = hist.length, win = ZW[zoom], count = win ? Math.min(win, total) : total;
    viewEnd = Math.min(total, Math.max(count, viewEnd));
    const a = viewEnd - count;
    const sl = hist.slice(a, viewEnd), fr = frames.slice(a, viewEnd);
    const labels = sl.map(h => new Date(h.t).toLocaleString(L.locale, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }));
    const on = GAUGES.filter(g => savaOn.has(g.k));
    lineChart("svFlow", labels, on.map(g => g.k === "medno"
      ? ds(`Medno (${L.est})`, fr.map(f => f.vals.medno?.q ?? null), g.color, true)
      : ds(g.name, sl.map(h => h.st[g.k]?.q ?? null), g.color)), L.yFlow, true);
    lineChart("svTrib", labels, Object.entries(TRIBS).filter(([k]) => tribOn.has(k))
      .map(([k, tr]) => ds(`${tr.name} (${tr.st})`, sl.map(h => h.st[k]?.q ?? null), tr.color)), L.yFlow, true);
    lineChart("svLevel", labels, on.filter(g => g.k !== "medno")
      .map(g => ds(g.name, sl.map(h => h.st[g.k]?.h ?? null), g.color)), L.yLevel, false);
  }

  function setupDrag(wrap) {
    let drag = false, x0 = 0, e0 = 0;
    wrap.addEventListener("pointerdown", e => {
      if (!ZW[zoom] || !hist.length) return;
      drag = true; x0 = e.clientX; e0 = viewEnd; wrap.setPointerCapture(e.pointerId); wrap.classList.add("dragging");
    });
    wrap.addEventListener("pointermove", e => {
      if (!drag) return;
      const win = ZW[zoom], shift = Math.round((e.clientX - x0) / Math.max(4, wrap.clientWidth / win));
      const next = Math.min(hist.length, Math.max(win, e0 - shift));
      if (next !== viewEnd) { viewEnd = next; renderCharts(); }
    });
    const stop = () => { drag = false; wrap.classList.remove("dragging"); };
    wrap.addEventListener("pointerup", stop);
    wrap.addEventListener("pointercancel", stop);
  }

  // ---------- page ----------
  const CSS = `
    .tabs { display: flex; gap: 8px; margin: 0 0 18px; flex-wrap: wrap; }
    .tab-btn { padding: 9px 18px; border-radius: 10px; border: 1px solid var(--border); background: var(--card); color: var(--muted); font-weight: 700; font-size: 0.95rem; cursor: pointer; }
    .tab-btn.active { color: var(--text); border-color: var(--accent); background: rgba(56,189,248,0.12); }
    #tab-sava .sv-map-wrap { overflow-x: auto; }
    #svMap { width: 100%; min-width: 860px; height: auto; display: block; }
    .sv-river { stroke: #1d6fa5; stroke-linecap: round; transition: stroke-width 0.3s linear; }
    .sv-flowline { stroke: rgba(186, 230, 253, 0.55); stroke-linecap: round; stroke-dasharray: 2 16; animation: svflow 1.6s linear infinite; transition: stroke-width 0.3s linear; }
    @keyframes svflow { to { stroke-dashoffset: -18; } }
    .sv-trib { stroke: #2b7cb3; stroke-linecap: round; opacity: 0.9; transition: stroke-width 0.3s linear; }
    .sv-tdot { fill: #0b1222; stroke: #7dd3fc; stroke-width: 2; }
    .sv-dot { stroke: #0b1222; stroke-width: 2.5; transition: fill 0.3s linear; }
    .sv-hidot { stroke: #f59e0b; stroke-width: 3; }
    .sv-hiring { fill: none; stroke: #f59e0b; stroke-width: 3; }
    .sv-lab, .sv-tlab, .sv-rname { paint-order: stroke; stroke: #0b1222; stroke-width: 4px; stroke-linejoin: round; }
    .sv-lab { fill: #e2e8f0; font-size: 12.5px; font-weight: 600; }
    .sv-name { font-size: 13.5px; font-weight: 800; fill: #f8fafc; }
    .sv-hilab .sv-name { fill: #fbbf24; font-size: 15px; }
    .sv-tlab { fill: #cbd5e1; font-size: 11.5px; font-weight: 600; }
    .sv-tname { fill: #93c5fd; font-weight: 700; }
    .sv-rname { fill: #64748b; font-size: 12px; font-style: italic; font-weight: 600; }
    .sv-top { display: flex; justify-content: space-between; align-items: flex-start; gap: 14px; flex-wrap: wrap; margin-bottom: 10px; }
    .sv-time { font-size: 1.5rem; font-weight: 800; font-variant-numeric: tabular-nums; }
    .sv-focus { display: flex; gap: 18px; align-items: center; background: rgba(245,158,11,0.08); border: 1px solid rgba(245,158,11,0.5); border-radius: 12px; padding: 8px 14px; }
    .sv-focus .lbl { font-size: 0.72rem; color: var(--muted); text-transform: uppercase; letter-spacing: 0.04em; }
    .sv-focus .val { font-size: 1.25rem; font-weight: 800; font-variant-numeric: tabular-nums; }
    .sv-focus .who { color: #fbbf24; font-weight: 800; font-size: 1.05rem; }
    .sv-help { color: var(--muted); font-size: 0.85rem; margin: 6px 0 4px; }
    .sv-ctrl { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-top: 10px; }
    .sv-btn { padding: 7px 14px; border-radius: 8px; border: 1px solid var(--border); background: rgba(15,23,42,0.6); color: var(--text); font-weight: 700; cursor: pointer; }
    .sv-btn.active { border-color: var(--accent); color: var(--accent); }
    .sv-scrub { position: relative; margin-top: 8px; }
    #svSpark { width: 100%; height: 58px; display: block; }
    #svSlider { width: 100%; margin: 4px 0 0; accent-color: #f59e0b; }
    .sv-days { position: relative; height: 18px; font-size: 0.75rem; color: var(--muted); }
    .sv-days span { position: absolute; transform: translateX(-50%); white-space: nowrap; }
    .sv-legend { display: flex; gap: 22px; flex-wrap: wrap; align-items: center; color: var(--muted); font-size: 0.8rem; margin-top: 10px; }
    .sv-grad { display: inline-block; width: 110px; height: 10px; border-radius: 5px; background: linear-gradient(90deg, rgb(56,189,248), rgb(250,204,21), rgb(239,68,68)); vertical-align: middle; margin: 0 6px; }
    .sv-zoom { padding: 5px 11px; border-radius: 999px; border: 1px solid var(--border); background: rgba(15,23,42,0.6); color: var(--muted); font-size: 0.8rem; font-weight: 600; cursor: pointer; }
    .sv-zoom.active { color: var(--text); border-color: var(--accent); background: rgba(56,189,248,0.12); }
    .sv-status { color: var(--muted); padding: 40px 0; text-align: center; }
  `;

  function chartCard(id, titleKey, noteKey, withZoom) {
    return `<div class="chart-card">
      <div class="chart-header"><h2 data-sv="${titleKey}"></h2>${withZoom ? `<div class="zoom-bar">
        <button class="sv-zoom active" data-z="day" data-sv="zoomDay"></button>
        <button class="sv-zoom" data-z="hour" data-sv="zoomHour"></button>
        <button class="sv-zoom" data-z="30m" data-sv="zoom30m"></button></div>` : ""}</div>
      <div class="filter-bar" id="${id}Chips" style="margin-bottom:10px"></div>
      <div class="chart-wrap" id="${id}Wrap"><canvas id="${id}"></canvas></div>
      ${noteKey ? `<div class="zoom-hint" data-sv="${noteKey}"></div>` : ""}
    </div>`;
  }

  function buildTab() {
    const root = document.getElementById("tab-sava");
    root.innerHTML = `
      <div class="chart-card">
        <div class="sv-top">
          <div><h2 data-sv="mapTitle" style="font-size:1.15rem"></h2><div class="sv-time" id="svTime">–</div></div>
          <div class="sv-focus">
            <div><div class="lbl" data-sv="focus"></div><div class="who" id="svFocusWho"></div></div>
            <div><div class="lbl" data-sv="flow"></div><div class="val" id="svFocusQ">–</div><div class="lbl" id="svFocusQnote"></div></div>
            <div><div class="lbl" data-sv="level"></div><div class="val" id="svFocusH">–</div></div>
            <div><div class="lbl" data-sv="trend"></div><div class="val" id="svFocusT">–</div></div>
          </div>
        </div>
        <div class="sv-help" data-sv="mapHelp"></div>
        <div class="sv-map-wrap"><svg id="svMap" viewBox="0 0 ${W} ${H}" role="img"></svg></div>
        <div class="sv-scrub">
          <svg id="svSpark" viewBox="0 0 1000 58" preserveAspectRatio="none"></svg>
          <input type="range" id="svSlider" min="0" max="0" value="0">
          <div class="sv-days" id="svDays"></div>
        </div>
        <div class="sv-ctrl">
          <button class="sv-btn" id="svPlay"></button>
          <button class="sv-btn" id="svNow" data-sv="now"></button>
          <span class="sv-help" data-sv="speed" style="margin:0"></span>
          <button class="sv-btn active" data-speed="1">1×</button>
          <button class="sv-btn" data-speed="3">3×</button>
          <button class="sv-btn" data-speed="8">8×</button>
        </div>
        <div class="sv-legend">
          <span><svg width="90" height="16"><line x1="4" y1="8" x2="26" y2="8" stroke="#1d6fa5" stroke-width="${widthFor(20)}" stroke-linecap="round"/><line x1="36" y1="8" x2="84" y2="8" stroke="#1d6fa5" stroke-width="${widthFor(600)}" stroke-linecap="round"/></svg> 20 → 600 m³/s</span>
          <span><span data-sv="level"></span>: <span class="sv-grad"></span></span>
          <span><b style="color:#f87171">↑</b> <span data-sv="rising"></span> · <b style="color:#4ade80">↓</b> <span data-sv="falling"></span></span>
          <span data-sv="estNote"></span>
        </div>
      </div>
      <div id="svCharts">
        ${chartCard("svFlow", "flowTitle", "zoomHint", true)}
        ${chartCard("svTrib", "tribTitle", "tribNote", false)}
        ${chartCard("svLevel", "levelTitle", "levelNote", false)}
      </div>
      <div class="sv-status" id="svStatus"></div>`;
    el.svg = root.querySelector("#svMap");
    el.time = root.querySelector("#svTime");
    el.slider = root.querySelector("#svSlider");
    el.spark = root.querySelector("#svSpark");
    el.days = root.querySelector("#svDays");
    el.playBtn = root.querySelector("#svPlay");
    el.focusQ = root.querySelector("#svFocusQ");
    el.focusQnote = root.querySelector("#svFocusQnote");
    el.focusH = root.querySelector("#svFocusH");
    el.focusT = root.querySelector("#svFocusT");
    el.slider.oninput = () => { if (playing) togglePlay(); setIdx(+el.slider.value); };
    el.playBtn.onclick = togglePlay;
    root.querySelector("#svNow").onclick = () => { if (playing) togglePlay(); setIdx(hist.length - 1); };
    root.querySelectorAll("[data-speed]").forEach(b => b.onclick = () => {
      speed = +b.dataset.speed;
      root.querySelectorAll("[data-speed]").forEach(x => x.classList.toggle("active", x === b));
      if (playing) { togglePlay(); togglePlay(); }
    });
    root.querySelectorAll(".sv-zoom").forEach(b => b.onclick = () => {
      zoom = b.dataset.z;
      root.querySelectorAll(".sv-zoom").forEach(x => x.classList.toggle("active", x === b));
      viewEnd = hist.length;
      renderCharts();
    });
    ["svFlowWrap", "svTribWrap", "svLevelWrap"].forEach(id => setupDrag(root.querySelector("#" + id)));
  }

  function applyTabText() {
    const L = t();
    document.getElementById("t-tab-main").textContent = HI.label;
    document.getElementById("t-tab-sava").textContent = L.tabSava;
    const root = document.getElementById("tab-sava");
    if (!root.firstChild) return;
    root.querySelectorAll("[data-sv]").forEach(n => { n.textContent = L[n.dataset.sv]; });
    root.querySelector("#svFocusWho").textContent = HI.label;
    el.playBtn.textContent = playing ? L.pause : L.play;
    chipRow(root.querySelector("#svFlowChips"), GAUGES.map(g => [g.k, g.k === "medno" ? `Medno (${L.est})` : g.name, g.color]), savaOn, renderCharts);
    chipRow(root.querySelector("#svTribChips"), Object.entries(TRIBS).map(([k, tr]) => [k, tr.name, tr.color]), tribOn, renderCharts);
    root.querySelector("#svLevelChips").style.display = "none";
  }

  async function refresh(keepPosition) {
    const atEnd = idx >= hist.length - 1;
    const data = await loadData();
    if (!data.length) { if (!hist.length) document.getElementById("svStatus").textContent = t().failed; return; }
    hist = data;
    computeFrames();
    el.slider.max = hist.length - 1;
    buildMap();
    buildSpark();
    if (!keepPosition || atEnd) idx = hist.length - 1;
    viewEnd = hist.length;
    setIdx(idx);
    renderCharts();
    document.getElementById("svStatus").textContent = "";
  }

  async function showSava() {
    if (!loaded) {
      loaded = true;
      buildTab();
      applyTabText();
      document.getElementById("svStatus").textContent = t().loading;
      loading = refresh(false);
      await loading;
      setInterval(() => { if (!document.getElementById("tab-sava").hidden && !playing) refresh(true); }, 5 * 60 * 1000);
    } else {
      renderCharts();
    }
  }

  function showTab(name) {
    document.getElementById("tab-main").hidden = name !== "main";
    document.getElementById("tab-sava").hidden = name !== "sava";
    document.querySelectorAll(".tab-btn").forEach(b => b.classList.toggle("active", b.dataset.tab === name));
    if (name === "sava") showSava();
    else if (playing) togglePlay();
    history.replaceState(null, "", name === "sava" ? "#sava" : location.pathname + location.search);
  }

  const style = document.createElement("style");
  style.textContent = CSS;
  document.head.appendChild(style);
  document.querySelectorAll(".tab-btn").forEach(b => { b.onclick = () => showTab(b.dataset.tab); });
  applyTabText();
  if (location.hash === "#sava") showTab("sava");

  // called from setLang() in index.html
  window.savaRelang = () => {
    applyTabText();
    if (hist.length) { buildMap(); buildSpark(); setIdx(idx); renderCharts(); }
  };
})();
