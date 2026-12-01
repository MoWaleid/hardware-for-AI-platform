// Single source of truth for the session list on the hub.
// Set `released: true` when a session goes live. Unreleased sessions show only
// their number (no title), so the public site never spoils upcoming content.
window.HFAI_SESSIONS = [
  {
    num: 1,
    released: true,
    title: "How a neural network computes and learns",
    desc: "Network graphs, the forward pass, activations, the XOR limit, and how backpropagation trains weights.",
    href: "sessions/session-01/"
  },
  {
    num: 2,
    released: true,
    title: "From layers to convolution",
    desc: "A layer as a matrix, MAC by MAC, then a 3 × 3 kernel sliding over an image: padding, Sobel, blur, and post-processing.",
    href: "sessions/session-02/"
  },
  {
    num: 3,
    released: true,
    title: "Logic, FPGAs and VHDL",
    desc: "A lookup table that stores any logic function, then four full adders chained into an adder, with a carry that ripples.",
    href: "sessions/session-03/"
  },
  {
    num: 4,
    released: true,
    title: "Sequential Logic",
    desc: "A register that changes only on the rising clock edge, then an accumulator that adds up a stream of numbers.",
    href: "sessions/session-04/"
  },
  {
    num: 5,
    released: true,
    title: "Fixed-Point Arithmetic",
    desc: "One byte read two ways, a multiplication one bit at a time, and a decimal weight stored as an integer.",
    href: "sessions/session-05/"
  },
  { num: 6, released: false },
  { num: 7, released: false },
  { num: 8, released: false }
];

(function renderSessions() {
  var list = document.getElementById("session-list");
  if (!list) return;
  window.HFAI_SESSIONS.forEach(function (s) {
    var li = document.createElement("li");
    var n = String(s.num).padStart(2, "0");
    if (s.released) {
      li.className = "live";
      li.innerHTML =
        '<a class="row" href="' + s.href + '">' +
        '<span class="num">' + n + '</span>' +
        '<div><span class="title">' + s.title + '</span>' +
        '<div class="desc">' + s.desc + '</div></div>' +
        '<span class="state">Open &rarr;</span>' +
        '</a>';
    } else {
      li.className = "locked";
      li.innerHTML =
        '<div class="row">' +
        '<span class="num">' + n + '</span>' +
        '<div><span class="title">Unlocks after Session ' + s.num + '</span></div>' +
        '<span class="state">&mdash;</span>' +
        '</div>';
    }
    list.appendChild(li);
  });
})();

// Smooth in-page navigation for anchor links with gentle section highlight
(function initSmoothNav() {
  document.addEventListener("click", function (e) {
    var link = e.target.closest('a[href^="#"]');
    if (!link) return;
    var targetId = link.getAttribute("href").slice(1);
    if (!targetId) return;
    var targetEl = document.getElementById(targetId);
    if (!targetEl) return;
    e.preventDefault();
    targetEl.scrollIntoView({ behavior: "smooth", block: "start" });
    history.replaceState(null, "", "#" + targetId);
    targetEl.classList.remove("section-flash");
    void targetEl.offsetWidth;
    targetEl.classList.add("section-flash");
  });
})();
