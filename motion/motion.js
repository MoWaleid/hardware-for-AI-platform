/* motion-kit 2.2.0 @2f29191 (theme: ieee-guc). Generated: change motion-kit, then vendor. */
/* Theme: IEEE GUC Student Branch, Hardware for AI. Asset paths are relative to this file. */
window.DECK_THEME = {
  assetBase: new URL(".", document.currentScript.src).href,
  logo: "ieee-guc-logo.png",
  coverImage: "cover-chip.jpg",
  kicker: "IEEE GUC STUDENT BRANCH  ·  HARDWARE FOR AI",
  presenter: { name: "Eng. Muhammad Walid", role: "Head of Hardware for AI Committee" },
};

(function () {
"use strict";

/* ==== core/base.js ==== */
/* ---------------------------------------------------------------- core/base.js
   The Motion namespace, the engine's own URL (for theme assets), and the theme. */
const Motion = (window.Motion = window.Motion || {});
Motion.version = "2.2.0";
// prefers-reduced-motion: timelines jump to each state, pulses and draw-ons are skipped. Settable for tests.
Motion.reducedMotion = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
try { matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", (e) => { Motion.reducedMotion = e.matches; }); } catch (_) {}

const ENGINE_BASE = typeof __MOTION_BASE !== "undefined" ? __MOTION_BASE
  : (document.currentScript ? new URL(".", document.currentScript.src).href : location.href);
const THEME = Object.assign({ logo: null, coverImage: null, kicker: "", presenter: {}, assetBase: ENGINE_BASE },
                            window.MOTION_THEME || window.DECK_THEME || {});
const asset = (file) => (file ? new URL(file, THEME.assetBase).href : null);
const cssVar = (name, fallback) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;

Object.assign(Motion, { ENGINE_BASE, THEME, asset, cssVar });


/* ==== core/strict.js ==== */
/* ---------------------------------------------------------------- core/strict.js
   Fail-loud checks. Mistakes (an option name typo, a step that targets a missing element, a bad state
   key) throw at once with a "did you mean" hint, instead of rendering a silently wrong page.
   Motion.strict = false turns the checks off (not recommended). */
Motion.strict = true;

function editDistance(a, b) {
  a = a.toLowerCase(); b = b.toLowerCase();
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}
// The closest name, or "" when nothing is close enough to be a likely typo.
function didYouMean(name, options) {
  let best = "", bd = Infinity;
  for (const o of options) { const k = editDistance(String(name), String(o)); if (k < bd) { bd = k; best = o; } }
  return bd <= Math.max(2, Math.floor(String(name).length / 3)) ? best : "";
}
function failLoud(msg) {
  const err = new Error(`motion-kit: ${msg}`);
  try {                                              // a visible banner, so a broken page is never mistaken for a finished one
    if (document.body && !document.querySelector(".mk-fail")) {
      const b = document.createElement("div");
      b.className = "mk-fail"; b.setAttribute("role", "alert");
      b.textContent = err.message;
      document.body.appendChild(b);
    }
  } catch (_) { /* no DOM */ }
  throw err;
}
// Throw when `obj` has a key outside `allowed`.
function checkKeys(where, obj, allowed) {
  if (!Motion.strict || !obj || typeof obj !== "object") return;
  for (const k of Object.keys(obj)) {
    if (allowed.includes(k)) continue;
    const near = didYouMean(k, allowed);
    failLoud(`${where}: unknown option "${k}"${near ? ` (did you mean "${near}"?)` : ""}. Valid: ${allowed.join(", ")}`);
  }
}
const missing = (where, id, ids) => {
  const near = didYouMean(id, ids);
  failLoud(`${where}: no element "${id}"${near ? ` (did you mean "${near}"?)` : ""}`);
};

const STATE_KEYS = ["x", "y", "o", "s", "b", "c", "h", "a", "toggle"];
const PHASE_KEYS = ["d", "set", "ease", "pulse", "draw", "gap"];
// The shape of one phase; checked when the step is written, so the error points at the right line.
function checkPhase(ph, where) {
  if (!Motion.strict) return;
  if (!ph || typeof ph !== "object" || Array.isArray(ph)) failLoud(`${where}: a step takes phases made with P() or a move, got ${JSON.stringify(ph)}`);
  checkKeys(`${where} phase`, ph, PHASE_KEYS);
  if (typeof ph.d !== "number" || !(ph.d >= 0)) failLoud(`${where}: phase duration d must be a number ≥ 0, got ${JSON.stringify(ph.d)}`);
  for (const id in ph.set || {}) checkKeys(`${where} state of "${id}"`, ph.set[id], STATE_KEYS);
}
// Every id a timeline's steps touch must exist; checked once all elements are added (at layout).
function checkTimeline(s, label = "timeline") {
  if (!Motion.strict) return;
  const ids = Object.keys(s.nodes);
  s.steps.forEach((phases, i) => phases.forEach(ph => {
    const where = `${label} step ${i + 1}`;
    for (const id of [...Object.keys(ph.set || {}), ...(ph.pulse || []), ...(ph.draw || [])])
      if (!s.nodes[id]) missing(where, id, ids);
  }));
}

// Option checks for components: read the destructured first parameter of fn ({a, b = 1} = {}) and
// reject keys outside it. Components that accept ...rest are left alone.
function propNames(fn) {
  const src = Function.prototype.toString.call(fn);
  const open = src.indexOf("({");
  if (open < 0 || open > src.indexOf(")")) return null;
  let depth = 0, i = open + 1, start = open + 2, parts = [];
  for (; i < src.length; i++) {
    const ch = src[i];
    if ("{[(".includes(ch)) depth++;
    else if ("}])".includes(ch)) { depth--; if (depth === 0) { parts.push(src.slice(start, i)); break; } }
    else if (ch === "," && depth === 1) { parts.push(src.slice(start, i)); start = i + 1; }
    else if ((ch === '"' || ch === "'" || ch === "`")) { const q = ch; i++; while (i < src.length && src[i] !== q) { if (src[i] === "\\") i++; i++; } }
  }
  const names = [];
  for (let p of parts) {
    p = p.trim();
    if (!p) continue;
    if (p.startsWith("...")) return null;
    const m = /^([A-Za-z_$][\w$]*)/.exec(p);
    if (m) names.push(m[1]);
  }
  return names.length ? names : null;
}
function strictComponent(name, fn) {
  const allowed = propNames(fn);
  if (!allowed) return fn;
  const wrapped = function (props, ...rest) {
    if (props && typeof props === "object" && !Array.isArray(props) && !(props instanceof Node)) checkKeys(name, props, allowed);
    return fn.call(this, props, ...rest);
  };
  wrapped.props = allowed;
  return wrapped;
}
// Called once at the end of the bundle: wraps every capitalized export (Slider, Matrix, Schematic, ...).
function strictWrapAll() {
  for (const k of Object.keys(Motion))
    if (/^[A-Z]/.test(k) && typeof Motion[k] === "function" && !Motion[k].props) Motion[k] = strictComponent(k, Motion[k]);
}

// Role tokens (styles/defaults.css) for SVG and canvas widgets, which can't use var(): Motion.token("accent").
const TOKENS = ["surface", "surface-sunk", "ink", "ink-muted", "line", "accent", "accent-wash", "focus",
                "sig-active", "sig-hi", "sig-lo", "annotation", "text-small", "text-body", "text-large", "text-title"];
function token(name, el = document.documentElement) {
  if (!TOKENS.includes(name)) {
    const near = didYouMean(name, TOKENS);
    failLoud(`token: unknown token "${name}"${near ? ` (did you mean "${near}"?)` : ""}. Tokens: ${TOKENS.join(", ")}`);
  }
  return getComputedStyle(el).getPropertyValue("--mk-" + name).trim();
}

// Recolour a page at runtime with a palette (the same names as a theme.css): Motion.palette({accent: "#003C93",
// surface: "#FFFFFF"}). Unknown names throw; colours below the contrast floors are reported in the console.
const PALETTE = { surface: ["--mk-surface"], raised: ["--mk-surface-raised"], sunk: ["--mk-surface-sunk"],
                  ink: ["--ink", "--mk-ink"], muted: ["--muted", "--mk-ink-muted"], line: ["--mk-line"],
                  accent: ["--blue", "--mk-accent", "--mk-focus"], wash: ["--tint", "--mk-accent-wash"] };
function palette(p, el = document.documentElement) {
  checkKeys("palette", p, Object.keys(PALETTE));
  for (const k in p) PALETTE[k].forEach(v => el.style.setProperty(v, p[k]));   // role tokens too, so a sub-tree can differ
  const hex = (name) => { const d = document.createElement("i"); d.style.color = `var(${name})`; el.appendChild(d);
    const m = getComputedStyle(d).color.match(/[\d.]+/g).slice(0, 3).map(Number); d.remove(); return m; };
  const lum = (c) => { c = c.map(v => v / 255).map(v => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  const bg = lum(hex("--mk-surface")), ratio = (n) => { const l = lum(hex(n)); return (Math.max(l, bg) + 0.05) / (Math.min(l, bg) + 0.05); };
  const low = [["--muted", 7], ["--mk-line", 3], ["--blue", 4.5], ["--ink", 7]].filter(([n, min]) => ratio(n) < min)
    .map(([n, min]) => `${n} ${ratio(n).toFixed(1)}:1 (needs ${min}:1)`);
  if (low.length) console.warn(`motion-kit palette: low contrast on the surface: ${low.join(", ")}`);
  return low;
}

// Fonts by role, for a whole page or one element (an app, a slide, a panel): Motion.fonts("modern"),
// Motion.fonts({ heading: "sans" }, slideNode), Motion.fonts({ body: "IBM Plex Sans" }).
//   roles:   heading (titles, h1-h3, panel titles), body (text and controls), math (variables, matrix and
//            schematic labels), mono (code, numbers in cells)
//   values:  "sans" | "serif" | "mono" (the bundled fonts, which work offline), or any CSS family, which
//            falls back to the role's bundled font when it isn't installed (load it yourself with @font-face)
//   presets: textbook (serif headings and math, sans body: the default), modern (sans headings, serif math),
//            book (serif everywhere but code), sans (one sans family everywhere but code)
const FONT_STACKS = { sans: '"MK Sans", "Segoe UI", Arial, sans-serif', serif: '"MK Serif", Cambria, Georgia, serif',
                      mono: '"MK Mono", Consolas, "Cascadia Mono", monospace' };
const FONT_ROLES = { heading: "--mk-font-heading", body: "--font", math: "--mk-font-math", mono: "--font-mono" };
const FONT_PRESETS = {
  textbook: { heading: "serif", body: "sans", math: "serif", mono: "mono" },
  modern:   { heading: "sans",  body: "sans", math: "serif", mono: "mono" },
  book:     { heading: "serif", body: "serif", math: "serif", mono: "mono" },
  sans:     { heading: "sans",  body: "sans", math: "sans",  mono: "mono" },
};
function fonts(spec, el = document.documentElement) {
  if (typeof spec === "string") spec = { preset: spec };
  checkKeys("fonts", spec, ["preset", ...Object.keys(FONT_ROLES)]);
  if (spec.preset && !FONT_PRESETS[spec.preset]) {
    const near = didYouMean(spec.preset, Object.keys(FONT_PRESETS));
    failLoud(`fonts: unknown preset "${spec.preset}"${near ? ` (did you mean "${near}"?)` : ""}. Presets: ${Object.keys(FONT_PRESETS).join(", ")}`);
  }
  const roles = { ...(spec.preset ? FONT_PRESETS[spec.preset] : {}) };
  for (const k of Object.keys(FONT_ROLES)) if (spec[k] != null) roles[k] = spec[k];
  const stack = (role, v) => {
    if (FONT_STACKS[v]) return FONT_STACKS[v];
    if (typeof v !== "string" || !v.trim()) failLoud(`fonts: ${role} needs "sans", "serif", "mono" or a font family name`);
    const fallback = FONT_STACKS[FONT_PRESETS.textbook[role]];
    return /[,"']/.test(v) ? `${v}, ${fallback}` : `"${v.trim()}", ${fallback}`;   // a full stack is kept as given
  };
  for (const k in roles) el.style.setProperty(FONT_ROLES[k], stack(k, roles[k]));
  if ("body" in roles && el !== document.documentElement) el.style.fontFamily = "var(--font)";   // inherited text follows
  return roles;
}

Object.assign(Motion, { didYouMean, checkKeys, checkTimeline, token, tokens: TOKENS, palette, fonts,
                        fontPresets: Object.keys(FONT_PRESETS) });


/* ==== core/reactive.js ==== */
/* ---------------------------------------------------------------- core/reactive.js
   Fine-grained reactive state.
     const n = signal(0);  n() reads (and subscribes), n.set(1), n.update(v => v + 1), n.peek()
     const d = computed(() => n() * 2);
     effect(() => console.log(n()));          // re-runs when n changes; returns dispose()
     batch(() => { a.set(1); b.set(2); });   // one update for both
     const st = store({ items: [1, 2], user: { name: "W" } });  st.items.push(3) is reactive
   Ownership: effects created inside an effect / root are disposed with it; onCleanup(fn) runs then.

   How an update travels (push to mark, pull to compute), so readers never see a stale derived value and each
   effect runs at most once per change:
     1. set() marks its readers: an effect or computed that read it directly becomes DIRTY; whatever reads a
        computed only becomes CHECK ("a source might have changed"). Effects that got marked join a queue.
     2. The queue is flushed right away (or when the outermost batch ends). Before an effect runs, each
        computed it read is brought up to date, in order; it runs only if one of them really changed.
     3. A computed recomputes lazily, when read while not CLEAN, and marks its readers DIRTY only when its
        value changed, so `computed(() => n() % 2)` doesn't wake its readers when n goes 3 -> 5. */
let Listener = null, Owner = null, batchDepth = 0, flushing = false;
const CLEAN = 0, CHECK = 1, DIRTY = 2;
const queue = new Set();      // effects waiting to run, in the order they were marked
const LOOP_LIMIT = 100;       // runs of one effect within one flush before it counts as a loop

// Every reactive node: a signal's record, a computed, an effect or a root.
const node = (fields) => Object.assign({ observers: new Set(), sources: new Set(), children: [], cleanups: [],
                                          state: CLEAN, disposed: false, isComputed: false, runs: 0 }, fields);

function track(src) {
  if (Listener) { src.observers.add(Listener); Listener.sources.add(src); }
}

function mark(n, state) {
  if (n.state >= state) return;
  const was = n.state;
  n.state = state;
  if (!n.isComputed) queue.add(n);
  else if (was === CLEAN) for (const o of n.observers) mark(o, CHECK);
}

function flush() {
  if (batchDepth || flushing) return;
  flushing = true;
  const ran = [];
  try {
    while (queue.size) {
      const n = queue.values().next().value;
      queue.delete(n);
      if (n.runs === 0) ran.push(n);
      if (++n.runs > LOOP_LIMIT) throw new Error("motion-kit: effect loop (an effect keeps setting what it reads)");
      refresh(n);
    }
  } catch (e) {
    queue.clear();
    throw e;
  } finally {
    flushing = false;
    ran.forEach(n => { n.runs = 0; });
  }
}

// Bring a node up to date: settle the computeds it read, then re-run it only if one really changed.
function refresh(n) {
  if (n.disposed) return;
  if (n.state === CHECK) {
    for (const src of [...n.sources]) {
      if (src.isComputed) refresh(src);
      if (n.state === DIRTY) break;
    }
    if (n.state === CHECK) n.state = CLEAN;
  }
  if (n.state === DIRTY) (n.isComputed ? recompute(n) : runEffect(n));
}

function cleanupNode(n) {
  for (const src of n.sources) src.observers.delete(n);
  n.sources.clear();
  const children = n.children.splice(0);
  children.forEach(disposeNode);
  const fns = n.cleanups.splice(0);
  fns.forEach(f => { try { f(); } catch (e) { console.error(e); } });
}
function disposeNode(n) { cleanupNode(n); n.disposed = true; queue.delete(n); }

function runIn(n, fn) {
  const prevL = Listener, prevO = Owner;
  Listener = n; Owner = n;
  try { return fn(); } finally { Listener = prevL; Owner = prevO; }
}

function runEffect(n) {
  cleanupNode(n);
  n.state = CLEAN;                 // before fn: a set() inside it marks this effect again (and the loop check counts it)
  runIn(n, n.fn);
}

function recompute(c) {
  cleanupNode(c);
  c.state = CLEAN;
  const next = runIn(c, c.fn);
  if (c.init && c.equals && c.equals(c.value, next)) return;
  c.value = next; c.init = true;
  for (const o of c.observers) {
    o.state = DIRTY;
    if (!o.isComputed) queue.add(o);
  }
}

function signal(value, { equals = Object.is } = {}) {
  const s = node({});
  const read = () => { track(s); return value; };
  read.peek = () => value;
  read.set = (next) => {
    if (equals && equals(value, next)) return;
    value = next;
    for (const o of [...s.observers]) mark(o, DIRTY);
    flush();
  };
  read.update = (f) => read.set(f(value));
  read.__signal = true;
  return read;
}

function effect(fn) {
  const n = node({ fn, state: DIRTY });
  if (Owner) Owner.children.push(n);
  runEffect(n);
  flush();                         // run what its first run marked (outside a flush, nothing else would)
  return () => disposeNode(n);
}

// Lazy: computes when first read, and again when read after a source changed.
function computed(fn, { equals = Object.is } = {}) {
  const c = node({ fn, equals, isComputed: true, state: DIRTY, init: false, value: undefined });
  if (Owner) Owner.children.push(c);
  const read = () => { refresh(c); track(c); return c.value; };
  read.peek = () => { refresh(c); return c.value; };
  read.__signal = true;
  return read;
}

function batch(fn) {
  batchDepth++;
  try { return fn(); } finally {
    if (--batchDepth === 0) flush();
  }
}

function untrack(fn) { const prev = Listener; Listener = null; try { return fn(); } finally { Listener = prev; } }

// A root owns effects created inside fn; call the returned dispose() to stop them all.
function createRoot(fn) {
  const root = node({ fn: null });
  const prevO = Owner, prevL = Listener;
  Owner = root; Listener = null;
  let out;
  try { out = fn(() => disposeNode(root)); } finally { Owner = prevO; Listener = prevL; }
  return out;
}

function onCleanup(f) { if (Owner) Owner.cleanups.push(f); }

const isSignal = (v) => typeof v === "function" && v.__signal === true;

// Deep reactive object/array: every property read subscribes; writes and array mutations notify.
function store(target) {
  const cache = new WeakMap();
  const wrap = (obj) => {
    if (obj === null || typeof obj !== "object" || obj instanceof Node) return obj;
    if (cache.has(obj)) return cache.get(obj);
    const sigs = new Map();
    const sig = (k) => { if (!sigs.has(k)) sigs.set(k, signal(0, { equals: false })); return sigs.get(k); };
    const version = sig("__v");
    const proxy = new Proxy(obj, {
      get(t, k, r) {
        if (k === "__raw") return t;
        const v = Reflect.get(t, k, r);
        if (typeof k === "symbol") return v;
        if (Array.isArray(t) && typeof v === "function") { version(); return v.bind(proxy); }
        sig(k)(); version();
        return wrap(v);
      },
      set(t, k, v) {
        const old = t[k];
        const ok = Reflect.set(t, k, v && v.__raw ? v.__raw : v);
        if (old !== v || k === "length") batch(() => { sig(k).set(0); version.set(0); });
        return ok;
      },
      deleteProperty(t, k) {
        const ok = Reflect.deleteProperty(t, k);
        batch(() => { sig(k).set(0); version.set(0); });
        return ok;
      },
    });
    cache.set(obj, proxy);
    return proxy;
  };
  return wrap(target);
}

Object.assign(Motion, { signal, computed, effect, batch, untrack, createRoot, onCleanup, isSignal, store });


/* ==== motion/tween.js ==== */
/* ---------------------------------------------------------------- motion/tween.js
   Element state and how it is rendered.
   State per element: x, y (stage px), o (opacity), s (scale), b (blur px), a (anchor:
   'c' centre, 'l' left-centre, 'tl' top-left), c (extra classes), h (inner HTML). */
const EASE = "cubic-bezier(0.77, 0, 0.175, 1)";   // strong ease-in-out for travel; same as --mk-ease-in-out in defaults.css
const POP = "cubic-bezier(.34,1.45,.64,1)";       // slight overshoot for results appearing
const HIDDEN = { o: 0 };                           // "hidden at start": add(s, id, html, x, y, HIDDEN)
const VANISH = { o: 0, s: 0.4, b: 8 };             // how a value disappears into a result

function applyEl(n, st, animate, d, ease = EASE) {
  const reduced = Motion.reducedMotion;
  n.style.transition = reduced && animate              // reduced motion: positions, scale and blur jump; fades stay
    ? "opacity 150ms ease, color 150ms ease, background-color 150ms ease, border-color 150ms ease"
    : animate
    ? `left ${d}ms ${ease}, top ${d}ms ${ease}, opacity ${d}ms ease, transform ${d}ms ${ease}, ` +
      `filter ${d}ms ease, color ${d}ms ease, background-color ${d}ms ease, border-color ${d}ms ease`
    : "none";
  const tr = st.a === "l" ? "translate(0,-50%)" : st.a === "tl" ? "translate(0,0)" : "translate(-50%,-50%)";
  n.style.left = st.x + "px";
  n.style.top = st.y + "px";
  n.style.opacity = st.o;
  n.toggleAttribute("aria-hidden", st.o === 0);       // a part not on screen yet isn't read out (nor the answer early)
  n.style.transform = `${tr} scale(${st.s})`;
  n.style.filter = st.b ? `blur(${st.b}px)` : "none";
  n.className = `e ${n.dataset.base} ${st.c}`;
  if (n._h !== st.h) {
    n.innerHTML = st.h; n._h = st.h;
    if (n._svgSize) sizeSvg(n);
    if (animate && !reduced) n.animate([{ scale: 1.3 }, { scale: 1 }], { duration: 320, easing: "ease-out" });
  }
}

function pulse(n, d) {
  if (Motion.reducedMotion) return;
  const c = getComputedStyle(n).color, accent = cssVar("--blue", "#003C93");
  n.animate([{ scale: 1, color: c }, { scale: 1.28, color: accent, offset: 0.45 }, { scale: 1, color: c }],
            { duration: d, easing: "ease-in-out" });
}

function draw(n, d) {
  if (Motion.reducedMotion) return;
  for (const t of n.querySelectorAll("text"))
    t.animate([
      { strokeDashoffset: 600, strokeOpacity: 1, fillOpacity: 0 },
      { strokeDashoffset: 0, strokeOpacity: 1, fillOpacity: 0, offset: 0.65 },
      { strokeDashoffset: 0, strokeOpacity: 0, fillOpacity: 1 },
    ], { duration: d, easing: "ease-in-out" });
  for (const l of n.querySelectorAll("line, path"))
    l.animate([{ strokeDashoffset: 1600 }, { strokeDashoffset: 0 }], { duration: d, easing: "ease-in-out" });
}

// The state of every element of one timeline after k steps.
function stateAt(s, k) {
  const st = {};
  for (const id in s.init) st[id] = { ...s.init[id] };
  for (let i = 0; i < k; i++)
    for (const ph of s.steps[i])
      for (const id in ph.set) {
        if (!st[id]) throw new Error(`step ${i + 1} sets unknown element "${id}"`);
        st[id] = { ...st[id], ...ph.set[id] };
      }
  return st;
}

Object.assign(Motion, { EASE, POP, HIDDEN, VANISH, applyEl, pulse, draw, stateAt });


/* ==== motion/build.js ==== */
/* ---------------------------------------------------------------- motion/build.js
   Element builders. `s` is any timeline: a deck slide or a scene ({node, nodes, init, steps, layouts}). */

// add(s, id, html, x, y, {cls, css, o, s, b, a:'c'|'l'|'tl', w, h, c})
const ADD_KEYS = ["cls", "css", "o", "s", "b", "a", "w", "h", "c"];
function add(s, id, html, x, y, opt = {}) {
  if (s.nodes[id]) failLoud(`duplicate element id "${id}"`);
  checkKeys(`add("${id}")`, opt, ADD_KEYS);
  if (Motion.strict && opt.a && !["c", "l", "tl"].includes(opt.a)) failLoud(`add("${id}"): anchor a must be "c", "l" or "tl", got "${opt.a}"`);
  if (Motion.strict && (typeof x !== "number" || typeof y !== "number" || isNaN(x) || isNaN(y)))
    failLoud(`add("${id}"): x and y must be numbers, got ${JSON.stringify(x)}, ${JSON.stringify(y)}`);
  const n = document.createElement("div");
  n.dataset.base = opt.cls || "";
  n.dataset.id = id;                       // names the element in errors and in `motion.py review`
  n.className = `e ${n.dataset.base}`;      // positioned from the start, so layout can measure it
  if (opt.css) n.style.cssText = opt.css;
  n.innerHTML = html;
  n._h = html;
  if (opt.w) n.style.width = opt.w + "px";
  if (opt.h) n.style.height = opt.h + "px";
  s.node.appendChild(n);
  s.nodes[id] = n;
  s.init[id] = { x, y, o: opt.o ?? 1, s: opt.s ?? 1, b: opt.b ?? 0, a: opt.a || "c", c: opt.c || "", h: html };
  return n;
}

// A result that will pop out of its causes: starts hidden, small and blurred (see condense()).
const result = (s, id, html, x, y, opt = {}) => add(s, id, html, x, y, { ...opt, ...VANISH });

// An SVG text part whose outline can be drawn. Markup may use <tspan>.
function svgPart(s, id, markup, size, x, y, opt = {}) {
  const n = add(s, id, `<svg class="sv"><text font-size="${size}">${markup}</text></svg>`, x, y, opt);
  n._svgSize = size;
  return n;
}
function sizeSvg(n) {
  const svg = n.querySelector("svg"), t = svg.querySelector("text"), size = n._svgSize;
  t.setAttribute("x", 2); t.setAttribute("y", size * 1.0);
  const bb = t.getBBox();
  svg.setAttribute("width", Math.ceil(bb.width + 6));
  svg.setAttribute("height", Math.ceil(size * 1.35));
}
// Italic variable with a subscript, for svgPart markup: sub("x", 1)
const sub = (v, k) => `<tspan font-style="italic">${v}</tspan><tspan baseline-shift="-0.3em" font-size="66%">${k}</tspan>`;

// A full-stage SVG overlay of lines/paths (drawable). `inner` is SVG markup.
function lines(s, id, inner, opt = {}) {
  const w = s.width || 1600, h = s.height || 900;
  return add(s, id, `<svg class="lines" width="${w}" height="${h}" style="display:block">${inner}</svg>`, 0, 0,
             { ...opt, a: "tl" });
}

// A live zone: an interactive region (an app, a widget, sliders, buttons) placed on a slide or scene.
// Clicks, keys and drags inside it never step the deck. content: a Node, or f(el) that fills el
// (or returns a Node). Escape hands the keyboard back to the deck.
//   live(s, "sim", 800, 470, 900, 500, el => mount(() => html`${Slider({...})}`, el))
const LIVE_SEL = ".mk-live, input, select, textarea, button, a[href], label, [contenteditable], [tabindex]:not([tabindex='-1'])";
const isLive = (t) => !!(t && t.closest && t.closest(LIVE_SEL));
function live(s, id, x, y, w, h, content, opt = {}) {
  checkKeys(`live("${id}")`, opt, ["cls", "css", "o", "a"]);
  if (Motion.strict && !(w > 0 && h > 0)) failLoud(`live("${id}"): width and height must be positive numbers`);
  const n = add(s, id, "", x, y, { ...opt, w, h, cls: `mk-live ${opt.cls || ""}`.trim() });
  const r = typeof content === "function" ? content(n) : content;
  if (r instanceof Node) n.appendChild(r);
  else if (Motion.strict && content == null) failLoud(`live("${id}"): give it content (a Node or a function that fills the element)`);
  return n;
}

// Lay out elements left to right from x0 once fonts are ready (centres go into the initial state).
function inlineRow(s, ids, x0, y, gap) {
  s.layouts.push(() => {
    let cur = x0;
    for (const id of ids) {
      const n = s.nodes[id];
      if (n._svgSize) sizeSvg(n);
      const w = n.offsetWidth;
      s.init[id].x = cur + w / 2; s.init[id].y = y;
      cur += w + gap;
    }
  });
}

// A grid of square cells; f(r, c) returns {t: text, cls, o, c}. Ids are `${pre}${r}_${c}`.
function grid(s, pre, x0, y0, rows, cols, size, f = () => ({}), fontPx) {
  const fs = fontPx ?? Math.round(size * 0.42);
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const o = f(r, c) || {};
      add(s, `${pre}${r}_${c}`, o.t ?? "", x0 + size * (c + 0.5), y0 + size * (r + 0.5),
          { cls: "cell " + (o.cls || ""), w: size, h: size, o: o.o ?? 1, c: o.c || "",
            css: `font-size:${fs}px` });
    }
  return (r, c) => [x0 + size * (c + 0.5), y0 + size * (r + 0.5)];   // centre of cell (r, c)
}

// Run layouts (needs fonts) and size SVG text, for one timeline.
function layoutTimeline(s, i) {
  checkTimeline(s, typeof i === "number" ? `slide ${i + 1}` : "scene");
  for (const id in s.nodes) if (s.nodes[id]._svgSize) sizeSvg(s.nodes[id]);
  for (const f of s.layouts) f();
}

Object.assign(Motion, { add, result, svgPart, sizeSvg, sub, lines, inlineRow, grid, live, isLive });


/* ==== motion/moves.js ==== */
/* ---------------------------------------------------------------- motion/moves.js
   Steps and reusable moves. P(d, set, more) is one phase; step(s, ...phases) adds one click
   (arrays are flattened). Moves return phases, so they compose:
     step(s, show("a"), multiply({...}))
   morphNumber, flip and transition work on ordinary DOM (apps), outside timelines. */
const P = (d, set, more = {}) => ({ d, set, ...more });
function step(s, ...phases) {
  const flat = phases.flat(Infinity), where = `step ${s.steps.length + 1}`;
  flat.forEach(ph => checkPhase(ph, where));
  s.steps.push(flat);
}

const show = (ids, d = 450) => P(d, Object.fromEntries([].concat(ids).map(id => [id, { o: 1 }])));
const hide = (ids, d = 400) => P(d, Object.fromEntries([].concat(ids).map(id => [id, { o: 0 }])));
const pulseOn = (ids, d = 600) => P(d, {}, { pulse: [].concat(ids) });
// Draw SVG parts one after another (handwriting).
const drawIn = (ids, d = 170) => [].concat(ids).map(id => P(d, { [id]: { o: 1 } }, { draw: [id], gap: -40 }));
// Move an element (usually a hidden copy) to (x, y), fading it in.
const fly = (id, x, y, d = 700) => P(d, { [id]: { o: 1, x, y } });
// Shrink `from` elements into (x, y) and pop `into` (made with result()) out of them.
const condense = (from, into, x, y, d = 550) => [
  P(d, Object.fromEntries([].concat(from).map(id => [id, { ...VANISH, x, y }]))),
  P(d, { [into]: { o: 1, s: 1, b: 0 } }, { ease: POP }),
];
// a × b = product: pulse the sources, fly copies next to each other, show ×, condense into the product.
// srcA/srcB pulse; copyA/copyB are hidden copies; times is a hidden "×"; prod is a result().
// d scales the timing: 0.55 (default) is about 1.4s per product; d: 1 is the slower 2.5s of motion-kit < 2.2.
function multiply({ srcA, srcB, copyA, copyB, times, prod, x, y, gap = 64, d = 0.55 }) {
  return [
    pulseOn([srcA, srcB], 650 * d),
    P(750 * d, { [copyA]: { o: 1, x: x - gap, y }, [copyB]: { o: 1, x: x + gap, y } }),
    P(280 * d, { [times]: { o: 1 } }),
    P(600 * d, { [copyA]: { ...VANISH, x }, [copyB]: { ...VANISH, x }, [times]: { o: 0, s: 0.4 },
                 [prod]: { o: 1, s: 1, b: 0 } }, { ease: POP }),
  ];
}
// Sweep a window element over a list of positions, applying extra state at each stop.
const sweep = (win, stops, d = 260) => stops.map(st => P(d, { [win]: { x: st.x, y: st.y }, ...(st.set || {}) }));

/* ---- app-level motion (plain DOM) ---- */

// Tween an element's number from its current value to `to`, then pop. format(v) → text.
function morphNumber(el, to, { d = 500, format = (v) => String(Math.round(v)), from } = {}) {
  if (Motion.reducedMotion) d = 0;
  const now = performance.now(), continuous = now - (el._lastMorph || -1e9) < 200;   // a drag or typing burst
  el._lastMorph = now;
  if (continuous) d = 0;                                 // follow the input at once: no counting, no pop
  const start = from ?? parseFloat(el.dataset.value ?? el.textContent) ?? 0;
  const t0 = performance.now();
  el.dataset.value = to;
  if (el._morph) cancelAnimationFrame(el._morph);
  // in-between values use the precision of the end points, so 10 -> 13 counts 11, 12 (never 12.93)
  const places = (v) => { const m = String(v).match(/\.(\d+)$/); return m ? m[1].length : 0; };
  const p = Math.min(6, Math.max(places(start), places(to))), q = 10 ** p;
  const tick = (t) => {
    const k = Math.min(1, (t - t0) / d), e = 1 - Math.pow(1 - k, 3);
    el.textContent = format(Math.round((start + (to - start) * e) * q) / q);
    if (k < 1) el._morph = requestAnimationFrame(tick);
    else { el.textContent = format(to); el.animate([{ scale: 1 }, { scale: 1.06 }, { scale: 1 }], { duration: 160, easing: "cubic-bezier(0.23, 1, 0.32, 1)" }); }
  };
  if (isNaN(start) || d === 0) { if (el._morph) cancelAnimationFrame(el._morph); el.textContent = format(to); return; }
  el._morph = requestAnimationFrame(tick);
}

// FLIP: record children's boxes, run mutate(), then animate every child from its old box to its new one.
function flip(container, mutate, { d = 450, ease = EASE } = {}) {
  const before = new Map([...container.children].map(c => [c, c.getBoundingClientRect()]));
  mutate();
  for (const c of container.children) {
    const a = before.get(c), b = c.getBoundingClientRect();
    if (!a) { c.animate([{ opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1 }], { duration: d, easing: POP }); continue; }
    const dx = a.left - b.left, dy = a.top - b.top;
    if (dx || dy) c.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: "none" }], { duration: d, easing: ease });
  }
}

// Enter / exit transitions for any element. enter(el) on insert; await exit(el) before removing.
const transition = {
  enter(el, { d = 380, from = { opacity: 0, transform: "translateY(10px) scale(.98)" } } = {}) {
    return el.animate([from, { opacity: 1, transform: "none" }], { duration: d, easing: EASE }).finished;
  },
  exit(el, { d = 260, to = { opacity: 0, transform: "translateY(-6px) scale(.98)" } } = {}) {
    return el.animate([{ opacity: 1, transform: "none" }, to], { duration: d, easing: EASE, fill: "forwards" }).finished;
  },
};

Object.assign(Motion, { P, step, show, hide, pulseOn, drawIn, fly, condense, multiply, sweep,
                        morphNumber, flip, transition });


/* ==== motion/player.js ==== */
/* ---------------------------------------------------------------- motion/player.js
   A timeline player over one or more timelines (a deck's slides, or a scene's single timeline).
   One click plays one step; interrupting finishes the step at once; going back re-renders instantly.
   Each player keeps its own state and only touches animations inside its own root element. */
// interrupt: "finish" (decks, like PowerPoint: a click mid-step completes it) or "advance" (apps: complete it and go on)
function makePlayer(timelines, root, { onChange, interrupt = "finish" } = {}) {
  const p = { cur: { slide: 0, step: 0 }, live: {}, token: 0, playing: false };
  const listeners = [];
  const emit = () => { onChange && onChange(p.cur); listeners.forEach(f => f({ ...p.cur, playing: p.playing })); };

  p.renderInstant = () => {
    root.getAnimations({ subtree: true }).forEach(a => { try { a.finish(); } catch (_) { a.cancel(); } });
    const s = timelines[p.cur.slide];
    p.live = stateAt(s, p.cur.step);
    for (const id in p.live) applyEl(s.nodes[id], p.live[id], false, 0);
    timelines.forEach((x, i) => x.node.classList.toggle("on", i === p.cur.slide));
    emit();
  };

  const wait = ms => new Promise(r => setTimeout(r, ms));
  p.play = async () => {
    const s = timelines[p.cur.slide], tok = ++p.token;
    p.playing = true;
    emit();
    for (const ph of s.steps[p.cur.step - 1]) {
      if (tok !== p.token) return;
      const d = Motion.reducedMotion ? Math.min(ph.d, 150) : ph.d;   // reduced motion: short fades, no long moves
      for (const id in ph.set) {
        p.live[id] = { ...p.live[id], ...ph.set[id] };
        applyEl(s.nodes[id], p.live[id], d > 0, d, ph.ease);
      }
      (ph.pulse || []).forEach(id => pulse(s.nodes[id], d));
      (ph.draw || []).forEach(id => draw(s.nodes[id], d));
      if (d === 0) { void root.offsetWidth; continue; }
      await wait(Math.max(0, d + (ph.gap ?? 60)));
    }
    if (tok === p.token) { p.playing = false; emit(); }
  };

  p.next = () => {
    if (p.playing) {                                    // finish the current step at once
      p.token++; p.playing = false; p.renderInstant();
      if (interrupt !== "advance") return;
    }
    const s = timelines[p.cur.slide];
    if (p.cur.step < s.steps.length) { p.cur.step++; p.play(); }
    else if (p.cur.slide < timelines.length - 1) { p.cur.slide++; p.cur.step = 0; p.renderInstant(); }
  };
  p.prev = () => {
    p.token++; p.playing = false;
    if (p.cur.step > 0) p.cur.step--;
    else if (p.cur.slide > 0) { p.cur.slide--; p.cur.step = timelines[p.cur.slide].steps.length; }
    p.renderInstant();
  };
  p.show = (slide, step) => { p.token++; p.playing = false; p.cur = { slide, step }; p.renderInstant(); };
  p.on = (f) => { listeners.push(f); return () => listeners.splice(listeners.indexOf(f), 1); };
  return p;
}

Motion.makePlayer = makePlayer;


/* ==== motion/scene.js ==== */
/* ---------------------------------------------------------------- motion/scene.js
   Embeddable animated timelines for apps: any number per page, any size, no global keyboard.

     const sc = Motion.scene(document.querySelector("#demo"), { width: 800, height: 400 });
     sc.add("a", "2", 100, 200, { cls: "num" });
     sc.step(sc.show("b"));          // moves are available on the scene too
     sc.ready.then(() => sc.next()); // control: next, prev, goTo(k), play(), reset(), on("step", fn)
     sc.bind(stepSignal);            // or drive the step from app state (e.g. a slider)

   The stage keeps its design size (width x height) and scales to fit the container's width
   (fit: "width", default) or both dimensions (fit: "contain"), or stays at 1:1 (fit: "none"). */
function scene(container, opts = {}) {
  checkKeys("scene", opts, ["width", "height", "fit", "click", "maxScale"]);
  const { width = 800, height = 450, fit = "width", click = false, maxScale = 1 } = opts;
  if (typeof container === "string") {
    const sel = container;
    container = document.querySelector(sel);
    if (!container) failLoud(`scene: no element matches "${sel}"`);
  }
  container.classList.add("mk-scene");
  const stage = document.createElement("div");
  stage.className = "mk-stage";
  stage.style.width = width + "px";
  stage.style.height = height + "px";
  container.appendChild(stage);

  const tl = { node: stage, nodes: {}, init: {}, steps: [], layouts: [], width, height };
  const player = makePlayer([tl], stage, { interrupt: "advance" });   // a click mid-step finishes it and moves on

  const resize = () => {
    const cw = container.clientWidth || width, ch = container.clientHeight || height;
    const k = fit === "none" ? 1 : Math.min(maxScale, fit === "contain" ? Math.min(cw / width, ch / height) : cw / width);   // never blown past its design size by default
    stage.style.transform = `scale(${k})`;
    if (fit === "width") container.style.height = height * k + "px";
  };
  if (window.ResizeObserver) new ResizeObserver(resize).observe(container);
  resize();
  if (click) stage.addEventListener("click", (e) => { if (!isLive(e.target)) player.next(); });

  const sc = {
    node: stage, timeline: tl, player, width, height,
    add: (id, html, x, y, opt) => add(tl, id, html, x, y, opt),
    result: (id, html, x, y, opt) => result(tl, id, html, x, y, opt),
    svgPart: (id, markup, size, x, y, opt) => svgPart(tl, id, markup, size, x, y, opt),
    lines: (id, inner, opt) => lines(tl, id, inner, opt),
    live: (id, x, y, w, h, content, opt) => live(tl, id, x, y, w, h, content, opt),
    grid: (pre, x0, y0, rows, cols, size, f, fontPx) => grid(tl, pre, x0, y0, rows, cols, size, f, fontPx),
    inlineRow: (ids, x0, y, gap) => inlineRow(tl, ids, x0, y, gap),
    step: (...phases) => step(tl, ...phases),
    get steps() { return tl.steps.length; },
    get current() { return player.cur.step; },
    get playing() { return player.playing; },
    next: () => player.next(),
    prev: () => player.prev(),
    goTo: (k, { animate = false } = {}) => {
      k = Math.max(0, Math.min(tl.steps.length, k));
      if (animate && k === player.cur.step + 1) player.next();
      else player.show(0, k);
    },
    reset: () => player.show(0, 0),
    play: async ({ pause = 400 } = {}) => {            // play every remaining step in a row
      while (player.cur.step < tl.steps.length) {
        player.next();
        while (player.playing) await new Promise(r => setTimeout(r, 30));
        await new Promise(r => setTimeout(r, pause));
      }
    },
    on: (event, f) => (event === "step" ? player.on(f) : () => {}),
    bind: (sig, { animate = true } = {}) => effect(() => sc.goTo(sig(), { animate })),
    // moves, so a scene can be scripted without the globals
    P, show, hide, pulseOn, drawIn, fly, condense, multiply, sweep, sub,
  };
  // layout needs fonts; render the initial state once they are ready
  sc.ready = document.fonts.ready.then(() => { layoutTimeline(tl); player.show(0, 0); return sc; });
  return sc;
}

Motion.scene = scene;


/* ==== core/dom.js ==== */
/* ---------------------------------------------------------------- core/dom.js
   Views from tagged templates, with live bindings and no virtual DOM.

     const count = signal(0);
     const view = html`
       <button class="mk-btn" @click=${() => count.update(c => c + 1)}>+1</button>
       <span>${count}</span>                              <!-- signal or ()=>expr: live text -->
       <div class=${() => count() > 3 ? "big" : ""}       <!-- live attribute -->
            ?hidden=${() => count() === 0}                <!-- boolean attribute -->
            .value=${count} ref=${el => (box = el)}></div> <!-- property, element ref -->
       ${each(items, i => i.id, i => html`<li>${i.name}</li>`)}
       ${when(() => count() > 5, () => html`<b>many</b>`, () => html`<i>few</i>`)}`;
     mount(() => view, document.body);

   A template returns a DocumentFragment. Components are plain functions returning nodes. */
const tplCache = new WeakMap();
const MARK = "mk⁠";                        // marker that can't appear in normal markup

function compile(strings) {
  if (tplCache.has(strings)) return tplCache.get(strings);
  let src = "";
  strings.forEach((s, i) => {
    src += s;
    if (i < strings.length - 1) {
      // inside a tag (an attribute) or between tags (a child)?
      const open = src.lastIndexOf("<"), close = src.lastIndexOf(">");
      src += open > close ? `${MARK}${i}${MARK}` : `<!--${MARK}${i}-->`;
    }
  });
  const t = document.createElement("template");
  t.innerHTML = src;
  tplCache.set(strings, t);
  return t;
}

function html(strings, ...values) {
  const frag = compile(strings).content.cloneNode(true);
  const walker = document.createTreeWalker(frag, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_COMMENT);
  const todo = [];
  while (walker.nextNode()) todo.push(walker.currentNode);
  const re = new RegExp(`${MARK}(\\d+)${MARK}`);
  for (const node of todo) {
    if (node.nodeType === 8) {
      const m = node.data.match(new RegExp(`^${MARK}(\\d+)$`));
      if (m) bindChild(node, values[+m[1]]);
      continue;
    }
    for (const attr of [...node.attributes]) {
      const m = attr.value.match(re) || attr.name.match(re);
      if (!m) continue;
      const v = values[+m[1]], name = attr.name;
      node.removeAttribute(name);
      if (name[0] === "@") node.addEventListener(name.slice(1), v);
      else if (name[0] === ".") bindValue(v, x => { node[name.slice(1)] = x; });
      else if (name[0] === "?") bindValue(v, x => node.toggleAttribute(name.slice(1), !!x));
      else if (name === "ref") (typeof v === "function" ? v(node) : (v.current = node));
      else if (attr.value.replace(re, "") === "") bindValue(v, x => setAttr(node, name, x));
      else {                                   // mixed text and values in one attribute
        const parts = attr.value.split(new RegExp(`${MARK}(\\d+)${MARK}`));
        bindValue(() => parts.map((p, i) => (i % 2 ? read(values[+p]) : p)).join(""), x => node.setAttribute(name, x));
      }
    }
  }
  return frag;
}

const read = (v) => (typeof v === "function" ? v() : v);
function setAttr(el, name, v) {
  if (v === false || v == null) el.removeAttribute(name);
  else if (name === "style" && typeof v === "object") Object.assign(el.style, v);
  else el.setAttribute(name, v === true ? "" : v);
}
// A function (signal or thunk) becomes a live binding; anything else is set once.
function bindValue(v, apply) {
  if (typeof v === "function") effect(() => apply(v()));
  else apply(v);
}

// Turn any child value into nodes.
function toNodes(v) {
  if (v == null || v === false || v === true) return [];
  if (v instanceof Node) return v.nodeType === 11 ? [...v.childNodes] : [v];
  if (Array.isArray(v)) return v.flatMap(toNodes);
  return [document.createTextNode(String(v))];
}

// A child slot: a comment marker stays in place; content is inserted before it.
function bindChild(marker, v) {
  if (v && v.__each) return v.mountAt(marker);
  if (typeof v !== "function") { marker.before(...toNodes(v)); marker.remove(); return; }
  let current = [];
  effect(() => {
    const out = v();
    // text updates in place when possible (keeps focus and avoids flicker)
    if (current.length === 1 && current[0].nodeType === 3 && (typeof out === "string" || typeof out === "number")) {
      current[0].data = String(out); return;
    }
    let nodes;
    createRoot(dispose => { nodes = toNodes(out); onCleanup(dispose); });
    current.forEach(n => n.remove());
    marker.before(...nodes);
    current = nodes;
  });
}

// Keyed list: each(list, keyFn, render). list is a signal/thunk (or array). Nodes are kept per key.
function each(list, keyFn, render, { animate = false } = {}) {
  return {
    __each: true,
    mountAt(marker) {
      let byKey = new Map();
      effect(() => {
        const items = read(list) || [];
        const parent = marker.parentNode;
        const before = animate ? new Map([...byKey.values()].flatMap(e => e.nodes).filter(n => n.getBoundingClientRect)
          .map(n => [n, n.getBoundingClientRect()])) : null;
        const next = new Map();
        items.forEach((item, i) => {
          const k = keyFn ? keyFn(item, i) : i;
          let entry = byKey.get(k);
          if (!entry) {
            let nodes, dispose;
            untrack(() => createRoot(d => { dispose = d; nodes = toNodes(render(item, i)); }));
            entry = { nodes, dispose, fresh: true };
          }
          next.set(k, entry);
        });
        for (const [k, e] of byKey) if (!next.has(k)) { e.nodes.forEach(n => n.remove()); e.dispose(); }
        for (const e of next.values()) e.nodes.forEach(n => parent.insertBefore(n, marker));
        if (animate) for (const e of next.values()) for (const n of e.nodes) {
          if (!n.animate) continue;
          if (e.fresh) n.animate([{ opacity: 0, scale: 0.7 }, { opacity: 1, scale: 1 }], { duration: 380, easing: POP });
          else { const a = before.get(n), b = n.getBoundingClientRect();
            if (a && (a.left !== b.left || a.top !== b.top))
              n.animate([{ transform: `translate(${a.left - b.left}px,${a.top - b.top}px)` }, { transform: "none" }], { duration: 420, easing: EASE }); }
        }
        for (const e of next.values()) e.fresh = false;
        byKey = next;
      });
    },
  };
}

// Conditional content: when(cond, render, renderElse).
const when = (cond, yes, no = () => null) => {
  const c = computed(() => !!read(cond));
  return () => (c() ? yes() : no());
};

// h(tag, props, ...children): the same bindings without a template ("@x", ".x", "?x", "ref").
function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (k[0] === "@") el.addEventListener(k.slice(1), v);
    else if (k[0] === ".") bindValue(v, x => { el[k.slice(1)] = x; });
    else if (k[0] === "?") bindValue(v, x => el.toggleAttribute(k.slice(1), !!x));
    else if (k === "ref") v(el);
    else bindValue(v, x => setAttr(el, k, x));
  }
  for (const c of children) {
    if (typeof c === "function" || (c && c.__each)) { const m = document.createComment(""); el.appendChild(m); bindChild(m, c); }
    else el.append(...toNodes(c));
  }
  return el;
}

