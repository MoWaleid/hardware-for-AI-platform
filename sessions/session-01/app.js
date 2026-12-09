/* Session 01 interactive simulations: the forward pass of a small network, why a network without activations collapses
   to one line, a decision boundary and the XOR problem, and gradient descent on that boundary. Built on motion-kit:
   every figure is drawn from signals, so a slider, a click and a training step all go through the same state. */
"use strict";
const { html, h, signal, computed, Slider, Panel, Stack, Button, Table } = Motion;
const { Sim, Svg, Canvas, Figure, Choice, Btns, Big, Controls, Stats, mk, signed, fix } = PF;

const BLUE = "#003C93", RED = "#B4232A", INK = "#111827", GRID = "#E2E8F0", AXIS = "#475569", AMBER = "#F59E0B";
const SANS = "'MK Sans', 'Segoe UI', sans-serif", MONO = "'MK Mono', Consolas, monospace";

function applyAct(z, act) {
  if (act === "relu") return Math.max(0, z);
  if (act === "sigmoid") return 1 / (1 + Math.exp(-z));
  if (act === "step") return z >= 0 ? 1 : 0;
  return z;                                                  // linear
}
const sigmoid = (z) => 1 / (1 + Math.exp(-z));

/* a labelled slider: the label may carry subscripts */
const param = (label, min, max, step, value, format = (v) => fix(v, 1)) =>
  Big(Slider({ label, min, max, step, value, format }));
const sub = (name, i) => html`${name}<sub>${i}</sub>`;
const btn = (label, onClick, variant = "default") => Button({ label, onClick, variant });

