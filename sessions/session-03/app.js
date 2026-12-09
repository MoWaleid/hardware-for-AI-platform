/* Session 03 interactive lab. Simulation 01: a lookup table (LUT): stored bits addressed by the inputs through a tree of
   2:1 multiplexers (row r = the inputs read as a binary number, first input most significant). Simulations 02-03: a
   ripple-carry adder built from full adders, and the same chain computing a - b. Built on motion-kit. */
"use strict";
const { html, h, signal, computed, Panel, StatStrip, Stack } = Motion;
const { Sim, Svg, Figure, Choice, Btns, Controls, Note, Say } = PF;

const mk = (tag, attrs, text) =>
  `<${tag} ${Object.entries(attrs).map(([k, v]) => `${k}="${v}"`).join(" ")}>${text === undefined ? "" : text}</${tag}>`;
const btn = (label, onClick, variant = "default") => h("button", { type: "button", class: "mk-btn mk-btn-" + variant, "@click": onClick }, label);

/* ==================== SIMULATION 01: A LOOKUP TABLE ==================== */
function lutSim() {
  const NAMES = { 2: ["a", "b"], 3: ["a", "b", "cin"] };
  const TARGETS = {                                         // value for each row 0 .. 2^n - 1
    2: [{ label: "AND", f: (a, b) => a & b }, { label: "OR", f: (a, b) => a | b }, { label: "XOR", f: (a, b) => a ^ b }],
    3: [{ label: "full adder s", f: (a, b, c) => a ^ b ^ c }, { label: "full adder cout", f: (a, b, c) => (a & b) | (b & c) | (a & c) }],
  };
  const n = signal(2), bits = signal([0, 0, 0, 0]), ins = signal([0, 0]), target = signal(null);
  let walkTimer = null;

  const bitsOf = (r) => NAMES[n()].map((_, i) => (r >> (n() - 1 - i)) & 1);        // row -> input values
  const row = computed(() => ins().reduce((acc, v) => acc * 2 + v, 0));              // input values -> row
  const want = (r) => (target() ? target().f(...bitsOf(r)) : null);
  const matches = computed(() => { let m = 0; for (let i = 0; i < 1 << n(); i++) if (want(i) === bits()[i]) m++; return m; });

  const stopWalk = () => { if (walkTimer) { clearInterval(walkTimer); walkTimer = null; } };
  const setSize = (k) => { stopWalk(); n.set(k); bits.set(new Array(1 << k).fill(0)); ins.set(new Array(k).fill(0)); target.set(null); };
  const flipBit = (i) => bits.update((b) => b.map((v, j) => (j === i ? v ^ 1 : v)));

  function draw(W) {                                         // the stored bits, the multiplexer tree and the output
    const N = n(), B = bits(), IN = ins(), r = row();
    const rows = 1 << N, rowH = N === 2 ? 64 : 46, top = 34, cellW = 54, cellH = rowH - 14;
    const cellX = 70, lvlGap = N === 2 ? 150 : 130, muxW = 34;
    const VW = cellX + cellW + lvlGap * N + 160, H = top + rows * rowH + 40;
    let s = mk("text", { x: cellX + cellW / 2, y: 18, "text-anchor": "middle", class: "cap" }, "stored bits");
    const yIn = [];
    for (let i = 0; i < rows; i++) {                         // stored bits, one per row, with the row's address on the left
      const y = top + i * rowH, cy = y + cellH / 2;
      yIn.push(cy);
      s += `<g class="cell${B[i] ? " on" : ""}${i === r ? " sel" : ""}" tabindex="0" data-act="bit" data-i="${i}" role="button" aria-label="stored bit ${i} is ${B[i]}, press to flip">` +
           mk("rect", { x: cellX, y, width: cellW, height: cellH, rx: 6 }) +
           mk("text", { x: cellX + cellW / 2, y: cy + 8, "text-anchor": "middle", class: "bit" }, B[i]) + "</g>";
      s += mk("text", { x: cellX - 10, y: cy + 5, "text-anchor": "end", class: "addr" }, bitsOf(i).join(""));
    }
    let prevY = yIn, prevX = cellX + cellW;                  // multiplexer levels: level k selects with input N - k (the last input first)
    for (let k = 1; k <= N; k++) {
      const x = cellX + cellW + lvlGap * k - muxW, curY = [];
      const selIdx = N - k, selVal = IN[selIdx], liveMux = r >> k;
      for (let j = 0; j < prevY.length / 2; j++) {           // select lines first, so the multiplexers sit on top of them
        const y0 = prevY[2 * j], y1 = prevY[2 * j + 1], ym = (y0 + y1) / 2, hh = Math.max(36, (y1 - y0) + 24);
        s += mk("path", { d: `M${x + muxW / 2},${ym + hh / 2 - 5} V${H - 30}`, class: "wire" + (j === liveMux ? " live" : ""), "stroke-dasharray": "4 4" });
      }
      for (let j = 0; j < prevY.length / 2; j++) {
        const y0 = prevY[2 * j], y1 = prevY[2 * j + 1], ym = (y0 + y1) / 2, hh = Math.max(36, (y1 - y0) + 24), live = j === liveMux;
        [y0, y1].forEach((yy, side) => {                     // input 0 enters the upper pin, input 1 the lower pin
          const isLive = live && side === selVal, midX = prevX + (x - prevX) * 0.55, pinY = side === 0 ? ym - hh / 4 : ym + hh / 4;
          s += mk("path", { d: `M${prevX},${yy} H${midX} L${x},${pinY}`, class: "wire" + (isLive ? " live" : "") });
        });
        s += mk("path", { d: `M${x},${ym - hh / 2} L${x + muxW},${ym - hh / 2 + 10} L${x + muxW},${ym + hh / 2 - 10} L${x},${ym + hh / 2} Z`, class: "mux" + (live ? " live" : "") });
        s += mk("text", { x: x + 4, y: ym - hh / 4 + 4, class: "mux-lbl" }, "0") + mk("text", { x: x + 4, y: ym + hh / 4 + 4, class: "mux-lbl" }, "1");
        curY.push(ym);
      }
      s += mk("text", { x: x + muxW / 2, y: H - 12, "text-anchor": "middle", class: "sel-lbl" }, `${NAMES[N][selIdx]} = ${selVal}`);
      prevY = curY; prevX = x + muxW;
    }
    const oy = prevY[0], ox = prevX + 50;
    s += mk("path", { d: `M${prevX},${oy} H${ox}`, class: "wire live" });
    s += mk("rect", { x: ox, y: oy - 30, width: 64, height: 60, rx: 8, class: "out-box" });
    s += mk("text", { x: ox + 32, y: oy + 11, "text-anchor": "middle", class: "out-val" }, B[r]);
    s += mk("text", { x: ox + 32, y: oy - 40, "text-anchor": "middle", class: "cap" }, "output");
    return { viewBox: `0 0 ${VW} ${H}`, body: s };
  }

  const truth = h("table", { class: "pf-tt", ".innerHTML": () => {
    const names = NAMES[n()], r = row(), B = bits();
    let t = "<tr>" + names.map((x) => `<th>${x}</th>`).join("") + "<th>stored bit = output</th>" + (target() ? "<th>target</th><th></th>" : "") + "</tr>";
    for (let i = 0; i < 1 << n(); i++) {
      const w = want(i), ok = w === B[i];
      t += `<tr class="${i === r ? "cur" : ""}">` + bitsOf(i).map((v) => `<td>${v}</td>`).join("") + `<td><b>${B[i]}</b></td>`;
      if (target()) t += `<td>${w}</td><td class="${ok ? "ok" : "bad"}">${ok ? "✓" : "✗"}</td>`;
      t += "</tr>";
    }
    return t;
  } });

  const walk = () => {
    stopWalk(); let r = 0;
    const go = () => { ins.set(bitsOf(r)); r++; if (r >= 1 << n()) stopWalk(); };
    go(); walkTimer = setInterval(go, 900);
  };
  const sizeBtn = (k, label) => Choice({ label, on: () => n() === k, onClick: () => setSize(k), lg: false });

  return Sim({
    id: "sim-lut", eyebrow: "Simulation 01 · A Lookup Table", title: "A truth table in memory, read through a tree of multiplexers",
    lede: "Click the stored bits to set them. The inputs drive the select lines of the 2:1 multiplexers, and the highlighted path shows which stored bit reaches the output. Pick a target and fill the table until every row matches.",
    children: [
      Btns(sizeBtn(2, "2 inputs · 4 stored bits"), sizeBtn(3, "3 inputs · 8 stored bits")),
      h("div", { class: "pf-btns" }, () => [
        Choice({ label: "Free play", on: () => !target(), onClick: () => target.set(null) }),
        ...TARGETS[n()].map((t) => Choice({ label: "Target: " + t.label, on: () => target() === t, onClick: () => target.set(t) }))]),
      Figure([
        h("div", { class: "pf-btns", style: { marginBottom: "10px" } }, () => NAMES[n()].map((name, i) =>
          Choice({ lg: true, label: () => `${name} = ${ins()[i]}`, on: () => ins()[i] === 1,
                   onClick: () => { stopWalk(); ins.update((a) => a.map((v, j) => (j === i ? v ^ 1 : v))); } }))),
        Svg({ draw, cls: "pf-lut", label: "Lookup table: stored bits feeding a multiplexer tree", onAct: (act, d) => flipBit(+d.i) }),
      ]),
      StatStrip({ items: [
        { label: "Inputs", value: () => ins().join(""), sub: "the address of one row" },
        { label: "Selected stored bit", value: () => `row ${row()}`, sub: "picked by the multiplexers" },
        { label: "Output", value: () => String(bits()[row()]), sub: "no gates were simplified" },
        { label: "Rows matching", value: () => (target() ? `${matches()} / ${1 << n()}` : "—"), sub: () => (target() ? target().label : "pick a target") },
      ] }),
      () => (target() && matches() === 1 << n()
        ? h("div", { class: "pf-verdict" }, html`Every row matches: this lookup table now behaves as <b>${target().label}</b>. Stored bits, top to bottom: <span class="pf-mono">${bits().join("")}</span>`)
        : null),
      Controls(
        Panel({ title: "1. The truth table this LUT holds", children: truth }),
        Panel({ title: "2. Try it", children: Stack({ gap: 10, children: [
          Btns(btn("All bits 0", () => { stopWalk(); bits.set(new Array(1 << n()).fill(0)); }), btn("Walk through every input", walk)),
          Note("Any function of these inputs fits: changing the function means changing the stored bits, never the wiring."),
          Note("The Zynq-7020 chip on the ZedBoard has 53,200 lookup tables, each with 6 inputs and 64 stored bits."),
        ] }) })),
    ],
  });
}

