/* Session 02 interactive lab: a layer as a matrix, and convolution. All convolution arithmetic is integer-only, exactly
   as the hardware does it (>> rounds down, then clamp to 0..255). Built on motion-kit: the kit's Matrix and CellGrid
   show the data; every number on the page is derived from the signals below. */
"use strict";
const { html, h, signal, computed, Matrix, CellGrid, StatStrip, Panel, Stack, Slider, Toggle, Button, fmtNum } = Motion;
const { Sim, Figure, Choice, Btns, Controls, Note, minus } = PF;

const fmt = (v) => minus(Math.round(v * 100) / 100);
const paren = (v) => (v < 0 ? `(${fmt(v)})` : fmt(v));
const sym = (t, cls = "") => h("span", { class: "sym " + cls }, t);

/* ======================================================================
   Simulation 01 · A Layer as a Matrix
====================================================================== */
function layerSim() {
  const SLIDES = { W: [[0.5, -1, 2], [1, 0, -0.5]], x: [2, 1, 3], b: [1, -2] };
  const W = signal(SLIDES.W.map((r) => r.slice())), X = signal(SLIDES.x.map((v) => [v])), Bv = signal(SLIDES.b.map((v) => [v]));
  const sel = signal(0), k = signal(0), done = signal([false, false]);          // k = products added so far in the selected row

  const bias = (r) => Bv()[r][0];
  const total = (r) => bias(r) + [0, 1, 2].reduce((t, c) => t + W()[r][c] * X()[c][0], 0);   // z for neuron r
  const z = (r) => (done()[r] ? total(r) : null);
  const running = () => !done()[sel()] && k() < 3;
  const acc = () => (done()[sel()] ? total(sel()) : bias(sel()) + [...Array(k()).keys()].reduce((t, c) => t + W()[sel()][c] * X()[c][0], 0));
  const macs = () => done().filter(Boolean).length * 3 + (done()[sel()] ? 0 : k());

  const startRow = (r) => { sel.set(r); k.set(0); };
  const resetRun = () => { done.set([false, false]); startRow(0); };
  const finishRow = () => { k.set(3); done.update((d) => d.map((v, i) => v || i === sel())); };
  const step = () => {
    if (done()[sel()]) { const nxt = done().indexOf(false); if (nxt >= 0) startRow(nxt); return; }
    k.update((v) => v + 1);
    if (k() === 3) done.update((d) => d.map((v, i) => v || i === sel()));
  };
  const load = (w, x, b) => { W.set(w); X.set(x.map((v) => [v])); Bv.set(b.map((v) => [v])); resetRun(); };
  const rnd = () => Math.round((Math.random() * 6 - 3) * 2) / 2;                  // −3 … 3 in steps of 0.5
  const preset = signal("slides");

  const zData = computed(() => [0, 1].map((r) => [z(r)]));
  const aData = computed(() => [0, 1].map((r) => [z(r) === null ? null : Math.max(0, z(r))]));
  const q = (v) => (v === null ? "?" : fmt(v));

  const work = h("div", { class: "pf-work", "aria-live": "polite", ".innerHTML": () => {
    const r = sel(), n = done()[r] ? 3 : k(), terms = [];
    for (let c = 0; c < n; c++) terms.push(`<span class="${c === n - 1 && !done()[r] ? "new" : "term"}">${paren(W()[r][c])}·${paren(X()[c][0])}</span>`);
    let line = `<i>z</i><sub>${r + 1}</sub> = ${terms.join(" + ") || "…"}`;
    if (n > 0) line += ` + ${paren(bias(r))}`;
    if (done()[r]) line += ` = <span class="new">${fmt(z(r))}</span>`;
    return line;
  } });

  const equation = h("div", { class: "pf-eq" },
    Matrix({ data: W, label: "W", editable: true, cell: 56, highlightRow: sel, onEdit: resetRun }), sym("·"),
    Matrix({ data: X, label: "x", editable: true, cell: 56, highlightRow: () => (running() ? k() : -1), onEdit: resetRun }), sym("+"),
    Matrix({ data: Bv, label: "b", editable: true, cell: 56, highlightRow: () => (!done()[sel()] && k() === 0 ? sel() : -1), onEdit: resetRun }), sym("="),
    Matrix({ data: zData, label: "z", cell: 56, highlightRow: sel, format: q }), sym("ReLU →", "sm"),
    Matrix({ data: aData, label: "a", cell: 56, highlightRow: sel, format: q }));

  // ---- counting the MACs of a whole network ----
  const net = signal("3, 3, 2");
  const n2 = (v) => v.toLocaleString("en-US");
  const netTable = h("table", { class: "mk-table", ".innerHTML": () => {
    const sizes = net().split(/[,\s→>-]+/).map((s) => parseInt(s, 10)).filter((v) => v > 0);
    if (sizes.length < 2) return "<tr><td>Enter at least two layer sizes, e.g. 784, 128, 10</td></tr>";
    let rows = "<tr><th>Layer</th><th>W shape</th><th>MACs</th></tr>", sum = 0;
    for (let i = 1; i < sizes.length; i++) {
      const m = sizes[i - 1] * sizes[i]; sum += m;
      rows += `<tr><td>${i}: ${sizes[i - 1]} → ${sizes[i]}</td><td class="pf-mono">${sizes[i]} × ${sizes[i - 1]}</td><td class="pf-mono">${n2(sizes[i - 1])} × ${n2(sizes[i])} = ${n2(m)}</td></tr>`;
    }
    return rows + `<tr><td><b>Total</b></td><td></td><td class="pf-mono"><b>${n2(sum)}</b> per input</td></tr>`;
  } });
  const netInput = h("input", { class: "mk-input pf-size", value: "3, 3, 2", "aria-label": "Layer sizes, separated by commas",
    "@input": (e) => net.set(e.target.value) });
  const netBtn = (value, label) => Choice({ label, on: () => net().replace(/\s/g, "") === value, onClick: () => { net.set(value.split(",").join(", ")); netInput.value = net(); } });

  return Sim({
    id: "sim-matrix", eyebrow: "Simulation 01 · A Layer as a Matrix", title: "Each row of W is one neuron",
    lede: html`Pick a neuron, then press <b>Next MAC</b>: each step multiplies one weight by one input and adds it to the running sum. Edit any number and watch the result change.`,
    children: [
      Btns(Choice({ label: "Slides example", on: () => preset() === "slides", onClick: () => { preset.set("slides"); load(SLIDES.W.map((r) => r.slice()), SLIDES.x, SLIDES.b); } }),
           Choice({ label: "Random numbers", on: () => preset() === "random", onClick: () => { preset.set("random"); load([[rnd(), rnd(), rnd()], [rnd(), rnd(), rnd()]], [rnd(), rnd(), rnd()], [rnd(), rnd()]); } })),
      Figure([equation, work]),
      StatStrip({ items: [
        { label: "Selected", value: () => `Neuron ${sel() + 1}`, sub: () => `row ${sel() + 1} of W` },
        { label: "Running sum", value: () => fmt(acc()), sub: () => (done()[sel()] ? "row finished" : k() === 0 ? "starts at the bias" : `after ${k()} of 3 products`) },
        { label: "MACs done", value: () => `${macs()} / 6`, sub: "rows × columns" },
        { label: "Output a = ReLU(z)", value: () => (done()[sel()] ? fmt(Math.max(0, z(sel()))) : "—"),
          sub: () => (done()[sel()] ? (z(sel()) < 0 ? "negative → 0" : "positive passes") : " ") },
      ] }),
      Controls(
        Panel({ title: "1. Step through the layer", children: Stack({ gap: 12, children: [
          Btns(...[0, 1].map((r) => Choice({ label: `Neuron ${r + 1} (row ${r + 1})`, on: () => sel() === r, onClick: () => startRow(r) }))),
          Btns(Button({ label: "Next MAC", variant: "primary", onClick: step, disabled: () => done().every(Boolean) }),
               Button({ label: "Finish this row", onClick: () => { if (!done()[sel()]) finishRow(); } }),
               Button({ label: "Whole layer", onClick: () => { done.set([true, true]); sel.set(1); k.set(3); } }),
               Button({ label: "Reset", variant: "ghost", onClick: resetRun })),
        ] }) }),
        Panel({ title: "2. Count the MACs of a network", children: Stack({ gap: 10, children: [
          Btns(netBtn("3,3,2", "3 → 3 → 2"), netBtn("784,128,10", "784 → 128 → 10")), netInput, netTable] }) })),
    ],
  });
}

