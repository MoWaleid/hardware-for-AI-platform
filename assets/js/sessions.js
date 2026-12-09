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