/* ==================== SIMULATIONS 02 AND 03: A RIPPLE-CARRY ADDER ==================== */
/* Timing model (the slides' model): full adder i answers one step after its carry in arrives, so its outputs s(i) and
   c(i+1) are known from step i + 1. Subtract mode inverts every bit of b and ties c(0) to '1'. */
function rippleAdder({ id, eyebrow, title, lede, sub }) {
  const N = signal(4), A = signal(sub ? 7 : 0), B = signal(sub ? 3 : 0), step = signal(null);   // step null: everything has settled
  let timer = null;
  const bit = (v, i) => (v >> i) & 1;
  const bitsOf = (v, n = N()) => Array.from({ length: n }, (_, k) => bit(v, n - 1 - k)).join("");
  const ready = (i) => step() === null || step() >= i + 1;                 // are full adder i's outputs known?

  const calc = computed(() => {
    const n = N(), a = A(), b = B(), mask = (1 << n) - 1, bin = sub ? ~b & mask : b;
    const c = [sub ? 1 : 0], s = [];
    for (let i = 0; i < n; i++) {
      const x = bit(a, i), y = bit(bin, i);
      s.push(x ^ y ^ c[i]);
      c.push((x & y) | (y & c[i]) | (x & c[i]));
    }
    return { bin, c, s, S: s.reduce((acc, v, i) => acc | (v << i), 0) };
  });

  const stopRipple = () => { if (timer) { clearInterval(timer); timer = null; } step.set(null); };
  const flip = (which, i) => { stopRipple(); (which === "a" ? A : B).update((v) => v ^ (1 << i)); };
  const ripple = () => {
    stopRipple(); step.set(0);
    timer = setInterval(() => { step.update((s) => s + 1); if (step() > N()) stopRipple(); }, 900);
  };

  function drawChain(W) {
    const n = N(), r = calc(), a = A(), b = B(), narrow = W < 600;       // phones: a tighter chain, so the digits stay readable
    const CW = n === 4 ? (narrow ? 132 : 160) : 120, BW = n === 4 && !narrow ? 46 : 40, ML = narrow ? 90 : 120, MR = 70;
    const COX = ML - 50, VW = ML + n * CW + MR, H = 330;                 // COX: where the fifth bit (cout) sits
    const X = (i) => ML + (n - 1 - i) * CW + CW / 2;
    const YIN = 56, YF0 = 140, YF1 = 220, YC = 180, YS = 272;
    const wire = (d, on, wait) => mk("path", { d, class: "wire" + (on ? " on" : "") + (wait ? " wait" : "") });
    let s = "";
    for (let i = 0; i < n; i++) {                                         // wires first, so boxes and value cells sit on top
      s += wire(`M${X(i) - 24},${YIN + 20} V${YF0}`, bit(a, i));
      if (sub) { s += wire(`M${X(i) + 24},${YIN + 20} V92`, bit(b, i)); s += wire(`M${X(i) + 24},116 V${YF0}`, bit(r.bin, i)); }
      else s += wire(`M${X(i) + 24},${YIN + 20} V${YF0}`, bit(b, i));
      s += wire(`M${X(i)},${YF1} V${YS - 20}`, ready(i) && r.s[i], !ready(i));
    }
    for (let k = 1; k < n; k++) s += wire(`M${X(k - 1) - BW},${YC} H${X(k) + BW}`, ready(k - 1) && r.c[k], !ready(k - 1));
    s += wire(`M${X(0) + BW},${YC} H${X(0) + BW + 52}`, r.c[0]);
    s += wire(`M${X(n - 1) - BW},${YC} H${COX} V${YS - 20}`, ready(n - 1) && r.c[n], !ready(n - 1));
    const tag = (x, y, v) => `<g class="tag${v === 1 ? " on" : ""}">` + mk("rect", { x: x - 13, y: y - 13, width: 26, height: 26, rx: 5 }) +
      mk("text", { x, y: y + 6, "text-anchor": "middle" }, v === null ? "?" : v) + "</g>";
    const cell = (x, y, v, cls, extra = "") => `<g class="${cls}" ${extra}>` + mk("rect", { x: x - 20, y: y - 20, width: 40, height: 40, rx: 6 }) +
      mk("text", { x, y: y + 8, "text-anchor": "middle" }, v) + "</g>";
    for (let i = 0; i < n; i++) {
      [["a", a, -24], ["b", b, 24]].forEach(([name, v, dx]) => {          // inputs: click to flip
        s += mk("text", { x: X(i) + dx, y: 22, "text-anchor": "middle", class: "lbl" }, `${name}(${i})`);
        s += cell(X(i) + dx, YIN, bit(v, i), "inbit" + (bit(v, i) ? " on" : ""),
                  `tabindex="0" role="button" data-act="flip" data-w="${name}" data-i="${i}" aria-label="${name}(${i}) is ${bit(v, i)}, press to flip"`);
      });
      if (sub) {                                                          // a NOT gate on the b wire, and the inverted bit that enters the full adder
        const x = X(i) + 24;
        s += mk("path", { d: `M${x - 9},92 L${x + 9},92 L${x},108 Z`, class: "not" }) + mk("circle", { cx: x, cy: 112, r: 4, class: "not" });
        s += mk("text", { x: x + 10, y: 132, class: "inv" }, bit(r.bin, i));
      }
      s += `<g class="fa${step() !== null && step() === i + 1 ? " busy" : ""}">` +
           mk("rect", { x: X(i) - BW, y: YF0, width: 2 * BW, height: YF1 - YF0, rx: 8 }) +
           mk("text", { x: X(i), y: (YF0 + YF1) / 2 + 7, "text-anchor": "middle" }, `fa${i}`) + "</g>";
      s += cell(X(i), YS, ready(i) ? r.s[i] : "?", "outbit" + (!ready(i) ? " wait" : r.s[i] ? " on" : ""));
      s += mk("text", { x: X(i), y: YS + 42, "text-anchor": "middle", class: "lbl" }, `s(${i})`);
    }
    for (let k = 1; k < n; k++) {
      const x = X(k - 1) - CW / 2;
      s += tag(x, YC - 22, ready(k - 1) ? r.c[k] : null) + mk("text", { x, y: YC + 30, "text-anchor": "middle", class: "lbl" }, `c(${k})`);
    }
    s += tag(X(0) + BW + 26, YC - 22, r.c[0]) + mk("text", { x: X(0) + BW + 26, y: YC + 30, "text-anchor": "middle", class: "lbl" }, "c(0)");
    const done = ready(n - 1);
    s += cell(COX, YS, done ? r.c[n] : "?", "outbit" + (!done ? " wait" : sub ? " dropped" : r.c[n] ? " on" : ""));
    s += mk("text", { x: COX, y: YS + 42, "text-anchor": "middle", class: "lbl" }, sub ? "dropped" : "cout");
    return { viewBox: `0 0 ${VW} ${H}`, body: s };
  }

  function drawBoard() {                                                  // ZedBoard switches SW7..SW0 and LEDs LD7..LD0 (4-bit adder only)
    const r = calc(), a = A(), b = B(), n = N();
    if (n !== 4) return { viewBox: "0 0 600 10", body: "" };
    const x = (k) => 55 + k * 70, result = r.S | (r.c[n] << n);          // k = 0 is SW7 / LD7, on the left as on the board
    let s = "";
    for (let k = 0; k < 8; k++) {
      const m = 7 - k, isA = m < 4, i = isA ? m : m - 4, on = bit(isA ? a : b, i);
      s += mk("text", { x: x(k), y: 20, "text-anchor": "middle" }, `SW${m}`);
      s += `<g class="sw${on ? " on" : ""}" tabindex="0" role="button" data-act="flip" data-w="${isA ? "a" : "b"}" data-i="${i}" aria-label="SW${m} is ${on}, press to flip">` +
           mk("rect", { x: x(k) - 17, y: 32, width: 34, height: 64, rx: 5, class: "body" }) +
           mk("rect", { x: x(k) - 11, y: on ? 38 : 64, width: 22, height: 26, rx: 3, class: "knob" }) + "</g>";
      s += mk("text", { x: x(k), y: 124, "text-anchor": "middle", class: "port" }, `${isA ? "a" : "b"}(${i})`);
      const used = m <= 4;
      s += mk("text", { x: x(k), y: 160, "text-anchor": "middle" }, `LD${m}`);
      s += mk("circle", { cx: x(k), cy: 190, r: 17, class: "led" + (used ? " used" : "") + (used && bit(result, m) ? " lit" : "") });
      s += mk("text", { x: x(k), y: 238, "text-anchor": "middle", class: "port" }, !used ? "–" : m === 4 ? "cout" : `s(${m})`);
    }
    return { viewBox: "0 0 600 250", body: s };
  }

  const sBits = () => Array.from({ length: N() }, (_, k) => { const i = N() - 1 - k; return ready(i) ? calc().s[i] : "?"; }).join("");
  const done = () => ready(N() - 1);
  const sayHtml = () => {
    const r = calc(), n = N(), st = step(), a = A(), b = B();
    if (st !== null) {
      if (st === 0) return "Step 0: only c(0) is known. Every full adder waits for the carry from its right.";
      const i = st - 1;
      return `Step ${st}: fa${i} has its carry in, so it answers: s(${i}) = <b>${r.s[i]}</b>, carry out = <b>${r.c[i + 1]}</b>.` +
        (st < n - 1 ? ` fa${st}–fa${n - 1} still wait.` : st < n ? ` fa${st} still waits.` : " The answer is complete.");
    }
    if (!sub) return `${bitsOf(a)} + ${bitsOf(b)} = <b>${r.c[n]} ${bitsOf(r.S)}</b>: ${a} + ${b} = ${a + b}`;
    return a >= b
      ? `${a} − ${b}: ${bitsOf(a)} + ${bitsOf(r.bin)} + 1 = ${r.c[n]} ${bitsOf(r.S)}. Drop the fifth bit: <b>${bitsOf(r.S)} = ${a - b}</b>`
      : `${a} − ${b} is negative, and these 4 bits, <b>${bitsOf(r.S)}</b>, are how binary writes it. That comes later in the semester.`;
  };
  const presets = () => {
    const all = (1 << N()) - 1;
    const list = sub ? [["7 − 3", 7, 3], ["5 − 5", 5, 5], ["15 − 1", 15, 1], ["3 − 7", 3, 7]]
      : N() === 4 ? [["0011 + 0101", 3, 5], ["1111 + 0001", 15, 1], ["1111 + 1111", 15, 15]]
      : [["00000011 + 00000101", 3, 5], [`${bitsOf(all)} + ${bitsOf(1)}`, all, 1]];
    return list.map(([label, a, b]) => btn(label, () => { stopRipple(); A.set(a); B.set(b); }));
  };
  const setWidth = (k) => { stopRipple(); N.set(k); A.set(0); B.set(0); };
  const onAct = (act, d) => flip(d.w, +d.i);
  const bsub = () => (sub ? `${bitsOf(B())}, inverted ${bitsOf(calc().bin)}` : bitsOf(B()));

  const stats = StatStrip({ items: [
    { label: "a", value: () => String(A()), sub: () => bitsOf(A()) },
    { label: "b", value: () => String(B()), sub: bsub },
    { label: sub ? "a + (not b) + 1" : "cout and s", value: () => `${done() ? calc().c[N()] : "?"} ${sBits()}`,
      sub: () => (!done() ? "not ready yet" : !sub ? `= ${A() + B()}` : A() >= B() ? `drop the fifth bit: ${A() - B()}` : "a < b: negative") },
    { label: "Carry steps", value: () => `${step() === null ? N() : step()} of ${N()}`, sub: "one step per full adder" },
  ] });
  const chain = Figure(Svg({ draw: drawChain, cls: "pf-add", onAct,
    label: sub ? "The adder chain with every b bit inverted and c(0) tied to 1" : "A chain of full adders: bits of a and b on top, carries passing right to left, sum bits below" }));
  const say = h("p", { class: "pf-say", "aria-live": "polite", ".innerHTML": sayHtml });
  const rippleBtn = h("button", { type: "button", class: "mk-btn mk-btn-primary", "@click": ripple }, "Watch the carry ripple");

  const parts = sub ? [
    Btns(...[].concat(presets())),
    chain, say, stats,
    Controls(
      Panel({ title: "1. What changed from the adder", children: Note(html`Only two things: a NOT gate on every bit of <i>b</i>, and c(0) = '1'. The four full adders are exactly the ones from Simulation 02.`) }),
      Panel({ title: "2. Try it", children: Stack({ gap: 10, children: [Btns(rippleBtn), Note(html`Try an <i>a</i> smaller than <i>b</i>: the answer is negative. How binary writes negative numbers comes later in the semester.`)] }) })),
  ] : [
    Btns(Choice({ label: "4 bits · 4 full adders", on: () => N() === 4, onClick: () => setWidth(4) }), Choice({ label: "8 bits · 8 full adders", on: () => N() === 8, onClick: () => setWidth(8) })),
    h("div", { class: "pf-btns" }, presets),
    chain, say, stats,
    Controls(
      Panel({ title: "1. On the board", children: Stack({ gap: 8, children: [
        h("div", {}, () => (N() === 4 ? Svg({ draw: drawBoard, onAct, label: "ZedBoard switches SW7 to SW0 and LEDs LD7 to LD0" }) : null)),
        Note(() => (N() === 4 ? "SW3–SW0 = a, SW7–SW4 = b, LD4–LD0 = the 5-bit sum. On the real board the carry ripples in nanoseconds, far too fast to see."
                              : "The board runs adder4, which has 4 bits: pick 4 bits to see its switches and LEDs.")),
      ] }) }),
      Panel({ title: "2. Try it", children: Stack({ gap: 10, children: [
        Btns(rippleBtn, btn("All bits 0", () => { stopRipple(); A.set(0); B.set(0); })),
        Note("The last carry waits for every full adder before it. More bits, longer wait: 4 steps for 4 bits, 8 for 8, 32 for 32. The circuit cannot know in advance where a carry stops, so it always has to allow for the longest case."),
      ] }) })),
  ];
  return Sim({ id, eyebrow, title, lede, children: parts });
}