/* ======================================================================
   Simulation 02 · Convolution (window stepping, products, running sum, editable kernel;
   any kernel change clears the stored outputs so the map never mixes kernels)
====================================================================== */
function convSim() {
  const KERNELS = {
    sobel: { name: "Sobel (edges)", k: [[-1, 0, 1], [-2, 0, 2], [-1, 0, 1]], abs: true, shift: 0 },
    blur: { name: "Blur", k: [[1, 2, 1], [2, 4, 2], [1, 2, 1]], abs: false, shift: 4 },
    sharpen: { name: "Sharpen", k: [[0, -1, 0], [-1, 5, -1], [0, -1, 0]], abs: false, shift: 0 },
  };
  const IMAGES = {
    seven: { name: "Image: handwritten 7", px: [      // 0 = empty, 255 = full ink
      [0, 255, 255, 255, 255, 255, 255, 40], [0, 0, 0, 0, 90, 255, 255, 0], [0, 0, 0, 0, 255, 255, 60, 0], [0, 0, 0, 120, 255, 200, 0, 0],
      [0, 0, 0, 255, 255, 0, 0, 0], [0, 0, 80, 255, 210, 0, 0, 0], [0, 0, 255, 255, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0]] },
    patch: { name: "Image: the patch from the slides", px: [   // the slides' hand-computed patch: its centre window gives 195 with Sobel
      [28, 30, 38, 66, 72], [29, 30, 40, 70, 76], [33, 35, 45, 90, 92], [29, 30, 50, 75, 78], [27, 31, 47, 72, 75]] },
  };
  const img = signal("seven"), kern = signal("sobel"), padOn = signal(true), absOn = signal(true), shift = signal(0);
  const K = signal(KERNELS.sobel.k.map((r) => r.slice()));
  const idx = signal(0), raw = signal([]), auto = signal(false);
  let timer = null;

  const src = computed(() => {
    const im = IMAGES[img()].px, H = im.length, Wd = im[0].length;
    return padOn() ? Array.from({ length: H + 2 }, (_, r) => Array.from({ length: Wd + 2 }, (_, c) =>
      r === 0 || c === 0 || r === H + 1 || c === Wd + 1 ? null : im[r - 1][c - 1])) : im.map((row) => row.slice());
  });
  const outH = () => src().length - 2, outW = () => src()[0].length - 2;
  const blank = () => Array.from({ length: outH() }, () => Array(outW()).fill(null));
  const post = (s) => Math.min(255, Math.max(0, (absOn() ? Math.abs(s) : s) >> shift()));
  const windowSum = (r, c) => {
    let s = 0; const lines = [];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
      const a = src()[r + i][c + j] ?? 0, w = K()[i][j], p = a * w;
      s += p; lines.push({ a, w, p, s });
    }
    return { s, lines };
  };
  const pos = () => [Math.floor(idx() / outW()), idx() % outW()];
  const clearOut = () => raw.set(blank());
  const store = (r, c) => raw.update((g) => g.map((row, i) => (i === r ? row.map((v, j) => (j === c ? windowSum(r, c).s : v)) : row)));
  const computeCurrent = () => store(...pos());
  const stopAuto = () => { if (timer) { clearInterval(timer); timer = null; } auto.set(false); };
  const rebuild = () => { stopAuto(); idx.set(0); clearOut(); };                   // a new image or padding: a new grid of outputs
  const next = () => { computeCurrent(); idx.set((idx() + 1) % (outH() * outW())); computeCurrent(); };
  const goTo = (i) => { idx.set(i); computeCurrent(); };
  clearOut();

  const setKernel = (name) => {
    stopAuto(); kern.set(name); K.set(KERNELS[name].k.map((r) => r.slice()));
    absOn.set(KERNELS[name].abs); shift.set(KERNELS[name].shift); clearOut();
  };
  const filled = computed(() => raw().flat().filter((v) => v !== null).length);
  const cur = computed(() => windowSum(...pos()));

  const inShade = (v) => (v === null ? "var(--g1)" : `rgb(${255 - v},${255 - v},${255 - v})`);
  const outData = computed(() => raw().map((row) => row.map((s) => (s === null ? null : post(s)))));
  const inGrid = CellGrid({ data: src, size: 36, showValues: true, shade: inShade, format: (v) => (v === null ? "0" : fmtNum(v)),
    window: () => { const [r, c] = pos(); return { r, c, h: 3, w: 3 }; } });
  const outGrid = CellGrid({ data: outData, size: 36, showValues: true, shade: inShade, format: (v) => (v === null ? "?" : fmtNum(v)),
    window: () => { const [r, c] = pos(); return { r, c, h: 1, w: 1 }; },
    onCellClick: (r, c) => { stopAuto(); goTo(r * outW() + c); } });

  const prods = h("pre", { class: "pf-prods", ".innerHTML": () => cur().lines.map((l) =>
    `${String(l.a).padStart(4)} × ${fmt(l.w).padStart(3)} = ${fmt(l.p).padStart(6)}    sum ${fmt(l.s).padStart(7)}`).join("\n") +
    `\n\n<span class="cur">raw sum = ${fmt(cur().s)}</span>` });
  const pipe = h("div", { class: "pf-pipe", ".innerHTML": () => {
    const s = cur().s, a1 = absOn() ? Math.abs(s) : s, a2 = a1 >> shift(), a3 = Math.min(255, Math.max(0, a2));
    const stage = (label, v, cls = "") => `<div class="stage ${cls}"><small>${label}</small>${v}</div>`;
    return [stage("raw sum", fmt(s)), stage(absOn() ? "abs" : "abs off", fmt(a1)), stage(`&gt;&gt; ${shift()}`, fmt(a2)), stage("clamp 0…255", a3, "final")].join('<span class="arrow">→</span>');
  } });

  return Sim({
    id: "sim-conv", eyebrow: "Simulation 02 · Convolution", title: "One small kernel, reused at every pixel",
    lede: "The 3 × 3 window slides over the image. At each position: nine multiplies, one sum, then post-processing turns the sum into a pixel (0 to 255). Edit any kernel weight and watch how the output changes.",
    children: [
      Btns(...Object.entries(KERNELS).map(([id, kd]) => Choice({ label: kd.name, on: () => kern() === id, onClick: () => setKernel(id) }))),
      Btns(...Object.entries(IMAGES).map(([id, im]) => Choice({ label: im.name, on: () => img() === id, onClick: () => { img.set(id); rebuild(); } })),
           Choice({ label: () => `Zero padding: ${padOn() ? "on" : "off"}`, on: padOn, onClick: () => { padOn.update((v) => !v); rebuild(); } })),
      Figure(h("div", { class: "pf-conv clickable" },
        h("div", {}, h("div", { class: "pf-colhead" }, () => (padOn() ? `Input ${IMAGES[img()].px.length} × ${IMAGES[img()].px[0].length}, padded to ${src().length} × ${src()[0].length}` : `Input ${src().length} × ${src()[0].length}, no padding`)), inGrid),
        h("div", {}, h("div", { class: "pf-colhead" }, "Kernel (9 weights)"),
          Matrix({ data: K, editable: true, cell: 54, onEdit: () => { stopAuto(); kern.set(null); clearOut(); } })),
        h("div", { class: "out" }, h("div", { class: "pf-colhead" }, () => `Output ${outH()} × ${outW()}`), outGrid))),
      StatStrip({ items: [
        { label: "Window", value: () => `(${pos()[0] + 1}, ${pos()[1] + 1})`, sub: "click any output pixel" },
        { label: "Raw sum", value: () => fmt(cur().s), sub: "9 products added" },
        { label: "Output pixel", value: () => String(post(cur().s)), sub: "after post-processing" },
        { label: "MACs so far", value: () => (filled() * 9).toLocaleString("en-US"), sub: () => `9 × ${filled()} of ${outH() * outW()} output pixels` },
      ] }),
      Btns(Button({ label: "Previous window", onClick: () => { stopAuto(); goTo((idx() - 1 + outH() * outW()) % (outH() * outW())); } }),
           Button({ label: "Next window", variant: "primary", onClick: () => { stopAuto(); next(); } }),
           Button({ label: () => (auto() ? "Stop" : "Auto-play"), onClick: () => { if (timer) { stopAuto(); return; } auto.set(true); timer = setInterval(next, 450); } }),
           Button({ label: "Fill the whole output", onClick: () => { stopAuto(); raw.set(blank().map((row, r) => row.map((_, c) => windowSum(r, c).s))); } }),
           Button({ label: "Clear output", variant: "ghost", onClick: () => { stopAuto(); clearOut(); } })),
      Controls(
        Panel({ title: "1. Multiply and accumulate", children: prods }),
        Panel({ title: "2. Post-processing", children: Stack({ gap: 12, children: [
          Toggle({ label: "Absolute value first", value: absOn }),
          PF.Big(Slider({ label: "Right shift", min: 0, max: 4, step: 1, value: shift })),
          pipe,
          Note(html`Integers only: <span class="pf-mono">&gt;&gt;</span> rounds down, then clamp keeps 0 to 255.`)] }) })),
    ],
  });
}

PF.start(() => PF.Page({
  root: "../../", sub: "Session 02 · Interactive Lab",
  nav: [{ id: "sim-matrix", label: "1. Layer as a Matrix" }, { id: "sim-conv", label: "2. Convolution" }],
  hero: { eyebrow: "Session 02 · Interactive Lab", title: "From layers to convolution",
          lede: "Step through every multiply-accumulate yourself: first a whole layer, then a small kernel sliding over an image." },
  footer: html`<span>Session 02</span>`,
  sims: [layerSim(), convSim()],
}));
