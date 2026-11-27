/* Session 04 interactive lab. Simulation 01: a register that changes only on the rising clock
   edge; Simulation 02: the accumulator, a register fed back through an adder. Each is one large
   timing diagram with its inputs below it. A register holds U until something loads it, and
   U + x is X, as in the simulator. Plain JavaScript, no dependencies. */
"use strict";

const $ = (s) => document.querySelector(s);
const NS = "http://www.w3.org/2000/svg";

function el(tag, attrs, parent, text) {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (text !== undefined) e.textContent = text;
  if (parent) parent.appendChild(e);
  return e;
}

const known = (v) => typeof v === "number";

/* The timing diagram. rows: [{ name, kind: "clk" | "bit" | "bus", key }], then one output row.
   hist[k] = { inp, out } for each rising edge that has happened; pending = the inputs before the
   next edge. Inputs change at the start of each period (the falling edge), the rising edge sits in
   the middle, and the output changes just after it. */
function drawTiming(svg, rows, outName, hist, pending) {
  svg.innerHTML = "";
  const W = Math.max(300, Math.round(svg.getBoundingClientRect().width) || 900);
  const narrow = W < 560;
  const LW = narrow ? 48 : 70, RH = narrow ? 50 : 62, TOP = 28, DQ = 8;
  const cols = narrow ? 4 : 8, P = (W - LW - 6) / cols;      // the diagram always spans the full width
  const n = hist.length, start = Math.max(0, n + 1 - cols);
  const H = TOP + (rows.length + 1) * RH;
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  const x0 = (k) => LW + (k - start) * P, xr = (k) => x0(k) + P / 2, xEnd = x0(n) + P;
  const inp = (k) => (k < n ? hist[k].inp : pending);
  const outAfter = (k) => (k < 0 ? "U" : hist[k].out);

  for (let k = start; k <= n; k++) {
    const cls = k === n ? " pend" : k === n - 1 ? " last" : "";
    el("line", { x1: xr(k), x2: xr(k), y1: TOP - 4, y2: H - 4, class: "edge" + cls }, svg);
    el("text", { x: xr(k), y: 18, "text-anchor": "middle", class: "edge-num" + (k === n ? " pend" : "") }, svg, k + 1);
  }

  for (let k = n + 1; k < start + cols; k++) {             // the edges still to come
    el("line", { x1: xr(k), x2: xr(k), y1: TOP - 4, y2: H - 4, class: "edge" }, svg);
    el("text", { x: xr(k), y: 18, "text-anchor": "middle", class: "edge-num" }, svg, k + 1);
  }
  for (let i = 1; i <= rows.length; i++) el("line", { x1: 6, x2: W - 6, y1: TOP + i * RH, y2: TOP + i * RH, class: "sep" }, svg);

  const band = (i) => { const y = TOP + i * RH; return { hi: y + 14, lo: y + RH - 14 }; };
  const label = (i, name, out) =>
    el("text", { x: LW - 10, y: (band(i).hi + band(i).lo) / 2 + 6, "text-anchor": "end", class: "sig" + (out ? " out" : "") }, svg, name);

  function bus(i, segs) {
    const { hi, lo } = band(i), m = (hi + lo) / 2, merged = [];
    segs.forEach(([a, b, v, fresh]) => {
      const last = merged[merged.length - 1];
      if (last && last[2] === v && v !== "?") last[1] = b; else merged.push([a, b, v, fresh]);
    });
    merged.forEach(([a, b, v, fresh]) => {
      if (b - a < 1) return;
      const s = Math.min(6, (b - a) / 3), sv = String(v);
      const state = v === "?" ? " pend" : known(v) ? "" : " unk";
      el("polygon", { points: `${a},${m} ${a + s},${hi} ${b - s},${hi} ${b},${m} ${b - s},${lo} ${a + s},${lo}`,
                      class: "bus" + state + (fresh ? " fresh" : "") }, svg);
      if (b - a >= sv.length * 11 + 8) el("text", { x: (a + b) / 2, y: m + 7, "text-anchor": "middle", class: "bus-val" + state }, svg, sv);
    });
  }

  rows.forEach((row, i) => {
    label(i, row.name);
    const { hi, lo } = band(i);
    if (row.kind === "clk") {
      for (let k = start; k <= n; k++) {
        if (k < n) el("path", { d: `M${x0(k)},${lo} H${xr(k)} V${hi} H${x0(k) + P} V${lo}`, class: "wave" }, svg);
        else {
          el("path", { d: `M${x0(k)},${lo} H${xr(k)}`, class: "wave" }, svg);
          el("path", { d: `M${xr(k)},${lo} V${hi} H${x0(k) + P}`, class: "wave pend" }, svg);
        }
      }
    } else if (row.kind === "bit") {
      const L = (v) => (v ? hi : lo);
      let d = `M${x0(start)},${L(inp(start)[row.key])}`;
      for (let k = start + 1; k <= n; k++) {
        d += ` H${x0(k)}`;
        if (inp(k)[row.key] !== inp(k - 1)[row.key]) d += ` V${L(inp(k)[row.key])}`;
      }
      el("path", { d: d + ` H${xEnd}`, class: "wave" }, svg);
    } else {
      const segs = [];
      for (let k = start; k <= n; k++) segs.push([x0(k), x0(k) + P, inp(k)[row.key]]);
      bus(i, segs);
    }
  });

  const oi = rows.length, segs = [[x0(start), xr(start) + DQ, outAfter(start - 1)]];
  for (let k = start; k < n; k++) segs.push([xr(k) + DQ, xr(k + 1) + DQ, outAfter(k), k === n - 1 && outAfter(k) !== outAfter(k - 1)]);
  segs.push([xr(n) + DQ, xEnd, "?"]);
  label(oi, outName, true);
  bus(oi, segs);
}