const adderSim = () => rippleAdder({
  id: "sim-adder", eyebrow: "Simulation 02 · A 4-Bit Adder", title: "Four full adders in a chain, and a carry that ripples",
  lede: html`Click any bit of <i>a</i> or <i>b</i>, or flip the board's switches. Each full adder adds one column and passes its carry to the left. Press <b>Watch the carry ripple</b>: each full adder answers one step after the carry from its right arrives.`,
});

const subSim = () => {
  const inner = rippleAdder({
    id: "sim-sub-inner", eyebrow: "", title: "The same four full adders, computing a − b", sub: true,
    lede: html`Every bit of <i>b</i> passes through a NOT gate, and the first carry in, c(0), is tied to '1' instead of '0'. The chain computes a + (not b) + 1, which is a − b once the fifth bit is dropped.`,
  });
  // inside the folded section the simulation's own heading is the section's: reuse its content, not its wrapper
  const kids = [...inner.children].slice(2);
  return h("section", { class: "pf-sim", id: "sim-sub" },
    h("div", {}, h("div", { class: "pf-eyebrow" }, "Simulation 03 · Subtracting with the Same Adder")),
    h("details", { class: "pf-details" },
      h("summary", {}, "Open this after the subtractor question in the session."),
      h("div", { class: "pf-stack" }, h("h2", {}, "The same four full adders, computing a − b"), ...kids)));
};

PF.start(() => PF.Page({
  root: "../../", sub: "Session 03 · Interactive Lab",
  nav: [{ id: "sim-lut", label: "1. A Lookup Table" }, { id: "sim-adder", label: "2. A 4-Bit Adder" }, { id: "sim-sub", label: "3. Subtracting" }],
  hero: { eyebrow: "Session 03 · Interactive Lab", title: "Logic, FPGAs and VHDL",
          lede: "An FPGA stores any truth table and reads it with the inputs. Chain full adders together and they add whole numbers, one carry at a time." },
  footer: html`<span>Session 03</span>`,
  sims: [lutSim(), adderSim(), subSim()],
}));
