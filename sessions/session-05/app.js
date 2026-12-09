/* Session 05 interactive lab. Simulation 01: one byte read as unsigned and as signed; Simulation 02: a multiplication
   as one partial product per bit; Simulation 03: a decimal weight stored as an integer, multiplied and shifted back.
   Built on motion-kit: state in signals, every number derived from them. */
"use strict";
const { html, h, signal, computed, Slider, NumberToken } = Motion;
const { Sim, Say, Figure, Big, num, bin, minus } = PF;

/* ==================== SIMULATION 01: ONE BYTE, TWO READINGS ==================== */
function byteSim() {
  const bits = signal([1, 1, 1, 1, 1, 0, 1, 0]);                       // 1111 1010
  const places = [128, 64, 32, 16, 8, 4, 2, 1];
  const unsigned = computed(() => places.reduce((t, p, i) => t + (bits()[i] ? p : 0), 0));
  const signedV = computed(() => unsigned() - 256 * bits()[0]);
  const flip = (i) => bits.update((b) => b.map((v, j) => (j === i ? v ^ 1 : v)));
  const sum = (isSigned) => () => {
    const terms = places.map((p, i) => (bits()[i] ? num(isSigned && i === 0 ? -128 : p) : null)).filter((t) => t !== null);
    return (terms.length ? terms.join(" + ") : "0") + " =";
  };
  const text = () => bits().join("");

  const grid = h("div", { class: "pf-bits" },
    ...places.map((_, i) => h("button", { type: "button", class: () => (bits()[i] ? "one" : ""),
      "aria-label": () => `bit ${7 - i} is ${bits()[i]}`, "@click": () => flip(i) }, () => bits()[i])),
    ...places.map((p, i) => h("span", { class: () => (bits()[i] ? "on" : "") }, i ? String(p) : html`128<br>or −128`)));
  const reading = (name, value, isSigned) => h("div", { class: "pf-reading" },
    h("span", {}, name), h("span", { class: "sum" }, sum(isSigned)), NumberToken({ value, format: num }));

  return Sim({
    id: "sim-b", eyebrow: "Simulation 01 · One Byte, Two Readings", title: "The same wires, two numbers",
    lede: "Tap a bit to flip it. The top bit counts +128 in one reading and −128 in the other.",
    children: [
      Figure([grid, reading("unsigned", unsigned, false), reading("signed", signedV, true)]),
      h("p", { class: "pf-widen", "aria-live": "polite" }, () => html`Widened to 9 bits:<br>unsigned adds a 0: <code><em>0</em> ${text()}</code> is still <b>${num(unsigned())}</b><br>signed copies the sign bit: <code><em>${bits()[0]}</em> ${text()}</code> is still <b>${num(signedV())}</b>`),
    ],
  });
}

/* ==================== SIMULATION 02: INSIDE A MULTIPLIER ==================== */
function multiplierSim() {
  const WIDE = 8;
  const a = signal(13), b = signal(11), product = computed(() => a() * b());
  const bitOf = (i) => (b() >> i) & 1;
  // One row of the table: `digits` right-aligned after `shift` padding zeros; the structure is built once.
  const row = ({ lab, digits, shift = 0, dec, cls = "", token = false }) => {
    const cells = Array.from({ length: WIDE }, (_, c) => h("td", { class: () => (c >= WIDE - shift ? "pad" : "") },
      () => { const d = digits(), at = c - (WIDE - shift - d.length); return c >= WIDE - shift ? "0" : at >= 0 ? d[at] : ""; }));
    return h("tr", { class: cls }, h("td", { class: "lab" }, lab), ...cells,
      h("td", { class: "dec" }, token ? NumberToken({ value: dec, format: num }) : () => num(dec())));
  };
  const rows = [
    row({ lab: "a", digits: () => bin(a(), 4), dec: a }),
    row({ lab: "b", digits: () => bin(b(), 4), dec: b }),
    ...[0, 1, 2, 3].map((i) => row({
      lab: () => `bit ${i} of b = ${bitOf(i)}`, digits: () => (bitOf(i) ? bin(a(), 4) : "0000"), shift: i,
      dec: () => (bitOf(i) ? a() << i : 0),
      cls: () => (i === 0 ? "line " : "") + (bitOf(i) ? "" : "zero") })),
    row({ lab: "sum", digits: () => bin(product(), WIDE), dec: product, cls: "line sum", token: true }),
  ];
  const need = () => product().toString(2).length;
  return Sim({
    id: "sim-m", eyebrow: "Simulation 02 · Inside a Multiplier", title: "One row for each bit",
    lede: "Each row is the first number AND one bit of the second, shifted. Find the largest result two 4-bit numbers can give.",
    children: [
      Figure(h("table", { class: "pf-mul" }, h("tbody", {}, ...rows))),
      Say(() => html`<b>${a()} × ${b()} = ${product()}</b>, which needs ${need()} bit${need() > 1 ? "s" : ""}. The hardware gives it 8.`),
      Big(Slider({ label: "a", min: 0, max: 15, step: 1, value: a })),
      Big(Slider({ label: "b", min: 0, max: 15, step: 1, value: b })),
    ],
  });
}

