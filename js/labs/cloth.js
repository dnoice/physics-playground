/*
✒ Metadata
    - Title: Cloth Lab (digiSpace Edition - v2.29)
    - File Name: cloth.js
    - Relative Path: js/labs/cloth.js
    - Artifact Type: javascript
    - Version: 2.29.0
    - Date: 12/04/2026
    - Update: Friday, December 4, 2026
    - Author: Dennis 'dendogg' Smaltz
    - A.I. Acknowledgement: Anthropic - Claude Opus 5.5
    - Signature: ︻デ═─── ✦ ✦ ✦ | Aim Twice, Shoot Once!

✒ Changelog:
    - 2.29.0 (12/04/2026) [dendogg + Anthropic - Claude Opus 5.5] — The Weight
      tool and inverse masses, each link's tension and the pins' pull in
      newtons, the Hanging chain and Loaded span with their catenary and
      parabola, three Math checks, weights as objects, and every scene's own
      damping, gusts and tearing.
    - 2.21.1 (12/03/2026) [dendogg + Anthropic - Claude Opus 5.5] — On
      Dennis's call for shorter tooltips: the Wind and Gustiness notes and
      the Math page's wind and passes read in under 80 characters.
    - 2.19.0 (11/17/2026) [dendogg + Anthropic - Claude Opus 5.5] — On
      Dennis's call for easier selection: the pins become objects to select,
      with the selection contract, a list under Inspect (links held, peak and
      mean stretch), an Inspect card with Free this pin, and a target for the
      head-up display.
    Earlier entries: see CHANGELOG.md

✒ Description:
    Verlet cloth with distance constraints, wind, tearing, cutting, pins,
    hung weights and a ball collider, drawn with shading and a lining. A
    chain and a loaded span hang as the catenary and the parabola, and the
    pins weigh what hangs from them.

✒ Key Features:
    - Curtain, hammock, flag, fragile net, hanging chain and loaded span
      scenes.
    - Tearing past a stretch threshold, cutting with right-drag, pin and ball
      tools.
    - Wind with adjustable gustiness about its mean, and a ball whose size can
      be set.
    - Stretch and tearing-rate readouts with a runaway guard.
    - Pins to select (Select, Q) and inspect: the links each holds and how
      hard they pull.
    - A Weight tool: every point has its own mass, and each link's tension,
      summed from its corrections, gives the pins' pull in newtons.
    - The catenary and the parabola fitted through a chain or span, checked
      on the Math page with the pins' pull against the weight.

✒ Other Important Information:
    - Dependencies: none beyond the modules it imports
    - Compatible platforms: Evergreen browsers with ES modules, import maps
      and container queries (Chrome and Edge 105+, Firefox 110+, Safari
      16.4+)
---------
*/
import { genericState } from '../core/codec.js';
import { RAMP_HEAT, THEME } from '../core/color.js';
import { BLACK, WHITE, css, drawSphere, mixRgb } from '../core/draw.js';

import { PX_M, fmtPos, fmtQ, sig } from '../core/units.js';
import { TAU, clamp } from '../core/util.js';

import { camOf, toScreen } from '../shell/camera.js';
import { rebuild, setParam } from '../shell/lifecycle.js';

import { syncControl } from '../shell/panel.js';
import { PICK_PX, pickFrame } from '../shell/stage.js';
import { canvas } from '../shell/state.js';

/* ================================================================== */
/*  Lab 6 · Cloth                                                      */
/* ================================================================== */
export const CL_PTS = 5000, CL_LINKS = 10000, CL_MAXSTEP = 60;
/* Every point of the weave weighs 5 g; a hung weight adds its own mass to its point's. A weight's id in the selection
   is its point's number plus CL_PTS, so it never meets a pin's. The Loaded span's deck puts DECK_G on every point. */