/* One simulation: p = id prefix, bus = the slider's input, first = the starting inputs,
   edge(value, inputs, n) = { value, text } at a rising edge. */
function simulation({ p, rows, out, bus, first, intro, edge, after }) {
  const svg = $(`#${p}-timing`), slider = $(`#${p}-val`), say = $(`#${p}-say`);
  const buttons = [...document.querySelectorAll(`#sim-${p} [data-key]`)];
  let inp, value, hist;

  function render() {
    buttons.forEach((b) => {
      const k = b.dataset.key;
      b.textContent = `${k} = ${inp[k]}`;
      b.classList.toggle("one", inp[k] === 1);
      b.setAttribute("aria-pressed", inp[k] === 1);
    });
    slider.value = inp[bus];
    $(`#${p}-out`).textContent = inp[bus];
    drawTiming(svg, rows, out, hist, inp);
    if (after) after(value, inp);
  }
  function restart() { inp = { ...first }; value = "U"; hist = []; say.innerHTML = intro; render(); }
  function changed() {
    say.innerHTML = `An input changed, but <i>${out}</i> is still <b>${value}</b>: it waits for the rising edge.`;
    render();
  }

  slider.addEventListener("input", () => { inp[bus] = +slider.value; changed(); });
  buttons.forEach((b) => b.addEventListener("click", () => { inp[b.dataset.key] ^= 1; changed(); }));
  $(`#${p}-edge`).addEventListener("click", () => {
    const r = edge(value, inp, hist.length + 1);
    value = r.value;
    hist.push({ inp: { ...inp }, out: value });
    say.innerHTML = r.text;
    render();
  });
  $(`#${p}-restart`).addEventListener("click", restart);

  let t = null;
  window.addEventListener("resize", () => { clearTimeout(t); t = setTimeout(render, 150); });
  restart();
}

/* ==================== SIMULATION 01: A REGISTER ON THE CLOCK EDGE ==================== */
simulation({
  p: "r", out: "q", bus: "d", first: { rst: 0, en: 1, d: 5 },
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
simulation({
  p: "a", out: "acc", bus: "x", first: { rst: 1, clr: 0, en: 1, x: 3 },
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
  after(acc, i) {
    $("#a-adder").innerHTML = known(acc)
      ? `The adder already holds <b>${acc} + ${i.x} = ${(acc + i.x) % 65536}</b>. It is stored only at an edge with en = 1.`
      : "The adder has nothing to add to yet.";
  },
});
