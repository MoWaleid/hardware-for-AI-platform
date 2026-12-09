/* Session 04 interactive lab. Simulation 01: a register that changes only on the rising clock edge; Simulation 02: the
   accumulator, a register fed back through an adder. Each is one large timing diagram with its inputs below it.
   A register holds U until something loads it, and U + x is X, as in the simulator. Built on motion-kit. */
"use strict";
const { html, h, signal, Slider } = Motion;
const { Sim, Svg, Choice, Btns, Big, Note } = PF;

const known = (v) => typeof v === "number";
const mk = (tag, attrs, text) =>
  `<${tag} ${Object.entries(attrs).map(([k, v]) => `${k}="${v}"`).join(" ")}>${text === undefined ? "" : text}</${tag}>`;

/* The timing diagram. rows: [{ name, kind: "clk" | "bit" | "bus", key }], then one output row.
   hist[k] = { inp, out } for each rising edge that has happened; pending = the inputs before the next edge.
   Inputs change at the start of each period (the falling edge), the rising edge sits in the middle, and the
   output changes just after it. Returns the SVG markup for a figure W pixels wide. */
function drawTiming(W, rows, outName, hist, pending) {
  let s = "";
  const narrow = W < 560;
  const LW = narrow ? 48 : 70, RH = narrow ? 50 : 62, TOP = 28, DQ = 8;
  const cols = narrow ? 4 : 8, P = (W - LW - 6) / cols;              // the diagram always spans the full width
  const n = hist.length, start = Math.max(0, n + 1 - cols);
  const H = TOP + (rows.length + 1) * RH;
  const x0 = (k) => LW + (k - start) * P, xr = (k) => x0(k) + P / 2, xEnd = x0(n) + P;
  const inp = (k) => (k < n ? hist[k].inp : pending);
  const outAfter = (k) => (k < 0 ? "U" : hist[k].out);

  for (let k = start; k <= n; k++) {
    const cls = k === n ? " pend" : k === n - 1 ? " last" : "";
    s += mk("line", { x1: xr(k), x2: xr(k), y1: TOP - 4, y2: H - 4, class: "edge" + cls });
    s += mk("text", { x: xr(k), y: 18, "text-anchor": "middle", class: "edge-num" + (k === n ? " pend" : "") }, k + 1);
  }
  for (let k = n + 1; k < start + cols; k++) {                         // the edges still to come
    s += mk("line", { x1: xr(k), x2: xr(k), y1: TOP - 4, y2: H - 4, class: "edge" });
    s += mk("text", { x: xr(k), y: 18, "text-anchor": "middle", class: "edge-num" }, k + 1);
  }
  for (let i = 1; i <= rows.length; i++) s += mk("line", { x1: 6, x2: W - 6, y1: TOP + i * RH, y2: TOP + i * RH, class: "sep" });

  const band = (i) => { const y = TOP + i * RH; return { hi: y + 14, lo: y + RH - 14 }; };
  const label = (i, name, out) =>
    mk("text", { x: LW - 10, y: (band(i).hi + band(i).lo) / 2 + 6, "text-anchor": "end", class: "sig" + (out ? " out" : "") }, name);

  function bus(i, segs) {
    const { hi, lo } = band(i), m = (hi + lo) / 2, merged = [];
    segs.forEach(([a, b, v, fresh]) => {
      const last = merged[merged.length - 1];
      if (last && last[2] === v && v !== "?") last[1] = b; else merged.push([a, b, v, fresh]);
    });
    let out = "";
    merged.forEach(([a, b, v, fresh]) => {
      if (b - a < 1) return;
      const sl = Math.min(6, (b - a) / 3), sv = String(v);
      const state = v === "?" ? " pend" : known(v) ? "" : " unk";
      out += mk("polygon", { points: `${a},${m} ${a + sl},${hi} ${b - sl},${hi} ${b},${m} ${b - sl},${lo} ${a + sl},${lo}`,
                             class: "bus" + state + (fresh ? " fresh" : "") });
      if (b - a >= sv.length * 11 + 8) out += mk("text", { x: (a + b) / 2, y: m + 7, "text-anchor": "middle", class: "bus-val" + state }, sv);
    });
    return out;
  }

  rows.forEach((row, i) => {
    s += label(i, row.name);
    const { hi, lo } = band(i);
    if (row.kind === "clk") {
      for (let k = start; k <= n; k++) {
        if (k < n) s += mk("path", { d: `M${x0(k)},${lo} H${xr(k)} V${hi} H${x0(k) + P} V${lo}`, class: "wave" });
        else {
          s += mk("path", { d: `M${x0(k)},${lo} H${xr(k)}`, class: "wave" });
          s += mk("path", { d: `M${xr(k)},${lo} V${hi} H${x0(k) + P}`, class: "wave pend" });
        }
      }
    } else if (row.kind === "bit") {
      const L = (v) => (v ? hi : lo);
      let d = `M${x0(start)},${L(inp(start)[row.key])}`;
      for (let k = start + 1; k <= n; k++) {
        d += ` H${x0(k)}`;
        if (inp(k)[row.key] !== inp(k - 1)[row.key]) d += ` V${L(inp(k)[row.key])}`;
      }
      s += mk("path", { d: d + ` H${xEnd}`, class: "wave" });
    } else {
      const segs = [];
      for (let k = start; k <= n; k++) segs.push([x0(k), x0(k) + P, inp(k)[row.key]]);
      s += bus(i, segs);
    }
  });

  const oi = rows.length, segs = [[x0(start), xr(start) + DQ, outAfter(start - 1)]];
  for (let k = start; k < n; k++) segs.push([xr(k) + DQ, xr(k + 1) + DQ, outAfter(k), k === n - 1 && outAfter(k) !== outAfter(k - 1)]);
  segs.push([xr(n) + DQ, xEnd, "?"]);
  s += label(oi, outName, true);
  s += bus(oi, segs);
  return { viewBox: `0 0 ${W} ${H}`, body: s };
}