/* ==================== SIMULATION 03: A WEIGHT AS AN INTEGER ==================== */
function weightSim() {
  const w100 = signal(37), frac = signal(7), input = signal(200);
  const m = computed(() => {
    const w = w100() / 100, f = frac(), p = input(), scale = 2 ** f;
    const raw = w * scale, q = Math.round(raw), product = q * p;
    return { w, f, p, scale, raw, q, back: q / scale, product, out: Math.floor(product / scale), exact: w * p };
  });
  const cell = (value, note, hot) => h("div", {}, h("b", { class: hot ? "hot" : "" }, value), h("small", {}, note));
  const op = (t) => h("i", {}, t);
  const store = h("div", { class: "pf-chain" }, () => { const x = m(); return [
    cell(x.w.toFixed(2), "weight"), op(`× ${x.scale} →`), cell(x.raw.toFixed(2), "scaled"), op("round →"),
    cell(x.q, "stored integer", true), op(`÷ ${x.scale} →`), cell(x.back.toFixed(4), "what it means")]; });
  const use = h("div", { class: "pf-chain" }, () => { const x = m(); return [
    cell(x.q, "stored weight", true), op("×"), cell(x.p, "input"), op("="), cell(num(x.product), "product"),
    op(`>> ${x.f} →`), cell(x.out, "output", true)]; });
  return Sim({
    id: "sim-f", eyebrow: "Simulation 03 · A Weight as an Integer", title: "Where is the point?",
    lede: "Store a decimal weight as an integer, multiply, then shift back. Watch the error as you change the fraction bits.",
    children: [
      Figure([store, use]),
      Say(() => { const x = m(); return html`Weight error: <b>${Math.abs(x.w - x.back).toFixed(4)}</b>. In decimals, ${x.p} × ${x.w.toFixed(2)} = ${x.exact.toFixed(2)}; the hardware gives <b>${x.out}</b>. The shift rounds down.`; }),
      Big(Slider({ label: "weight", min: 0, max: 99, step: 1, value: w100, format: (v) => (v / 100).toFixed(2) })),
      Big(Slider({ label: "fraction", min: 4, max: 7, step: 1, value: frac, format: (v) => `${v} bits` })),
      Big(Slider({ label: "input", min: 0, max: 250, step: 10, value: input })),
    ],
  });
}

PF.start(() => PF.Page({
  root: "../../", sub: "Session 05 · Interactive Lab",
  nav: [{ id: "sim-b", label: "1. A Byte" }, { id: "sim-m", label: "2. A Multiplier" }, { id: "sim-f", label: "3. A Weight" }],
  hero: { eyebrow: "Session 05 · Interactive Lab", title: "Fixed-Point Arithmetic",
          lede: "The hardware designer decides what the bits mean, how many there are, and where the point sits." },
  footer: html`<span>Session 05</span>`,
  sims: [byteSim(), multiplierSim(), weightSim()],
}));
