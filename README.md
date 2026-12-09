# Hardware for AI — Interactive Platform

Interactive, in-browser simulations for the IEEE GUC Student Branch **Hardware for AI** committee. Each session gets its own module: change the numbers, watch every multiply and add, and follow how AI computation maps onto digital hardware.

## Structure

```
index.html                 Hub: lists sessions (released ones only)
motion/                    motion-kit runtime and the ieee-guc theme (vendored, generated: do not edit)
assets/css/platform.css    Page shell and per-simulation styles
assets/js/platform.js      Shared helpers (global `PF`): Sim, Figure, Controls, Svg, Canvas, Stats, Page
assets/js/sessions.js      Session registry: flip `released` to publish a session
sessions/session-NN/       index.html + app.js: one module per session
.nojekyll                  Serve files as-is on GitHub Pages
```

Every page is a motion-kit app: state lives in signals, every number is derived from it, and the kit's `Slider`, `Matrix`, `CellGrid`, `Table` and `NumberToken` do the controls and grids. Refresh the vendored runtime from the kit with:

```
python D:/Self_Development/motion-kit/motion.py vendor motion --theme ieee-guc
```

That command also writes `engine.js`, `engine.css` and `cover-chip.jpg`, which the platform does not use: delete them afterwards.

## Adding or releasing a session

1. Build the module in `sessions/session-NN/` (`index.html` as in the other sessions, plus `app.js` ending in `PF.start(...)`).
2. In `assets/js/sessions.js`, set that session's `released: true` and add its title, description, and `href`.

Unreleased sessions appear on the hub as numbered placeholders only, so upcoming topics are never spoiled.

## Running locally

Plain static files with no build step. Either open `index.html` directly, or serve the folder:

```
python -m http.server 8000
```

## Hosting

GitHub Pages: **Settings → Pages → Deploy from a branch → `main` / root**.