export const CL_PT_G = 5, CL_WID = CL_PTS, DECK_G = 40;
const N_PER = CL_PT_G / 1000 * PX_M; // newtons per point-mass·px/s²
export const cloth = {
  id: 'cloth', name: 'Cloth', title: 'Verlet cloth',
  rig3: { plane: 'wall', yaw: 0.3, pitch: 0.07, fit: 1.46, height: 0.05, pitchMin: -0.05, target: [0, 0.12, 0] },
  zoomRange: [0.5, 10],
  eq: 'x<sub>n+1</sub> = 2x<sub>n</sub> − x<sub>n−1</sub> + aΔt<sup>2</sup>',
  eqTex: '\\mathbf x_{n+1} = 2\\mathbf x_n - \\mathbf x_{n-1} + \\mathbf a\\,\\Delta t^2',
  aria: 'Cloth simulation: a sheet of linked points hanging under gravity',
  blurb: 'A sheet of points stepped with position Verlet and held together by distance constraints that are relaxed several times per step. The fabric darkens where it bunches into folds and shows its lining where it turns over. Threads colour by how far they are stretched, and tear when they pass their limit.',
  interact: [
    '<b>Grab</b> pulls the nearest point. <b>Cut</b> slices every link your stroke crosses. <b>Pin</b> fixes or frees the point you click.',
    '<b>Ball</b> drags a round collider through the sheet, so you can drape and push it; set its size under Controls, and how gusty the wind blows.',
    'Hold <b>Shift</b> or use the right mouse button to cut with any tool. In 3D mode the right button still cuts and Shift-drag pans, so orbit with the middle button or the axis ball.',
  ],
  dock: { key: 'tool', label: 'Pointer tool', options: [
    { id: 'grab', label: 'Grab', key: 'g', icon: 'grab', get hint() { return `Drag to pull the cloth · ${cloth.is3D && cloth.is3D() ? 'right-drag' : 'Shift-drag or right-drag'} to cut`; } },
    { id: 'cut', label: 'Cut', key: 'c', icon: 'cut', hint: 'Drag across the cloth to slice it' },
    { id: 'pin', label: 'Pin', key: 'n', icon: 'pin', hint: 'Click a point to pin or free it' },
    { id: 'ball', label: 'Ball', key: 'b', icon: 'ball', hint: 'Drag the ball through the cloth to push and drape it' },
    { id: 'weight', label: 'Weight', key: 'w', icon: 'weight', get hint() { return `Click a point to hang ${cloth.p.weight} g from it, or click a weight to take it off`; } },
  ] },
  units: { len: 'px', m: PX_M }, scaleNote: 'In Cloth one pixel is 1.09 cm, as in Fluid and Collisions: the default gravity of 900 px/s² is 9.81 m/s². Every point of the weave weighs 5 g.',
  p: { tool: 'grab', gravity: 900, wind: 0, gust: 1, iters: 8, damping: 0.01, tearable: true, tear: 3, spacing: 14, fabric: true, ballK: 1, weight: 100, fits: true },
  presetId: 'curtain',
  // Every scene sets its damping, gusts and tearing too, since a preset sets only what it names.
  presets: [
    { id: 'curtain', label: 'Curtain', params: { gravity: 900, wind: 140, gust: 1, tear: 3, tearable: true, spacing: 14, iters: 8, damping: 0.01 } },
    { id: 'hammock', label: 'Hammock', params: { gravity: 900, wind: 0, gust: 1, tear: 3.4, tearable: true, spacing: 14, iters: 8, damping: 0.01 } },
    { id: 'flag', label: 'Flag in wind', params: { gravity: 250, wind: 700, gust: 1, tear: 4, tearable: true, spacing: 14, iters: 8, damping: 0.01 } },
    { id: 'net', label: 'Fragile net', params: { gravity: 900, wind: 0, gust: 1, tear: 1.7, tearable: true, spacing: 22, iters: 8, damping: 0.01 } },
    { id: 'chain', label: 'Hanging chain', params: { gravity: 900, wind: 0, gust: 1, tear: 3, tearable: true, spacing: 18, iters: 24, damping: 0.03 } },
    { id: 'span', label: 'Loaded span', params: { gravity: 900, wind: 0, gust: 1, tear: 3, tearable: true, spacing: 18, iters: 24, damping: 0.03 } },
  ],
  groups: [
    { id: 'setup', label: 'Setup', icon: 'flag' },
    { id: 'forces', label: 'Forces', icon: 'balance' },
    { id: 'fabric', label: 'Fabric', icon: 'texture' },
    { id: 'weights', label: 'Weights', icon: 'weight' },
    { id: 'ball', label: 'Ball', icon: 'sports_baseball' },
    { id: 'display', label: 'Display', icon: 'visibility' },
  ],
  controls: [
    { type: 'range', key: 'gravity', label: 'Gravity', min: 0, max: 2000, step: 10, qty: 'acc', group: 'forces' },
    { type: 'range', key: 'wind', label: 'Wind', min: -1500, max: 1500, step: 10, qty: 'acc', note: 'An acceleration; it pushes at 0.62 of this on average. Negative blows left.', group: 'forces' },
    { type: 'range', key: 'gust', label: 'Gustiness', min: 0, max: 2, step: 0.05, fmt: v => v.toFixed(2) + '×', note: 'How much the wind swings about its mean: 0 is steady, 2 a squall.', group: 'forces' },
    { type: 'range', key: 'ballK', label: 'Ball size', min: 0.5, max: 2, step: 0.05, fmt: v => v.toFixed(2) + '×', note: 'The ball of the Ball tool, relative to its size for this mesh.', group: 'ball' },
    { type: 'range', key: 'iters', label: 'Constraint iterations', min: 1, max: 24, step: 1, note: 'More iterations make the cloth stiffer.', group: 'fabric' },
    { type: 'range', key: 'damping', label: 'Damping', min: 0, max: 0.1, step: 0.001, group: 'forces' },
    { type: 'range', key: 'tear', label: 'Tear at stretch', min: 1.3, max: 6, step: 0.05, fmt: v => v.toFixed(2) + '× rest', group: 'fabric' },
    { type: 'range', key: 'spacing', label: 'Mesh spacing', min: 8, max: 30, step: 1, qty: 'len', rebuild: true, group: 'setup' },
    { type: 'toggle', key: 'tearable', label: 'Links can tear', group: 'fabric' },
    { type: 'range', key: 'weight', label: 'Weight', min: 10, max: 1000, step: 10, fmt: v => `${v} g`, note: 'What the Weight tool hangs. Every point of the cloth weighs 5 g.', group: 'weights' },
    { type: 'toggle', key: 'fabric', label: 'Shaded fabric surface', group: 'display', short: 'Shaded fabric' },
    { type: 'toggle', key: 'fits', label: 'Catenary and parabola', group: 'display', short: 'Fits', note: 'On a chain or span: the two curves through its pins and its lowest point.' },
  ],
  actions: [
    { label: 'Release all pins', run() { cloth.pin.fill(0); } },
    { label: 'Calm the cloth', run() { const c = cloth; c.ox.set(c.x.subarray(0, c.n)); c.oy.set(c.y.subarray(0, c.n)); } },
    { label: 'Take off every weight', run() { const c = cloth; for (let i = 0; i < c.n; i++) if (c.wt[i] > c.deckG(i)) c.setWeight(i, c.deckG(i)); if (c.sel >= CL_WID) c.sel = null; } },
  ],
  x: new Float64Array(CL_PTS), y: new Float64Array(CL_PTS), ox: new Float64Array(CL_PTS), oy: new Float64Array(CL_PTS), pin: new Uint8Array(CL_PTS),
  // A point's hung mass in grams and its inverse mass, in points (1 for a bare point); the tension each link held over
  // the last step, as the sum of its corrections, in point-masses·px (divide by Δt² for a force).
  wt: new Float32Array(CL_PTS), im: new Float64Array(CL_PTS).fill(1), T: new Float64Array(CL_LINKS),
  la: new Int32Array(CL_LINKS), lb: new Int32Array(CL_LINKS), rest: new Float32Array(CL_LINKS), alive: new Uint8Array(CL_LINKS), lbin: new Uint8Array(CL_LINKS),
  hL: new Int32Array(CL_PTS), vL: new Int32Array(CL_PTS), cols: 0, rows: 0, sp0: 14, rightButton: true, line: null, deckY: 0,
  n: 0, L: 0, w: 800, h: 600, grab: null, ball: null, cutting: false, lastCut: null, cutTrail: [], capped: 0, tearClock: 0, tornLast: 0, tearRate: 0,
  meanStretch: 0, maxStretch: 0, aliveCount: 0,
  dt() { return 1 / 120; }, maxSteps: 16,

  ballR() { return clamp(this.p.spacing * 3.5, 30, 90) * this.p.ballK; },
  setWeight(i, g) { this.wt[i] = g; this.im[i] = CL_PT_G / (CL_PT_G + g); this.fitT = NaN; },
  build(preset, w, h) {
    Object.assign(this, { w, h, n: 0, L: 0, grab: null, ball: null, cutTrail: [], capped: 0, tearClock: 0, tornLast: 0, tearRate: 0, sel: null, line: null, fitT: NaN });
    this.wt.fill(0); this.im.fill(1); this.T.fill(0);
    if (preset === 'chain' || preset === 'span') { this.buildLine(preset, w, h); return; }
    let s = this.p.spacing, cols, rows, x0, y0;
    if (preset === 'flag') { cols = Math.floor(w * 0.5 / s); rows = Math.floor(cols * 0.6); x0 = w * 0.18; y0 = h * 0.14; }
    else { cols = Math.floor(w * 0.66 / s); rows = Math.floor(h * 0.6 / s); y0 = h * 0.08; }
    cols = clamp(cols, 6, 90); rows = clamp(rows, 4, 60);
    while (cols * rows > 4400) { cols--; rows = Math.max(4, rows - 1); }
    if (preset !== 'flag') x0 = (w - (cols - 1) * s) / 2;
    const id = (c, r) => r * cols + c;
    // The weave's shape, for a dataset's tracks: point i sits at column i % cols, row ⌊i / cols⌋.
    this.cols = cols; this.rows = rows; this.spacing = s;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const i = this.n++, X = x0 + c * s, Y = y0 + r * s;
      this.x[i] = X; this.y[i] = Y; this.ox[i] = X; this.oy[i] = Y; this.pin[i] = 0;
    }
    const link = (a, b) => { const k = this.L++; this.la[k] = a; this.lb[k] = b; this.rest[k] = Math.hypot(this.x[b] - this.x[a], this.y[b] - this.y[a]); this.alive[k] = 1; };
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      if (c < cols - 1) { this.hL[id(c, r)] = this.L; link(id(c, r), id(c + 1, r)); }
      if (r < rows - 1) { this.vL[id(c, r)] = this.L; link(id(c, r), id(c, r + 1)); }
    }
    this.cols = cols; this.rows = rows; this.sp0 = s;
    if (preset === 'curtain') { for (let c = 0; c < cols; c += 3) this.pin[id(c, 0)] = 1; this.pin[id(cols - 1, 0)] = 1; }
    else if (preset === 'hammock') { this.pin[id(0, 0)] = 1; this.pin[id(cols - 1, 0)] = 1; }
    else if (preset === 'flag') { for (let r = 0; r < rows; r++) this.pin[id(0, r)] = 1; }
    else if (preset === 'net') { for (let c = 0; c < cols; c++) this.pin[id(c, 0)] = 1; }
    this.aliveCount = this.L;
  },
  /* One line of points between two pins at one height, its length 1.46 times the span. The chain's links are all one
     length, so its weight is spread evenly along it. The span's are cut so that, hanging, its points stand at equal
     steps across the span, as a suspension bridge's hangers do: each carries one step of the deck, so its weight is
     spread evenly across the span instead. Both start in a V and fall into shape. */
  buildLine(preset, w, h) {
    const D = Math.min(w * 0.56, h * 0.6 / 0.52), ell = D * 1.46, L = clamp(Math.round(ell / this.p.spacing), 12, 120), n = L + 1;
    const x0 = (w - D) / 2, y0 = h * 0.12, rest = this.rest;
    if (preset === 'chain') rest.fill(ell / L, 0, L);
    else {
      // The parabola of this span and length: its sag found by bisection on the length of its chords.
      const chords = sag => { let s = 0; for (let k = 0; k < L; k++) { const a = k / L, b = (k + 1) / L; s += Math.hypot(D / L, 4 * sag * (b * (1 - b) - a * (1 - a))); } return s; };
      let lo = 0, hi = ell; for (let it = 0; it < 60; it++) { const m = (lo + hi) / 2; if (chords(m) < ell) lo = m; else hi = m; }
      for (let k = 0; k < L; k++) { const a = k / L, b = (k + 1) / L; rest[k] = Math.hypot(D / L, 4 * lo * (b * (1 - b) - a * (1 - a))); }
      this.deckY = y0 + lo + D * 0.05;
    }
    // The V: each half runs straight from its pin to the middle, at the slope that makes the span.
    let sum = 0; for (let k = 0; k < L; k++) sum += rest[k];
    const c = D / sum, sn = Math.sqrt(1 - c * c), half = L >> 1;
    this.x[0] = x0; this.y[0] = y0;
    for (let k = 0; k < L; k++) { this.x[k + 1] = this.x[k] + rest[k] * c; this.y[k + 1] = this.y[k] + (k < half ? 1 : -1) * rest[k] * sn; }
    this.x[L] = x0 + D; this.y[L] = y0;
    for (let i = 0; i < n; i++) { this.ox[i] = this.x[i]; this.oy[i] = this.y[i]; this.pin[i] = 0; }
    for (let k = 0; k < L; k++) { this.la[k] = k; this.lb[k] = k + 1; this.alive[k] = 1; this.hL[k] = k; }
    Object.assign(this, { n, L, cols: n, rows: 1, spacing: this.p.spacing, sp0: ell / L, line: preset, aliveCount: L });
    this.pin[0] = this.pin[L] = 1;
    if (preset === 'span') for (let i = 1; i < L; i++) this.setWeight(i, DECK_G);
  },
  worldRect() { return { w: this.w, h: this.h }; },
  step(dt) {
    const n = this.n, X = this.x, Y = this.y, OX = this.ox, OY = this.oy, pin = this.pin, im = this.im, dt2 = dt * dt;
    const g = this.p.gravity, wd = this.p.wind, damp = 1 - this.p.damping, t = this.t, G = this.grab;
    let capped = 0;
    for (let i = 0; i < n; i++) {
      if (pin[i] || (G && G.i === i)) continue;
      let vx = (X[i] - OX[i]) * damp, vy = (Y[i] - OY[i]) * damp;
      const sp = vx * vx + vy * vy;
      if (sp > CL_MAXSTEP * CL_MAXSTEP) { const k = CL_MAXSTEP / Math.sqrt(sp); vx *= k; vy *= k; capped++; }
      OX[i] = X[i]; OY[i] = Y[i];
      let ax = 0, ay = g;
      if (wd) {
        // Gusts swing about a mean push of 0.62 of the wind; Gustiness scales the swing and leaves the mean alone. The
        // wind pushes on the cloth's area, so a point with a weight on it is pushed no harder and moves less.
        const gk = this.p.gust, gust = 0.62 + gk * (0.38 * Math.sin(t * 1.9 + Y[i] * 0.017) + 0.25 * Math.sin(t * 5.3 + X[i] * 0.031 + Y[i] * 0.011));
        ax += wd * gust * im[i]; ay += wd * 0.18 * gk * Math.sin(t * 3.1 + X[i] * 0.02) * im[i];
      }
      X[i] += vx + ax * dt2; Y[i] += vy + ay * dt2;
    }
    this.capped += capped;
    if (G) { const i = G.i; OX[i] = X[i]; OY[i] = Y[i]; X[i] = G.tx; Y[i] = G.ty; }
    const la = this.la, lb = this.lb, rest = this.rest, alive = this.alive, tear = this.p.tearable ? this.p.tear : Infinity, gi = G ? G.i : -1, B = this.ball, BR = this.ballR(), T = this.T;
    T.fill(0, 0, this.L);
    for (let it = 0; it < this.p.iters; it++) {
      for (let k = 0; k < this.L; k++) {
        if (!alive[k]) continue;
        const a = la[k], b = lb[k], dx = X[b] - X[a], dy = Y[b] - Y[a], d = Math.sqrt(dx * dx + dy * dy) || 1e-9;
        if (d > rest[k] * tear) { alive[k] = 0; continue; }
        // Each end moves in proportion to its inverse mass, so a weighted point gives way less than a bare one. The
        // corrections a link makes over a step, over Δt², are the force it pulls with: its tension.
        const wa = pin[a] || a === gi ? 0 : im[a], wb = pin[b] || b === gi ? 0 : im[b], ws = wa + wb;
        if (!ws) continue;
        const c = (d - rest[k]) / ws, diff = c / d;
        T[k] += c;
        X[a] += dx * diff * wa; Y[a] += dy * diff * wa; X[b] -= dx * diff * wb; Y[b] -= dy * diff * wb;
      }
      if (B) {
        const r2 = BR * BR;
        for (let i = 0; i < n; i++) {
          if (pin[i]) continue;
          const dx = X[i] - B.x, dy = Y[i] - B.y, d2 = dx * dx + dy * dy;
          if (d2 < r2) { const d = Math.sqrt(d2) || 1e-6; X[i] = B.x + dx / d * BR; Y[i] = B.y + dy / d * BR; }
        }
      }
    }
    const hb = this.h - 3, wr = this.w - 3;
    for (let i = 0; i < n; i++) {
      if (Y[i] > hb) { Y[i] = hb; OX[i] = X[i] - (X[i] - OX[i]) * 0.6; }
      else if (Y[i] < 3) { Y[i] = 3; OX[i] = X[i] - (X[i] - OX[i]) * 0.6; }
      if (X[i] < 3) X[i] = 3; else if (X[i] > wr) X[i] = wr;
    }
    if ((this.tearClock += dt) >= 0.5) {
      let a = 0; for (let k = 0; k < this.L; k++) a += alive[k];
      const torn = this.L - a; this.tearRate = (torn - this.tornLast) / this.tearClock; this.tornLast = torn; this.tearClock = 0;
    }
  },
  nearest(p, maxD) {
    maxD = Math.max(this.p.spacing * 0.75, maxD / camOf(this).z);
    let best = -1, bd = maxD * maxD;
    for (let i = 0; i < this.n; i++) { const d = (this.x[i] - p.x) ** 2 + (this.y[i] - p.y) ** 2; if (d < bd) { bd = d; best = i; } }
    return best;
  },
  cut(p0, p1) {
    const X = this.x, Y = this.y, ax = p0.x, ay = p0.y, bx = p1.x, by = p1.y;
    const cross = (x1, y1, x2, y2, x3, y3) => (x2 - x1) * (y3 - y1) - (y2 - y1) * (x3 - x1);
    for (let k = 0; k < this.L; k++) {
      if (!this.alive[k]) continue;
      const a = this.la[k], b = this.lb[k];
      const d1 = cross(ax, ay, bx, by, X[a], Y[a]), d2 = cross(ax, ay, bx, by, X[b], Y[b]);
      const d3 = cross(X[a], Y[a], X[b], Y[b], ax, ay), d4 = cross(X[a], Y[a], X[b], Y[b], bx, by);
      if (((d1 > 0) !== (d2 > 0)) && ((d3 > 0) !== (d4 > 0))) this.alive[k] = 0;
    }
  },
  cursorAt(p) {
    const tool = this.p.tool;
    if (tool === 'cut' || tool === 'ball') return 'crosshair';
    if (tool === 'weight') return this.weightAt(p) >= 0 || this.nearest(p, 20) >= 0 ? 'cell' : 'default';
    return this.nearest(p, tool === 'pin' ? 20 : 40) >= 0 ? (tool === 'grab' ? 'grab' : 'cell') : 'default';
  },
  /* The weight drawn under the pointer, by its point's number, or -1. A weight hangs below its point. */
  weightAt(p) {
    let best = -1, bd = Infinity;
    for (let i = 0; i < this.n; i++) {
      if (this.wt[i] <= this.deckG(i)) continue;
      const b = this.bobOf(i), d = Math.hypot(p.x - b.x, p.y - b.y);
      if (d < b.r + 6 / camOf(this).z && d < bd) { bd = d; best = i; }
    }
    return best;
  },
  /* Where a weight's body hangs, in stage pixels, and its size: it grows as the cube root of its mass. */
  bobOf(i) { const r = 4 + 4 * Math.cbrt(this.hungG(i) / 100); return { x: this.x[i], y: this.y[i] + 4 + r * 1.3, r }; },
  pointerDown(p, e) {
    const tool = this.p.tool;
    if (tool === 'cut' || e.shiftKey || e.button === 2) { this.cutting = true; this.lastCut = p; this.cutTrail = [{ ...p, t: performance.now() }]; return; }
    if (tool === 'ball') { this.ball = { x: p.x, y: p.y }; return; }
    if (tool === 'pin') { const i = this.nearest(p, 20); if (i >= 0) this.pin[i] = this.pin[i] ? 0 : 1; return; }
    if (tool === 'weight') {
      const w = this.weightAt(p), i = w >= 0 ? w : this.nearest(p, 20); if (i < 0) return;
      const b = this.deckG(i), on = this.wt[i] <= b;
      this.setWeight(i, on ? b + this.p.weight : b);
      if (on) this.sel = CL_WID + i; else if (this.sel === CL_WID + i) this.sel = null;
      return;
    }
    const i = this.nearest(p, 40);
    if (i >= 0) { this.grab = { i, tx: p.x, ty: p.y }; canvas.style.cursor = 'grabbing'; }
  },
  pointerMove(p, e, down) {
    if (!down) return;
    if (this.cutting) { this.cut(this.lastCut, p); this.lastCut = p; this.cutTrail.push({ ...p, t: performance.now() }); if (this.cutTrail.length > 40) this.cutTrail.shift(); }
    else if (this.ball) { this.ball.x = p.x; this.ball.y = p.y; }
    else if (this.grab) { this.grab.tx = clamp(p.x, 3, this.w - 3); this.grab.ty = clamp(p.y, 3, this.h - 3); }
  },
  pointerUp() { this.cutting = false; this.grab = null; this.ball = null; },
  draw(g, w, h) {
    const z = camOf(this).z, px = 1 / z;
    g.fillStyle = THEME.ink; g.fillRect(0, 0, w, h);
    g.strokeStyle = THEME.rule; g.lineWidth = px; g.globalAlpha = 0.5;
    g.beginPath(); for (let x = 40; x < w; x += 40) { g.moveTo(x, 0); g.lineTo(x, h); } for (let y = 40; y < h; y += 40) { g.moveTo(0, y); g.lineTo(w, y); } g.stroke();
    g.globalAlpha = 1;
    const X = this.x, Y = this.y, BINS = 12, lbin = this.lbin;
    if (this.p.fabric) this.drawFabric(g);
    let sum = 0, mx = 0, cnt = 0;
    for (let k = 0; k < this.L; k++) {
      if (!this.alive[k]) continue;
      const a = this.la[k], b = this.lb[k], s = Math.hypot(X[b] - X[a], Y[b] - Y[a]) / this.rest[k] - 1;
      sum += s; if (s > mx) mx = s; cnt++;
      lbin[k] = Math.min(BINS - 1, Math.max(0, (s / 0.5 * BINS) | 0));
    }
    this.meanStretch = cnt ? sum / cnt : 0; this.maxStretch = mx; this.aliveCount = cnt;
    if (this.line === 'span') this.drawDeck(g, px);
    g.lineWidth = (this.line ? 3 : this.p.spacing > 18 ? 1.6 : 1.2) / Math.sqrt(z);
    if (this.p.fabric && !this.line) g.globalAlpha = 0.6;
    for (let b = 0; b < BINS; b++) {
      g.strokeStyle = RAMP_HEAT.css[Math.round(70 + 185 * b / (BINS - 1))];
      g.beginPath(); let any = false;
      for (let k = 0; k < this.L; k++) { if (!this.alive[k] || lbin[k] !== b) continue; const a = this.la[k], c = this.lb[k]; g.moveTo(X[a], Y[a]); g.lineTo(X[c], Y[c]); any = true; }
      if (any) g.stroke();
    }
    g.globalAlpha = 1;
    if (this.line) {
      // A ball chain: a bead at every point, and the two curves through its pins and lowest point.
      g.fillStyle = '#c9d3df'; const br = Math.max(1.6, 2.4 / Math.sqrt(z));
      for (let i = 0; i < this.n; i++) { g.beginPath(); g.arc(X[i], Y[i], br, 0, TAU); g.fill(); }
      if (this.p.fits) this.drawFits(g, px);
    }
    this.drawWeights(g, px);
    const pinR = this.pinR();
    for (let i = 0; i < this.n; i++) if (this.pin[i]) drawSphere(g, X[i], Y[i], pinR, [242, 165, 65]);
    if (this.grab) { const i = this.grab.i; g.strokeStyle = THEME.text; g.lineWidth = 1.5 * px; g.beginPath(); g.arc(X[i], Y[i], 7 * px + 2, 0, TAU); g.stroke(); }
    const BR = this.ballR(), bp = this.ball || (this.p.tool === 'ball' ? this.hover : null);
    if (this.ball) drawSphere(g, bp.x, bp.y, BR, [150, 162, 178], 0.96);
    else if (bp) {
      const grd = g.createRadialGradient(bp.x - BR * 0.35, bp.y - BR * 0.35, BR * 0.1, bp.x, bp.y, BR);
      grd.addColorStop(0, 'rgba(242,165,65,0.14)'); grd.addColorStop(1, 'rgba(242,165,65,0.04)');
      g.fillStyle = grd; g.beginPath(); g.arc(bp.x, bp.y, BR, 0, TAU); g.fill();
      g.strokeStyle = THEME.amber; g.globalAlpha = 0.45; g.lineWidth = 1.5 * px; g.stroke(); g.globalAlpha = 1;
    }
    const now = performance.now();
    this.cutTrail = this.cutTrail.filter(q => now - q.t < 350);
    if (this.cutTrail.length > 1) {
      g.strokeStyle = THEME.crit; g.lineWidth = 2 * px; g.globalAlpha = 0.8; g.beginPath();
      this.cutTrail.forEach((q, k) => k ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y)); g.stroke(); g.globalAlpha = 1;
    }
  },
  /* The span's deck: a level road under the cable, hung from every point on a vertical hanger, so each point carries
     one equal step of it. */
  drawDeck(g, px) {
    const X = this.x, Y = this.y, n = this.n, dy = this.deckY;
    g.strokeStyle = '#7d8896'; g.lineWidth = 1.2 * px; g.beginPath();
    for (let i = 1; i < n - 1; i++) { g.moveTo(X[i], Y[i]); g.lineTo(X[i], dy); }
    g.stroke();
    g.fillStyle = '#3a4350'; g.fillRect(X[0], dy, X[n - 1] - X[0], 7);
    g.fillStyle = '#5b6675'; g.fillRect(X[0], dy, X[n - 1] - X[0], 2);
  },
  /* Each hung weight: a hook from its point and a brass slotted mass, sized by the cube root of its grams. */
  drawWeights(g, px) {
    const X = this.x, Y = this.y;
    for (let i = 0; i < this.n; i++) {
      if (this.wt[i] <= this.deckG(i)) continue;
      const b = this.bobOf(i), sel = this.sel === CL_WID + i;
      g.strokeStyle = '#9aa4b2'; g.lineWidth = 1.2 * px; g.beginPath(); g.moveTo(X[i], Y[i]); g.lineTo(b.x, b.y - b.r * 1.1); g.stroke();
      g.fillStyle = '#b8913a'; g.beginPath(); g.roundRect(b.x - b.r, b.y - b.r * 1.1, b.r * 2, b.r * 2.2, b.r * 0.3); g.fill();
      g.fillStyle = '#e2c27a'; g.fillRect(b.x - b.r, b.y - b.r * 0.15, b.r * 2, Math.max(px, b.r * 0.18));
      if (sel) { g.strokeStyle = THEME.text; g.lineWidth = 1.5 * px; g.beginPath(); g.arc(b.x, b.y, b.r * 1.6 + 2 * px, 0, TAU); g.stroke(); }
    }
  },
  /* The catenary (cyan) and the parabola (amber, dashed) through a chain's pins and its lowest point. */
  drawFits(g, px) {
    const F = this.lineFit(); if (!F) return;
    const { D, h, a, xm, yp } = F, K = 64;
    g.lineWidth = 1.5 * px;
    g.strokeStyle = THEME.cyan; g.globalAlpha = 0.75; g.beginPath();
    for (let k = 0; k <= K; k++) { const u = (k / K - 0.5) * D; g.lineTo(xm + u, yp + h - a * (Math.cosh(u / a) - 1)); }
    g.stroke();
    g.strokeStyle = THEME.amber; g.setLineDash([6 * px, 5 * px]); g.beginPath();
    for (let k = 0; k <= K; k++) { const u = (k / K - 0.5) * D; g.lineTo(xm + u, yp + h * (1 - (2 * u / D) ** 2)); }
    g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
    // The labels sit in the bowl between the pins, clear of the dock at the stage's right edge.
    g.font = `${11 * px}px ui-monospace, monospace`; g.textAlign = 'center'; g.textBaseline = 'middle';
    const ly = yp + h * 0.3;
    g.fillStyle = THEME.cyan; g.fillText(`catenary  ${(F.rmsCat * 100).toFixed(2)} % off`, xm, ly);
    g.fillStyle = THEME.amber; g.fillText(`parabola  ${(F.rmsPar * 100).toFixed(2)} % off`, xm, ly + 16 * px);
  },
  /* Fabric panels between intact grid cells. Brightness follows the panel's
     area against its rest area: bunched cloth turns away from the light and
     darkens, a panel whose area flips sign has folded over to show its lining. */
  drawFabric(g) {
    const FB = 12, cols = this.cols, rows = this.rows, X = this.x, Y = this.y, A = this.alive, hL = this.hL, vL = this.vL, A0 = this.sp0 * this.sp0;
    const paths = Array.from({ length: FB * 2 }, () => new Path2D());
    const used = new Uint8Array(FB * 2);
    for (let r = 0; r < rows - 1; r++) for (let c = 0; c < cols - 1; c++) {
      const a = r * cols + c, b = a + 1, d = a + cols, e = d + 1;
      if (!A[hL[a]] || !A[hL[d]] || !A[vL[a]] || !A[vL[b]]) continue;
      const q = 0.5 * ((X[e] - X[a]) * (Y[d] - Y[b]) - (Y[e] - Y[a]) * (X[d] - X[b])) / A0, m = Math.abs(q);
      const lum = clamp(0.24 + 0.76 * Math.pow(Math.min(m, 1), 1.6) + (m > 1 ? (m - 1) * 0.2 : 0), 0.2, 1.15);
      const k = Math.min(FB - 1, (lum / 1.15 * FB) | 0) + (q < 0 ? FB : 0);
      const P = paths[k]; P.moveTo(X[a], Y[a]); P.lineTo(X[b], Y[b]); P.lineTo(X[e], Y[e]); P.lineTo(X[d], Y[d]); P.closePath(); used[k] = 1;
    }
    const front = [62, 92, 130], back = [132, 94, 62];
    for (let k = 0; k < FB * 2; k++) {
      if (!used[k]) continue;
      const lum = ((k % FB) + 0.5) / FB * 1.15, base = k < FB ? front : back;
      g.fillStyle = css(lum <= 1 ? mixRgb(BLACK, base, lum) : mixRgb(base, WHITE, (lum - 1) * 1.6));
      g.fill(paths[k]);
    }
  },
  /* The readouts draw() refreshes in 2D. */
  measure3() {
    const X = this.x, Y = this.y;
    let sum = 0, mx = 0, cnt = 0;
    for (let k = 0; k < this.L; k++) {
      if (!this.alive[k]) continue;
      const a = this.la[k], b = this.lb[k], s = Math.hypot(X[b] - X[a], Y[b] - Y[a]) / this.rest[k] - 1;
      sum += s; if (s > mx) mx = s; cnt++;
    }
    this.meanStretch = cnt ? sum / cnt : 0; this.maxStretch = mx; this.aliveCount = cnt;
  },
  /* Screen overlay in 3D: the cut trail, the grab handle and what the tool would act on. */
  overlay3(g) {
    this.measure3();
    const k = this.plane3().k, lift = i => (this.relief3 ? this.relief3[i] * k : 0), H = this.hover, tool = this.p.tool, X = this.x, Y = this.y;
    const now = performance.now();
    if (this.cutTrail.length) this.cutTrail = this.cutTrail.filter(q => now - q.t < 350);
    if (this.cutTrail.length > 1) {
      g.strokeStyle = THEME.crit; g.lineWidth = 2; g.globalAlpha = 0.85; g.lineJoin = 'round'; g.beginPath();
      let on = false;
      for (const q of this.cutTrail) { const s = this.project3(q.x, q.y, 0.04); if (!s) continue; if (on) g.lineTo(s.x, s.y); else g.moveTo(s.x, s.y); on = true; }
      g.stroke(); g.globalAlpha = 1;
    }
    if (this.grab) {
      const i = this.grab.i, s = this.project3(X[i], Y[i], lift(i));
      if (s) {
        g.strokeStyle = THEME.text; g.lineWidth = 1.5; g.beginPath(); g.arc(s.x, s.y, 9, 0, TAU); g.stroke();
        g.fillStyle = THEME.amber; g.beginPath(); g.arc(s.x, s.y, 3, 0, TAU); g.fill();
      }
      return;
    }
    if (!H || this.cutting || this.ball) return;
    if (tool === 'ball') {
      const R = this.ballR();
      g.strokeStyle = THEME.amber; g.globalAlpha = 0.6; g.lineWidth = 1.5; g.setLineDash([5, 5]); g.beginPath();
      for (let a = 0; a <= 40; a++) { const s = this.project3(H.x + R * Math.cos(a / 40 * TAU), H.y + R * Math.sin(a / 40 * TAU), 0); if (s) g.lineTo(s.x, s.y); }
      g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
    } else if (tool === 'cut') {
      const s = this.project3(H.x, H.y, 0);
      if (s) { g.strokeStyle = THEME.crit; g.lineWidth = 1.5; g.globalAlpha = 0.7; g.beginPath(); g.arc(s.x, s.y, 7, 0, TAU); g.stroke(); g.globalAlpha = 1; }
    } else {
      const i = tool === 'weight' && this.weightAt(H) >= 0 ? this.weightAt(H) : this.nearest(H, tool === 'pin' || tool === 'weight' ? 20 : 40); if (i < 0) return;
      const s = this.project3(X[i], Y[i], lift(i)); if (!s) return;
      g.strokeStyle = tool === 'pin' && this.pin[i] ? THEME.crit : THEME.amber; g.lineWidth = 1.5; g.globalAlpha = 0.9;
      g.beginPath(); g.arc(s.x, s.y, 9, 0, TAU); g.stroke(); g.globalAlpha = 1;
    }
  },
  mini(g, k) {
    g.fillStyle = 'rgba(95,208,223,0.75)'; const r = Math.max(1, 0.9 / k);
    for (let i = 0; i < this.n; i++) g.fillRect(this.x[i] - r, this.y[i] - r, 2 * r, 2 * r);
  },
  pins() { let p = 0; for (let i = 0; i < this.n; i++) p += this.pin[i]; return p; },
  /* ---------- the Weight instrument: what hangs, what each link pulls with, and what the pins hold ---------- */
  weights() { let k = 0; for (let i = 0; i < this.n; i++) if (this.wt[i] > this.deckG(i)) k++; return k; },
  /* The deck's share on a point of the Loaded span, which every point between its ends carries; a hung weight's own
     grams are what lies above it. */
  deckG(i) { return this.line === 'span' && i > 0 && i < this.n - 1 ? DECK_G : 0; },
  hungG(i) { return this.wt[i] - this.deckG(i); },
  tensionN(k) { const dt = this.dt(); return this.T[k] / (dt * dt) * N_PER; },
  /* The weight of everything the pins hold, in newtons: every free point with what hangs from it. */
  hungN() { let m = 0; for (let i = 0; i < this.n; i++) if (!this.pin[i]) m += 1 / this.im[i]; return m * this.p.gravity * N_PER; },
  /* The pins' upward pull on the cloth, from the tension of every link that runs from a pin to a free point. */
  pinPullN() {
    const X = this.x, Y = this.y, P = this.pin, gi = this.grab ? this.grab.i : -1;
    let up = 0;
    for (let k = 0; k < this.L; k++) {
      if (!this.alive[k]) continue;
      const a = this.la[k], b = this.lb[k]; if (P[a] === P[b] || a === gi || b === gi) continue;
      const p = P[a] ? a : b, q = P[a] ? b : a, d = Math.hypot(X[q] - X[p], Y[q] - Y[p]) || 1;
      up += this.tensionN(k) * (Y[q] - Y[p]) / d;
    }
    return up;
  },
  /* The fastest free point, in px/s: the cloth counts as at rest below 1 px/s. */
  vMax() { const X = this.x, Y = this.y, OX = this.ox, OY = this.oy, k = 1 / this.dt(); let v = 0; for (let i = 0; i < this.n; i++) if (!this.pin[i]) v = Math.max(v, Math.hypot(X[i] - OX[i], Y[i] - OY[i]) * k); return v; },
  /* What the pins' pull can be weighed against: at rest, with nothing else holding or pushing the cloth. */
  weighable() {
    if (!this.pins()) return 'No pin holds the cloth.';
    if (this.p.wind) return 'The wind pushes on the cloth too: set Wind to 0 to weigh it.';
    if (this.grab || this.ball) return 'A hand or the ball holds part of it.';
    const floor = this.h - 3.5; for (let i = 0; i < this.n; i++) if (!this.pin[i] && this.y[i] > floor) return 'Part of the cloth lies on the floor, which holds that part.';
    return this.vMax() > 1 ? 'Waiting for the cloth to come to rest…' : null;
  },
  /* The link a point hangs from: of its live links, the one whose far end is highest. */
  linkAbove(i) {
    let best = -1, by = Infinity;
    for (let k = 0; k < this.L; k++) { if (!this.alive[k] || (this.la[k] !== i && this.lb[k] !== i)) continue; const o = this.la[k] === i ? this.lb[k] : this.la[k]; if (this.y[o] < by) { by = this.y[o]; best = k; } }
    return best;
  },
  /* A chain or span against the two curves through its pins and its lowest point, once a frame: the catenary
     y = a cosh(x/a) of a weight spread evenly along it, and the parabola of one spread evenly across the span. Also
     the catenary its length alone predicts, through 2a sinh(D/2a) = ℓ. Null off a whole, two-pinned line. */
  lineFit() {
    if (this.fitT === this.t && this.fitN === this.n) return this.fit;
    this.fitT = this.t; this.fitN = this.n; this.fit = null;
    const n = this.n, X = this.x, Y = this.y, L = this.L;
    if (!this.line || n < 3 || !this.pin[0] || !this.pin[n - 1]) return null;
    for (let i = 1; i < n - 1; i++) if (this.pin[i]) return null;
    let ell = 0; for (let k = 0; k < L; k++) { if (!this.alive[k]) return null; ell += Math.hypot(X[this.lb[k]] - X[this.la[k]], Y[this.lb[k]] - Y[this.la[k]]); }
    const D = X[n - 1] - X[0], yp = (Y[0] + Y[n - 1]) / 2, xm = (X[0] + X[n - 1]) / 2;
    let low = 0; for (let i = 1; i < n; i++) if (Y[i] > Y[low]) low = i;
    const h = Y[low] - yp;
    if (!(D > 1 && h > 1 && ell > D)) return null;
    const solve = f => { let lo = 1e-3, hi = 1e7; for (let it = 0; it < 120; it++) { const m = Math.sqrt(lo * hi); if (f(m)) lo = m; else hi = m; } return Math.sqrt(lo * hi); };
    const a = solve(m => m * (Math.cosh(D / (2 * m)) - 1) > h), aL = solve(m => 2 * m * Math.sinh(D / (2 * m)) > ell);
    let rc = 0, rp = 0;
    for (let i = 0; i < n; i++) {
      const u = X[i] - xm;
      rc += (Y[i] - (yp + h - a * (Math.cosh(u / a) - 1))) ** 2;
      rp += (Y[i] - (yp + h * (1 - (2 * u / D) ** 2))) ** 2;
    }
    let even = true; const w0 = this.wt[1]; for (let i = 1; i < n - 1; i++) if (this.wt[i] !== w0) { even = false; break; }
    this.fit = { D, h, a, aL, hL: aL * (Math.cosh(D / (2 * aL)) - 1), ell, xm, yp, rmsCat: Math.sqrt(rc / n) / D, rmsPar: Math.sqrt(rp / n) / D, even, v: this.vMax() };
    return this.fit;
  },
  /* The director's areas of interest (js/shell/director.js), in stage pixels: the most strained part of the weave
     (the tear, while links are giving way) and the free edge that moves most, the wind-blown edge when there is wind. */
  interest() {
    const out = [], X = this.x, Y = this.y, la = this.la, lb = this.lb, rest = this.rest, alive = this.alive, sp = this.sp0, L = this.L;
    let top = 0;
    for (let k = 0; k < L; k++) if (alive[k]) { const q = Math.hypot(X[lb[k]] - X[la[k]], Y[lb[k]] - Y[la[k]]) / rest[k]; if (q > top) top = q; }
    if (top > 1) {
      const cut = 1 + (top - 1) * 0.8, lim = this.p.tearable ? this.p.tear : 3, tearing = this.tearRate > 0;
      const hot = k => alive[k] && Math.hypot(X[lb[k]] - X[la[k]], Y[lb[k]] - Y[la[k]]) / rest[k] >= cut;
      let n = 0, x = 0, y = 0, r = 0;
      for (let k = 0; k < L; k++) if (hot(k)) { n++; x += (X[la[k]] + X[lb[k]]) / 2; y += (Y[la[k]] + Y[lb[k]]) / 2; }
      if (n) { x /= n; y /= n; }
      for (let k = 0; k < L; k++) if (hot(k)) r = Math.max(r, Math.hypot((X[la[k]] + X[lb[k]]) / 2 - x, (Y[la[k]] + Y[lb[k]]) / 2 - y));
      if (n) out.push({ x, y, r: Math.max(r * 1.4, sp * 4), w: tearing ? 0.9 : clamp((top - 1) / (lim - 1) * 0.8, 0.05, 0.7), key: 'strain', label: tearing ? 'The tear' : 'The most strained weave' });
    }
    const cols = this.cols, rows = this.rows, OX = this.ox, OY = this.oy;
    let best = null;
    for (const [i0, step, count] of [[(rows - 1) * cols, 1, cols], [cols - 1, cols, rows], [0, cols, rows], [0, 1, cols]]) {
      let pin = 0, m = 0, x = 0, y = 0;
      for (let j = 0, i = i0; j < count; j++, i += step) { pin += this.pin[i]; m += Math.hypot(X[i] - OX[i], Y[i] - OY[i]) / count; x += X[i] / count; y += Y[i] / count; }
      if (!pin && count > 1 && (!best || m > best.m)) best = { m, x, y, r: count * sp * 0.45 };
    }
    if (best) out.push({ x: best.x, y: best.y, r: Math.max(best.r, sp * 4), w: this.p.wind ? 0.5 : clamp(best.m / this.dt() / 300, 0.05, 0.4), key: 'edge', label: this.p.wind ? 'The wind-blown edge' : 'The free edge' });
    return out;
  },
  // The readings this lab is about lead the deck with larger figures; the rest follow as secondary.
  primary: ['Mean stretch', 'Peak stretch'],
  /* ---------- the selection contract (ARCHITECTURE.md): the pins, each by its point's place in the weave ---------- */
  sel: null,
  pinR() { return clamp(this.p.spacing * 0.28, 3, 5.5); },
  isObject(id) { if (id >= CL_WID) { const i = id - CL_WID; return i < this.n && this.wt[i] > this.deckG(i); } return id >= 0 && id < this.n && !!this.pin[id]; },
  selectedId() { return this.sel != null && this.isObject(this.sel) ? this.sel : null; },
  select(id) { if (id == null) { this.sel = null; return true; } if (!this.isObject(id)) return false; this.sel = id; return true; },
  /* The pin or weight nearest a stage point, within the Select tool's reach of its edge. */
  pick(s) {
    const f = pickFrame(this, s); if (!f) return null;
    let best = null, bd = (PICK_PX * f.k + this.pinR()) ** 2;
    for (let i = 0; i < this.n; i++) if (this.pin[i]) { const d = (this.x[i] - f.p.x) ** 2 + (this.y[i] - f.p.y) ** 2; if (d < bd) { bd = d; best = i; } }
    for (let i = 0; i < this.n; i++) if (this.wt[i] > this.deckG(i)) { const b = this.bobOf(i), d = Math.max(0, Math.hypot(b.x - f.p.x, b.y - f.p.y) - b.r + this.pinR()) ** 2; if (d < bd) { bd = d; best = CL_WID + i; } }
    return best;
  },
  /* What a pin holds: the links still joined to its point (at most four: right, left, below, above) and how far past
     their rest length they are stretched, with its place in the weave. */
  pinStats(i) {
    const cols = this.cols, c = i % cols, r = (i / cols) | 0, X = this.x, Y = this.y;
    let n = 0, peak = 0, sum = 0;
    for (const k of [c < cols - 1 ? this.hL[i] : -1, c > 0 ? this.hL[i - 1] : -1, r < this.rows - 1 ? this.vL[i] : -1, r > 0 ? this.vL[i - cols] : -1]) {
      if (k < 0 || !this.alive[k]) continue;
      const q = Math.hypot(X[this.lb[k]] - X[this.la[k]], Y[this.lb[k]] - Y[this.la[k]]) / this.rest[k] - 1;
      n++; sum += q; if (q > peak) peak = q;
    }
    return { n, peak, mean: n ? sum / n : 0, c, r };
  },
  objectsName: 'Pins and weights',
  objectsEmpty: 'No pins: the cloth is falling free. Fix a point with the Pin tool.',
  objectCols: [
    { label: 'Links', unit: () => 'held', text: v => String(v) },
    { label: 'Peak', unit: () => '% stretch', text: v => (v * 100).toFixed(1) },
    { label: 'Mean', unit: () => '% stretch', text: v => (v * 100).toFixed(1) },
  ],
  objects() {
    const out = [];
    for (let i = 0; i < this.n; i++) if (this.pin[i]) { const q = this.pinStats(i); out.push({ id: i, name: `Pin ${q.c + 1}, ${q.r + 1}`, kind: q.n ? 'Holding' : 'Torn free', v: [q.n, q.peak, q.mean] }); }
    for (let i = 0; i < this.n; i++) if (this.wt[i] > this.deckG(i)) { const q = this.pinStats(i); out.push({ id: CL_WID + i, name: `Weight ${q.c + 1}, ${q.r + 1}`, kind: `${this.hungG(i)} g`, v: [q.n, q.peak, q.mean] }); }
    return out;
  },
  fmtN(v) { return `${sig(v, 3)} N`; },
  /* A hung weight, for the Details card: what it weighs, and what the thread it hangs from pulls with. */
  weightCard(i) {
    const q = this.pinStats(i), name = `Weight ${q.c + 1}, ${q.r + 1}`, g0 = this.hungG(i), k = this.linkAbove(i), N = this.fmtN.bind(this);
    const s = k >= 0 ? Math.hypot(this.x[this.lb[k]] - this.x[this.la[k]], this.y[this.lb[k]] - this.y[this.la[k]]) / this.rest[k] - 1 : NaN;
    return { id: `weight-${i}`, kicker: name, short: name, title: 'Weight', color: '#d9b45a', focus: 'Pull of the link above', rows: [
      ['Mass', `${g0} g`, `What hangs from this point. The point itself weighs ${CL_PT_G} g more${this.deckG(i) ? `, and its step of the deck ${this.deckG(i)} g` : ''}.`],
      ['Weight', N((CL_PT_G + this.wt[i]) / 1000 * this.p.gravity * PX_M), 'Its point\'s pull under gravity, mass times g, with the weight on it.'],
      ['Pull of the link above', k >= 0 ? N(this.tensionN(k)) : '—', 'The tension in the thread this point hangs from, read from the solver: what that thread\'s corrections over a step add up to.'],
      ['Stretch of the link above', Number.isFinite(s) ? `${(s * 100).toFixed(2)} %` : '—', 'How far past its rest length that thread is pulled.'],
      ['Position', fmtPos(this, this.x[i], this.y[i]), 'Across and down from the stage\'s top-left corner.'],
    ], actions: [{ label: 'Take off this weight', run: () => { this.setWeight(i, this.deckG(i)); this.sel = null; } }] };
  },
  /* The selected pin or weight, for the Details card: where it holds the weave and how hard its links pull. */
  inspect() {
    const i = this.selectedId(); if (i == null) return null;
    if (i >= CL_WID) return this.weightCard(i - CL_WID);
    const q = this.pinStats(i), name = `Pin ${q.c + 1}, ${q.r + 1}`, pct = v => `${(v * 100).toFixed(1)} %`;
    return { id: `pin-${i}`, kicker: name, short: name, title: 'Pin', color: '#f2a541', focus: 'Peak stretch of its links', rows: [
      ['Place in the weave', `column ${q.c + 1} of ${this.cols}, row ${q.r + 1} of ${this.rows}`, 'Counted from the top-left corner of the cloth as it was woven.'],
      ['Position', fmtPos(this, this.x[i], this.y[i]), 'Across and down from the stage\'s top-left corner. A pin holds its point still.'],
      ['Links held', `${q.n} of ${(q.c > 0) + (q.c < this.cols - 1) + (q.r > 0) + (q.r < this.rows - 1)}`, 'The threads still joined to this point; a torn or cut one lets go.'],
      ['Peak stretch of its links', pct(q.peak), 'How far past its rest length the most stretched of its threads is pulled.'],
      ['Mean stretch of its links', pct(q.mean), 'The same, averaged over its threads.'],
      ['Tears at', this.p.tearable ? `${pct(this.p.tear - 1)} past rest` : 'never', this.p.tearable ? 'A thread pulled past this tears (Tear at stretch, in Controls).' : 'Links can tear is off, so nothing tears.'],
    ], actions: [{ label: 'Free this pin', run: () => { this.pin[i] = 0; this.sel = null; } }] };
  },
  inspectHint: 'Click a pin or a weight with Select (Q) to inspect it here; the Pin tool fixes or frees a point, the Weight tool hangs a weight.',
  /* A pin or weight in stage pixels, on the cloth as it hangs in 3D. */
  spot(id, three) {
    if (id == null) return null;
    if (id >= CL_WID) {
      const i = id - CL_WID; if (!(i < this.n)) return null;
      const b = this.bobOf(i);
      if (three) { const s = this.project3(b.x, b.y, this.relief3 ? this.relief3[i] * this.plane3().k : 0); return s && { x: s.x, y: s.y, r: 12 }; }
      const s = toScreen(this, b.x, b.y); return { x: s.x, y: s.y, r: b.r * 1.6 * s.z };
    }
    if (!(id < this.n)) return null;
    const x = this.x[id], y = this.y[id];
    if (three) { const s = this.project3(x, y, this.relief3 ? this.relief3[id] * this.plane3().k : 0); return s && { x: s.x, y: s.y, r: 9 }; }
    const s = toScreen(this, x, y); return { x: s.x, y: s.y, r: this.pinR() * s.z };
  },
  // The head-up display's readings; its target is the selected pin.
  hud: [['Mean stretch', 'MEAN STRETCH'], ['Peak stretch', 'PEAK STRETCH'], ['Links torn or cut', 'TORN'], ['Tearing rate', 'TEAR RATE']],
  readouts() {
    const alive = this.aliveCount, mx = this.maxStretch * 100;
    return [
      ['Points · pinned', `${this.n} · ${this.pins()}`],
      ['Links intact', `${alive} / ${this.L}`],
      ['Links torn or cut', String(this.L - alive)],
      ['Mean stretch', `${(this.meanStretch * 100).toFixed(2)} %`],
      ['Peak stretch', `${mx.toFixed(1)} %`, mx < 25 ? 'ok' : mx < 80 ? 'warn' : 'crit'],
      ['Tearing rate', `${Math.max(0, this.tearRate).toFixed(0)} links/s`],
      ['Hung weight', this.fmtN(this.hungN())],
      ['Pins pull up', this.fmtN(this.pinPullN())],
    ];
  },
  diagnose() {
    const out = [], mx = this.maxStretch, it = this.p.iters, forces = [];
    if (this.p.gravity) forces.push(`gravity of ${fmtQ(this, 'acc', this.p.gravity)}`);
    if (this.p.wind) forces.push(`wind of ${fmtQ(this, 'acc', Math.abs(this.p.wind))}`);
    const fdesc = forces.length ? forces.join(' and ') : 'the forces on it';
    if (mx > 2 && !this.p.tearable) {
      out.push({ id: 'k-over', level: 'crit', title: 'The cloth is over-stretched', body: `Links are pulled to <b>${(1 + mx).toFixed(1)}×</b> their rest length. ${it} constraint iteration${it === 1 ? '' : 's'} per step cannot hold back ${fdesc}, and with tearing off the mesh can only stretch like rubber.${this.capped ? ' Some points are also hitting the per-step speed cap.' : ''}`,
        fixes: [...(it < 16 ? [{ label: 'Raise iterations to 16', run() { setParam(cloth, 'iters', 16); } }] : []), { label: 'Let links tear', run() { setParam(cloth, 'tearable', true); } }, { label: 'Restart the scene', run() { rebuild(cloth); } }] });
    } else if (mx > 0.5 && it < 4) {
      out.push({ id: 'k-rubber', level: 'warn', title: 'Rubbery cloth', body: `Peak stretch is <b>${(mx * 100).toFixed(0)}%</b>. With only ${it} iteration${it === 1 ? '' : 's'} the constraints barely pull back between steps.`,
        fixes: [{ label: 'Raise iterations to 10', run() { setParam(cloth, 'iters', 10); } }] });
    }
    if (this.capped > 0) {
      out.push({ id: 'k-cap', level: 'warn', title: 'Points are hitting the speed cap', body: `Some points tried to move more than ${fmtQ(this, 'len', CL_MAXSTEP)} in a single 1/120 s step and were held back. That keeps the cloth on screen but means ${fdesc} is beyond what the mesh can follow.`,
        fixes: [...(Math.abs(this.p.wind) > 800 ? [{ label: 'Calm the wind to 400', run() { setParam(cloth, 'wind', Math.sign(cloth.p.wind) * 400); } }] : []), { label: 'Add damping', run() { setParam(cloth, 'damping', Math.min(0.1, +(cloth.p.damping + 0.03).toFixed(3))); } }] });
      this.capped = 0;
    }
    if (this.tearRate > 40) out.push({ id: 'k-shred', level: 'info', title: 'The cloth is shredding', body: `${this.tearRate.toFixed(0)} links per second are tearing. Raise Tear at stretch for tougher fabric.` });
    if (this.n && !this.pins()) out.push({ id: 'k-free', level: 'info', title: 'No pins left', body: 'Nothing is holding the cloth, so it falls and piles on the floor. Use the Pin tool to hang it again.' });
    return out;
  },
  perfFixes() { return this.p.iters > 10 || this.p.spacing < 12 ? [{ label: 'Iterations 8, spacing 14', run() { cloth.p.iters = 8; syncControl('iters'); setParam(cloth, 'spacing', 14); } }] : []; },
  sane() { for (let i = 0; i < this.n; i++) if (!Number.isFinite(this.x[i]) || !Number.isFinite(this.y[i])) return false; return true; },
  chart: null,
  /* The Math page's live panels (livemath.js). */
  mathLive: {
    verlet: {
      params: ['gravity', 'wind', 'damping'],
      vars: L => [['Δt', `${(L.dt() * 1000).toFixed(2)} ms`, 'One step.'], ['g', fmtQ(L, 'acc', L.p.gravity), 'Gravity.'], ['wind', fmtQ(L, 'acc', L.p.wind), 'The wind setting, an acceleration; gusts swing the push about 0.62 of it.'], ['damping', L.p.damping.toFixed(3), 'The share of each step\'s motion lost.']],
    },
    constraint: {
      params: ['iters', 'tear'],
      vars: L => [['passes', String(L.p.iters), 'Constraint passes per step, each pulling every link halfway to rest length.'], ['mean', `${(L.meanStretch * 100).toFixed(2)} %`, 'Mean stretch of the intact links.'], ['peak', `${(L.maxStretch * 100).toFixed(1)} %`, 'The most stretched link.']],
      // The peak sits where the load gathers, often a link hanging from a pin, so the text gives the mean beside it.
      check: L => ({ text: L.maxStretch > 0.8 ? `The most stretched link is ${(L.maxStretch * 100).toFixed(0)} % past its rest length: more passes per step pull the links back.`
        : L.maxStretch >= 0.25 ? `Links average ${(L.meanStretch * 100).toFixed(1)} % past rest, but the most loaded one, often where the cloth hangs from a pin, stretches ${(L.maxStretch * 100).toFixed(0)} %: more passes per step stiffen it.`
        : `Links hold within ${(L.maxStretch * 100).toFixed(1)} % of their rest length, ${(L.meanStretch * 100).toFixed(1)} % on average.`, state: L.maxStretch < 0.25 ? 'ok' : L.maxStretch < 0.8 ? 'warn' : 'crit' }),
    },
    // A chain of equal links hangs as a catenary, and its length and span alone give its sag.
    catenary: {
      vars: L => { const F = L.lineFit(), q = v => fmtQ(L, 'len', v); return F ? [['D', q(F.D), 'The span between the pins.'], ['ℓ', q(F.ell), 'The chain\'s length as it hangs, its links slightly stretched.'], ['a', q(F.aL), 'The catenary with this length and span: 2a sinh(D/2a) = ℓ.'], ['sag', q(F.h), 'How far its lowest point hangs below the pins.'], ['off cosh', `${(F.rmsCat * 100).toFixed(2)} %`, 'RMS distance from the catenary through its pins and lowest point, a share of the span.'], ['off x²', `${(F.rmsPar * 100).toFixed(2)} %`, 'The same from the parabola through the same three points.']] : []; },
      check: L => {
        if (L.line !== 'chain') return { text: 'Open the Hanging chain scene to weigh a chain against the catenary.' };
        const F = L.lineFit();
        if (!F) return { text: 'The chain needs its two end pins and every link whole.', state: 'warn' };
        if (!F.even) return { text: 'A weight hangs from the chain, so its load is no longer spread evenly along it: each stretch between weights is a catenary of its own, and the whole is not one.' };
        if (F.v > 1) return { text: 'Waiting for the chain to come to rest…' };
        return { what: 'Sag, against the catenary of its length and span', theory: F.hL, sim: F.h, fmt: v => fmtQ(L, 'len', v), tol: 0.01 };
      },
    },
    // A cable whose load is spread evenly across the span hangs as a parabola.
    parabola: {
      vars: L => { const F = L.lineFit(), q = v => fmtQ(L, 'len', v); return F ? [['D', q(F.D), 'The span between the pins.'], ['sag', q(F.h), 'How far the lowest point hangs below the pins.'], ['deck', `${DECK_G} g a step`, 'The deck\'s weight on every hanger, eight times a point\'s.'], ['off x²', `${(F.rmsPar * 100).toFixed(2)} %`, 'RMS distance from the parabola through its pins and lowest point, a share of the span.'], ['off cosh', `${(F.rmsCat * 100).toFixed(2)} %`, 'The same from the catenary through the same three points.']] : []; },
      check: L => {
        if (L.line !== 'span') return { text: 'Open the Loaded span scene to weigh a deck\'s cable against the parabola.' };
        const F = L.lineFit();
        if (!F) return { text: 'The span needs its two end pins and every link whole.', state: 'warn' };
        if (!F.even) return { text: 'A weight hangs from the cable beside the deck, so its load is no longer even across the span.' };
        if (F.v > 1) return { text: 'Waiting for the span to come to rest…' };
        return { what: 'Off the parabola, as a share of the span', theory: 0, sim: F.rmsPar, scale: 1, fmt: v => `${(v * 100).toFixed(2)} %`, tol: 0.002 };
      },
    },
    // At rest the pins hold up everything below them: their pull, from the links' tension, is the hung weight.
    pins: {
      params: ['gravity'],
      vars: L => [['W', L.fmtN(L.hungN()), `Everything the pins hold: ${CL_PT_G} g a point, with the weights and any deck.`], ['pull', L.fmtN(L.pinPullN()), 'The upward pull of every link from a pin, from its tension.'], ['weights', `${L.weights()}`, 'Weights hung with the Weight tool.'], ['v max', fmtQ(L, 'speed', L.vMax()), 'The fastest point; the cloth is at rest below 1 px/s.']],
      check: L => {
        const why = L.weighable();
        if (why) return { text: why };
        return { what: 'Pull of the pins, against the weight they hold', theory: L.hungN(), sim: L.pinPullN(), fmt: v => L.fmtN(v), tol: 0.01 };
      },
    },
  },
  math: `
    <p>Position Verlet stores each point’s previous position instead of a velocity, with Δt = 1/120 s:</p>
    <div class="f" data-live="verlet" data-tex="\\mathbf x_{n+1} = \\mathbf x_n + (\\mathbf x_n - \\mathbf x_{n-1})(1 - \\text{damping}) + \\mathbf a\\,\\Delta t^2"></div>
    <p>Each link with rest length L<sub>0</sub> moves its two ends back toward that length, each in proportion to its inverse mass w = 1/m: half each for two bare points, all of it to the free end when the other is pinned, and less to a point that carries a weight:</p>
    <div class="f" data-live="constraint" data-tex="\\Delta_a = \\frac{w_a}{w_a + w_b}\\cdot\\frac{|\\mathbf d| - L_0}{|\\mathbf d|}\\,\\mathbf d"></div>
    <p>Repeating that relaxation <i>k</i> times per step converges toward a stiff sheet; fewer iterations give stretchier fabric. Technique after <cite>Jakobsen (2001), Advanced Character Physics</cite>.</p>
    <p>A link tears once |d| passes the tear factor × L<sub>0</sub>. The ball collider pushes any point inside it back to its surface on every iteration, and a per-step cap of ${CL_MAXSTEP} px keeps extreme wind from flinging points off the stage.</p>
    <p>A link pulls with the force its corrections over a step add up to: Σc / Δt² for corrections c = (|d| − L<sub>0</sub>) / (w<sub>a</sub> + w<sub>b</sub>), in mass × length. That is its tension T. At rest the links from the pins hold up everything below them, every point at ${CL_PT_G} g and any weight the Weight tool hangs, so their upward pull is the hung weight:</p>
    <div class="f" data-live="pins" data-tex="\\sum_{\\text{pins}} T\\,\\frac{d_y}{|\\mathbf d|} = g\\sum_i m_i"></div>
    <p>A chain hangs where every link's pull balances the weight below it. Spread evenly along the chain, as it is for one of equal links, that weight bends it into a catenary, and its length ℓ and span D alone fix a, and with it the sag. The Hanging chain starts in a V and falls into shape:</p>
    <div class="f" data-live="catenary" data-tex="y = a\\cosh\\frac{x}{a},\\qquad 2a\\sinh\\frac{D}{2a} = \\ell,\\qquad \\text{sag} = a\\Big(\\cosh\\frac{D}{2a} - 1\\Big)"></div>
    <p>A suspension bridge's cable carries a deck instead, hung from it at equal steps across the span and heavy against the cable. A weight spread evenly across the span bends a cable into a parabola. The Loaded span's links are cut so its hangers stand at equal steps once it hangs, and its deck puts ${DECK_G} g on each:</p>
    <div class="f" data-live="parabola" data-tex="y = \\text{sag}\\,\\Big(1 - \\frac{4x^2}{D^2}\\Big)"></div>
    <p>The two curves differ most where the cable is steep, near the pins, and agree at the bottom: a shallow chain is close to a parabola, which is why the two are so often confused. Both scenes hang deep, their length 1.46 times the span, so the curves part by about 1.5 % of the span.</p>
    <p>The fabric shade comes from each panel’s area A against its rest area A<sub>0</sub>: a sheet seen edge-on looks smaller, so bunching into folds reads as cloth turning away from the light. A negative area means the panel has flipped over, and the warm lining shows.</p>
    <p>The solver is planar: the depth in the 3D view is a visual relief, a height solved per node for display from compression, wind and contact, and it never feeds back into the cloth.</p>`,
};


