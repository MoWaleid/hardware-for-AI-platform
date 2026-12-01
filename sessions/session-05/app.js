/* Session 05 interactive lab. Simulation 01: one byte read as unsigned and as signed;
   Simulation 02: a multiplication as one partial product per bit; Simulation 03: a decimal weight
   stored as an integer, multiplied and shifted back. Plain JavaScript, no dependencies. */
"use strict";

const $ = (s) => document.querySelector(s);
const num = (n) => n.toLocaleString("en-US").replace("-", "−");
const bin = (n, w) => n.toString(2).padStart(w, "0");

/* ==================== SIMULATION 01: ONE BYTE, TWO READINGS ==================== */
(function byte() {
  const bits = [1, 1, 1, 1, 1, 0, 1, 0];                  // 1111 1010
  const places = [128, 64, 32, 16, 8, 4, 2, 1];
  const grid = $("#b-bits");
  const buttons = bits.map((_, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.addEventListener("click", () => { bits[i] ^= 1; render(); });
    grid.appendChild(b);
    return b;
  });
  const labels = places.map(() => grid.appendChild(document.createElement("span")));

  function render() {
    const on = places.map((p, i) => ({ p, i })).filter((x) => bits[x.i]);
    const u = on.reduce((t, x) => t + x.p, 0), s = u - 256 * bits[0];
    buttons.forEach((b, i) => {
      b.textContent = bits[i];
      b.classList.toggle("one", bits[i] === 1);
      b.setAttribute("aria-label", `bit ${7 - i} is ${bits[i]}`);
    });
    labels.forEach((l, i) => {
      l.innerHTML = i ? places[i] : "128<br>or −128";
      l.classList.toggle("on", bits[i] === 1);
    });
    const sum = (signed) => (on.length ? on.map((x) => num(signed && x.i === 0 ? -128 : x.p)).join(" + ") : "0") + " =";
    $("#b-usum").textContent = sum(false);
    $("#b-ssum").textContent = sum(true);
    $("#b-uval").textContent = num(u);
    $("#b-sval").textContent = num(s);
    const byteText = bits.join("");
    $("#b-widen").innerHTML =
      `Widened to 9 bits:<br>unsigned adds a 0: <code><em>0</em> ${byteText}</code> is still <b>${num(u)}</b><br>` +
      `signed copies the sign bit: <code><em>${bits[0]}</em> ${byteText}</code> is still <b>${num(s)}</b>`;
  }
  render();
})();

/* ==================== SIMULATION 02: INSIDE A MULTIPLIER ==================== */
(function multiplier() {
  const WIDE = 8;
  // A row of the table: `digits` right-aligned after `shift` padding zeros.
  function row(label, digits, shift, value, cls = "") {
    const cells = [];
    for (let c = 0; c < WIDE - digits.length - shift; c++) cells.push("<td></td>");
    for (const d of digits) cells.push(`<td>${d}</td>`);
    for (let c = 0; c < shift; c++) cells.push('<td class="pad">0</td>');
    return `<tr class="${cls}"><td class="lab">${label}</td>${cells.join("")}<td class="dec">${value}</td></tr>`;
  }
  function render() {
    const a = +$("#m-a").value, b = +$("#m-b").value, p = a * b;
    let html = row("a", bin(a, 4), 0, a) + row("b", bin(b, 4), 0, b);
    for (let i = 0; i < 4; i++) {
      const bit = (b >> i) & 1;
      html += row(`bit ${i} of b = ${bit}`, bit ? bin(a, 4) : "0000", i, bit ? a << i : 0,
                  (i === 0 ? "line " : "") + (bit ? "" : "zero"));
    }
    html += row("sum", bin(p, WIDE), 0, p, "line sum");
    $("#m-table").innerHTML = html;
    $("#m-aout").textContent = a;
    $("#m-bout").textContent = b;
    const need = p.toString(2).length;
    $("#m-say").innerHTML = `<b>${a} × ${b} = ${p}</b>, which needs ${need} bit${need > 1 ? "s" : ""}. The hardware gives it 8.`;
  }
  ["#m-a", "#m-b"].forEach((s) => $(s).addEventListener("input", render));
  render();
})();

/* ==================== SIMULATION 03: A WEIGHT AS AN INTEGER ==================== */
(function fixedPoint() {
  const cell = (value, note, blue) => `<div><b${blue ? ' class="blue"' : ""}>${value}</b><small>${note}</small></div>`;
  const op = (text) => `<i>${text}</i>`;
  function render() {
    const w = +$("#f-w").value / 100, f = +$("#f-f").value, p = +$("#f-p").value;
    const scale = 2 ** f, raw = w * scale, q = Math.round(raw), back = q / scale;
    const product = q * p, out = Math.floor(product / scale), exact = w * p;
    $("#f-wout").textContent = w.toFixed(2);
    $("#f-fout").textContent = `${f} bits`;
    $("#f-pout").textContent = p;
    $("#f-store").innerHTML =
      cell(w.toFixed(2), "weight") + op(`× ${scale} →`) + cell(raw.toFixed(2), "scaled") + op("round →") +
      cell(q, "stored integer", true) + op(`÷ ${scale} →`) + cell(back.toFixed(4), "what it means");
    $("#f-use").innerHTML =
      cell(q, "stored weight", true) + op("×") + cell(p, "input") + op("=") + cell(num(product), "product") +
      op(`>> ${f} →`) + cell(out, "output", true);
    $("#f-say").innerHTML =
      `Weight error: <b>${Math.abs(w - back).toFixed(4)}</b>. In decimals, ${p} × ${w.toFixed(2)} = ${exact.toFixed(2)}; ` +
      `the hardware gives <b>${out}</b>. The shift rounds down.`;
  }
  ["#f-w", "#f-f", "#f-p"].forEach((s) => $(s).addEventListener("input", render));
  render();
})();
