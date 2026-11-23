/* Session 03 interactive lab. Simulation 01: a lookup table (LUT); Simulations 02-03: a ripple-carry adder (below).
   Stored bits are addressed by the inputs through a tree of 2:1 multiplexers.
   Row r = the inputs read as a binary number, first input most significant.
   Plain JavaScript, no dependencies. */
"use strict";

const $ = (s) => document.querySelector(s);
const NS = "http://www.w3.org/2000/svg";

(function lookupTable() {
  const NAMES = { 2: ["a", "b"], 3: ["a", "b", "cin"] };
  // Targets: value for each row 0 .. 2^n - 1.
  const TARGETS = {
    2: [
      { id: "and", label: "Target: AND", f: (a, b) => a & b },
      { id: "or", label: "Target: OR", f: (a, b) => a | b },
      { id: "xor", label: "Target: XOR", f: (a, b) => a ^ b },
    ],
    3: [
      { id: "s", label: "Target: full adder s", f: (a, b, c) => a ^ b ^ c },
      { id: "cout", label: "Target: full adder cout", f: (a, b, c) => (a & b) | (b & c) | (a & c) },
    ],
  };

  let n = 2, bits = [], ins = [], target = null, walkTimer = null;

  const bitsOf = (r) => NAMES[n].map((_, i) => (r >> (n - 1 - i)) & 1);   // row -> input values
  const rowOf = () => ins.reduce((acc, v) => acc * 2 + v, 0);             // input values -> row
  const want = (r) => (target ? target.f(...bitsOf(r)) : null);

  function setSize(newN) {
    n = newN; bits = new Array(1 << n).fill(0); ins = new Array(n).fill(0); target = null;
    document.querySelectorAll("#l-size button").forEach((b) => b.classList.toggle("active", +b.dataset.n === n));
    buildTargets(); buildInputs(); render();
  }

  function buildTargets() {
    const bar = $("#l-targets"); bar.innerHTML = "";
    const free = document.createElement("button");
    free.type = "button"; free.textContent = "Free play"; free.className = target ? "" : "active";
    free.addEventListener("click", () => { target = null; buildTargets(); render(); });
    bar.appendChild(free);
    TARGETS[n].forEach((t) => {
      const b = document.createElement("button");
      b.type = "button"; b.textContent = t.label; b.className = target === t ? "active" : "";
      b.addEventListener("click", () => { target = t; buildTargets(); render(); });
      bar.appendChild(b);
    });
  }

  function buildInputs() {
    const box = $("#l-inputs"); box.innerHTML = "";
    NAMES[n].forEach((name, i) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "in-btn"; b.id = `l-in-${i}`;
      b.addEventListener("click", () => { stopWalk(); ins[i] ^= 1; render(); });
      box.appendChild(b);
    });
  }

  function el(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }

  function drawSvg() {
    const svg = $("#l-svg"); svg.innerHTML = "";
    const rows = 1 << n, rowH = n === 2 ? 64 : 46, top = 34, cellW = 54, cellH = rowH - 14;
    const cellX = 70, lvlGap = n === 2 ? 150 : 130, muxW = 34;
    const W = cellX + cellW + lvlGap * n + 160, H = top + rows * rowH + 40;
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    const r = rowOf();

    el("text", { x: cellX + cellW / 2, y: 18, "text-anchor": "middle", class: "cap" }, svg).textContent = "stored bits";

    // Stored bits, one per row, with the row's address on the left.
    const yIn = [];
    for (let i = 0; i < rows; i++) {
      const y = top + i * rowH, cy = y + cellH / 2;
      yIn.push(cy);
      const g = el("g", { class: "cell" + (bits[i] ? " on" : "") + (i === r ? " sel" : ""), tabindex: 0 }, svg);
      el("rect", { x: cellX, y, width: cellW, height: cellH, rx: 6 }, g);
      el("text", { x: cellX + cellW / 2, y: cy + 8, "text-anchor": "middle", class: "bit" }, g).textContent = bits[i];
      g.addEventListener("click", () => { bits[i] ^= 1; render(); });
      g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); bits[i] ^= 1; render(); } });
      el("text", { x: cellX - 10, y: cy + 5, "text-anchor": "end", class: "addr" }, svg)
        .textContent = bitsOf(i).join("");
    }

    // Multiplexer levels. Level k (1..n) selects with input n-k (the last input first).
    let prevY = yIn, prevX = cellX + cellW;
    for (let k = 1; k <= n; k++) {
      const x = cellX + cellW + lvlGap * k - muxW, curY = [];
      const selIdx = n - k, selVal = ins[selIdx];
      const liveMux = r >> k;                                  // the multiplexer on the live path at this level
      // Select lines first, so the multiplexers (white fill) sit on top of them.
      for (let j = 0; j < prevY.length / 2; j++) {
        const y0 = prevY[2 * j], y1 = prevY[2 * j + 1], ym = (y0 + y1) / 2, h = Math.max(36, (y1 - y0) + 24);
        el("path", { d: `M${x + muxW / 2},${ym + h / 2 - 5} V${H - 30}`, class: "wire" + (j === liveMux ? " live" : ""),
                     "stroke-dasharray": "4 4" }, svg);
      }
      for (let j = 0; j < prevY.length / 2; j++) {
        const y0 = prevY[2 * j], y1 = prevY[2 * j + 1], ym = (y0 + y1) / 2, h = Math.max(36, (y1 - y0) + 24);
        const live = j === liveMux;
        // wires from the two inputs: input 0 enters the upper pin, input 1 the lower pin
        [y0, y1].forEach((yy, side) => {
          const isLive = live && side === selVal;
          const midX = prevX + (x - prevX) * 0.55, pinY = side === 0 ? ym - h / 4 : ym + h / 4;
          el("path", { d: `M${prevX},${yy} H${midX} L${x},${pinY}`, class: "wire" + (isLive ? " live" : "") }, svg);
        });
        el("path", { d: `M${x},${ym - h / 2} L${x + muxW},${ym - h / 2 + 10} L${x + muxW},${ym + h / 2 - 10} L${x},${ym + h / 2} Z`, class: "mux" + (live ? " live" : "") }, svg);
        el("text", { x: x + 4, y: ym - h / 4 + 4, class: "mux-lbl" }, svg).textContent = "0";
        el("text", { x: x + 4, y: ym + h / 4 + 4, class: "mux-lbl" }, svg).textContent = "1";
        curY.push(ym);
      }
      // the select line for this level, labelled with the input that drives it
      el("text", { x: x + muxW / 2, y: H - 12, "text-anchor": "middle", class: "sel-lbl" }, svg)
        .textContent = `${NAMES[n][selIdx]} = ${selVal}`;
      prevY = curY; prevX = x + muxW;
    }

    // Output
    const oy = prevY[0], ox = prevX + 50;
    el("path", { d: `M${prevX},${oy} H${ox}`, class: "wire live" }, svg);
    el("rect", { x: ox, y: oy - 30, width: 64, height: 60, rx: 8, class: "out-box" }, svg);
    el("text", { x: ox + 32, y: oy + 11, "text-anchor": "middle", class: "out-val" }, svg).textContent = bits[r];
    el("text", { x: ox + 32, y: oy - 40, "text-anchor": "middle", class: "cap" }, svg).textContent = "output";
  }

  function render() {
    const r = rowOf();
    NAMES[n].forEach((name, i) => {
      const b = $(`#l-in-${i}`); b.textContent = `${name} = ${ins[i]}`; b.classList.toggle("one", ins[i] === 1);
    });
    drawSvg();

    // truth table
    const names = NAMES[n];
    let html = "<tr>" + names.map((x) => `<th>${x}</th>`).join("") + "<th>stored bit = output</th>";
    if (target) html += "<th>target</th><th></th>";
    html += "</tr>";
    let matches = 0;
    for (let i = 0; i < 1 << n; i++) {
      const w = want(i), ok = w === bits[i];
      if (ok) matches++;
      html += `<tr class="${i === r ? "cur" : ""}">` + bitsOf(i).map((v) => `<td>${v}</td>`).join("") + `<td><b>${bits[i]}</b></td>`;
      if (target) html += `<td>${w}</td><td class="${ok ? "ok" : "bad"}">${ok ? "✓" : "✗"}</td>`;
      html += "</tr>";
    }
    $("#l-tt").innerHTML = html;

    $("#l-in").textContent = ins.join("");
    $("#l-row").textContent = `row ${r}`;
    $("#l-out").textContent = bits[r];
    const total = 1 << n;
    $("#l-match").textContent = target ? `${matches} / ${total}` : "—";
    $("#l-match-sub").textContent = target ? target.label.replace("Target: ", "") : "pick a target";
    const v = $("#l-verdict");
    if (target && matches === total) {
      v.innerHTML = `<div class="verdict-banner">Every row matches: this lookup table now behaves as <b>${target.label.replace("Target: ", "")}</b>. Stored bits, top to bottom: <span class="mono">${bits.join("")}</span></div>`;
    } else v.innerHTML = "";
  }

  function stopWalk() { if (walkTimer) { clearInterval(walkTimer); walkTimer = null; } }

  $("#l-clear").addEventListener("click", () => { stopWalk(); bits.fill(0); render(); });
  $("#l-walk").addEventListener("click", () => {
    stopWalk(); let r = 0;
    const go = () => {
      ins = bitsOf(r); render(); r++;
      if (r >= 1 << n) stopWalk();
    };
    go(); walkTimer = setInterval(go, 900);
  });
  document.querySelectorAll("#l-size button").forEach((b) => b.addEventListener("click", () => { stopWalk(); setSize(+b.dataset.n); }));

  setSize(2);
})();