// Mount a component into a container (replacing its content). Returns dispose().
function mount(component, container) {
  if (typeof container === "string") container = document.querySelector(container);
  return createRoot(dispose => {
    container.replaceChildren(...toNodes(component()));
    return dispose;
  });
}

// Run fn after the element is in the document (next frame).
const onMount = (fn) => requestAnimationFrame(() => fn());

Object.assign(Motion, { html, h, each, when, mount, onMount, toNodes });


/* ==== core/router.js ==== */
/* ---------------------------------------------------------------- core/router.js
   Hash router (works from file:// and static hosting such as GitHub Pages).
     const app = router({ "/": Home, "/sim/:id": Sim, "*": NotFound }, { transition: true });
     mount(() => app.view, "#app");       // app.view re-renders on navigation
     navigate("/sim/2");  route()  →  { path, params }    links: <a href="#/sim/2">
   Components receive { params } and return nodes. */
const route = signal(parseHash());

function parseHash() {
  const raw = location.hash.replace(/^#/, "") || "/";
  return { path: raw.split("?")[0], query: Object.fromEntries(new URLSearchParams(raw.split("?")[1] || "")) };
}
window.addEventListener("hashchange", () => route.set(parseHash()));

function navigate(path) { location.hash = path.startsWith("#") ? path : "#" + path; }

function matchRoute(pattern, path) {
  if (pattern === "*") return {};
  const a = pattern.split("/").filter(Boolean), b = path.split("/").filter(Boolean);
  if (a.length !== b.length) return null;
  const params = {};
  for (let i = 0; i < a.length; i++) {
    if (a[i][0] === ":") params[a[i].slice(1)] = decodeURIComponent(b[i]);
    else if (a[i] !== b[i]) return null;
  }
  return params;
}

function router(routes, { transition: animate = true } = {}) {
  const entries = Object.entries(routes).sort(([a], [b]) => (a === "*") - (b === "*"));
  const current = computed(() => {
    const { path, query } = route();
    for (const [pattern, component] of entries) {
      const params = matchRoute(pattern, path);
      if (params) return { pattern, component, params, query, path };
    }
    return null;
  });
  const view = () => {
    const m = current();
    if (!m) return null;
    const nodes = toNodes(untrack(() => m.component({ params: m.params, query: m.query, path: m.path })));
    if (animate) queueMicrotask(() => nodes.forEach(n => n.animate && transition.enter(n)));
    return nodes;
  };
  return { view, current };
}

Object.assign(Motion, { route, navigate, router });


/* ==== ui/ui.js ==== */
/* ---------------------------------------------------------------- ui/ui.js
   Components: plain functions taking props and returning one element. Any prop may be a plain value,
   a signal, or a function (live). Value props of inputs are two-way: pass a signal and it stays in sync.
     const n = signal(3);
     mount(() => Stack({ children: [Slider({ label: "Inputs", min: 1, max: 9, value: n }),
                                    StatStrip({ items: [{ label: "MACs", value: () => n() * 2 }] })] }), "#app");
   Styles: ui/ui.css (classes start with mk-). Colours come from the theme. */
const val = (v) => (typeof v === "function" ? v() : v);
const asSignal = (v, init) => (isSignal(v) ? v : signal(v ?? init));
const one = (frag) => frag.firstElementChild;
const kids = (c) => toNodes(c ?? []);
let uid = 0;
const nextId = (p) => `${p}-${++uid}`;

function Button({ label, onClick, variant = "default", disabled = false, title } = {}) {
  return one(html`<button type="button" class=${"mk-btn mk-btn-" + variant} ?disabled=${disabled}
                   title=${title ?? ""} @click=${(e) => onClick && onClick(e)}>${label}</button>`);
}

function Toggle({ label, value } = {}) {
  const v = asSignal(value, false), id = nextId("tg");
  return one(html`<label class="mk-toggle" for=${id}>
    <input id=${id} type="checkbox" .checked=${v} @change=${(e) => v.set(e.target.checked)}>
    <span class="mk-switch" aria-hidden="true"></span><span>${label}</span></label>`);
}

// A maths variable in running text or labels, set like the figures: Var("z", 0) -> italic serif z with subscript 0.
// sub may be a signal or function (it stays live).
function Var(name, sub) {
  return one(html`<span class="mk-var">${name}${sub == null ? "" : html`<sub>${sub}</sub>`}</span>`);
}
function Slider({ label, min = 0, max = 100, step = 1, value, format = (x) => x } = {}) {
  const v = asSignal(value, min), id = nextId("sl");
  return one(html`<div class="mk-field mk-slider">
    <label for=${id}>${label}</label>
    <input id=${id} type="range" min=${min} max=${max} step=${step} .value=${() => String(v())}
           style=${() => `--pct:${max > min ? ((v() - min) / (max - min)) * 100 : 0}%`}
           @input=${(e) => v.set(+e.target.value)}>
    <output for=${id}>${() => format(v())}</output></div>`);
}

function NumberInput({ label, value, min, max, step = 1 } = {}) {
  const v = asSignal(value, 0), id = nextId("ni");
  return one(html`<div class="mk-field"><label for=${id}>${label}</label>
    <input id=${id} class="mk-input" type="number" min=${min ?? ""} max=${max ?? ""} step=${step}
           .value=${() => String(v())} @input=${(e) => { const x = parseFloat(e.target.value); if (!isNaN(x)) v.set(x); }}></div>`);
}

function Select({ label, value, options = [] } = {}) {
  const v = asSignal(value, options[0] && (options[0].value ?? options[0])), id = nextId("se");
  const opts = options.map(o => (typeof o === "object" ? o : { value: o, label: String(o) }));
  return one(html`<div class="mk-field"><label for=${id}>${label}</label>
    <select id=${id} class="mk-input" @change=${(e) => v.set(opts[e.target.selectedIndex].value)}>
      ${opts.map(o => html`<option ?selected=${() => v() === o.value}>${o.label}</option>`)}
    </select></div>`);
}

// Tabs({ tabs: [{ id, label, render }], value })
function Tabs({ tabs = [], value } = {}) {
  const v = asSignal(value, tabs[0] && tabs[0].id);
  return one(html`<div class="mk-tabs">
    <div class="mk-tablist" role="tablist">
      ${tabs.map(t => html`<button type="button" role="tab" class="mk-tab" aria-selected=${() => String(v() === t.id)}
                              @click=${() => v.set(t.id)}>${t.label}</button>`)}
    </div>
    <div class="mk-tabpanel" role="tabpanel">${() => {
      const t = tabs.find(x => x.id === v());
      const nodes = t ? toNodes(untrack(() => t.render())) : [];
      queueMicrotask(() => nodes.forEach(n => n.animate && transition.enter(n, { d: 260 })));
      return nodes;
    }}</div></div>`);
}

// Stepper({ scene }): previous / play / next / reset for a scene, with "step k of n".
// Stepper: the one stepping control. Drives a scene ({scene}) or any number signal ({value, max}).
// Back · Next (primary) · Play/Pause · Reset (quiet, last) · "step k of n". Back and Next stop at the ends.
// With {value, max, unit: "cell"} the counter reads positions 1-based: "cell 3 of 16".
// captions: one line per state, [before step 1, after step 1, ...] or (k) => text. It shows under the
// buttons and is what a screen reader hears at each step ("step 2 of 6: w₂·x₂ = −1"), so a scene teaches in
// words too, not only by motion.
function Stepper({ scene: sc, value, max, interval = 700, unit, labels = {}, captions } = {}) {
  if (!sc && !isSignal(value)) failLoud("Stepper: give it a scene, or a value signal and max");
  const k = sc ? signal(sc.current) : value;
  const ready = signal(0);                       // a scene may get its steps after the Stepper is made
  const total = () => (ready(), sc ? sc.steps : val(max));
  if (sc) { sc.on("step", e => k.set(e.step)); sc.ready.then(() => ready.set(1)); }
  const playing = signal(false);
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const next = () => (sc ? sc.next() : k.set(Math.min(total(), k() + 1)));
  const prev = () => (sc ? sc.prev() : k.set(Math.max(0, k() - 1)));
  const reset = () => { playing.set(false); sc ? sc.reset() : k.set(0); };
  const play = async () => {
    if (playing()) { playing.set(false); return; }
    if (k() >= total()) reset();
    playing.set(true);
    while (playing() && k() < total()) {
      next();
      if (sc) while (sc.playing) await wait(30);
      await wait(sc ? 400 : interval);
    }
    playing.set(false);
  };
  const count = () => (sc || !unit
    ? (k() ? `step ${k()} of ${total()}` : `${total()} steps`)
    : `${unit} ${k() + 1} of ${total() + 1}`);                     // value mode with a unit counts positions 1-based
  const caption = () => (captions ? (typeof captions === "function" ? captions(k()) : captions[k()]) || "" : "");
  const bar = html`<div class="mk-stepper" role="group" aria-label="Steps">
    ${Button({ label: labels.prev ?? "Back", onClick: () => { playing.set(false); prev(); }, disabled: () => k() <= 0 })}
    ${Button({ label: labels.next ?? "Next step", variant: "primary", onClick: () => { playing.set(false); next(); }, disabled: () => k() >= total() })}
    <button type="button" class="mk-btn mk-btn-default" aria-pressed=${() => String(playing())} @click=${play}>${() => (playing() ? (labels.pause ?? "Pause") : (labels.play ?? "Play"))}</button>
    ${Button({ label: labels.reset ?? "Reset", variant: "ghost", onClick: reset })}
    <span class="mk-stepcount" aria-live=${captions ? "off" : "polite"}>${count}</span></div>`;
  if (!captions) return one(bar);
  // one live region carries the count and the words, so each step is announced once
  return h("div", { class: "mk-stepper-wrap" }, one(bar),
    h("p", { class: "mk-stepcaption", "aria-live": "polite" },
      h("span", { class: "mk-visually-hidden" }, () => count() + ": "), caption));
}

/* ---- layout ---- */
const Stack = ({ gap = 16, children } = {}) => h("div", { class: "mk-stack", style: { gap: gap + "px" } }, ...kids(children));
const Row = ({ gap = 12, align = "center", wrap = true, children } = {}) =>
  h("div", { class: "mk-row", style: { gap: gap + "px", alignItems: align, flexWrap: wrap ? "wrap" : "nowrap" } }, ...kids(children));
// cols: fixed columns that fall to one column on a phone (pass collapse: false to keep them, e.g. a small
// grid of swatches); min: as many columns of at least `min` px as fit.
const Grid = ({ cols = 2, min, gap = 16, collapse = true, children } = {}) =>
  h("div", { class: "mk-grid" + (collapse && !min ? " mk-grid-collapse" : ""),
             style: { gap: gap + "px", gridTemplateColumns: min ? `repeat(auto-fit, minmax(min(${min}px, 100%), 1fr))` : `repeat(${cols}, minmax(0, 1fr))` } },
    ...kids(children));
function Panel({ title, children, accent = true, level = 2 } = {}) {
  return h("section", { class: "mk-panel" + (accent ? " mk-panel-accent" : "") },
    title ? h("h" + Math.max(2, Math.min(6, level)), { class: "mk-panel-title" }, title) : null, ...kids(children));
}
const Split = ({ left, right, ratio = "1fr 1fr", gap = 24 } = {}) =>
  h("div", { class: "mk-split", style: { gridTemplateColumns: ratio, gap: gap + "px" } },
    h("div", {}, ...kids(left)), h("div", {}, ...kids(right)));

/* ---- overlays ---- */
// Modal({ open: signal, title, children }) — Escape or the backdrop closes it.
function Modal({ open, title, children } = {}) {
  const o = asSignal(open, false);
  const el = one(html`<div class="mk-modal" ?hidden=${() => !o()} @click=${(e) => { if (e.target === el) o.set(false); }}>
    <div class="mk-dialog" role="dialog" aria-modal="true">
      <div class="mk-dialog-head"><h3>${title}</h3>
        <button type="button" class="mk-close" aria-label="Close" @click=${() => o.set(false)}>×</button></div>
      <div class="mk-dialog-body"></div></div></div>`);
  el.querySelector(".mk-dialog-body").append(...kids(children));
  document.addEventListener("keydown", e => { if (e.key === "Escape" && o()) o.set(false); });
  effect(() => { if (o()) queueMicrotask(() => transition.enter(el.querySelector(".mk-dialog"))); });
  return el;
}

function toast(message, { d = 2600 } = {}) {
  let box = document.querySelector(".mk-toasts");
  if (!box) { box = h("div", { class: "mk-toasts", role: "status" }); document.body.appendChild(box); }
  const t = h("div", { class: "mk-toast" }, message);
  box.appendChild(t);
  transition.enter(t);
  setTimeout(async () => { await transition.exit(t); t.remove(); }, d);
  return t;
}

/* ---- data display ---- */
// Table({ columns: [{ key, label, format }], rows })  rows: array, signal or function
function Table({ columns = [], rows = [] } = {}) {
  return one(html`<table class="mk-table">
    <thead><tr>${columns.map(c => html`<th>${c.label ?? c.key}</th>`)}</tr></thead>
    <tbody>${() => (val(rows) || []).map(r => html`<tr>${columns.map(c =>
      html`<td>${c.format ? c.format(r[c.key], r) : r[c.key]}</td>`)}</tr>`)}</tbody></table>`);
}

// StatStrip({ items: [{ label, value, sub }] }) — numeric values morph when they change.
function StatStrip({ items = [] } = {}) {
  return one(html`<div class="mk-stats">${items.map(it => html`<div class="mk-stat">
    <span class="mk-stat-label">${it.label}</span>
    ${NumberToken({ value: it.value, format: it.format, cls: "mk-stat-value" })}
    ${it.sub ? html`<span class="mk-stat-sub">${it.sub}</span>` : null}</div>`)}</div>`);
}

function CodeBlock({ code = "", label } = {}) {
  return one(html`<figure class="mk-code">${label ? html`<figcaption>${label}</figcaption>` : null}
    <pre><code>${code}</code></pre></figure>`);
}

/* Practice({ questions }): the short check at the end of a sim. Each question asks for a NEW case (not a
   repeat of what was shown) and is graded against the model, never a hand-typed key:
     { ask: "text" | () => text,  answer: () => number,  tol = 0.01,  unit,
       wrong: [{ value: () => number, why: "the misconception behind this answer" }],
       hint: "shown after two misses" }
   A wrong answer that matches a known misconception gets that explanation; any other gets "not yet". */
const parseAnswer = (s) => {
  s = String(s).trim().replace(/−/g, "-").replace(",", ".");     // accept a true minus and a decimal comma
  const x = Number(s);
  return s !== "" && Number.isFinite(x) ? x : null;
};
function Practice({ questions = [], title = "Check yourself" } = {}) {
  const list = h("ol", { class: "mk-practice-list" });
  questions.forEach((q, i) => {
    const id = nextId("pq"), tol = q.tol ?? 0.01, misses = signal(0), verdict = signal(null);
    const near = (a, b) => Math.abs(a - b) <= tol;
    const input = h("input", { id, class: "mk-practice-input", type: "text", inputmode: "decimal", autocomplete: "off",
                               "aria-describedby": id + "-fb" });
    const check = () => {
      const x = parseAnswer(input.value);
      if (x === null) { verdict.set({ kind: "bad", text: "Type a number, for example 2.5 or −1." }); return; }
      if (near(x, q.answer())) { verdict.set({ kind: "right", text: `Right: ${fmtNum(q.answer())}${q.unit ? " " + q.unit : ""}.` }); return; }
      misses.set(misses.peek() + 1);
      const known = (q.wrong || []).find(w => near(x, w.value()));
      verdict.set({ kind: "wrong", text: known ? `Not quite. ${known.why}` : "Not yet. Check each term once more." });
    };
    input.addEventListener("keydown", (e) => { if (e.key === "Enter") check(); });
    list.appendChild(h("li", { class: "mk-practice-q" },
      h("label", { for: id, class: "mk-practice-ask" }, () => val(q.ask)),
      h("div", { class: "mk-practice-row" }, input, Button({ label: "Check", onClick: check })),
      h("p", { id: id + "-fb", class: () => "mk-practice-fb" + (verdict() ? " mk-practice-" + verdict().kind : ""), "aria-live": "polite" },
        () => (verdict() ? verdict().text : "")),
      h("p", { class: "mk-practice-hint", hidden: () => !(q.hint && misses() >= 2 && verdict() && verdict().kind !== "right") },
        () => (q.hint ? "Hint: " + val(q.hint) : ""))));
  });
  return Panel({ title, children: list });
}

Object.assign(Motion, { Var, Button, Toggle, Slider, NumberInput, Select, Tabs, Stepper, Stack, Row, Grid, Panel, Split,
                        Modal, toast, Table, StatStrip, CodeBlock, Practice });


/* ==== viz/viz.js ==== */
/* ---------------------------------------------------------------- viz/viz.js
   Explanation widgets for apps. Data props take signals (or plain values / functions); the widget
   re-renders and animates when they change.
     const W = signal([[0.5, -1, 2], [1, 0, -0.5]]), row = signal(0);
     Matrix({ data: W, label: "W", highlightRow: row, editable: true })
     CellGrid({ data: img, shade: v => `rgb(${255 - v},${255 - v},${255 - v})`, window: win })
     NumberToken({ value: () => macs() })        Chart({ data: series, kind: "line" }) */
const fmtNum = (v) => (typeof v === "number" ? (Math.round(v * 100) / 100).toString().replace("-", "−") : String(v));

// A number that tweens to each new value (and pops). value: signal/function/number.
function NumberToken({ value, format = fmtNum, cls = "mk-token", d = 450 } = {}) {
  const el = document.createElement("span");
  el.className = cls;
  if (/\bmk-result\b/.test(cls)) { el.setAttribute("aria-live", "polite"); el.setAttribute("aria-atomic", "true"); }   // answers are announced
  let first = true;
  effect(() => {
    const v = val(value);
    if (typeof v !== "number") { el.textContent = v ?? ""; return; }
    if (first) { el.textContent = format(v); el.dataset.value = v; first = false; }
    else morphNumber(el, v, { d, format });
  });
  return el;
}

// Matrix({ data, label, editable, highlightRow, highlightCol, highlightCell, onEdit, cell, format })
function Matrix({ data, label, editable = false, highlightRow, highlightCol, highlightCell, onEdit,
                  cell = 56, format = fmtNum } = {}) {
  const d = isSignal(data) ? data : signal(val(data));
  const wrap = h("div", { class: "mk-matrix-wrap" });
  if (label) wrap.appendChild(h("div", { class: "mk-matrix-label" }, label));
  const body = h("div", { class: "mk-matrix" });
  wrap.appendChild(body);
  const note = h("div", { class: "mk-matrix-note", role: "status" });     // "needs a number" after a bad entry
  if (editable) wrap.appendChild(note);
  let shape = "", cells = [], noteTimer = 0;
  // An input has no width of its own content (the browser gives it ~20 characters), so editable columns are
  // sized to their longest value in `ch` of the mono cell font: every cell in a column shares one width, and
  // a column grows while you type a longer number.
  const fitColumns = (rows) => {
    if (!editable) return;
    const cols = rows[0] ? rows[0].length : 0;
    for (let c = 0; c < cols; c++) {
      const len = Math.max(3, ...rows.map((row, r) => (document.activeElement === cells[r][c] ? cells[r][c].value : String(row[c])).length));
      rows.forEach((_, r) => { cells[r][c].style.width = `max(${cell}px, ${len + 1.5}ch)`; });
    }
  };
  const say = (t) => { note.textContent = t; clearTimeout(noteTimer); if (t) noteTimer = setTimeout(() => (note.textContent = ""), 2600); };
  const parse = (s) => { s = String(s).trim(); const x = Number(s); return s !== "" && Number.isFinite(x) ? x : null; };
  const commit = (r, c, x) => {
    const cur = untrack(() => d());
    if (cur[r][c] === x) return;
    const next = cur.map(rr => rr.slice()); next[r][c] = x;
    d.set(next); onEdit && onEdit(r, c, x);
  };
  effect(() => {
    const rows = d() || [];
    const cols = rows[0] ? rows[0].length : 0;
    if (`${rows.length}x${cols}` !== shape) {             // build once per shape; edits update cells in place,
      shape = `${rows.length}x${cols}`;                  // so the cell being typed in keeps its focus
      body.style.gridTemplateColumns = `repeat(${cols}, minmax(${cell}px, max-content))`;
      cells = rows.map((row, r) => row.map((_, c) => {
        const hot = () => val(highlightRow) === r || val(highlightCol) === c ||
                          (val(highlightCell) && val(highlightCell)[0] === r && val(highlightCell)[1] === c);
        if (!editable) return h("div", { class: () => "mk-mcell" + (hot() ? " mk-hot" : ""), style: { height: cell * 0.75 + "px" } });
        return h("input", { class: () => "mk-mcell" + (hot() ? " mk-hot" : ""), type: "number", step: "any",
          "aria-label": `${label || "matrix"} row ${r + 1}, column ${c + 1}`, style: { height: cell * 0.75 + "px" },
          "@input": (e) => {                                 // the result follows while typing
            const x = parse(e.target.value);
            e.target.setAttribute("aria-invalid", x === null ? "true" : "false");
            if (x !== null) { say(""); commit(r, c, x); }
            fitColumns(untrack(() => d()));
          },
          "@change": (e) => {                                // leaving a bad entry puts the last good value back
            const x = parse(e.target.value);
            if (x !== null) { commit(r, c, x); return; }
            e.target.value = String(untrack(() => d())[r][c]);
            e.target.setAttribute("aria-invalid", "false");
            say(`${label || "This cell"} row ${r + 1}, column ${c + 1} needs a number; it is back to ${fmtNum(untrack(() => d())[r][c])}.`);
          } });
      }));
      body.replaceChildren(...cells.flat());
    }
    rows.forEach((row, r) => row.forEach((x, c) => {
      const el = cells[r][c];
      if (!editable) el.textContent = format(x);
      else if (document.activeElement !== el) el.value = String(x);
    }));
    fitColumns(rows);
  });
  return wrap;
}

// Moves an element with transform. The first placement snaps (no slide in from 0,0); later ones use the CSS transition.
function placeAt(el, transform, snap) {
  if (!snap) { el.style.transform = transform; return; }
  el.style.transition = "none";
  el.style.transform = transform;
  el.getBoundingClientRect();   // commit the snapped position before the transition comes back
  el.style.transition = "";
}

// CellGrid({ data, size, shade, showValues, window: {r, c, h, w}, onCellClick })
function CellGrid({ data, size = 32, shade, showValues = false, window: win, onCellClick, format = fmtNum } = {}) {
  const box = h("div", { class: "mk-cellgrid", role: "img",
    "aria-label": () => { const g = val(data) || []; return `${g.length} by ${(g[0] || []).length} grid` +
      (showValues ? `: ${g.map(r => r.map(fmtNum).join(" ")).join("; ")}` : ""); } });
  const cells = h("div", { class: "mk-cells" });
  const frame = h("div", { class: "mk-window" });
  box.append(cells, frame);
  effect(() => {
    const rows = val(data) || [];
    const cols = rows[0] ? rows[0].length : 0;
    cells.style.gridTemplateColumns = `repeat(${cols}, ${size}px)`;
    cells.replaceChildren(...rows.flatMap((row, r) => row.map((v, c) => {
      const bg = shade ? shade(v, r, c) : null;
      const dark = typeof v === "number" && shade && v > 140;
      return h("div", { class: "mk-gcell", style: { width: size + "px", height: size + "px", background: bg || "",
        color: dark ? "#fff" : "", fontSize: Math.round(size * 0.34) + "px" },
        "@click": () => onCellClick && onCellClick(r, c) }, showValues ? format(v) : "");
    })));
  });
  let placed = false;
  effect(() => {
    const w = val(win);
    if (!w) { frame.style.opacity = 0; return; }
    Object.assign(frame.style, { opacity: 1, width: (w.w ?? 3) * size + "px", height: (w.h ?? 3) * size + "px" });
    placeAt(frame, `translate(${w.c * size}px, ${w.r * size}px)`, !placed);
    placed = true;
  });
  return box;
}

// Equation({ markup, size, draw }) — SVG text drawn as an outline, then filled. Use sub("x", 1).
function Equation({ markup, size = 32, draw: drawIt = true } = {}) {
  const wrap = h("span", { class: "mk-eq" });
  wrap.innerHTML = `<svg class="sv" overflow="visible"><text font-size="${size}" x="2" y="${size}">${val(markup)}</text></svg>`;
  requestAnimationFrame(() => {
    const svg = wrap.firstChild, t = svg.firstChild, bb = t.getBBox();
    svg.setAttribute("width", Math.ceil(bb.width + 6)); svg.setAttribute("height", Math.ceil(size * 1.35));
    if (drawIt) draw(wrap, 900);
  });
  return wrap;
}

// Network({ layers: [3, 4, 2], width, height, highlight: {layer, node}, labels }) — wires draw in.
function Network({ layers = [3, 4, 2], width = 420, height = 240, highlight, labels } = {}) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", `0 0 ${width} ${height}`); svg.setAttribute("class", "mk-network lines");
  svg.setAttribute("role", "img"); svg.setAttribute("aria-label", `Network with layers of ${layers.join(", ")} neurons`);
  svg.style.width = "100%"; svg.style.maxWidth = width + "px";
  const pos = layers.map((n, l) => Array.from({ length: n }, (_, i) =>
    [30 + (width - 60) * (layers.length === 1 ? 0.5 : l / (layers.length - 1)), (height / (n + 1)) * (i + 1)]));
  const mk = (tag, attrs) => { const e = document.createElementNS(ns, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); svg.appendChild(e); return e; };
  for (let l = 0; l < layers.length - 1; l++)
    for (const [x1, y1] of pos[l]) for (const [x2, y2] of pos[l + 1])
      mk("line", { x1, y1, x2, y2, class: "mk-wire", "data-l": l + 1, "data-i": pos[l + 1].findIndex(p => p[1] === y2) });
  const nodes = pos.map((col, l) => col.map(([cx, cy], i) => mk("circle", { cx, cy, r: 13, class: "mk-node", "data-l": l, "data-i": i })));
  if (labels) labels.forEach((t, l) => { const e = mk("text", { x: pos[l][0][0], y: height - 4, class: "mk-netlabel", "text-anchor": "middle" }); e.textContent = t; });
  effect(() => {
    const hl = val(highlight);
    const hot = (e) => !!hl && +e.dataset.l === hl.layer && (hl.node == null || +e.dataset.i === hl.node);
    nodes.flat().forEach(n => n.classList.toggle("mk-node-hot", hot(n)));
    svg.querySelectorAll(".mk-wire").forEach(w => w.classList.toggle("mk-wire-hot", hot(w)));   // the wires into the selection
    svg.classList.toggle("mk-has-hot", !!hl);
  });
  requestAnimationFrame(() => draw(svg, 900));
  return svg;
}