/* One simulation: id = section id, flags = the 1-bit inputs, bus = the slider's input, first = the starting inputs,
   edge(value, inputs, n) = { value, text } at a rising edge. */
function simulation({ id, eyebrow, title, lede, rows, out, flags, bus, first, intro, edge, after }) {
  const inp = signal({ ...first }), value = signal("U"), hist = signal([]), say = signal(intro);
  const sv = signal(first[bus]);
  const changed = () => say.set(`An input changed, but <i>${out}</i> is still <b>${value()}</b>: it waits for the rising edge.`);
  const toggle = (k) => () => { inp.update((i) => ({ ...i, [k]: i[k] ^ 1 })); changed(); };
  const restart = () => { inp.set({ ...first }); sv.set(first[bus]); value.set("U"); hist.set([]); say.set(intro); };
  const rise = () => {
    const r = edge(value(), inp(), hist().length + 1);
    value.set(r.value);
    hist.update((hh) => [...hh, { inp: { ...inp() }, out: r.value }]);
    say.set(r.text);
  };
  const slider = Slider({ label: bus, min: 0, max: 15, step: 1, value: sv });
  slider.addEventListener("input", () => { inp.update((i) => ({ ...i, [bus]: sv.peek() })); changed(); });

  return Sim({
    id, eyebrow, title, lede,
    children: [
      PF.Figure(Svg({ draw: (W) => drawTiming(W, rows, out, hist(), inp()), cls: "pf-tim", label: `Timing diagram of ${rows.map((r) => r.name).join(", ")} and ${out}` }), "flush"),
      h("p", { class: "pf-say", "aria-live": "polite", ".innerHTML": say }),
      after ? h("p", { class: "pf-adder", ".innerHTML": () => after(value(), inp()) }) : null,
      Big(slider),
      Btns(
        ...flags.map((k) => Choice({ lg: true, label: () => `${k} = ${inp()[k]}`, on: () => inp()[k] === 1, onClick: toggle(k) })),
        h("button", { type: "button", class: "mk-btn mk-btn-ghost", "@click": restart }, "Start over"),
        h("button", { type: "button", class: "mk-btn mk-btn-primary pf-choice lg grow", "@click": rise }, html`Rising edge &uarr;`)),
    ],
  });
}