/* ---------- capture hooks: rewind snapshots, datasets, saved states ---------- */
Object.assign(cloth, genericState, {
  histBudget: 16e6, histInterval: 0.25,
  snapshot() {
    const n = this.n, a = new Float64Array(n * 4), { gravity, wind, gust, iters, damping, tearable, tear, weight } = this.p;
    for (let i = 0; i < n; i++) { const o = i * 4; a[o] = this.x[i]; a[o + 1] = this.y[i]; a[o + 2] = this.ox[i]; a[o + 3] = this.oy[i]; }
    return { n, L: this.L, a, alive: this.alive.slice(0, this.L), pin: this.pin.slice(0, n), wt: this.wt.slice(0, n), p: { gravity, wind, gust, iters, damping, tearable, tear, weight } };
  },
  restore(s) {
    if (s.n !== this.n || s.L !== this.L) return false;
    Object.assign(this.p, s.p);
    for (let i = 0; i < s.n; i++) { const o = i * 4; this.x[i] = s.a[o]; this.y[i] = s.a[o + 1]; this.ox[i] = s.a[o + 2]; this.oy[i] = s.a[o + 3]; }
    this.alive.set(s.alive); this.pin.set(s.pin);
    // A state saved before weights existed carries none: each point keeps only what its scene puts on it.
    for (let i = 0; i < s.n; i++) this.setWeight(i, s.wt ? s.wt[i] : this.deckG(i));
    let a = 0; for (let k = 0; k < this.L; k++) a += this.alive[k];
    Object.assign(this, { grab: null, ball: null, cutting: false, tornLast: this.L - a, tearRate: 0, tearClock: 0 });
    return true;
  },
  dataColumns: ['t_s', 'points', 'pinned', 'links_intact', 'links_torn', 'mean_stretch', 'peak_stretch', 'tearing_per_s', 'weights', 'hung_N', 'pin_pull_N'],
  /* What each recorded column means, for a dataset's README and data package: [unit, meaning, SI unit, factor to it]. */
  dataInfo: {
    t_s: ['s', 'Simulated time on the lab clock.', 's', 1],
    points: ['count', 'Mass points in the cloth.'],
    pinned: ['count', 'Points held in place.'],
    links_intact: ['count', 'Links still joining their points.'],
    links_torn: ['count', 'Links torn or cut so far.'],
    mean_stretch: ['1', 'Mean strain of the intact links: length over rest length, minus 1 (0.01 is 1 % longer).'],
    peak_stretch: ['1', 'Strain of the most stretched intact link.'],
    tearing_per_s: ['1/s', 'Links torn per second of simulated time.', '1/s', 1],
    weights: ['count', 'Weights hung with the Weight tool.'],
    hung_N: ['N', 'Weight of everything the pins hold: 5 g a point, with the weights and any deck.', 'N', 1],
    pin_pull_N: ['N', 'Upward pull of the links from the pins, from their tension; at rest it equals hung_N.', 'N', 1],
    point_id: ['id', 'The point\'s number in the weave: row × columns + column.'],
    col: ['index', 'Its column in the weave, from the left, starting at 0.'],
    row: ['index', 'Its row, from the top, starting at 0.'],
    pinned: ['flag', '1 if the point is held in place, else 0.'],
    x: ['px', 'Position, x.', 'm', PX_M],
    y: ['px', 'Position, y (downward).', 'm', PX_M],
    vx: ['px/s', 'Velocity, x, from its last step (the solver keeps positions, not velocities).', 'm/s', PX_M],
    vy: ['px/s', 'Velocity, y (downward).', 'm/s', PX_M],
  },
  dataNote: 'Positions are in the stage\'s world: x to the right and y downward, from the world\'s top-left corner. One pixel is 1.09 cm. The tracks follow every third point along each row and column of the weave, and every pinned point, so the cloth\'s shape can be rebuilt from them.',
  /* The weave and its pins when a recording starts. */
  dataContext() {
    return { facts: [['Weave', `${this.cols} columns × ${this.rows} rows, ${this.n} points`], ['Rest spacing', `${this.spacing} px (${(this.spacing * PX_M * 100).toFixed(2)} cm)`],
      ['Links', `${this.aliveCount ?? this.L} intact of ${this.L}`], ['Pinned points', this.pins()], ['Gravity', `${this.p.gravity} px/s² downward`]] };
  },
  trackLabel: 'Point tracks',
  trackColumns: ['t_s', 'point_id', 'col', 'row', 'pinned', 'x', 'y', 'vx', 'vy'],
  trackRows(out) {
    const cols = this.cols, k = 1 / this.dt();
    for (let i = 0; i < this.n; i++) {
      const c = i % cols, r = (i - c) / cols;
      if ((c % 3 === 0 && r % 3 === 0) || this.pin[i]) out.push([this.t, i, c, r, this.pin[i], this.x[i], this.y[i], (this.x[i] - this.ox[i]) * k, (this.y[i] - this.oy[i]) * k]);
    }
  },
  dataRow() { return [this.t, this.n, this.pins(), this.aliveCount, this.L - this.aliveCount, this.meanStretch, this.maxStretch, Math.max(0, this.tearRate), this.weights(), this.hungN(), this.pinPullN()]; },
});