// Chart({ data: [{x, y}] | number[], kind: "line"|"bar", width, height, yMin, yMax }) — animates on change.
function Chart({ data, kind = "line", width = 480, height = 220, yMin, yMax, color } = {}) {
  const ns = "http://www.w3.org/2000/svg", pad = 28;
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", `0 0 ${width} ${height}`); svg.setAttribute("class", "mk-chart");
  svg.style.width = "100%"; svg.style.maxWidth = width + "px";
  let shown = null, raf = 0;
  const norm = (d) => (d || []).map((p, i) => (typeof p === "number" ? { x: i, y: p } : p));
  const render = (pts) => {
    const ys = pts.map(p => p.y), lo = yMin ?? Math.min(0, ...ys), hi = yMax ?? Math.max(1, ...ys);
    const band = (width - 2 * pad) / Math.max(1, pts.length);   // bars sit in equal bands
    const X = kind === "bar" ? (i) => pad + band * (i + 0.5)
                             : (i) => pad + (width - 2 * pad) * (pts.length > 1 ? i / (pts.length - 1) : 0.5);
    const Y = (y) => height - pad - (height - 2 * pad) * ((y - lo) / (hi - lo || 1));
    let inner = `<line class="mk-axis" x1="${pad}" y1="${Y(Math.max(lo, 0))}" x2="${width - pad}" y2="${Y(Math.max(lo, 0))}"/>`;
    if (kind === "bar") {
      const bw = Math.max(4, band * 0.62);
      pts.forEach((p, i) => { const y0 = Y(Math.max(lo, 0)), y1 = Y(p.y);
        inner += `<rect class="mk-bar" x="${X(i) - bw / 2}" y="${Math.min(y0, y1)}" width="${bw}" height="${Math.abs(y1 - y0)}" ${color ? `fill="${color}"` : ""}/>`; });
    } else {
      inner += `<path class="mk-line" d="${pts.map((p, i) => `${i ? "L" : "M"}${X(i)},${Y(p.y)}`).join("")}" ${color ? `stroke="${color}"` : ""}/>`;
      pts.forEach((p, i) => { inner += `<circle class="mk-pt" cx="${X(i)}" cy="${Y(p.y)}" r="3.5"/>`; });
    }
    svg.innerHTML = inner;
  };
  effect(() => {
    const target = norm(val(data));
    const from = shown && shown.length === target.length ? shown : target.map(p => ({ ...p, y: 0 }));
    cancelAnimationFrame(raf);
    const t0 = performance.now(), D = 450;
    const tick = (t) => {
      const k = Math.min(1, (t - t0) / D), e = 1 - Math.pow(1 - k, 3);
      shown = target.map((p, i) => ({ ...p, y: from[i].y + (p.y - from[i].y) * e }));
      render(shown);
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  });
  return svg;
}

// Pipeline({ stages: ["abs", ">> shift", "clamp"], at: signal index (-1 = before), token: signal text })
function Pipeline({ stages = [], at, token } = {}) {
  const row = h("div", { class: "mk-pipeline" });
  const boxes = stages.map(s => h("div", { class: "mk-stage-box" }, s));
  boxes.forEach((b, i) => { if (i) row.appendChild(h("span", { class: "mk-arrow" }, "→")); row.appendChild(b); });
  const tok = h("div", { class: "mk-pipe-token" }, () => fmtNum(val(token)));
  row.appendChild(tok);
  let placed = false;
  effect(() => {
    const i = val(at) ?? -1;
    boxes.forEach((b, k) => b.classList.toggle("mk-stage-hot", k === i));
    requestAnimationFrame(() => {
      const target = boxes[Math.max(0, Math.min(boxes.length - 1, i))];
      if (!target) return;
      const x = i < 0 ? -40 : target.offsetLeft + target.offsetWidth / 2;
      placeAt(tok, `translateX(calc(${x}px - 50%))`, !placed);
      placed = true;
      tok.style.opacity = i < 0 ? 0.5 : 1;
    });
  });
  return row;
}

Object.assign(Motion, { NumberToken, Matrix, CellGrid, Equation, Network, Chart, Pipeline, fmtNum });


/* ==== viz/schematic.js ==== */
/* ---------------------------------------------------------------- viz/schematic.js
   Circuit schematics from a SPICE-like netlist with grid coordinates, drawn in a lecture style.

     .grid 40                      grid unit in px (default 40)
     .node in 1 3                  a node at grid (x, y); nodes can also be set by pins or (x,y) literals
     R1 in a 10k                   two-terminal parts between two nodes (horizontal or vertical)
     U1 opamp at=(8,4) in-=a in+=g out=out    multi-terminal parts placed at a point; pins wire to nodes
     W1 a (6,2) (11,2) out         a wire through nodes and points
     GND g     VDD top     TERM in label=v_I side=left

   Two ways to use it:
     schematic(sceneOrTimeline, netlist, {x, y, grid, hidden, prefix})   one stage element per part, so
         a scene can draw parts in (drawIn), pulse them and highlight them step by step;
     Schematic({netlist, grid, highlight, draw})   a standalone SVG component for apps, whose parts link
         both ways with any element carrying data-ref="<part name>". */

const SCH_UNITS = { R: "Ω", C: "F", L: "H", V: "V", I: "A", B: "V" };
const SCH_PREFIX = [["meg", 1e6], ["t", 1e12], ["g", 1e9], ["k", 1e3], ["m", 1e-3], ["u", 1e-6], ["µ", 1e-6],
                    ["n", 1e-9], ["p", 1e-12], ["f", 1e-15]];

// "4.7k" -> 4700 ; null when the token is not a number.
function schNumber(tok) {
  const m = /^([-+]?\d*\.?\d+(?:e[-+]?\d+)?)([a-zµ]*)$/i.exec(String(tok).trim());
  if (!m) return null;
  let v = parseFloat(m[1]);
  const suf = m[2].toLowerCase();
  if (suf) {
    const p = SCH_PREFIX.find(([s]) => suf.startsWith(s));
    if (p) v *= p[1];
  }
  return v;
}
// 4700, "R" -> "4.7 kΩ"
function schValue(v, unit) {
  if (typeof v === "string") return v;
  const steps = [[1e9, "G"], [1e6, "M"], [1e3, "k"], [1, ""], [1e-3, "m"], [1e-6, "µ"], [1e-9, "n"], [1e-12, "p"]];
  const a = Math.abs(v);
  const [k, p] = a === 0 ? [1, ""] : steps.find(([k]) => a >= k * 0.9995) || steps[steps.length - 1];
  const n = +(v / k).toPrecision(3);
  return `${String(n).replace("-", "−")} ${p}${unit}`;
}
// "R1" -> italic R, subscript 1 ; "R_F" -> R, subscript F ; "!text" -> verbatim
function schLabel(s) {
  s = String(s);
  if (s.startsWith("!")) return schEsc(s.slice(1));
  let base = s, sub = "";
  if (s.includes("_")) [base, sub] = [s.slice(0, s.indexOf("_")), s.slice(s.indexOf("_") + 1)];
  else { const m = /^([A-Za-z]+)(\d+)$/.exec(s); if (m) [base, sub] = [m[1], m[2]]; }
  const b = /^[A-Za-z]+$/.test(base) ? `<tspan font-style="italic">${schEsc(base)}</tspan>` : schEsc(base);
  return sub ? `${b}<tspan baseline-shift="-0.3em" font-size="68%">${schEsc(sub)}</tspan>` : b;
}
const schEsc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const schText = (s) => String(s).replace(/^!/, "").replace(/_/g, "");   // plain text, for width estimates

// ---------------------------------------------------------------- parsing
function schParse(text) {
  const out = { grid: 40, nodes: {}, items: [] };
  const lines = String(text).split(/\r?\n/);
  lines.forEach((raw, i) => {
    const line = raw.replace(/;.*$/, "").trim();
    if (!line || line.startsWith("*")) return;
    const toks = line.match(/"[^"]*"|\([^)]*\)|\S+/g);
    const where = `line ${i + 1} ("${line}")`;
    const kw = {}, pos = [], flags = new Set();
    for (const t of toks.slice(1)) {
      const m = /^([A-Za-z][\w+\-]*)=(.*)$/.exec(t) || /^(in[+-]|[+-])=(.*)$/.exec(t);
      if (m) kw[m[1].toLowerCase()] = m[2].replace(/^"|"$/g, "");
      else if (/^[a-z]+$/.test(t) && ["flip", "mirror", "circle", "hidden"].includes(t)) flags.add(t);
      else pos.push(t.replace(/^"|"$/g, ""));
    }
    const head = toks[0];
    if (head.startsWith(".")) {
      const d = head.toLowerCase();
      if (d === ".grid") out.grid = +pos[0];
      else if (d === ".node" || d === ".n") {
        if (pos.length < 3) throw new Error(`schematic ${where}: .node needs a name and x y`);
        out.nodes[pos[0]] = [+pos[1], +pos[2]];
      } else throw new Error(`schematic ${where}: unknown directive ${head}`);
      return;
    }
    const U = head.toUpperCase();
    const special = { GND: "gnd", VDD: "rail", VCC: "rail", VSS: "rail", VEE: "rail", RAIL: "rail", TERM: "term", DOT: "dot" };
    if (special[U]) {
      out.items.push({ kind: special[U], word: U, node: pos[0], kw, flags, pos, where, name: kw.name || null });
      return;
    }
    const letter = U[0];
    if ("RCLVIBDS".includes(letter)) {
      if (pos.length < 2) throw new Error(`schematic ${where}: ${head} needs two nodes`);
      out.items.push({ kind: "two", type: letter, name: head, a: pos[0], b: pos[1], value: pos[2], kw, flags, where });
    } else if (letter === "W") {
      if (pos.length < 2) throw new Error(`schematic ${where}: a wire needs at least two points`);
      out.items.push({ kind: "wire", name: head, pts: pos, kw, flags, where });
    } else if ("QMUX".includes(letter)) {
      const type = (pos[0] || "").toLowerCase();
      if (!SCH_SYMBOLS[type]) throw new Error(`schematic ${where}: unknown part type "${pos[0]}"`);
      if (!kw.at) throw new Error(`schematic ${where}: ${head} needs at=(x,y)`);
      out.items.push({ kind: "multi", type, name: head, kw, flags, where });
    } else throw new Error(`schematic ${where}: cannot tell what "${head}" is (start names with R C L V I B D S W Q M U X)`);
  });
  return out;
}
const schPoint = (s) => { const m = /^\(\s*([-\d.]+)\s*,\s*([-\d.]+)\s*\)$/.exec(String(s)); return m ? [+m[1], +m[2]] : null; };

// ---------------------------------------------------------------- geometry
// A pen maps local symbol coordinates (grid units) to global px and writes SVG path data.
function schPen(T) {
  const P = (x, y) => T(x, y).map(v => +v.toFixed(2)).join(" ");
  const d = [], pts = [];
  const pen = {
    M(x, y) { d.push("M" + P(x, y)); pts.push(T(x, y)); return pen; },
    L(x, y) { d.push("L" + P(x, y)); pts.push(T(x, y)); return pen; },
    Q(cx, cy, x, y) { d.push("Q" + P(cx, cy) + " " + P(x, y)); pts.push(T(cx, cy), T(x, y)); return pen; },
    A(r, large, sweep, x, y) {
      const s = T.det < 0 ? 1 - sweep : sweep;
      d.push(`A${+(r * T.k).toFixed(2)} ${+(r * T.k).toFixed(2)} 0 ${large} ${s} ${P(x, y)}`); pts.push(T(x, y)); return pen;
    },
    circle(cx, cy, r) { pen.M(cx - r, cy).A(r, 1, 0, cx + r, cy).A(r, 1, 0, cx - r, cy); pts.push(T(cx, cy - r), T(cx, cy + r)); return pen; },
    get d() { return d.join(""); }, pts,
  };
  return pen;
}
// local -> global transform: rotation (degrees, clockwise), mirror (x), flip (y), scale k, origin (ox, oy)
function schTransform(ox, oy, k, rot = 0, flip = false, mirror = false) {
  const r = ((rot % 360) + 360) % 360, c = Math.round(Math.cos(r * Math.PI / 180)), s = Math.round(Math.sin(r * Math.PI / 180));
  const T = (x, y) => { if (mirror) x = -x; if (flip) y = -y; return [ox + k * (x * c - y * s), oy + k * (x * s + y * c)]; };
  T.det = (mirror ? -1 : 1) * (flip ? -1 : 1); T.k = k; T.rot = r;
  T.dir = (dx, dy) => { if (mirror) dx = -dx; if (flip) dy = -dy; return [Math.round(dx * c - dy * s), Math.round(dx * s + dy * c)]; };
  return T;
}

// Two-terminal bodies along the local x axis, centred on 0; `len` is the body length in grid units.
const SCH_TWO = {
  R: { len: 1, draw(p) { const a = 0.2; p.M(-0.5, 0); for (let i = 0; i < 6; i++) p.L(-0.5 + (2 * i + 1) / 12, i % 2 ? a : -a); p.L(0.5, 0); } },
  C: { len: 0.2, draw(p, it) {
    p.M(-0.1, -0.38).L(-0.1, 0.38);
    if (it.kw.kind === "pol") { p.M(0.18, -0.38).Q(0.06, 0, 0.18, 0.38); p.M(-0.36, -0.32).L(-0.2, -0.32).M(-0.28, -0.4).L(-0.28, -0.24); }
    else p.M(0.1, -0.38).L(0.1, 0.38);
  } },
  L: { len: 1, draw(p) { p.M(-0.5, 0); for (let i = 1; i <= 4; i++) p.A(0.125, 0, 1, -0.5 + 0.25 * i, 0); } },
  V: { len: 0.8, draw(p, it) {
    p.circle(0, 0, 0.4);
    if (it.kw.kind === "ac") p.M(-0.24, 0).Q(-0.12, -0.3, 0, 0).Q(0.12, 0.3, 0.24, 0);
    else { p.M(-0.26, 0).L(-0.1, 0).M(-0.18, -0.08).L(-0.18, 0.08); p.M(0.12, -0.08).L(0.12, 0.08); }
  } },
  I: { len: 0.8, draw(p) { p.circle(0, 0, 0.4); p.M(-0.24, 0).L(0.22, 0).M(0.08, -0.1).L(0.22, 0).L(0.08, 0.1); } },
  B: { len: 0.3, draw(p) { p.M(-0.08, -0.38).L(-0.08, 0.38).M(0.08, -0.2).L(0.08, 0.2); p.M(-0.34, -0.3).L(-0.2, -0.3).M(-0.27, -0.37).L(-0.27, -0.23); } },
  D: { len: 0.5, draw(p, it) {
    p.M(-0.25, -0.25).L(0.25, 0).L(-0.25, 0.25).L(-0.25, -0.25);
    if (it.kw.kind === "zener") p.M(0.17, -0.3).L(0.25, -0.25).L(0.25, 0.25).L(0.33, 0.3);
    else p.M(0.25, -0.25).L(0.25, 0.25);
    if (it.kw.kind === "led") for (const o of [0, 0.18]) p.M(0.02 + o, -0.3).L(0.2 + o, -0.52).M(0.1 + o, -0.52).L(0.2 + o, -0.52).L(0.2 + o, -0.42);
  } },
  S: { len: 0.8, draw(p, it) {
    p.circle(-0.34, 0, 0.06); p.circle(0.34, 0, 0.06);
    if (it.kw.kind === "closed") p.M(-0.28, 0).L(0.28, 0); else p.M(-0.29, -0.03).L(0.3, -0.34);
  } },
};

// Multi-terminal symbols, local grid units around the anchor. Pins: [x, y, outward dx, dy].
const SCH_GATE_BODY = {
  and(p) { p.M(-0.6, -0.6).L(0, -0.6).A(0.6, 0, 1, 0, 0.6).L(-0.6, 0.6).L(-0.6, -0.6); return { back: -0.6, front: 0.6 }; },
  or(p) { p.M(-0.6, -0.6).Q(-0.3, 0, -0.6, 0.6).M(-0.6, -0.6).Q(0.25, -0.6, 0.65, 0).Q(0.25, 0.6, -0.6, 0.6); return { back: -0.52, front: 0.65 }; },
  xor(p) { const r = SCH_GATE_BODY.or(p); p.M(-0.76, -0.6).Q(-0.46, 0, -0.76, 0.6); return { ...r, back: -0.68 }; },
  buf(p) { p.M(-0.5, -0.5).L(0.4, 0).L(-0.5, 0.5).L(-0.5, -0.5); return { back: -0.5, front: 0.4 }; },
};
function schGate(base, invert, single) {
  return {
    pins(it) {
      const n = single ? 1 : Math.max(2, Math.min(4, +(it.kw.n || 2)));
      const names = "abcd".slice(0, n).split(""), pins = { y: [1.4, 0, 1, 0] };
      names.forEach((nm, i) => { pins[nm] = [-1.2, n === 1 ? 0 : -0.4 + (0.8 * i) / (n - 1), -1, 0]; });
      return pins;
    },
    draw(p, it, pins) {
      const g = SCH_GATE_BODY[base](p);
      let front = g.front;
      if (invert) { p.circle(front + 0.1, 0, 0.1); front += 0.2; }
      p.M(front, 0).L(1.4, 0);
      for (const nm of "abcd") if (pins[nm]) p.M(-1.2, pins[nm][1]).L(base === "buf" ? -0.5 : g.back + (base === "and" ? 0 : 0.04), pins[nm][1]);
    },
  };
}
const SCH_SYMBOLS = {
  opamp: {
    pins: () => ({ "in-": [-1.6, -0.5, -1, 0], "in+": [-1.6, 0.5, -1, 0], out: [1.6, 0, 1, 0] }),
    draw(p) {
      p.M(-1, -1).L(1, 0).L(-1, 1).L(-1, -1);
      p.M(-1.6, -0.5).L(-1, -0.5).M(-1.6, 0.5).L(-1, 0.5).M(1, 0).L(1.6, 0);
      p.M(-0.85, -0.5).L(-0.6, -0.5);                                     // minus (inverting input)
      p.M(-0.85, 0.5).L(-0.6, 0.5).M(-0.725, 0.375).L(-0.725, 0.625);     // plus
    },
  },
  npn: { pins: () => ({ b: [-1, 0, -1, 0], c: [0.6, -1, 0, -1], e: [0.6, 1, 0, 1] }), draw: (p, it) => schBjt(p, it, false) },
  pnp: { pins: () => ({ b: [-1, 0, -1, 0], c: [0.6, 1, 0, 1], e: [0.6, -1, 0, -1] }), draw: (p, it) => schBjt(p, it, true) },
  nmos: { pins: () => ({ g: [-1, 0, -1, 0], d: [0.6, -1, 0, -1], s: [0.6, 1, 0, 1] }), draw: (p) => schMos(p, false, false) },
  pmos: { pins: () => ({ g: [-1, 0, -1, 0], s: [0.6, -1, 0, -1], d: [0.6, 1, 0, 1] }), draw: (p) => schMos(p, true, false) },
  nmos4: { pins: () => ({ g: [-1, 0, -1, 0], d: [0.6, -1, 0, -1], s: [0.6, 1, 0, 1], b: [1.2, 0, 1, 0] }), draw: (p) => schMos(p, false, true) },
  pmos4: { pins: () => ({ g: [-1, 0, -1, 0], s: [0.6, -1, 0, -1], d: [0.6, 1, 0, 1], b: [1.2, 0, 1, 0] }), draw: (p) => schMos(p, true, true) },
  and: schGate("and", false), nand: schGate("and", true), or: schGate("or", false), nor: schGate("or", true),
  xor: schGate("xor", false), xnor: schGate("xor", true), buf: schGate("buf", false, true), not: schGate("buf", true, true),
  dff: {
    pins: () => ({ d: [-1.4, -0.5, -1, 0], clk: [-1.4, 0.5, -1, 0], q: [1.4, -0.5, 1, 0], qn: [1.4, 0.5, 1, 0] }),
    draw(p) {
      p.M(-0.8, -1).L(0.8, -1).L(0.8, 1).L(-0.8, 1).L(-0.8, -1);
      p.M(-0.8, 0.32).L(-0.6, 0.5).L(-0.8, 0.68);                         // clock edge mark
      p.M(-1.4, -0.5).L(-0.8, -0.5).M(-1.4, 0.5).L(-0.8, 0.5).M(0.8, -0.5).L(1.4, -0.5).M(0.8, 0.5).L(1.4, 0.5);
    },
    text: [["D", -0.62, -0.5, "start"], ["Q", 0.62, -0.5, "end"], ["!Q̅", 0.62, 0.5, "end"]],
  },
  mux: {
    pins: () => ({ a: [-1.2, -0.5, -1, 0], b: [-1.2, 0.5, -1, 0], sel: [0, 1.4, 0, 1], y: [1.2, 0, 1, 0] }),
    draw(p) {
      p.M(-0.6, -1).L(0.6, -0.6).L(0.6, 0.6).L(-0.6, 1).L(-0.6, -1);
      p.M(-1.2, -0.5).L(-0.6, -0.5).M(-1.2, 0.5).L(-0.6, 0.5).M(0.6, 0).L(1.2, 0).M(0, 0.8).L(0, 1.4);
    },
    text: [["0", -0.45, -0.5, "start"], ["1", -0.45, 0.5, "start"]],
  },
};
function schArrow(p, x0, y0, x1, y1, size = 0.16) {        // arrowhead at (x1, y1), pointing from (x0, y0)
  const L = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / L, uy = (y1 - y0) / L;
  p.M(x1 - size * (ux - uy * 0.6), y1 - size * (uy + ux * 0.6)).L(x1, y1).L(x1 - size * (ux + uy * 0.6), y1 - size * (uy - ux * 0.6));
}
function schBjt(p, it, pnp) {
  p.M(-1, 0).L(0, 0).M(0, -0.42).L(0, 0.42);
  const top = pnp ? "e" : "c";
  p.M(0, -0.2).L(0.6, -0.6).L(0.6, -1).M(0, 0.2).L(0.6, 0.6).L(0.6, 1);
  if (pnp) schArrow(p, 0.6, -0.6, 0.12, -0.28); else schArrow(p, 0, 0.2, 0.48, 0.52);
  if (it.flags.has("circle")) p.circle(0.3, 0, 0.72);
  return top;
}
function schMos(p, pmos, body) {
  p.M(-1, 0).L(-0.22, 0).M(-0.22, -0.4).L(-0.22, 0.4);                 // gate lead and plate
  if (body) { p.M(0, -0.5).L(0, -0.22).M(0, -0.12).L(0, 0.12).M(0, 0.22).L(0, 0.5); p.M(0, 0).L(1.2, 0); }
  else p.M(0, -0.5).L(0, 0.5);
  p.M(0, -0.35).L(0.6, -0.35).L(0.6, -1).M(0, 0.35).L(0.6, 0.35).L(0.6, 1);
  if (body) { if (pmos) schArrow(p, 0.15, 0, 0.6, 0); else schArrow(p, 0.6, 0, 0.12, 0); }
  else if (pmos) schArrow(p, 0.6, -0.35, 0.12, -0.35);                // PMOS: arrow into the channel at the source
  else schArrow(p, 0.12, 0.35, 0.6, 0.35);                           // NMOS: arrow out of the channel at the source
  if (pmos) p.circle(-0.33, 0, 0.1);
}

// ---------------------------------------------------------------- layout
function schLayout(netlist, opt = {}) {
  const N = schParse(netlist);
  const g = opt.grid || N.grid, fs = opt.fontSize || Math.round(g * 0.42);
  const nodes = {};
  for (const k in N.nodes) nodes[k] = N.nodes[k].slice();
  const at = (name, where) => {
    const lit = schPoint(name);
    if (lit) return lit;
    if (!nodes[name]) throw new Error(`schematic ${where}: node "${name}" has no position yet (set it with .node, a pin or an (x,y) point)`);
    return nodes[name];
  };
  const parts = [], segs = [], counts = new Map(), terms = [];
  const key = (p) => p.map(v => Math.round(v * 100)).join(",");
  const touch = (p, n = 1) => counts.set(key(p), [(counts.get(key(p)) || [0])[0] + n, p]);
  const seg = (a, b) => { segs.push([a, b]); touch(a); touch(b); };
  const usedNames = {};
  const autoName = (w) => { usedNames[w] = (usedNames[w] || 0) + 1; return `${w}${usedNames[w]}`; };

  // pass 1: multi-terminal parts set the nodes their pins define
  const multis = new Map();
  for (const it of N.items.filter(i => i.kind === "multi")) {
    const [ax, ay] = schPoint(it.kw.at) || (() => { throw new Error(`schematic ${it.where}: at=(x,y) is not a point`); })();
    const sym = SCH_SYMBOLS[it.type];
    const Tg = schTransform(ax, ay, 1, +(it.kw.rot || 0), it.flags.has("flip"), it.flags.has("mirror"));
    const pins = sym.pins(it), pinAt = {}, alias = { inv: "in-", "-": "in-", minus: "in-", noninv: "in+", "+": "in+", plus: "in+" };
    for (const [nm, [x, y, dx, dy]] of Object.entries(pins)) pinAt[nm] = { p: Tg(x, y), dir: Tg.dir(dx, dy) };
    const conn = {};
    for (const [k, v] of Object.entries(it.kw)) { const nm = alias[k] || k; if (pinAt[nm]) conn[nm] = v; }
    for (const [nm, node] of Object.entries(conn)) if (!schPoint(node) && !nodes[node]) nodes[node] = pinAt[nm].p.slice();
    multis.set(it, { ax, ay, pins, pinAt, conn });
  }

  for (const it of N.items) {
    const part = { name: it.name, kind: it.kind, d: "", texts: [], pts: [] };
    if (it.kind === "two") {
      const A = at(it.a, it.where), B = at(it.b, it.where);
      if (A[0] !== B[0] && A[1] !== B[1]) throw new Error(`schematic ${it.where}: ${it.name} must be horizontal or vertical`);
      const L = Math.hypot(B[0] - A[0], B[1] - A[1]), body = SCH_TWO[it.type], len = body.len;
      if (L < len) throw new Error(`schematic ${it.where}: ${it.name} is too short for its symbol (needs ${len} grid units)`);
      const mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2, ux = (B[0] - A[0]) / L, uy = (B[1] - A[1]) / L;
      const T = (x, y) => [(mx + x * ux - y * uy) * g, (my + x * uy + y * ux) * g];
      T.det = 1; T.k = g;
      const p = schPen(T);
      p.M(-L / 2, 0).L(-len / 2, 0).M(len / 2, 0).L(L / 2, 0);
      body.draw(p, it);
      part.d = p.d; part.pts = p.pts;
      seg(A, [mx - ux * len / 2, my - uy * len / 2]); seg([mx + ux * len / 2, my + uy * len / 2], B);
      const horiz = uy === 0, other = it.kw.labelside === "other";
      const showName = it.kw.label !== "none", unit = SCH_UNITS[it.type];
      const valTok = it.kw.value ?? it.value;
      const value = valTok == null || it.kw.value === "none" ? null
        : schNumber(valTok) != null && unit ? schValue(schNumber(valTok), unit) : String(valTok);
      const off = Math.max(0.55, len / 2 + 0.25) + (it.type === "D" || it.type === "S" ? 0.1 : 0);
      const sideA = horiz ? [0, -(off + 0.1), "middle"] : [off, 0.1, "start"];
      const sideB = horiz ? [0, off + 0.45, "middle"] : [-off, 0.1, "end"];
      const [s1, s2] = other ? [sideB, sideA] : [sideA, sideB];
      if (showName) part.texts.push({ x: (mx + s1[0]) * g, y: (my + s1[1]) * g, a: s1[2], html: schLabel(it.kw.label || it.name), plain: schText(it.kw.label || it.name) });
      const numeric = schNumber(valTok) != null && unit;
      if (value) part.texts.push({ x: (mx + s2[0]) * g, y: (my + s2[1]) * g, a: s2[2], html: numeric ? schEsc(value) : schLabel(value),
                                   plain: numeric ? value : schText(value), cls: numeric ? "sch-val" : "" });
    } else if (it.kind === "wire") {
      const pts = it.pts.map(n => at(n, it.where));
      const p = schPen((x, y) => [x * g, y * g]);
      pts.forEach((q, i) => (i ? p.L(...q) : p.M(...q)));
      for (let i = 1; i < pts.length; i++) {
        if (pts[i][0] !== pts[i - 1][0] && pts[i][1] !== pts[i - 1][1]) throw new Error(`schematic ${it.where}: wire segments must be horizontal or vertical`);
        seg(pts[i - 1], pts[i]);
      }
      part.d = p.d; part.pts = p.pts;
    } else if (it.kind === "multi") {
      const m = multis.get(it), sym = SCH_SYMBOLS[it.type];
      const T = schTransform(m.ax * g, m.ay * g, g, +(it.kw.rot || 0), it.flags.has("flip"), it.flags.has("mirror"));
      const p = schPen(T);
      sym.draw(p, it, m.pins);
      let extra = "";
      for (const [nm, node] of Object.entries(m.conn)) {            // wire each pin to its node (L-shaped)
        const P0 = m.pinAt[nm].p, P1 = at(node, it.where), [dx] = m.pinAt[nm].dir;
        touch(P0);                                                    // the pin lead ends here
        if (P0[0] === P1[0] && P0[1] === P1[1]) continue;
        const corner = dx !== 0 ? [P1[0], P0[1]] : [P0[0], P1[1]];
        const pts = [P0, corner, P1].filter((q, i, a) => i === 0 || q[0] !== a[i - 1][0] || q[1] !== a[i - 1][1]);
        extra += "M" + pts.map(q => q.map(v => +(v * g).toFixed(2)).join(" ")).join("L");
        for (let i = 1; i < pts.length; i++) seg(pts[i - 1], pts[i]);
        touch(P0, -1);                                                // lead + wire is one straight-through, not a junction
        for (const q of pts) p.pts.push([q[0] * g, q[1] * g]);
      }
      part.d = p.d + extra;
      part.pts = p.pts;
      const label = it.kw.label === "none" ? null : it.kw.label || (/^(npn|pnp|nmos|pmos)/.test(it.type) ? it.name : null);
      if (label) {
        const [lx, ly] = it.type === "opamp" ? T(-0.3, -1.25) : T(1.15, it.type.endsWith("4") ? -0.55 : 0);
        part.texts.push({ x: lx, y: ly + fs * 0.35, a: it.type === "opamp" ? "middle" : "start", html: schLabel(label), plain: schText(label) });
      }
      for (const [t, x, y, a] of sym.text || []) {
        const [tx, ty] = T(x, y);
        part.texts.push({ x: tx, y: ty + fs * 0.33, a: T.det < 0 && a !== "middle" ? (a === "start" ? "end" : "start") : a,
                          html: schEsc(t.replace(/^!/, "")), plain: t, small: true });
      }
    } else {                                                          // gnd, rails, terminals, dots
      const P0 = at(it.node, it.where), [x, y] = [P0[0] * g, P0[1] * g];
      part.name = it.name || autoName(it.word);
      const T = schTransform(x, y, g, 0, false, false);
      const p = schPen(T);
      const word = it.word, label = it.kw.label;
      if (it.kind === "gnd") {
        const dir = it.kw.dir || "down", s = dir === "up" ? -1 : 1;
        p.M(0, 0).L(0, 0.35 * s).M(-0.3, 0.35 * s).L(0.3, 0.35 * s).M(-0.19, 0.47 * s).L(0.19, 0.47 * s).M(-0.08, 0.59 * s).L(0.08, 0.59 * s);
        touch(P0);
      } else if (it.kind === "rail") {
        const up = (it.kw.dir || (["VSS", "VEE"].includes(word) ? "down" : "up")) === "up", s = up ? -1 : 1;
        p.M(0, 0).L(0, 0.4 * s).M(-0.3, 0.4 * s).L(0.3, 0.4 * s);
        const t = label || (word === "RAIL" ? "" : word.replace(/^V(..)$/, "V_$1"));
        if (t) part.texts.push({ x, y: y + (up ? -0.72 : 1.05) * g, a: "middle", html: schLabel(t), plain: schText(t) });
        touch(P0);
      } else if (it.kind === "term") {
        p.circle(0, 0, 0.1);
        const side = it.kw.side || "left", off = 0.25 * g;
        const pos = { left: [x - off, y + fs * 0.35, "end"], right: [x + off, y + fs * 0.35, "start"], up: [x, y - off, "middle"], down: [x, y + off + fs, "middle"] }[side];
        if (label) part.texts.push({ x: pos[0], y: pos[1], a: pos[2], html: schLabel(label), plain: schText(label) });
        terms.push(key(P0));                                          // a terminal is an end, never a junction
      } else if (it.kind === "dot") { part.dots = [[x, y]]; }
      part.d = p.d; part.pts = p.pts;
    }
    part.hidden = it.flags && it.flags.has("hidden");
    parts.push(part);
  }

  // junction dots: three or more connections meet at a point (a wire ending mid-segment counts as two)
  const dots = [];
  for (const [k, [n, p]] of counts) {
    if (terms.includes(k)) continue;
    let c = n;
    for (const [a, b] of segs) {
      const inside = (a[0] === b[0] && p[0] === a[0] && p[1] > Math.min(a[1], b[1]) && p[1] < Math.max(a[1], b[1])) ||
                     (a[1] === b[1] && p[1] === a[1] && p[0] > Math.min(a[0], b[0]) && p[0] < Math.max(a[0], b[0]));
      if (inside) c += 2;
    }
    if (c >= 3) dots.push([p[0] * g, p[1] * g]);
  }
  for (const part of parts) if (part.dots) dots.push(...part.dots);

  // bounding boxes, including text (estimated from character count)
  const pad = Math.max(4, g * 0.12);
  for (const part of parts) {
    const xs = [], ys = [];
    for (const [x, y] of part.pts) { xs.push(x); ys.push(y); }
    for (const t of part.texts) {
      const w = t.plain.length * fs * 0.62;
      const x0 = t.a === "middle" ? t.x - w / 2 : t.a === "end" ? t.x - w : t.x;
      xs.push(x0, x0 + w); ys.push(t.y - fs, t.y + fs * 0.35);
    }
    if (!xs.length) { xs.push(0); ys.push(0); }
    part.box = [Math.min(...xs) - pad, Math.min(...ys) - pad, Math.max(...xs) + pad, Math.max(...ys) + pad];
  }
  const all = parts.map(p => p.box).concat(dots.map(([x, y]) => [x - 6, y - 6, x + 6, y + 6]));
  const box = all.length ? [Math.min(...all.map(b => b[0])), Math.min(...all.map(b => b[1])), Math.max(...all.map(b => b[2])), Math.max(...all.map(b => b[3]))] : [0, 0, 10, 10];
  const nodePx = {};
  for (const k in nodes) nodePx[k] = [nodes[k][0] * g, nodes[k][1] * g];
  return { grid: g, fontSize: fs, parts, dots, box, nodes: nodePx };
}

function schPartSvg(part, fs, cls = "") {
  const texts = part.texts.map(t =>
    `<text x="${+t.x.toFixed(2)}" y="${+t.y.toFixed(2)}" text-anchor="${t.a}" font-size="${t.small ? Math.round(fs * 0.8) : fs}"` +
    `${t.cls ? ` class="${t.cls}"` : ""}>${t.html}</text>`).join("");
  return `${part.d ? `<path d="${part.d}" pathLength="1600"/>` : ""}${texts}`;
}

// ---------------------------------------------------------------- scenes and decks
// schematic(sc, netlist, {x, y, grid, fontSize, prefix, hidden}) adds one element per part to a scene
// (or a deck slide's timeline). Returns helpers for steps: drawIn, highlight, show, hide, pulse, node, id.
function schematic(s, netlist, opts = {}) {
  checkKeys("schematic", opts, ["x", "y", "prefix", "hidden", "grid", "fontSize"]);
  const { x = 0, y = 0, prefix = "", hidden = false, ...opt } = opts;
  const tl = s.timeline || s;
  const L = schLayout(netlist, opt), fs = L.fontSize;
  const ids = {}, names = [];
  const place = (id, inner, b) => {
    const w = b[2] - b[0], h = b[3] - b[1];
    add(tl, id, `<svg class="sv lines mk-sch" width="${Math.ceil(w)}" height="${Math.ceil(h)}" viewBox="${b[0]} ${b[1]} ${w} ${h}">${inner}</svg>`,
        x + b[0], y + b[1], { a: "tl", cls: "sch-part", o: hidden ? 0 : 1 });
  };
  for (const part of L.parts) {
    const id = prefix + part.name;
    if (ids[part.name]) throw new Error(`schematic: duplicate part name "${part.name}"`);
    ids[part.name] = id; names.push(part.name);
    place(id, schPartSvg(part, fs), part.box);
    if (part.hidden) tl.init[id].o = 0;
  }
  if (L.dots.length) {
    const b = [Math.min(...L.dots.map(d => d[0])) - 6, Math.min(...L.dots.map(d => d[1])) - 6,
               Math.max(...L.dots.map(d => d[0])) + 6, Math.max(...L.dots.map(d => d[1])) + 6];
    ids.junctions = prefix + "junctions";
    place(ids.junctions, L.dots.map(([cx, cy]) => `<circle class="sch-dot" cx="${cx}" cy="${cy}" r="${Math.max(3, L.grid * 0.09)}"/>`).join(""), b);
  }
  const pick = (list) => (list == null ? names.concat(ids.junctions ? ["junctions"] : []) : [].concat(list)).map(n => {
    if (!ids[n]) throw new Error(`schematic: no part named "${n}" (parts: ${names.join(", ")})`);
    return ids[n];
  });
  return {
    ids, names, layout: L,
    id: (n) => pick(n)[0],
    node: (n) => { const p = L.nodes[n]; if (!p) throw new Error(`schematic: no node "${n}"`); return [x + p[0], y + p[1]]; },
    drawIn: (list, d = 260) => drawIn(pick(list), d),
    show: (list, d) => show(pick(list), d),
    hide: (list, d) => hide(pick(list), d),
    pulse: (list, d) => pulseOn(pick(list), d),
    highlight: (list, on = true, d = 300) => P(d, Object.fromEntries(pick(list).map(id => [id, { c: on ? "sch-hl" : "" }]))),
    box: [x + L.box[0], y + L.box[1], x + L.box[2], y + L.box[3]],
  };
}

// ---------------------------------------------------------------- apps
// Schematic({netlist, grid, fontSize, highlight, draw, maxWidth}) - a standalone SVG. `highlight` is a list of
// part names (array, signal or function). Elements with data-ref="R1" anywhere on the page light up part R1
// on hover or focus, and hovering a part lights up those elements.
function Schematic({ netlist, highlight, draw: drawIt = true, maxWidth, grid, fontSize } = {}) {
  if (val(netlist) == null) failLoud("Schematic: netlist is required");
  const L = schLayout(val(netlist), { grid, fontSize }), fs = L.fontSize, [x0, y0, x1, y1] = L.box;
  const wrap = h("div", { class: "mk-sch-wrap" });
  const groups = L.parts.map(p => `<g class="sch-part" data-part="${schEsc(p.name)}" tabindex="-1">${schPartSvg(p, fs)}</g>`).join("");
  const dots = L.dots.map(([cx, cy]) => `<circle class="sch-dot" cx="${cx}" cy="${cy}" r="${Math.max(3, L.grid * 0.09)}"/>`).join("");
  wrap.innerHTML = `<svg class="mk-sch lines" viewBox="${x0} ${y0} ${x1 - x0} ${y1 - y0}" width="${Math.ceil(x1 - x0)}"` +
    ` style="max-width:${maxWidth ? maxWidth + "px" : "100%"};height:auto">${groups}<g class="sch-dots">${dots}</g></svg>`;
  const svg = wrap.firstChild;
  const part = (n) => svg.querySelector(`[data-part="${CSS.escape(n)}"]`);
  if (highlight != null) effect(() => {
    const on = new Set([].concat(val(highlight) || []));
    for (const g of svg.querySelectorAll(".sch-part")) g.classList.toggle("sch-hl", on.has(g.dataset.part));
  });
  const refs = (n) => document.querySelectorAll(`[data-ref="${CSS.escape(n)}"]`);
  const hover = (n, on) => { const g = part(n); if (g) g.classList.toggle("sch-hover", on); refs(n).forEach(e => e.classList.toggle("sch-ref-hot", on)); };
  svg.addEventListener("mouseover", (e) => { const g = e.target.closest(".sch-part"); if (g) hover(g.dataset.part, true); });
  svg.addEventListener("mouseout", (e) => { const g = e.target.closest(".sch-part"); if (g) hover(g.dataset.part, false); });
  const onRef = (on) => (e) => { const r = e.target.closest && e.target.closest("[data-ref]"); if (r && part(r.dataset.ref)) hover(r.dataset.ref, on); };
  for (const [ev, on] of [["mouseover", true], ["mouseout", false], ["focusin", true], ["focusout", false]]) document.addEventListener(ev, onRef(on));
  if (drawIt) requestAnimationFrame(() => {
    svg.querySelectorAll(".sch-part").forEach((g, i) => setTimeout(() => draw(g, 700), i * 120));
    const ds = svg.querySelector(".sch-dots");
    ds.animate([{ opacity: 0 }, { opacity: 0, offset: 0.7 }, { opacity: 1 }], { duration: 400 + L.parts.length * 120 });
  });
  return wrap;
}

Object.assign(Motion, { schematic, Schematic, schLayout });


/* ==== deck/deck.js ==== */
/* ---------------------------------------------------------------- deck/deck.js
   Full-page, click-driven slide decks (1600 x 900 stage). A deck is one consumer of the
   timeline player. Keys: → / Space / Enter / click = next, ← / Backspace = back, Home, F.
   URL #7 or #7.3 opens slide 7 (step 3). Recorder hooks: deckReady, deckInfo(), deckShow(i, k). */
const deckSlides = [];
let deckStage = null, deckPlayer = null;

function getStage() {
  if (!deckStage) {
    deckStage = document.getElementById("stage");
    if (!deckStage) { deckStage = document.createElement("div"); deckStage.id = "stage"; document.body.appendChild(deckStage); }
  }
  return deckStage;
}

// Slide(title) adds the title, rule, logo and page number. Slide(null) leaves the title to you.
// {cover: true} is a bare slide. {handout: [k, …]} lists the steps shown by check --sheet.
// {fonts: "modern" | {heading, body, math, mono}} sets this slide's fonts (see Motion.fonts).
function Slide(title, opt = {}) {
  const node = document.createElement("section");
  node.className = "slide";
  getStage().appendChild(node);
  checkKeys(`Slide("${title}")`, opt, ["cover", "handout", "notes", "fonts"]);
  const s = { node, nodes: {}, init: {}, steps: [], layouts: [], handout: opt.handout || null, notes: opt.notes || "" };
  deckSlides.push(s);
  if (opt.fonts) fonts(opt.fonts, node);                 // this slide's own font mix
  if (!opt.cover) {
    const rule = document.createElement("div"); rule.className = "rule"; node.appendChild(rule);
    if (THEME.logo) {
      const logo = document.createElement("img"); logo.className = "logo"; logo.alt = "";
      logo.src = asset(THEME.logo);
      node.appendChild(logo);
    }
    add(s, "pno", String(deckSlides.length), 80, 852, { cls: "pno", a: "l" });   // on the 80px margin
  }
  if (title) add(s, "title", title, 80, 82, { cls: "title", a: "l" });
  return s;
}

/* ---- opening and closing slides: theme photo, logo, accent rules, title, presenter ---- */
function coverSlide() {
  const s = Slide(null, { cover: true });
  if (THEME.coverImage)
    add(s, "bg", `<img src="${asset(THEME.coverImage)}" alt="" style="width:1600px;height:900px;display:block">`, 0, 0, { a: "tl" });
  if (THEME.logo)
    add(s, "clogo", `<img src="${asset(THEME.logo)}" alt="" style="width:129px;height:129px;display:block">`, 1420, 113);
  return s;
}
const accentRule = (s, id, x1, x2, y) => add(s, id, "", (x1 + x2) / 2, y, { w: x2 - x1, h: 4, css: "background:var(--blue)" });
const who = (o) => ({ name: o.name ?? THEME.presenter.name ?? "", role: o.role ?? THEME.presenter.role ?? "" });

// Cover({kicker, title, subtitle, name, role, titleSize, fonts})
function Cover(o) {
  const s = coverSlide(), p = who(o);
  if (o.notes) s.notes = o.notes;
  if (o.fonts) fonts(o.fonts, s.node);
  accentRule(s, "r1", 80, 178, 102);
  add(s, "kick", o.kicker ?? THEME.kicker, 80, 244, { a: "l", css: "font-size:23px;font-weight:700;color:var(--blue);letter-spacing:1.5px" });
  add(s, "ttl", o.title, 78, 334, { a: "l", css: `font-family:var(--mk-font-heading);font-size:${o.titleSize || 91}px;font-weight:600;letter-spacing:-0.01em;color:var(--ink)` });
  s.layouts.push(() => {                                   // long titles shrink to stay left of the photo
    const n = s.nodes.ttl;
    let fs = o.titleSize || 91;
    while (n.offsetWidth > 820 && fs > 50) { fs -= 2; n.style.fontSize = fs + "px"; }
  });
  if (o.subtitle) add(s, "sbt", o.subtitle, 80, 437, { a: "l", css: "font-size:34px;color:var(--muted)" });
  accentRule(s, "r2", 80, 187, 573);
  add(s, "name", p.name, 80, 634, { a: "l", css: "font-size:44px;font-weight:700;color:var(--ink)" });
  add(s, "role", p.role, 80, 689, { a: "l", css: "font-size:29px;font-weight:700;color:var(--blue)" });
  return s;
}

// Closing({title, subtitle, name, role, fonts}) — e.g. "Let's Build It." / "Thank you."
function Closing(o) {
  const s = coverSlide(), p = who(o);
  if (o.notes) s.notes = o.notes;
  if (o.fonts) fonts(o.fonts, s.node);
  accentRule(s, "r1", 80, 160, 53);
  add(s, "ttl", o.title, 76, 378, { a: "l", css: "font-family:var(--mk-font-heading);font-size:98px;font-weight:600;letter-spacing:-0.01em;color:var(--ink)" });
  if (o.subtitle) add(s, "sbt", o.subtitle, 80, 468, { a: "l", css: "font-size:34px;color:var(--muted)" });
  accentRule(s, "r2", 80, 187, 569);
  add(s, "name", p.name, 80, 628, { a: "l", css: "font-size:40px;font-weight:700;color:var(--ink)" });
  add(s, "role", p.role, 80, 677, { a: "l", css: "font-size:27px;font-weight:700;color:var(--blue)" });
  return s;
}

// Speaker notes: Slide(title, {notes}) or notes(s, text) for the slide, notes(s, text, k) for step k.
// Shown in the presenter view (P) and written into the PowerPoint notes pane by record / handout.
function notes(s, text, k) {
  if (Motion.strict && typeof text !== "string") failLoud("notes: text must be a string");
  if (k == null) s.notes = text; else (s.stepNotes = s.stepNotes || {})[k] = text;
}
const slideTitle = (s, i) => {
  const n = s.nodes.title || s.nodes.ttl;
  return (n && n.textContent.trim()) || `Slide ${i + 1}`;
};
// Deck windows (audience, presenter, its preview frames) only talk to pages from their own origin, so a site
// that embeds a published deck can't drive it or read where it is. A file:// page has the opaque origin
// "null", where postMessage needs "*" and the sender's origin also reads "null".
const LOCAL_FILE = location.origin === "null" || location.protocol === "file:";
const deckMsg = (win, msg) => {
  try { win && win.postMessage({ mk: "deck", ...msg }, LOCAL_FILE ? "*" : location.origin); } catch (_) {}
};
const fromDeck = (e) => !!e.data && e.data.mk === "deck" && (LOCAL_FILE ? e.origin === "null" || e.origin === "file://" : e.origin === location.origin);

// The deck runs in one of three modes, from the page's ?mode=:
//   (none)      the audience deck: keys, clicks, URL hash; P opens the presenter view
//   presenter   notes, timer, current + next step, slide list (deck/present.js); drives the audience window
//   mirror      a silent copy shown inside the presenter view; follows "goto" messages only
function startDeck() {
  const mode = new URLSearchParams(location.search).get("mode") || "audience";
  if (mode === "presenter") { presenterView(); return; }
  const mirror = mode === "mirror";
  const stage = getStage();
  let ready = false, presenter = null;
  const onChange = (cur) => {
    if (!ready) return;
    deckMsg(presenter, { type: "state", slide: cur.slide, step: cur.step });
    if (mirror) return;
    const h = `#${cur.slide + 1}${cur.step ? "." + cur.step : ""}`;   // #7 or #7.3: refresh / shared link land here
    if (location.hash !== h) try { history.replaceState(null, "", h); } catch (_) { /* sandboxed */ }
  };
  deckPlayer = makePlayer(deckSlides, stage, { onChange });
  window.deckInfo = () => ({ slide: deckPlayer.cur.slide, step: deckPlayer.cur.step, playing: deckPlayer.playing,
    steps: deckSlides.map(s => s.steps.length), handout: deckSlides.map(s => s.handout || [s.steps.length]),
    titles: deckSlides.map(slideTitle), notes: deckSlides.map(s => s.notes || ""),
    stepNotes: deckSlides.map(s => s.stepNotes || {}) });
  window.deckShow = (i, k) => deckPlayer.show(i, k);
  const go = (a) => {
    if (a.action === "next") deckPlayer.next();
    else if (a.action === "prev") deckPlayer.prev();
    else if (a.action === "goto") {
      const c = deckPlayer.cur;
      if (a.animate && a.slide === c.slide && a.step === c.step + 1) deckPlayer.next();
      else deckPlayer.show(a.slide, a.step);
    }
  };
  window.openPresenter = () => {
    const url = location.href.split(/[?#]/)[0] + "?mode=presenter";
    const w = window.open(url, "mk-presenter", "width=1280,height=760");
    if (!w) { alertBanner("Pop-up blocked: allow pop-ups for this page to open the presenter view (P)."); return null; }
    presenter = w;
    return w;
  };
  addEventListener("message", (e) => {
    const d = e.data;
    if (!fromDeck(e) || e.source === window) return;
    if (mirror) { if (d.type === "goto") go({ ...d, action: "goto" }); return; }
    presenter = e.source;                                            // the presenter view (also after it reloads)
    if (d.type === "hello") deckMsg(presenter, { type: "state", ...deckPlayer.cur });
    else if (d.type === "nav") go(d);
  });
  if (!mirror) {
    document.addEventListener("keydown", e => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;                 // browser shortcuts
      if (e.key === "Escape" && isLive(document.activeElement)) { document.activeElement.blur(); return; }
      if (isLive(e.target) || isLive(document.activeElement)) return;  // keys belong to the live zone / control
      if (["ArrowRight", " ", "PageDown", "Enter"].includes(e.key)) { e.preventDefault(); deckPlayer.next(); }
      else if (["ArrowLeft", "PageUp", "Backspace"].includes(e.key)) { e.preventDefault(); deckPlayer.prev(); }
      else if (e.key === "Home") deckPlayer.show(0, 0);
      else if (e.key === "p" || e.key === "P") openPresenter();
      else if (e.key === "f" || e.key === "F") {
        if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen();
      }
    });
    stage.addEventListener("click", (e) => { if (!isLive(e.target)) deckPlayer.next(); });
  } else document.body.classList.add("mk-mirror");
  const fit = () => { stage.style.transform = `scale(${Math.min(innerWidth / 1600, innerHeight / 900)})`; };
  addEventListener("resize", fit);
  fit();
  document.fonts.ready.then(() => {
    deckSlides.forEach(layoutTimeline);
    const fromHash = () => {
      const m = location.hash.match(/^#(\d+)(?:\.(\d+))?$/);
      if (!m) return null;
      const slide = Math.max(0, Math.min(deckSlides.length, +m[1]) - 1);
      return { slide, step: Math.min(deckSlides[slide].steps.length, +(m[2] || 0)) };
    };
    const at = mirror ? null : fromHash();
    if (at) deckPlayer.cur = at;
    if (!mirror) addEventListener("hashchange", () => { const h = fromHash(); if (h) deckPlayer.show(h.slide, h.step); });
    deckPlayer.renderInstant();
    ready = true;
    onChange(deckPlayer.cur);
    window.deckReady = true;
    if (mirror) deckMsg(window.parent, { type: "ready" });
  });
}
function alertBanner(text) {
  const b = document.createElement("div");
  b.className = "mk-toast-deck"; b.setAttribute("role", "status"); b.textContent = text;
  document.body.appendChild(b);
  setTimeout(() => b.remove(), 6000);
}

// 1.0 compatibility: decks call these as globals. The deck bundle (deck-engine/engine.js) installs them.
function installDeckGlobals() {
  Object.assign(window, {
    ENGINE_BASE, THEME, EASE, POP, HIDDEN, VANISH,
    Slide, Cover, Closing, startDeck, notes, add, result, svgPart, sub, lines, inlineRow, grid, live,
    P, step, show, hide, pulseOn, drawIn, fly, condense, multiply, sweep,
  });
}

Object.assign(Motion, { Slide, Cover, Closing, startDeck, notes, installDeckGlobals, deck: { slides: deckSlides } });


/* ==== deck/present.js ==== */
/* ---------------------------------------------------------------- deck/present.js
   The presenter view: press P in a deck (or open the deck with ?mode=presenter). It shows the current
   step, the next step, speaker notes, a timer and the slide list, and drives the audience window.
   Sync uses window.open + postMessage, which works from file:// (BroadcastChannel may not).
   Opened on its own (no audience window) it runs standalone, for rehearsal. */
function presenterView() {
  const base = location.href.split(/[?#]/)[0];
  const audience = window.opener && !window.opener.closed ? window.opener : null;
  const stage = getStage();
  stage.style.display = "none";
  document.body.classList.add("mk-presenter");
  document.title = "Presenter: " + document.title;
  const steps = deckSlides.map(s => s.steps.length);
  let cur = { slide: 0, step: 0 }, started = Date.now(), paused = 0, pausedAt = 0;

  const root = document.createElement("div");
  root.className = "mk-pv";
  root.innerHTML = `
    <section class="pv-main"><div class="pv-cap">Now <span class="pv-pos"></span></div>
      <div class="pv-frame"><iframe class="pv-cur" title="Current step" src="${base}?mode=mirror"></iframe></div>
      <div class="pv-notes" aria-live="polite"></div></section>
    <aside class="pv-side">
      <div class="pv-status"></div>
      <div class="pv-cap">Next</div>
      <div class="pv-frame pv-small"><iframe class="pv-next" title="Next step" src="${base}?mode=mirror"></iframe>
        <div class="pv-end" hidden>End of the deck</div></div>
      <div class="pv-bar"><span class="pv-timer" aria-label="Elapsed time">00:00</span><span class="pv-clock"></span></div>
      <div class="pv-controls">
        <button class="pv-btn-back">Back</button><button class="pv-btn-next">Next</button>
        <button class="pv-pause">Pause timer</button><button class="pv-reset">Reset timer</button>
      </div>
      <p class="pv-keys">Keys: → or Space next · ← back · Home first slide</p>
      <ol class="pv-list"></ol>
    </aside>`;
  document.body.appendChild(root);
  const $ = (q) => root.querySelector(q);
  const curF = $(".pv-cur"), nextF = $(".pv-next"), list = $(".pv-list");
  const status = $(".pv-status");
  status.textContent = audience ? "Linked to the audience window" : "Rehearsal: not linked (open the deck and press P to drive it)";
  status.classList.toggle("off", !audience);
  deckSlides.forEach((s, i) => {
    const li = document.createElement("li");
    li.innerHTML = `<button>${slideTitle(s, i).replace(/</g, "&lt;")}</button>`;
    li.firstChild.onclick = () => nav({ action: "goto", slide: i, step: 0 });
    list.appendChild(li);
  });

  const nextOf = (c) => c.step < steps[c.slide] ? { slide: c.slide, step: c.step + 1 }
    : c.slide + 1 < steps.length ? { slide: c.slide + 1, step: 0 } : null;
  const prevOf = (c) => c.step > 0 ? { slide: c.slide, step: c.step - 1 }
    : c.slide > 0 ? { slide: c.slide - 1, step: steps[c.slide - 1] } : c;
  const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const paras = (t) => esc(t).split(/\n\s*\n/).map(p => `<p>${p.replace(/\n/g, "<br>")}</p>`).join("");

  function render(animate) {
    const s = deckSlides[cur.slide], nx = nextOf(cur);
    $(".pv-pos").textContent = `slide ${cur.slide + 1} of ${steps.length}` +
      (steps[cur.slide] ? ` · ${cur.step ? `click ${cur.step} of ${steps[cur.slide]}` : `before click 1 of ${steps[cur.slide]}`}` : "");
    deckMsg(curF.contentWindow, { type: "goto", ...cur, animate });
    if (nx) deckMsg(nextF.contentWindow, { type: "goto", ...nx });
    nextF.style.visibility = nx ? "visible" : "hidden";
    $(".pv-end").hidden = !!nx;
    const sn = (s.stepNotes || {})[cur.step];
    $(".pv-notes").innerHTML = (s.notes || sn) ? paras(s.notes || "") + (sn ? `<div class="pv-stepnote">${paras(sn)}</div>` : "")
      : `<p class="pv-none">No notes for this slide.</p>`;
    [...list.children].forEach((li, i) => li.classList.toggle("on", i === cur.slide));
    list.children[cur.slide].scrollIntoView({ block: "nearest" });
  }
  function nav(a) {
    if (audience && !audience.closed) { deckMsg(audience, { type: "nav", ...a }); return; }   // the audience reports back
    const before = cur;
    cur = a.action === "next" ? (nextOf(cur) || cur) : a.action === "prev" ? prevOf(cur) : { slide: a.slide, step: a.step };
    render(cur.slide === before.slide && cur.step === before.step + 1);
  }
  addEventListener("message", (e) => {
    const d = e.data;
    if (!fromDeck(e)) return;
    if (d.type === "state") {
      const animate = d.slide === cur.slide && d.step === cur.step + 1;
      cur = { slide: d.slide, step: d.step }; render(animate);
    } else if (d.type === "ready") render(false);                    // a mirror frame finished loading
  });
  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || isLive(e.target)) return;
    if (["ArrowRight", " ", "PageDown", "Enter"].includes(e.key)) { e.preventDefault(); nav({ action: "next" }); }
    else if (["ArrowLeft", "PageUp", "Backspace"].includes(e.key)) { e.preventDefault(); nav({ action: "prev" }); }
    else if (e.key === "Home") nav({ action: "goto", slide: 0, step: 0 });
  });
  const timer = $(".pv-timer");
  const pause = $(".pv-pause");
  pause.onclick = () => { if (pausedAt) { paused += Date.now() - pausedAt; pausedAt = 0; } else pausedAt = Date.now();
                          pause.textContent = pausedAt ? "Resume timer" : "Pause timer"; };
  $(".pv-reset").onclick = () => { started = Date.now(); paused = 0; pausedAt = 0; pause.textContent = "Pause timer"; };
  $(".pv-btn-back").onclick = () => nav({ action: "prev" });
  $(".pv-btn-next").onclick = () => nav({ action: "next" });
  const two = (n) => String(n).padStart(2, "0");
  setInterval(() => {
    const ms = (pausedAt || Date.now()) - started - paused, t = Math.floor(ms / 1000);
    timer.textContent = `${two(Math.floor(t / 60))}:${two(t % 60)}`;
    timer.classList.toggle("paused", !!pausedAt);
    const d = new Date(); $(".pv-clock").textContent = `${two(d.getHours())}:${two(d.getMinutes())}`;
  }, 250);
  if (audience) deckMsg(audience, { type: "hello" });
  else {                                                 // rehearsal: start where the URL says (#7 or #7.3)
    const m = location.hash.match(/^#(\d+)(?:\.(\d+))?$/);
    if (m) { const slide = Math.max(0, Math.min(steps.length, +m[1]) - 1); cur = { slide, step: Math.min(steps[slide], +(m[2] || 0)) }; }
  }
  render(false);
  window.deckReady = true;
  window.presenterInfo = () => ({ cur, linked: !!audience, notes: $(".pv-notes").textContent, pos: $(".pv-pos").textContent });
}


/* ==== core/finish.js ==== */
/* ---------------------------------------------------------------- core/finish.js
   Runs last in the bundle: component option checks (see core/strict.js). */
strictWrapAll();
// A theme.js may pick the page's fonts: window.MOTION_THEME = { fonts: "modern", ... } (see Motion.fonts).
if (THEME.fonts) fonts(THEME.fonts);

})();