/* ==================== SIMULATION 01: A REGISTER ON THE CLOCK EDGE ==================== */
const register = () => simulation({
  id: "sim-r", eyebrow: "Simulation 01 · A Register on the Clock Edge", title: "When does q change?",
  lede: html`Set the inputs, then press <b>Rising edge</b> and see whether <i>q</i> changes.`,
  out: "q", flags: ["rst", "en"], bus: "d", first: { rst: 0, en: 1, d: 5 },
  rows: [{ name: "clk", kind: "clk" }, { name: "rst", kind: "bit", key: "rst" },
         { name: "en", kind: "bit", key: "en" }, { name: "d", kind: "bus", key: "d" }],
  intro: "<i>q</i> is <b>U</b>: nothing has been stored yet.",
  edge(q, i, n) {
    if (i.rst) return { value: 0, text: `Edge ${n}: <i>rst</i> = 1, so <b>q = 0</b>.` };
    if (i.en) return { value: i.d, text: `Edge ${n}: <i>en</i> = 1, so <i>q</i> takes <i>d</i>: <b>q = ${i.d}</b>.` };
    return { value: q, text: `Edge ${n}: <i>en</i> = 0, so <i>q</i> keeps its value: <b>q = ${q}</b>.` };
  },
});

/* ==================== SIMULATION 02: THE ACCUMULATOR ==================== */
const accumulator = () => simulation({
  id: "sim-a", eyebrow: "Simulation 02 · The Accumulator", title: "A register that adds up a stream",
  lede: html`Press <b>Rising edge</b> once to reset, switch <i>rst</i> off, then keep pressing.`,
  out: "acc", flags: ["rst", "clr", "en"], bus: "x", first: { rst: 1, clr: 0, en: 1, x: 3 },
  rows: [{ name: "clk", kind: "clk" }, { name: "rst", kind: "bit", key: "rst" }, { name: "clr", kind: "bit", key: "clr" },
         { name: "en", kind: "bit", key: "en" }, { name: "x", kind: "bus", key: "x" }],
  intro: "<i>acc</i> is <b>U</b>: reset it first.",
  edge(acc, i, n) {
    if (i.rst) return { value: 0, text: `Edge ${n}: <i>rst</i> = 1, so <b>acc = 0</b>.` };
    if (i.clr) return { value: 0, text: `Edge ${n}: <i>clr</i> = 1, so a new sum starts: <b>acc = 0</b>.` };
    if (!i.en) return { value: acc, text: `Edge ${n}: <i>en</i> = 0, so <i>acc</i> keeps its value: <b>acc = ${acc}</b>.` };
    if (!known(acc)) return { value: "X", text: `Edge ${n}: <i>acc</i> had no value, so the sum has none: <b>acc = X</b>. Reset first.` };
    const sum = (acc + i.x) % 65536;
    return { value: sum, text: `Edge ${n}: old <i>acc</i> + <i>x</i> = ${acc} + ${i.x}, stored: <b>acc = ${sum}</b>.` };
  },
  after: (acc, i) => known(acc)
    ? `The adder already holds <b>${acc} + ${i.x} = ${(acc + i.x) % 65536}</b>. It is stored only at an edge with en = 1.`
    : "The adder has nothing to add to yet.",
});

PF.start(() => PF.Page({
  root: "../../", sub: "Session 04 · Interactive Lab",
  nav: [{ id: "sim-r", label: "1. A Register" }, { id: "sim-a", label: "2. The Accumulator" }],
  hero: { eyebrow: "Session 04 · Interactive Lab", title: "Sequential Logic",
          lede: "Circuits that remember: they change only on the rising edge of the clock." },
  footer: html`<span>Session 04</span>`,
  sims: [register(), accumulator()],
}));
