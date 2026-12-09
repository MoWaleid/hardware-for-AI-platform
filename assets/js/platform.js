/* Shared pieces of every platform page, built on motion-kit (motion/motion.js must load first).
   A page is: Page({ ... }) mounted into #app. A simulation is a P.Sim section holding kit components and drawn figures.
   State lives in signals; every number on screen is derived from them. */
"use strict";
(function () {
  const { html, h, signal, effect, mount, Var } = Motion;
  const NS = "http://www.w3.org/2000/svg";
  const val = (v) => (typeof v === "function" ? v() : v);
  const P = { NS, val };

  /* ---- number formatting (a true minus sign everywhere) ---- */
  P.minus = (n) => String(n).replace("-", "−");
  P.num = (n) => n.toLocaleString("en-US").replace("-", "−");
  P.bin = (n, w) => n.toString(2).padStart(w, "0");
  P.signed = (v, d) => (v < 0 ? "−" : "+") + Math.abs(v).toFixed(d);     // +1.50 / −0.50
  P.fix = (v, d) => (v < 0 && Number(Math.abs(v).toFixed(d)) !== 0 ? "−" : "") + Math.abs(v).toFixed(d);

  /* An SVG element as a string, for figures drawn from state: mk("rect", {x: 1, ...}, "text"). */
  P.mk = (tag, attrs, text) =>
    `<${tag} ${Object.entries(attrs).map(([k, v]) => `${k}="${v}"`).join(" ")}>${text === undefined ? "" : text}</${tag}>`;

  /* ---- layout ---- */
  P.Sim = ({ id, eyebrow, title, lede, children = [] }) =>
    h("section", { class: "pf-sim", id },
      h("div", {},
        h("div", { class: "pf-eyebrow" }, eyebrow),
        h("h2", {}, title)),
      lede ? (lede instanceof HTMLElement ? lede : h("p", { class: "pf-lede" }, lede)) : null,
      ...children);

  /* A strip of readouts whose label, value and note are HTML (sub- and superscripts); each may be a function. */
  P.Stats = (items) => h("div", { class: "mk-stats" }, ...items.map((it) => h("div", { class: "mk-stat" },
    h("span", { class: "mk-stat-label", ".innerHTML": it.label }),
    h("span", { class: "mk-stat-value", style: { fontSize: it.size ? it.size + "px" : "" }, ".innerHTML": it.value }),
    h("span", { class: "mk-stat-sub", ".innerHTML": it.sub ?? "" }))));

  P.Say = (text) => h("p", { class: "pf-say", "aria-live": "polite" }, text);
  P.Note = (text) => h("p", { class: "pf-note" }, text);
  P.Figure = (children, cls = "") => h("div", { class: "pf-figure " + cls }, ...[].concat(children));
  P.Controls = (...kids) => h("div", { class: "pf-controls" }, ...kids);
  P.Btns = (...kids) => h("div", { class: "pf-btns" }, ...kids);
  P.Big = (slider) => h("div", { class: "pf-slider" }, slider);      // a slider sized for a phone and a projector

  /* A pressed/unpressed button (an input bit, a preset, a mode). on: signal or function. */
  P.Choice = ({ label, on, onClick, lg = false, title }) =>
    h("button", { type: "button", class: () => "mk-btn pf-choice" + (lg ? " lg" : "") + (val(on) ? " is-on" : ""),
                  "aria-pressed": () => String(!!val(on)), title: title ?? null, "@click": onClick }, label);

  /* A drawn figure: draw(width) returns { viewBox: "0 0 W H", body: "<svg markup>" }; it redraws when a signal it reads
     changes and when the figure's width changes (a phone turn, a window resize). */
  P.Svg = ({ draw, label, cls = "", onAct }) => {
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", "pf-svg " + cls);
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", label);
    const w = signal(0);
    new ResizeObserver(() => { const x = Math.round(svg.getBoundingClientRect().width); if (x && x !== w.peek()) w.set(x); }).observe(svg);
    effect(() => {
      const r = draw(w() || 900);
      svg.setAttribute("viewBox", r.viewBox);
      svg.innerHTML = r.body;
    });
    if (onAct) {                                         // clicks and Enter/Space on any [data-act] part
      const fire = (e) => { const t = e.target.closest("[data-act]"); if (t && svg.contains(t)) { e.preventDefault(); onAct(t.dataset.act, t.dataset); } };
      svg.addEventListener("click", fire);
      svg.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") fire(e); });
    }
    return svg;
  };

  /* A canvas that redraws when a signal read by draw(ctx, W, H) changes. Sharp on a high-density screen. */
  P.Canvas = ({ width, height, draw, label, cls = "pf-plot", fluid = false }) => {
    const c = document.createElement("canvas");
    c.className = cls; c.setAttribute("role", "img"); c.setAttribute("aria-label", label);
    const dpr = Math.max(1, Math.min(3, window.devicePixelRatio || 1));
    const ctx = c.getContext("2d");
    const wrap = h("div", { class: "pf-scroll" + (fluid ? " fluid" : "") }, c);
    const narrow = signal(false);                         // a fluid plot is redrawn smaller and taller on a phone, so its text keeps a readable size
    if (fluid) new ResizeObserver(() => { const x = wrap.getBoundingClientRect().width, n = x > 0 && x < 640; if (n !== narrow.peek()) narrow.set(n); }).observe(wrap);
    const fonts = signal(0);                              // the kit's fonts load on first use: draw again once they have
    Promise.all([document.fonts.load("600 13px 'MK Mono'"), document.fonts.load("700 14px 'MK Sans'")]).then(() => fonts.set(1));
    effect(() => {
      fonts();
      const W = narrow() ? 480 : width, H = narrow() ? Math.round(480 * height / width * 1.3) : height;
      c.width = W * dpr; c.height = H * dpr; c.style.aspectRatio = `${W} / ${H}`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H); draw(ctx, W, H);
    });
    return wrap;
  };

  /* ---- the page shell: top bar, hero, view, footer ---- */
  P.Page = ({ root = "", sub, nav = [], back = true, hero, sims, footer }) => {
    const links = nav.map((n) => html`<a href=${"#" + n.id}>${n.label}</a>`);
    if (back) links.push(html`<a href=${root || "./"}>&larr; All sessions</a>`);
    return html`
      <header class="pf-top">
        <a href=${root || "./"} aria-label="Hardware for AI home"><img src=${root + "motion/ieee-guc-logo.png"} alt="IEEE GUC Student Branch"></a>
        <div class="pf-brand">Hardware for AI<small>${sub}</small></div>
        <nav aria-label="This page">${links}</nav>
      </header>
      <div class="pf-view"><main class="pf-main">
        <section class="pf-hero">
          <div class="pf-eyebrow">${hero.eyebrow}</div>
          <h1>${hero.title}</h1>
          <p>${hero.lede}</p>
        </section>
        ${sims}
      </main></div>
      <footer class="pf-foot"><span>IEEE GUC Student Branch · Hardware for AI</span>${footer ?? ""}</footer>`;
  };

  P.start = (page) => {
    Motion.fonts("sans");                                   // one sans family for titles, text and math; code and the controls' labels stay monospace
    window.addEventListener("DOMContentLoaded", () => mount(page, "#app"));
    if (document.readyState !== "loading") mount(page, "#app");
  };

  P.Var = Var;
  window.PF = P;
})();