/* ==================== SIMULATION 1: MULTI-LAYER NETWORK GRAPH & FORWARD PASS ==================== */
function networkSim() {
  const PRESETS = {
    balanced: { x1: 1.0, x2: 2.0, act: "relu", h1: { w1: 1.0, w2: 0.5, b: -0.5 }, h2: { w1: -0.5, w2: 1.0, b: 0.2 }, out: { w1: 1.2, w2: 0.8, b: -0.5 } },
    inhibit: { x1: 2.5, x2: 1.5, act: "relu", h1: { w1: 1.2, w2: -1.5, b: 0.0 }, h2: { w1: -1.0, w2: 1.8, b: -0.2 }, out: { w1: 1.5, w2: -1.2, b: 0.3 } },
    xornet: { x1: 1.0, x2: 0.0, act: "relu", h1: { w1: 1.0, w2: 1.0, b: 0.0 }, h2: { w1: 1.0, w2: 1.0, b: -1.0 }, out: { w1: 2.0, w2: -4.0, b: -0.5 } },
  };
  const x1 = signal(1.0), x2 = signal(2.0), act = signal("relu"), selected = signal("h1"), preset = signal("balanced");
  const nodes = signal({ h1: { ...PRESETS.balanced.h1 }, h2: { ...PRESETS.balanced.h2 }, out: { ...PRESETS.balanced.out } });
  const p1 = signal(1.0), p2 = signal(0.5), pb = signal(-0.5);          // the sliders of the selected neuron

  const calc = computed(() => {
    const n = nodes(), z1 = n.h1.w1 * x1() + n.h1.w2 * x2() + n.h1.b, a1 = applyAct(z1, act());
    const z2 = n.h2.w1 * x1() + n.h2.w2 * x2() + n.h2.b, a2 = applyAct(z2, act());
    const zout = n.out.w1 * a1 + n.out.w2 * a2 + n.out.b;
    return { z1, a1, z2, a2, zout, yhat: sigmoid(zout) };
  });
  const pull = () => { const nd = nodes()[selected()]; p1.set(nd.w1); p2.set(nd.w2); pb.set(nd.b); };
  const push = () => { nodes.update((n) => ({ ...n, [selected()]: { w1: p1.peek(), w2: p2.peek(), b: pb.peek() } })); preset.set(null); };
  const select = (k) => { selected.set(k); pull(); };
  const load = (key) => {
    const p = PRESETS[key];
    preset.set(key); x1.set(p.x1); x2.set(p.x2); act.set(p.act);
    nodes.set({ h1: { ...p.h1 }, h2: { ...p.h2 }, out: { ...p.out } }); pull();
  };
  const withPush = (slider) => { slider.addEventListener("input", push); return slider; };

  function draw(W) {
    const K = W < 640 ? 0.62 : 1, X = (x) => Math.round(x * K);      // on a phone the columns move closer; the text keeps its size
    const n = nodes(), c = calc(), sel = selected();
    const edge = (xa, ya, xb, yb, w, hl) => {
      xa = X(xa); xb = X(xb);
      const base = Math.max(2.0, Math.min(5.2, 1.8 + Math.abs(w) * 1.1));
      return mk("line", { x1: xa, y1: ya, x2: xb, y2: yb, stroke: w >= 0 ? BLUE : RED, "stroke-width": (hl ? base + 1.4 : base).toFixed(1), "stroke-opacity": hl ? 1 : 0.55 });
    };
    let s = ["INPUT LAYER (2)|130", "HIDDEN LAYER (2)|460", "OUTPUT LAYER (1)|790"].map((t) => mk("text", { x: X(t.split("|")[1]), y: 28, class: "layer-head" }, t.split("|")[0])).join("");
    s += edge(178, 125, 410, 115, n.h1.w1, sel === "h1") + edge(178, 295, 410, 115, n.h1.w2, sel === "h1");
    s += edge(178, 125, 410, 305, n.h2.w1, sel === "h2") + edge(178, 295, 410, 305, n.h2.w2, sel === "h2");
    s += edge(510, 115, 738, 210, n.out.w1, sel === "out") + edge(510, 305, 738, 210, n.out.w2, sel === "out");
    [[293, 92, n.h1.w1], [258, 162, n.h1.w2], [258, 232, n.h2.w1], [293, 294, n.h2.w2], [624, 132, n.out.w1], [624, 252, n.out.w2]].forEach(([cx, y, w]) => {
      s += mk("rect", { x: X(cx) - 38, y, width: 76, height: 24, rx: 4, class: "badge" }) + mk("text", { x: X(cx), y: y + 17, "font-size": 13 }, "w=" + fix(w, 1));
    });
    s += `<g class="in-node">` + mk("circle", { cx: X(130), cy: 125, r: 46 }) + mk("text", { x: X(130), y: 114, "font-size": 14, class: "muted" }, "x1") + mk("text", { x: X(130), y: 138, "font-size": 18 }, fix(x1(), 2)) + "</g>";
    s += `<g class="in-node">` + mk("circle", { cx: X(130), cy: 295, r: 46 }) + mk("text", { x: X(130), y: 284, "font-size": 14, class: "muted" }, "x2") + mk("text", { x: X(130), y: 308, "font-size": 18 }, fix(x2(), 2)) + "</g>";
    const hid = (key, cy, name, a, z) => `<g class="node hid${sel === key ? " sel" : ""}" tabindex="0" role="button" data-act="sel" data-n="${key}" aria-label="Hidden neuron ${name}, press to inspect">` +
      mk("circle", { cx: X(460), cy, r: 50 }) + mk("text", { x: X(460), y: cy - 18, "font-size": 13, class: "nm" }, `${name} = f(z${name[1]})`) +
      mk("text", { x: X(460), y: cy + 7, "font-size": 19 }, fix(a, 2)) + mk("text", { x: X(460), y: cy + 28, "font-size": 12.5, class: "muted" }, `z${name[1]}=${signed(z, 1)}`) + "</g>";
    s += hid("h1", 115, "h1", c.a1, c.z1) + hid("h2", 305, "h2", c.a2, c.z2);
    s += `<g class="node out-node${sel === "out" ? " sel" : ""}" tabindex="0" role="button" data-act="sel" data-n="out" aria-label="Output neuron, press to inspect">` +
      mk("circle", { cx: X(790), cy: 210, r: 54 }) + mk("text", { x: X(790), y: 191, "font-size": 13, class: "muted" }, "OUTPUT ŷ") +
      mk("text", { x: X(790), y: 218, "font-size": 20 }, fix(c.yhat, 3)) + mk("text", { x: X(790), y: 240, "font-size": 12.5, class: "muted" }, "z=" + signed(c.zout, 2)) + "</g>";
    return { viewBox: `0 0 ${X(920)} 390`, body: s };
  }

  const NAMES = {                                       // the labels of the selected neuron: [title, w for input 1, w for input 2, bias, z formula]
    h1: ["Hidden h<sub>1</sub>", "w<sub>11</sub>", "w<sub>12</sub>", "b<sub>1</sub>", "z<sub>1</sub> = w<sub>11</sub>x<sub>1</sub> + w<sub>12</sub>x<sub>2</sub> + b<sub>1</sub>"],
    h2: ["Hidden h<sub>2</sub>", "w<sub>21</sub>", "w<sub>22</sub>", "b<sub>2</sub>", "z<sub>2</sub> = w<sub>21</sub>x<sub>1</sub> + w<sub>22</sub>x<sub>2</sub> + b<sub>2</sub>"],
    out: ["Output ŷ", "v<sub>1</sub>", "v<sub>2</sub>", "b<sub>out</sub>", "z<sub>out</sub> = v<sub>1</sub>h<sub>1</sub> + v<sub>2</sub>h<sub>2</sub> + b<sub>out</sub>"],
  };
  const info = computed(() => {
    const k = selected(), n = nodes()[k], c = calc(), isOut = k === "out", [title, , , bn, formula] = NAMES[k];
    const xs = isOut ? [c.a1, c.a2] : [x1(), x2()], z = { h1: c.z1, h2: c.z2, out: c.zout }[k], a = { h1: c.a1, h2: c.a2, out: c.yhat }[k];
    return {
      title: "Selected: " + title, formula, prods: `${signed(n.w1 * xs[0], 2)}, ${signed(n.w2 * xs[1], 2)}`, z: signed(z, 2),
      bias: `Bias ${bn} = ${signed(n.b, 1)}`, a: fix(a, 3), note: isOut ? "Sigmoid output" : { relu: "ReLU", sigmoid: "Sigmoid", step: "Step" }[act()] + " gate",
    };
  });
  const noPreset = (slider) => { slider.addEventListener("input", () => preset.set(null)); return slider; };

  return Sim({
    id: "sim-network", eyebrow: "Simulation 01 · The Forward Pass", title: "Layers, Nodes & Weighted Connections",
    lede: html`Click any neuron (<span class="pf-mono">h<sub>1</sub></span>, <span class="pf-mono">h<sub>2</sub></span>, or <span class="pf-mono">ŷ</span>) to inspect <span class="pf-mono">z = Σ w<sub>i</sub>x<sub>i</sub> + b</span> and <span class="pf-mono">a = f(z)</span>.`,
    children: [
      Btns(Choice({ label: "Preset 1: Balanced", on: () => preset() === "balanced", onClick: () => load("balanced") }),
           Choice({ label: "Preset 2: Opposing Weights", on: () => preset() === "inhibit", onClick: () => load("inhibit") }),
           Choice({ label: "Preset 3: XOR Network", on: () => preset() === "xornet", onClick: () => load("xornet") })),
      Figure(Svg({ draw, cls: "pf-net", label: "Multi-layer neural network graph", onAct: (a, d) => select(d.n) })),
      Stats([
        { label: () => "Inspecting", value: () => info().title, sub: () => info().formula, size: 17 },
        { label: "Products (w·x)", value: () => info().prods, sub: "2 multiplies", size: 18 },
        { label: "Pre-activation z", value: () => info().z, sub: () => info().bias },
        { label: "Output a = f(z)", value: () => info().a, sub: () => info().note },
      ]),
      Controls(
        Panel({ title: "1. Input layer and activation", children: Stack({ gap: 12, children: [
          noPreset(param(html`Input x<sub>1</sub>`, -2, 4, 0.1, x1)), noPreset(param(html`Input x<sub>2</sub>`, -2, 4, 0.1, x2)),
          Btns(...[["relu", "ReLU"], ["sigmoid", "Sigmoid"], ["step", "Step"]].map(([k, l]) => Choice({ label: l, on: () => act() === k, onClick: () => { act.set(k); preset.set(null); } }))),
        ] }) }),
        Panel({ title: "2. Tune the selected neuron", children: Stack({ gap: 12, children: [
          Btns(Choice({ label: html`Hidden h<sub>1</sub>`, on: () => selected() === "h1", onClick: () => select("h1") }),
               Choice({ label: html`Hidden h<sub>2</sub>`, on: () => selected() === "h2", onClick: () => select("h2") }),
               Choice({ label: "Output ŷ", on: () => selected() === "out", onClick: () => select("out") })),
          withPush(param(h("span", { ".innerHTML": () => NAMES[selected()][1] }), -4, 4, 0.1, p1)),
          withPush(param(h("span", { ".innerHTML": () => NAMES[selected()][2] }), -4, 4, 0.1, p2)),
          withPush(param(h("span", { ".innerHTML": () => "Bias " + NAMES[selected()][3] }), -4, 4, 0.1, pb)),
        ] }) })),
    ],
  });
}