/* Simulations 02 and 03: a ripple-carry adder built from full adders.
   Timing model (the slides' model): full adder i answers one step after its carry in arrives,
   so its outputs s(i) and c(i+1) are known from step i + 1. Subtract mode inverts every bit of b
   and ties c(0) to '1'. */
function rippleAdder(cfg) {
  const P = cfg.prefix, SUB = cfg.mode === "sub";
  let N = 4, A = 0, B = 0, step = null, timer = null;      // step null: everything has settled
  const q = (s) => document.getElementById(`${P}-${s}`);
  const bit = (v, i) => (v >> i) & 1;
  const bitsOf = (v) => Array.from({ length: N }, (_, k) => bit(v, N - 1 - k)).join("");
  const ready = (i) => step === null || step >= i + 1;     // are full adder i's outputs known?

  function el(tag, attrs, parent, text) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (text !== undefined) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }

  function compute() {
    const mask = (1 << N) - 1, bin = SUB ? ~B & mask : B;
    const c = [SUB ? 1 : 0], s = [];
    for (let i = 0; i < N; i++) {
      const x = bit(A, i), y = bit(bin, i);
      s.push(x ^ y ^ c[i]);
      c.push((x & y) | (y & c[i]) | (x & c[i]));
    }
    return { bin, c, s, S: s.reduce((acc, v, i) => acc | (v << i), 0) };
  }

  function stopRipple() { if (timer) { clearInterval(timer); timer = null; } step = null; }
  function flip(which, i) { stopRipple(); if (which === "a") A ^= 1 << i; else B ^= 1 << i; render(); }

  function clickable(g, fn) {
    g.setAttribute("tabindex", 0);
    g.addEventListener("click", fn);
    g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fn(); } });
  }

  function drawChain(r) {
    const svg = q("svg"); svg.innerHTML = "";
    const narrow = (svg.parentElement.clientWidth || 900) < 600;          // phones: a tighter chain, so the digits stay readable
    const CW = N === 4 ? (narrow ? 132 : 160) : 120, BW = N === 4 && !narrow ? 46 : 40, ML = narrow ? 90 : 120, MR = 70;
    const COX = ML - 50;                                                  // where the fifth bit (cout) sits
    const W = ML + N * CW + MR, H = 330;
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    const X = (i) => ML + (N - 1 - i) * CW + CW / 2;
    const YIN = 56, YF0 = 140, YF1 = 220, YC = 180, YS = 272;
    const wire = (d, on, wait) => el("path", { d, class: "wire" + (on ? " on" : "") + (wait ? " wait" : "") }, svg);

    // Wires first, so boxes and value cells sit on top of them.
    for (let i = 0; i < N; i++) {
      wire(`M${X(i) - 24},${YIN + 20} V${YF0}`, bit(A, i));
      if (SUB) {   // b above its NOT gate, the inverted bit below it
        wire(`M${X(i) + 24},${YIN + 20} V92`, bit(B, i));
        wire(`M${X(i) + 24},116 V${YF0}`, bit(r.bin, i));
      } else wire(`M${X(i) + 24},${YIN + 20} V${YF0}`, bit(B, i));
      wire(`M${X(i)},${YF1} V${YS - 20}`, ready(i) && r.s[i], !ready(i));
    }
    for (let k = 1; k < N; k++) wire(`M${X(k - 1) - BW},${YC} H${X(k) + BW}`, ready(k - 1) && r.c[k], !ready(k - 1));
    wire(`M${X(0) + BW},${YC} H${X(0) + BW + 52}`, r.c[0]);
    wire(`M${X(N - 1) - BW},${YC} H${COX} V${YS - 20}`, ready(N - 1) && r.c[N], !ready(N - 1));

    const tag = (x, y, v) => {
      const g = el("g", { class: "tag" + (v === 1 ? " on" : "") }, svg);
      el("rect", { x: x - 13, y: y - 13, width: 26, height: 26, rx: 5 }, g);
      el("text", { x, y: y + 6, "text-anchor": "middle" }, g, v === null ? "?" : v);
    };
    const cell = (x, y, v, cls) => {
      const g = el("g", { class: cls }, svg);
      el("rect", { x: x - 20, y: y - 20, width: 40, height: 40, rx: 6 }, g);
      el("text", { x, y: y + 8, "text-anchor": "middle" }, g, v);
      return g;
    };

    for (let i = 0; i < N; i++) {
      // inputs: click to flip
      [["a", A, -24], ["b", B, 24]].forEach(([name, val, dx]) => {
        el("text", { x: X(i) + dx, y: 22, "text-anchor": "middle", class: "lbl" }, svg, `${name}(${i})`);
        const g = cell(X(i) + dx, YIN, bit(val, i), "inbit" + (bit(val, i) ? " on" : ""));
        clickable(g, () => flip(name, i));
      });
      if (SUB) {   // a NOT gate on the b wire, and the inverted bit that enters the full adder
        const x = X(i) + 24;
        el("path", { d: `M${x - 9},92 L${x + 9},92 L${x},108 Z`, class: "not" }, svg);
        el("circle", { cx: x, cy: 112, r: 4, class: "not" }, svg);
        el("text", { x: x + 10, y: 132, class: "inv" }, svg, bit(r.bin, i));
      }
      const g = el("g", { class: "fa" + (step !== null && step === i + 1 ? " busy" : "") }, svg);
      el("rect", { x: X(i) - BW, y: YF0, width: 2 * BW, height: YF1 - YF0, rx: 8 }, g);
      el("text", { x: X(i), y: (YF0 + YF1) / 2 + 7, "text-anchor": "middle" }, g, `fa${i}`);
      cell(X(i), YS, ready(i) ? r.s[i] : "?", "outbit" + (!ready(i) ? " wait" : r.s[i] ? " on" : ""));
      el("text", { x: X(i), y: YS + 42, "text-anchor": "middle", class: "lbl" }, svg, `s(${i})`);
    }
    for (let k = 1; k < N; k++) {
      const x = X(k - 1) - CW / 2;
      tag(x, YC - 22, ready(k - 1) ? r.c[k] : null);
      el("text", { x, y: YC + 30, "text-anchor": "middle", class: "lbl" }, svg, `c(${k})`);
    }
    tag(X(0) + BW + 26, YC - 22, r.c[0]);
    el("text", { x: X(0) + BW + 26, y: YC + 30, "text-anchor": "middle", class: "lbl" }, svg, "c(0)");
    const done = ready(N - 1);
    cell(COX, YS, done ? r.c[N] : "?", "outbit" + (!done ? " wait" : SUB ? " dropped" : r.c[N] ? " on" : ""));
    el("text", { x: COX, y: YS + 42, "text-anchor": "middle", class: "lbl" }, svg, SUB ? "dropped" : "cout");
  }

  function drawBoard(r) {
    const svg = q("board"), note = q("board-note");
    if (!svg) return;
    svg.innerHTML = "";
    if (N !== 4) {
      svg.style.display = "none";
      note.textContent = "The board runs adder4, which has 4 bits: pick 4 bits to see its switches and LEDs.";
      return;
    }
    svg.style.display = "";
    note.textContent = "SW3–SW0 = a, SW7–SW4 = b, LD4–LD0 = the 5-bit sum. On the real board the carry ripples in nanoseconds, far too fast to see.";
    svg.setAttribute("viewBox", "0 0 600 250");
    const x = (k) => 55 + k * 70;                 // k = 0 is SW7 / LD7, on the left as on the board
    const result = r.S | (r.c[N] << N);
    for (let k = 0; k < 8; k++) {
      const n = 7 - k, isA = n < 4, i = isA ? n : n - 4, on = bit(isA ? A : B, i);
      el("text", { x: x(k), y: 20, "text-anchor": "middle" }, svg, `SW${n}`);
      const g = el("g", { class: "sw" + (on ? " on" : "") }, svg);
      el("rect", { x: x(k) - 17, y: 32, width: 34, height: 64, rx: 5, class: "body" }, g);
      el("rect", { x: x(k) - 11, y: on ? 38 : 64, width: 22, height: 26, rx: 3, class: "knob" }, g);
      clickable(g, () => flip(isA ? "a" : "b", i));
      el("text", { x: x(k), y: 124, "text-anchor": "middle", class: "port" }, svg, `${isA ? "a" : "b"}(${i})`);
      const used = n <= 4;
      el("text", { x: x(k), y: 160, "text-anchor": "middle" }, svg, `LD${n}`);
      el("circle", { cx: x(k), cy: 190, r: 17, class: "led" + (used ? " used" : "") + (used && bit(result, n) ? " lit" : "") }, svg);
      el("text", { x: x(k), y: 238, "text-anchor": "middle", class: "port" }, svg, !used ? "–" : n === 4 ? "cout" : `s(${n})`);
    }
  }

  function render() {
    const r = compute(), done = ready(N - 1);
    drawChain(r); drawBoard(r);
    q("a").textContent = A; q("a-sub").textContent = bitsOf(A);
    q("b").textContent = B; q("b-sub").textContent = SUB ? `${bitsOf(B)}, inverted ${bitsOf(r.bin)}` : bitsOf(B);
    const sBits = Array.from({ length: N }, (_, k) => { const i = N - 1 - k; return ready(i) ? r.s[i] : "?"; }).join("");
    q("res").textContent = `${done ? r.c[N] : "?"} ${sBits}`;
    q("steps").textContent = `${step === null ? N : step} of ${N}`;

    const say = q("say");
    if (step !== null && step < N + 1) {
      if (step === 0) say.innerHTML = "Step 0: only c(0) is known. Every full adder waits for the carry from its right.";
      else {
        const i = step - 1;
        say.innerHTML = `Step ${step}: fa${i} has its carry in, so it answers: s(${i}) = <b>${r.s[i]}</b>, carry out = <b>${r.c[i + 1]}</b>.` +
          (step < N - 1 ? ` fa${step}–fa${N - 1} still wait.` : step < N ? ` fa${step} still waits.` : " The answer is complete.");
      }
    }
    if (!done) { q("res-sub").textContent = "not ready yet"; return; }
    if (!SUB) {
      q("res-sub").textContent = `= ${A + B}`;
      if (step === null) say.innerHTML = `${bitsOf(A)} + ${bitsOf(B)} = <b>${r.c[N]} ${bitsOf(r.S)}</b>: ${A} + ${B} = ${A + B}`;
    } else if (A >= B) {
      q("res-sub").textContent = `drop the fifth bit: ${A - B}`;
      if (step === null) say.innerHTML = `${A} − ${B}: ${bitsOf(A)} + ${bitsOf(r.bin)} + 1 = ${r.c[N]} ${bitsOf(r.S)}. Drop the fifth bit: <b>${bitsOf(r.S)} = ${A - B}</b>`;
    } else {
      q("res-sub").textContent = "a < b: negative";
      if (step === null) say.innerHTML = `${A} − ${B} is negative, and these 4 bits, <b>${bitsOf(r.S)}</b>, are how binary writes it. That comes later in the semester.`;
    }
  }

  function buildButtons() {
    const wbar = q("width");
    if (wbar) {
      wbar.innerHTML = "";
      [4, 8].forEach((n) => {
        const b = document.createElement("button");
        b.type = "button"; b.textContent = `${n} bits · ${n} full adders`; b.className = n === N ? "active" : "";
        b.addEventListener("click", () => { stopRipple(); N = n; A = 0; B = 0; buildButtons(); render(); });
        wbar.appendChild(b);
      });
    }
    const pbar = q("presets"); pbar.innerHTML = "";
    const all = (1 << N) - 1;
    const presets = SUB
      ? [["7 − 3", 7, 3], ["5 − 5", 5, 5], ["15 − 1", 15, 1], ["3 − 7", 3, 7]]
      : N === 4
        ? [["0011 + 0101", 3, 5], ["1111 + 0001", 15, 1], ["1111 + 1111", 15, 15]]
        : [["00000011 + 00000101", 3, 5], [`${bitsOf(all)} + ${bitsOf(1)}`, all, 1]];
    presets.forEach(([label, a, b]) => {
      const btn = document.createElement("button");
      btn.type = "button"; btn.textContent = label;
      btn.addEventListener("click", () => { stopRipple(); A = a; B = b; render(); });
      pbar.appendChild(btn);
    });
  }

  q("ripple").addEventListener("click", () => {
    stopRipple(); step = 0; render();
    timer = setInterval(() => {
      step++;
      if (step > N) stopRipple();
      render();
    }, 900);
  });
  const clear = q("clear");
  if (clear) clear.addEventListener("click", () => { stopRipple(); A = 0; B = 0; render(); });

  if (SUB) { A = 7; B = 3; }
  buildButtons(); render();
  let resizeT = null;
  window.addEventListener("resize", () => { clearTimeout(resizeT); resizeT = setTimeout(render, 150); });
  const det = q("svg").closest("details");
  if (det) det.addEventListener("toggle", render);     // the chain measures its width, so draw again once it is visible
}

rippleAdder({ prefix: "ad", mode: "add" });
rippleAdder({ prefix: "sb", mode: "sub" });