/* ==================== SIMULATION 2: ACTIVATION FUNCTIONS & LINEAR COLLAPSE ==================== */
function collapseSim() {
  const col = signal("linear"), w1 = signal(1.5), b1 = signal(-1.0), w2 = signal(-1.2), b2 = signal(0.8);
  const wEff = computed(() => w2() * w1()), bEff = computed(() => w2() * b1() + b2());
  const TEXT = {
    linear: (e, b) => ({ gate: "Linear f(z) = z", deriv: "Slope = 1", layers: "Collapses to 1!", weff: `w_eff = ${signed(e, 2)}, b_eff = ${signed(b, 2)}`, shape: "Straight Line", proof: "y = (w2·w1)x + (w2·b1 + b2)", deep: "100 Layers = 1" }),
    relu: () => ({ gate: "ReLU max(0, z)", deriv: "Slope = 1 or 0", layers: "True 2-Layer Net", weff: Math.abs(w1()) > 1e-3 ? `Hinge at x = ${fix(-b1() / w1(), 2)}` : "Hinge at x = N/A", shape: "Bent Hinge Curve", proof: "Clips z1 < 0 -> bends line", deep: "Universal Approx." }),
    sigmoid: () => ({ gate: "Sigmoid (0 to 1)", deriv: "Max slope = 0.25", layers: "True 2-Layer Net", weff: "Smooth S-curve", shape: "Smooth S-Wave", proof: "Squashes z1 into (0, 1)", deep: "Output Probabilities" }),
    step: () => ({ gate: "Step (0 or 1)", deriv: "Slope = 0 (No train)", layers: "Hard Threshold", weff: "Flat plateaus", shape: "Staircase Jump", proof: "Jumps at z1 = 0", deep: "Zero Gradient" }),
  };
  const t = computed(() => TEXT[col()](wEff(), bEff()));

  function draw(ctx, W, H) {
    const a = col(), W1 = w1(), B1 = b1(), W2 = w2(), B2 = b2(), we = wEff(), be = bEff();
    const padL = 68, padR = 32, padT = 48, padB = 50, plotW = W - padL - padR, plotH = H - padT - padB;
    const toX = (x) => padL + ((x + 4) / 8) * plotW, toY = (y) => padT + ((6 - y) / 12) * plotH;
    ctx.strokeStyle = GRID; ctx.lineWidth = 1.2; ctx.fillStyle = AXIS; ctx.font = `600 13px ${MONO}`;
    for (let x = -4; x <= 4; x++) {
      ctx.beginPath(); ctx.moveTo(toX(x), padT); ctx.lineTo(toX(x), padT + plotH); ctx.stroke();
      ctx.textAlign = "center"; ctx.fillText(String(x).replace("-", "−"), toX(x), padT + plotH + 22);
    }
    for (let y = -6; y <= 6; y += 2) {
      ctx.beginPath(); ctx.moveTo(padL, toY(y)); ctx.lineTo(padL + plotW, toY(y)); ctx.stroke();
      ctx.textAlign = "right"; ctx.fillText(String(y).replace("-", "−"), padL - 10, toY(y) + 5);
    }
    ctx.strokeStyle = "#94A3B8"; ctx.lineWidth = 1.8;                                  // zero axes
    ctx.beginPath(); ctx.moveTo(toX(0), padT); ctx.lineTo(toX(0), padT + plotH); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(padL, toY(0)); ctx.lineTo(padL + plotW, toY(0)); ctx.stroke();
    ctx.save(); ctx.beginPath(); ctx.rect(padL, padT, plotW, plotH); ctx.clip();
    ctx.strokeStyle = "#94A3B8"; ctx.lineWidth = 2.6; ctx.setLineDash([8, 6]); ctx.beginPath();   // the collapsed reference line
    for (let i = 0; i <= 200; i++) { const x = -4 + (8 * i) / 200, px = toX(x), py = toY(we * x + be); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
    ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = a === "linear" ? RED : BLUE; ctx.lineWidth = 4.2; ctx.beginPath();            // the two-layer curve
    for (let i = 0; i <= 300; i++) { const x = -4 + (8 * i) / 300, y = W2 * applyAct(W1 * x + B1, a) + B2, px = toX(x), py = toY(y); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
    ctx.stroke(); ctx.restore();
    ctx.strokeStyle = INK; ctx.lineWidth = 1.8; ctx.strokeRect(padL, padT, plotW, plotH);
    ctx.fillStyle = INK; ctx.font = `700 15px ${SANS}`; ctx.textAlign = "left";
    ctx.fillText(a === "linear" ? `Red line: 2-layer linear net collapses to 1 line (y = ${fix(we, 2)}x ${be >= 0 ? "+ " : "− "}${Math.abs(be).toFixed(2)})`
                                : `Blue curve: 2-layer net with ${a.toUpperCase()}   |   Dashed gray: collapsed linear line`, padL, 28);
    ctx.font = `600 13px ${SANS}`; ctx.textAlign = "center"; ctx.fillText("Input x", padL + plotW / 2, H - 8);
  }

  return Sim({
    id: "sim-collapse", eyebrow: "Simulation 02 · Activation Functions", title: "Why Networks Collapse Without Activations",
    lede: html`Chain two neurons: <span class="pf-mono">x → Neuron 1 → f(z<sub>1</sub>) → Neuron 2 → y</span>. Without a non-linear <span class="pf-mono">f(z)</span>, both layers collapse into one straight line.`,
    children: [
      Btns(Choice({ label: "Linear: f(z) = z (Collapses!)", on: () => col() === "linear", onClick: () => col.set("linear") }),
           Choice({ label: "ReLU: max(0, z)", on: () => col() === "relu", onClick: () => col.set("relu") }),
           Choice({ label: html`Sigmoid: 1 / (1 + e<sup>−z</sup>)`, on: () => col() === "sigmoid", onClick: () => col.set("sigmoid") }),
           Choice({ label: "Step: 0 or 1", on: () => col() === "step", onClick: () => col.set("step") })),
      Canvas({ width: 960, height: 460, fluid: true, draw, label: "Plot of the two-layer network output against its input, with the collapsed linear line dashed" }),
      Stats([
        { label: "Activation gate", value: () => t().gate, sub: () => t().deriv, size: 18 },
        { label: "Effective layers", value: () => t().layers, sub: () => t().weff, size: 18 },
        { label: "Output curve", value: () => t().shape, sub: () => t().proof, size: 18 },
        { label: "Deep net impact", value: () => t().deep, sub: "W2 · W1 = W_eff", size: 18 },
      ]),
      Controls(
        Panel({ title: html`Layer 1 neuron: z<sub>1</sub> = w<sub>1</sub>x + b<sub>1</sub>`, children: Stack({ gap: 10, children: [
          param(sub("Weight w", 1), -3, 3, 0.1, w1), param(sub("Bias b", 1), -3, 3, 0.1, b1)] }) }),
        Panel({ title: html`Layer 2 neuron: y = w<sub>2</sub>·f(z<sub>1</sub>) + b<sub>2</sub>`, children: Stack({ gap: 10, children: [
          param(sub("Weight w", 2), -3, 3, 0.1, w2), param(sub("Bias b", 2), -3, 3, 0.1, b2)] }) })),
    ],
  });
}

/* ==================== the data and the boundary, shared by Simulations 3 and 4 ==================== */
const LINEAR = [
  { x1: 1.5, x2: 1.0, y: 0 }, { x1: 2.2, x2: 2.5, y: 0 }, { x1: 3.0, x2: 0.8, y: 0 }, { x1: 3.8, x2: 2.0, y: 0 }, { x1: 1.8, x2: 4.2, y: 0 }, { x1: 4.5, x2: 1.2, y: 0 },
  { x1: 6.2, x2: 4.5, y: 1 }, { x1: 7.5, x2: 3.2, y: 1 }, { x1: 5.4, x2: 6.5, y: 1 }, { x1: 8.2, x2: 6.0, y: 1 }, { x1: 6.8, x2: 7.8, y: 1 }, { x1: 8.8, x2: 2.5, y: 1 },
];
const XOR = [
  { x1: 2.0, x2: 2.0, y: 0, label: "(0,0) → 0" }, { x1: 2.0, x2: 8.0, y: 1, label: "(0,1) → 1" },
  { x1: 8.0, x2: 2.0, y: 1, label: "(1,0) → 1" }, { x1: 8.0, x2: 8.0, y: 0, label: "(1,1) → 0" },
];
const mlpXor = (x1, x2) => (x1 + x2 - 5.5 >= 0 && x1 + x2 - 14.5 <= 0 ? 1 : 0);     // two hidden neurons carve a band

/* the line w1·x1 + w2·x2 + b = 0 across the 0..10 box; returns its end points */
function lineAcrossBox(ctx, toX, toY, w1, w2, b, color) {
  const pts = [];
  if (Math.abs(w2) > 1e-4) {
    const a = -b / w2, c = (-b - w1 * 10) / w2;
    if (a >= 0 && a <= 10) pts.push({ x1: 0, x2: a });
    if (c >= 0 && c <= 10) pts.push({ x1: 10, x2: c });
  }
  if (Math.abs(w1) > 1e-4) {
    const a = -b / w1, c = (-b - w2 * 10) / w1;
    if (a > 0 && a < 10) pts.push({ x1: a, x2: 0 });
    if (c > 0 && c < 10) pts.push({ x1: c, x2: 10 });
  }
  if (pts.length >= 2) {
    ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(toX(pts[0].x1), toY(pts[0].x2)); ctx.lineTo(toX(pts[1].x1), toY(pts[1].x2)); ctx.stroke(); ctx.restore();
  }
  return pts;
}
function drawPoint(ctx, px, py, pt, wrong, big) {
  if (wrong) { ctx.strokeStyle = AMBER; ctx.lineWidth = big ? 3.2 : 2.8; ctx.beginPath(); ctx.arc(px, py, big ? 15 : 13, 0, Math.PI * 2); ctx.stroke(); }
  if (pt.y === 1) {
    const r = big ? 9.5 : 8;
    ctx.fillStyle = RED; ctx.beginPath(); ctx.moveTo(px, py - r - 0.5); ctx.lineTo(px - r, py + r - 1); ctx.lineTo(px + r, py + r - 1); ctx.closePath(); ctx.fill();
  } else {
    ctx.fillStyle = "#FFFFFF"; ctx.strokeStyle = BLUE; ctx.lineWidth = big ? 3.2 : 2.8;
    ctx.beginPath(); ctx.arc(px, py, big ? 8.5 : 7.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
}
function shadePlane(ctx, L, T, W, H, isPos) {
  for (let px = L; px < L + W; px += 10) for (let py = T; py < T + H; py += 10) {
    ctx.fillStyle = isPos(((px - L) / W) * 10, ((T + H - py) / H) * 10) ? "rgba(180, 35, 42, 0.09)" : "rgba(0, 60, 147, 0.06)";
    ctx.fillRect(px, py, 10, 10);
  }
}

/* ==================== SIMULATIONS 3 AND 4 share the boundary's three numbers ==================== */
const gw1 = signal(1.0), gw2 = signal(0.8), gb = signal(-6.5);               // w1, w2 and b of the single neuron

function xorSim() {
  const ds = signal("linear"), arch = signal("single");
  const data = () => (ds() === "xor" ? XOR : LINEAR);
  const predict = (pt) => (arch() === "mlp" ? mlpXor(pt.x1, pt.x2) : (gw1() * pt.x1 + gw2() * pt.x2 + gb() >= 0 ? 1 : 0));
  const correct = computed(() => data().filter((pt) => predict(pt) === pt.y).length);
  const setData = (name, w1, w2, b) => { ds.set(name); arch.set("single"); gw1.set(w1); gw2.set(w2); gb.set(b); };
  const onSlide = (slider) => { slider.addEventListener("input", () => arch.set("single")); return slider; };

  function draw(ctx, W, H) {
    const w1 = gw1(), w2 = gw2(), b = gb(), mlp = arch() === "mlp";
    const L = 70, R = 36, T = 36, B = 54, pw = W - L - R, ph = H - T - B;
    const toX = (x) => L + (x / 10) * pw, toY = (y) => T + ph - (y / 10) * ph;
    shadePlane(ctx, L, T, pw, ph, (x1, x2) => (mlp ? mlpXor(x1, x2) === 1 : w1 * x1 + w2 * x2 + b >= 0));
    ctx.strokeStyle = GRID; ctx.lineWidth = 1.2; ctx.fillStyle = AXIS; ctx.font = `600 13px ${MONO}`;
    for (let i = 0; i <= 10; i += 2) {
      ctx.beginPath(); ctx.moveTo(toX(i), T); ctx.lineTo(toX(i), T + ph); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(L, toY(i)); ctx.lineTo(L + pw, toY(i)); ctx.stroke();
      ctx.textAlign = "center"; ctx.fillText(i, toX(i), T + ph + 22); ctx.textAlign = "right"; ctx.fillText(i, L - 10, toY(i) + 5);
    }
    ctx.strokeStyle = INK; ctx.lineWidth = 1.8; ctx.strokeRect(L, T, pw, ph);
    ctx.fillStyle = INK; ctx.font = `700 14px ${SANS}`; ctx.textAlign = "center"; ctx.fillText("Input x1", L + pw / 2, H - 10);
    ctx.save(); ctx.translate(22, T + ph / 2); ctx.rotate(-Math.PI / 2); ctx.fillText("Input x2", 0, 0); ctx.restore();
    if (mlp) {
      lineAcrossBox(ctx, toX, toY, 1, 1, -5.5, BLUE); lineAcrossBox(ctx, toX, toY, 1, 1, -14.5, RED);
      ctx.font = `700 13px ${MONO}`; ctx.textAlign = "left";
      ctx.fillStyle = BLUE; ctx.fillText("Hidden h1 line (x1 + x2 = 5.5)", toX(0.4), toY(4.7));
      ctx.fillStyle = RED; ctx.fillText("Hidden h2 line (x1 + x2 = 14.5)", toX(4.8), toY(9.3));
    } else {
      const pts = lineAcrossBox(ctx, toX, toY, w1, w2, b, INK), norm = Math.hypot(w1, w2);
      if (pts.length >= 2 && norm > 1e-3) {                                              // the weight vector w, perpendicular to the line
        const mx = 0.5 * (pts[0].x1 + pts[1].x1), my = 0.5 * (pts[0].x2 + pts[1].x2);
        const sx = toX(mx), sy = toY(my), ex = toX(mx + (w1 / norm) * 1.3), ey = toY(my + (w2 / norm) * 1.3), ang = Math.atan2(ey - sy, ex - sx);
        ctx.strokeStyle = BLUE; ctx.fillStyle = BLUE; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(ex - 11 * Math.cos(ang - 0.35), ey - 11 * Math.sin(ang - 0.35)); ctx.lineTo(ex - 11 * Math.cos(ang + 0.35), ey - 11 * Math.sin(ang + 0.35)); ctx.closePath(); ctx.fill();
        ctx.font = `700 14px ${MONO}`; ctx.textAlign = "left"; ctx.fillText("w", ex + 14 * Math.cos(ang), ey + 14 * Math.sin(ang));
      }
    }
    data().forEach((pt) => {
      drawPoint(ctx, toX(pt.x1), toY(pt.x2), pt, predict(pt) !== pt.y, true);
      if (pt.label) { ctx.fillStyle = INK; ctx.font = `700 14px ${MONO}`; ctx.textAlign = "left"; ctx.fillText(pt.label, toX(pt.x1) + 18, toY(pt.x2) + 5); }
    });
  }

  const shape = computed(() => {
    if (arch() === "mlp") return { slope: "2 Parallel Lines", dist: "Band between h1 & h2", note: ds() === "xor" ? "2 Hidden Neurons Solve XOR!" : "Band is set for XOR, not this data" };
    const w1 = gw1(), w2 = gw2(), norm = Math.hypot(w1, w2);
    return { slope: Math.abs(w2) > 1e-4 ? `1 Line (slope ${fix(-w1 / w2, 2)})` : "1 Vertical Line", dist: norm > 1e-4 ? (Math.abs(gb()) / norm).toFixed(2) + " units" : "∞",
             note: ds() === "xor" ? "Max 75% (3/4) on XOR" : "Separates Class 0 & 1" };
  });

  return Sim({
    id: "sim-xor", eyebrow: "Simulation 03 · Geometry & Hidden Layers", title: "Decision Boundary & The XOR Problem",
    lede: "One neuron draws a single line (max 75% on XOR). Two hidden neurons slice a band to solve XOR (100%).",
    children: [
      Btns(Choice({ label: "Dataset A: Linearly Separable", on: () => ds() === "linear", onClick: () => setData("linear", 1.0, 0.8, -6.5) }),
           Choice({ label: "Dataset B: XOR Problem", on: () => ds() === "xor", onClick: () => setData("xor", 0.8, 0.8, -5.0) }),
           h("span", { style: { width: "16px" } }),
           Choice({ label: "1 Neuron (1 Straight Line)", on: () => arch() === "single", onClick: () => arch.set("single") }),
           Choice({ label: "2-Layer Net (2 Hidden Neurons)", on: () => arch() === "mlp", onClick: () => arch.set("mlp") })),
      Canvas({ width: 960, height: 480, fluid: true, draw, label: "Two classes of points in the plane with the decision boundary drawn over them" }),
      Stats([
        { label: "Boundary shape", value: () => shape().slope, sub: "w1·x1 + w2·x2 + b = 0", size: 18 },
        { label: "Origin distance", value: () => shape().dist, sub: "|b| / ‖w‖", size: 18 },
        { label: "Accuracy", value: () => `${correct()} / ${data().length} (${Math.round((100 * correct()) / data().length)}%)`, sub: "Yellow ring = misclassified", size: 18 },
        { label: "Takeaway", value: () => shape().note, sub: "Blue = 0 · Red = 1", size: 15 },
      ]),
      h("div", { style: () => ({ opacity: arch() === "mlp" ? 0.5 : 1 }) },
        Panel({ title: html`Single-neuron line sliders (w<sub>1</sub>x<sub>1</sub> + w<sub>2</sub>x<sub>2</sub> + b = 0)`, children: Stack({ gap: 10, children: [
          onSlide(param(sub("Weight w", 1), -4, 4, 0.05, gw1, (v) => fix(v, 2))), onSlide(param(sub("Weight w", 2), -4, 4, 0.05, gw2, (v) => fix(v, 2))),
          onSlide(param("Bias b", -12, 12, 0.1, gb, (v) => fix(v, 2)))] }) })),
    ],
  });
}

/* ==================== SIMULATION 4: HOW AI LEARNS (LIVE BOUNDARY + COST CURVE) ==================== */
function learnSim() {
  const START = { w1: 0.5, w2: 0.1, b: 0.0 };
  const w1 = signal(START.w1), w2 = signal(START.w2), b = signal(START.b), epoch = signal(0), loss = signal("bce"), lr = signal(0.25);
  const EPS = 1e-7;
  const cost = (W1, W2, B, kind) => {
    let total = 0, right = 0;
    LINEAR.forEach((pt) => {
      const z = W1 * pt.x1 + W2 * pt.x2 + B, yh = sigmoid(z), pc = Math.min(1 - EPS, Math.max(EPS, yh));
      if ((z >= 0 ? 1 : 0) === pt.y) right++;
      total += kind === "bce" ? -(pt.y * Math.log(pc) + (1 - pt.y) * Math.log(1 - pc)) : 0.5 * (yh - pt.y) ** 2;
    });
    return { cost: total / LINEAR.length, right };
  };
  const history = signal([cost(START.w1, START.w2, START.b, "bce").cost]);
  const now = computed(() => cost(w1(), w2(), b(), loss()));
  const sample = computed(() => {                                    // one traced point: x = [4, 2], y = 0
    const sx1 = 4.0, sx2 = 2.0, sy = 0, z = w1() * sx1 + w2() * sx2 + b(), yh = sigmoid(z), pc = Math.min(1 - EPS, Math.max(EPS, yh));
    const L = loss() === "bce" ? -(sy * Math.log(pc) + (1 - sy) * Math.log(1 - pc)) : 0.5 * (yh - sy) ** 2;
    const delta = loss() === "bce" ? yh - sy : (yh - sy) * yh * (1 - yh);
    return { L, delta, dw1: delta * sx1, dw2: delta * sx2 };
  });

  const run = (steps) => {
    const N = LINEAR.length; let W1 = w1.peek(), W2 = w2.peek(), B = b.peek(); const hist = history.peek().slice();
    for (let s = 0; s < steps; s++) {
      let g1 = 0, g2 = 0, gB = 0;
      LINEAR.forEach((pt) => {
        const yh = sigmoid(W1 * pt.x1 + W2 * pt.x2 + B), delta = loss() === "bce" ? yh - pt.y : (yh - pt.y) * yh * (1 - yh);
        g1 += delta * pt.x1; g2 += delta * pt.x2; gB += delta;
      });
      W1 -= (lr() * g1) / N; W2 -= (lr() * g2) / N; B -= (lr() * gB) / N;
      hist.push(cost(W1, W2, B, loss()).cost);
    }
    w1.set(W1); w2.set(W2); b.set(B); epoch.update((e) => e + steps); history.set(hist);
    gw1.set(Math.max(-4, Math.min(4, W1))); gw2.set(Math.max(-4, Math.min(4, W2))); gb.set(Math.max(-12, Math.min(12, B)));   // the boundary in Simulation 3 follows
  };
  const reset = () => { w1.set(START.w1); w2.set(START.w2); b.set(START.b); epoch.set(0); history.set([cost(START.w1, START.w2, START.b, loss()).cost]); };

  function draw(ctx, W, H) {
    const W1 = w1(), W2 = w2(), B = b(), hist = history(), kind = loss();
    const bL = 60, bT = 46, bW = 390, bH = 324, toBX = (x) => bL + (x / 10) * bW, toBY = (y) => bT + bH - (y / 10) * bH;
    shadePlane(ctx, bL, bT, bW, bH, (x1, x2) => W1 * x1 + W2 * x2 + B >= 0);
    ctx.strokeStyle = GRID; ctx.lineWidth = 1; ctx.fillStyle = AXIS; ctx.font = `600 12px ${MONO}`;
    for (let i = 0; i <= 10; i += 2) {
      ctx.beginPath(); ctx.moveTo(toBX(i), bT); ctx.lineTo(toBX(i), bT + bH); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(bL, toBY(i)); ctx.lineTo(bL + bW, toBY(i)); ctx.stroke();
      ctx.textAlign = "center"; ctx.fillText(i, toBX(i), bT + bH + 20); ctx.textAlign = "right"; ctx.fillText(i, bL - 8, toBY(i) + 4);
    }
    ctx.save(); ctx.beginPath(); ctx.rect(bL, bT, bW, bH); ctx.clip(); lineAcrossBox(ctx, toBX, toBY, W1, W2, B, INK); ctx.restore();
    LINEAR.forEach((pt) => drawPoint(ctx, toBX(pt.x1), toBY(pt.x2), pt, (W1 * pt.x1 + W2 * pt.x2 + B >= 0 ? 1 : 0) !== pt.y, false));
    ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.strokeRect(bL, bT, bW, bH);
    ctx.fillStyle = INK; ctx.font = `700 14px ${SANS}`; ctx.textAlign = "left"; ctx.fillText(`Live decision boundary (epoch ${epoch()})`, bL, 28);

    const cL = 530, cT = 46, cW = 400, cH = 324, maxC = kind === "bce" ? 2.0 : 0.5;     // the cost curve J
    ctx.strokeStyle = GRID; ctx.lineWidth = 1; ctx.fillStyle = AXIS; ctx.font = `600 12px ${MONO}`; ctx.textAlign = "right";
    for (let i = 0; i <= 4; i++) { const py = cT + (i / 4) * cH; ctx.beginPath(); ctx.moveTo(cL, py); ctx.lineTo(cL + cW, py); ctx.stroke(); ctx.fillText(((maxC * (4 - i)) / 4).toFixed(2), cL - 8, py + 4); }
    ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.strokeRect(cL, cT, cW, cH);
    ctx.fillStyle = INK; ctx.font = `700 14px ${SANS}`; ctx.textAlign = "left"; ctx.fillText(`Cost curve J (${kind.toUpperCase()})`, cL, 28);
    ctx.font = `600 12.5px ${SANS}`; ctx.textAlign = "center"; ctx.fillText("Training steps (epochs)", cL + cW / 2, bT + bH + 22);
    const maxSteps = Math.max(25, hist.length - 1), py = (v) => cT + (1 - Math.min(maxC, v) / maxC) * cH, px = (i) => cL + (i / maxSteps) * cW;
    ctx.save(); ctx.beginPath(); ctx.rect(cL, cT, cW, cH); ctx.clip();
    ctx.strokeStyle = BLUE; ctx.lineWidth = 3.5; ctx.beginPath(); hist.forEach((v, i) => (i ? ctx.lineTo(px(i), py(v)) : ctx.moveTo(px(i), py(v)))); ctx.stroke();
    ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(px(hist.length - 1), py(hist[hist.length - 1]), 6, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }

  const lossBtn = (k, label) => Choice({ label, on: () => loss() === k, onClick: () => { loss.set(k); reset(); } });
  return Sim({
    id: "sim-learning", eyebrow: "Simulation 04 · Backpropagation vs. Inference", title: "How AI Learns: Gradient Descent",
    lede: html`Measure loss <span class="pf-mono">L</span>, compute gradients <span class="pf-mono">∂L/∂w</span>, and update weights: <span class="pf-mono">w ← w − η(∂L/∂w)</span>.`,
    children: [
      Canvas({ width: 960, height: 420, draw, label: "The decision boundary as it trains, beside the cost curve falling" }),
      Stats([
        { label: "Training step", value: () => `Epoch ${epoch()}`, sub: () => `w=[${signed(w1(), 2)}, ${signed(w2(), 2)}], b=${signed(b(), 2)}` },
        { label: "Dataset cost J", value: () => now().cost.toFixed(3), sub: () => `Sample L = ${sample().L.toFixed(3)}` },
        { label: "Accuracy", value: () => `${Math.round((100 * now().right) / LINEAR.length)}%`, sub: () => `${now().right} / ${LINEAR.length} points right` },
        { label: "Error signal δ = ∂L/∂z", value: () => signed(sample().delta, 3), sub: () => `∂w1=${signed(sample().dw1, 2)}, ∂w2=${signed(sample().dw2, 2)}` },
      ]),
      Controls(
        Panel({ title: "1. Loss function & learning rate", children: Stack({ gap: 14, children: [
          Btns(lossBtn("bce", "Binary Cross-Entropy (BCE)"), lossBtn("mse", "Squared Error (MSE)")),
          param("Learning rate η", 0.05, 1.0, 0.05, lr, (v) => v.toFixed(2)),
          Btns(btn("1 Backprop Step", () => run(1), "primary"), btn("Train 25 Epochs", () => run(25)), btn("Reset Weights", reset)),
        ] }) }),
        Panel({ title: "2. Why we build inference on FPGA", children: Table({
          columns: [{ key: "m", label: "Metric", format: (v) => html`<strong>${v}</strong>` }, { key: "i", label: "Inference (FPGA)" }, { key: "t", label: "Training (Cloud GPU)" }],
          rows: [{ m: "Passes", i: "Forward only (x → ŷ)", t: "Forward + Backward (~3×)" }, { m: "Activations", i: "Streamed & discarded", t: "Saved in huge DRAM" },
                 { m: "Weights", i: "Frozen in on-chip ROM", t: "Updated every step" }, { m: "Precision", i: "8 / 16-bit fixed-point", t: "32 / 16-bit floating-point" }] }) })),
    ],
  });
}

PF.start(() => PF.Page({
  root: "../../", sub: "Session 01 · Interactive Lab",
  nav: [{ id: "sim-network", label: "1. Forward Pass" }, { id: "sim-collapse", label: "2. Activations" }, { id: "sim-xor", label: "3. XOR Boundary" }, { id: "sim-learning", label: "4. Backprop" }],
  hero: { eyebrow: "Session 01 · Interactive Lab", title: "How a neural network computes and learns",
          lede: "Click nodes, drag sliders below each graph, and watch numbers flow and learn in real time." },
  footer: html`<span>Session 01</span>`,
  sims: [networkSim(), collapseSim(), xorSim(), learnSim()],
}));
