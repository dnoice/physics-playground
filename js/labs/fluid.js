/*
✒ Metadata
    - Title: Fluid Lab (digiSpace Edition - v2.23)
    - File Name: fluid.js
    - Relative Path: js/labs/fluid.js
    - Artifact Type: javascript
    - Version: 2.23.0
    - Date: 12/03/2026
    - Update: Thursday, December 3, 2026
    - Author: Dennis 'dendogg' Smaltz
    - A.I. Acknowledgement: Anthropic - Claude Opus 5.5
    - Signature: ︻デ═─── ✦ ✦ ✦ | Aim Twice, Shoot Once!

✒ Changelog:
    - 2.23.0 (12/03/2026) [dendogg + Anthropic - Claude Opus 5.5] — On
      Dennis's call to make Fluid more involved: floats, set on the water with
      the Float tool, that ride as Archimedes says, with drag so they settle
      and a sinker that squeezes the last film from under it; the Floats
      scene; Start a slosh; and, on his call for an energy readout on the
      tank's back, the energy map and profile, with Math, data and the
      readout.
    - 2.21.1 (12/03/2026) [dendogg + Anthropic - Claude Opus 5.5] — On
      Dennis's call for shorter tooltips: the Math page's mean density
      line is shorter.
    - 2.19.0 (11/17/2026) [dendogg + Anthropic - Claude Opus 5.5] — On
      Dennis's call for one way to select: posts are numbered, so the
      selection follows a post by its number through rebuilds, rewinds and
      saved states; the selection contract, and a list of posts with their
      radius, the liquid touching them and the flow past them.
    Earlier entries: see CHANGELOG.md

✒ Description:
    Smoothed-particle hydrodynamics with a density solver, obstacles, tilt
    and pointer tools, drawn as a GPU liquid surface.

✒ Key Features:
    - Dam break, obstacle course, droplet, twin columns, floats and zero-g
      scenes, each with its own particle count.
    - Stir, push, pull, pour, obstacle, float and drain tools.
    - Floats of a set density and radius, coupled to the liquid by inverse
      mass, riding by Archimedes against a measured share under; sinkers
      reach the floor.
    - An energy map behind the liquid and a column profile across the top,
      with the share in the busiest tenth as a readout and a data column.
    - Start a slosh puts the whole pool into its first sloshing mode.
    - Posts of a chosen radius, or of a random size with Random posts; the
      ring under the pointer shows the next post.
    - Posts placed by hand outlast a change of Particles; a scene load or
      Reset starts clean.
    - Diagnostics for compression and speed capping, with fixes.

✒ Other Important Information:
    - Dependencies: none beyond the modules it imports
    - Compatible platforms: Evergreen browsers with ES modules, import maps
      and container queries (Chrome and Edge 105+, Firefox 110+, Safari
      16.4+)
---------
*/
import { chartFrame, chartMessage, drawSeries, seriesRange, velocityTracker } from '../core/chart.js';
import { genericState } from '../core/codec.js';
import { RAMP_DENS, RAMP_HEAT, THEME } from '../core/color.js';
import { brushRing, drawSphere } from '../core/draw.js';
import { fastGroup, fastestCell } from '../core/interest.js';

import { Series } from '../core/series.js';
import { TAU, clamp, fmtSI, pct, rand } from '../core/util.js';
import { PX_M, fmtPos, fmtQ, sig, unitOf } from '../core/units.js';
import { view } from '../core/view.js';


import { FL_CAP, fluidGL } from '../render/fluid-gl.js';
import { camOf, camXf, is3D, toScreen } from '../shell/camera.js';
import { sticky } from '../shell/diagnostics.js';
import { setParam } from '../shell/lifecycle.js';


import { PICK_PX, pickFrame } from '../shell/stage.js';
import { announce } from '../shell/state.js';

/* ================================================================== */
/*  Lab 3 · Fluid (SPH, double-density relaxation)                     */
/* ================================================================== */
/* The energy map's scale, in px/s: a cell full of liquid moving this fast shows at 63 % of full glow (2.5 m/s). */
const HEAT_V = 2.5 / PX_M;
/* The band of the tank's back that holds the energy profile, from its foot to its top, as shares of the height. */
export const HEAT_BAND = [0.64, 0.93];
/* A float's colour by its density: pale cork, pine, dark oak, then slate for anything heavier than water. */
const FLOAT_TONES = [[0.2, [226, 200, 152]], [0.5, [198, 146, 86]], [0.95, [124, 80, 44]], [1.05, [104, 110, 118]], [2, [70, 76, 88]]];
export function floatTone(rho) {
  let k = 1; while (k < FLOAT_TONES.length - 1 && rho > FLOAT_TONES[k][0]) k++;
  const [a, A] = FLOAT_TONES[k - 1], [b, B] = FLOAT_TONES[k], t = clamp((rho - a) / (b - a), 0, 1), rgb = A.map((v, i) => Math.round(v + (B[i] - v) * t));
  return { rgb, css: `rgb(${rgb.join(',')})` };
}
/* The energy map's colour at a level of 0 to 255: the heat ramp from cyan up, and how opaque it lies on the tank. */
/* Particles per unit area in settled water at the default stiffness, against the starting lattice's one per AREA. */
const WATER_N = 0.9;
/* The rate, per second, at which a float wholly wet comes to the speed of the liquid round it: about critical damping
   for the bob of a float of the default size. */
const FLOAT_DRAG = 6;
/* The density a particle near a float's hull would get from the liquid the hull stands in for, as if the liquid ran
   on through it: a table over its distance d from the hull, 0 to 1, of Σ(1 − q)² and Σ(1 − q)³ over settled liquid
   beyond the hull, the ghost rows starting half a row past it. Without it the hull reads as a free surface, and the
   cohesion that makes surface tension holds a float up as if it were waxed. */
const GHOST_N = 64;
function ghostTables(s) {
  const g = new Float32Array(GHOST_N + 1), gn = new Float32Array(GHOST_N + 1), n = WATER_N / (s * s * Math.sqrt(3) / 2), h = 0.01, off = s * Math.sqrt(3) / 4;
  for (let k = 0; k <= GHOST_N; k++) {
    const d = k / GHOST_N + off;
    let a = 0, b = 0;
    for (let y = d + h / 2; y < 1; y += h) for (let x = -1 + h / 2; x < 1; x += h) { const r = Math.hypot(x, y); if (r < 1) { const q = 1 - r; a += q * q; b += q * q * q; } }
    g[k] = a * n * h * h; gn[k] = b * n * h * h;
  }
  return { g, gn };
}
export function heatTone(level) { const L = level / 255; return { i: Math.round(87 + 168 * L), a: Math.pow(L, 0.85) }; }
export function latticeDensity(s) {
  let rho = 0;
  const rs = s * Math.sqrt(3) / 2;
  for (let j = -6; j <= 6; j++) for (let i = -6; i <= 6; i++) {
    const x = i * s + ((j & 1) ? s / 2 : 0), y = j * rs, r = Math.hypot(x, y);
    if (r > 1e-9 && r < 1) rho += (1 - r) ** 2;
  }
  return rho;
}
export const fluid = {
  id: 'fluid', name: 'Fluid', title: 'Particle fluid',
  rig3: { plane: 'wall', yaw: 0.5, pitch: 0.15, fit: 1.88, height: 0.7, depth: 1.5, pitchMin: -0.08, pitchMax: 0.95, target: [0, -0.42, 0] },
  eq: 'P = k(ρ − ρ<sub>0</sub>)',
  eqTex: 'P = k\\,(\\rho - \\rho_0)',
  aria: 'Fluid simulation: particles behaving as a liquid in a tank',
  blurb: 'Smoothed-particle hydrodynamics by double-density relaxation: each particle shoves its neighbours apart in proportion to how far its local density sits above rest. A second near-density term stops clumping and gives the surface its tension.',
  interact: [
    'Pick a tool from the dock, then drag inside the tank.',
    '<b>Stir</b> drags the liquid along. <b>Push</b> and <b>Pull</b> blow it apart or draw it in. <b>Pour</b> adds liquid and <b>Drain</b> removes it.',
    '<b>Obstacle</b> places a fixed post where you click; click a post again to remove it. Tilt gravity to slosh the tank.',
    'Set the size of new posts under Controls, or turn on <b>Random</b>, under the tools, for a random size each time; the ring under the pointer shows the next post.',
    '<b>Float</b> sets a free disc of the density set under Controls on the water where you click: lighter than water it floats, heavier it sinks. Click one with Stir to see how deep it rides against Archimedes.',
    'With <b>Energy map</b> on, the back of the tank glows where the liquid\'s motion is: hot where the energy is packed into a surge, fading as it spreads out and viscosity turns it to heat.',
  ],
  dock: { key: 'tool', label: 'Pointer tool', options: [
    { id: 'stir', label: 'Stir', key: 's', icon: 'stir', hint: 'Drag to stir the liquid along with the pointer · click a post to inspect it' },
    { id: 'push', label: 'Push', key: 'p', icon: 'push', hint: 'Hold to blow the liquid away from the pointer' },
    { id: 'pull', label: 'Pull', key: 'l', icon: 'pull', hint: 'Hold to draw the liquid toward the pointer' },
    { id: 'pour', label: 'Pour', key: 'o', icon: 'pour', hint: 'Hold to pour new liquid at the pointer' },
    { id: 'obstacle', label: 'Obstacle', key: 'b', icon: 'obstacle', hint: 'Click to place a post · click a post or float to remove it' },
    { id: 'float', label: 'Float', key: 'k', icon: 'float', hint: 'Click to set a float of the set density on the water · click a float or post to remove it' },
    { id: 'drain', label: 'Drain', key: 'x', icon: 'drain', hint: 'Hold to remove liquid under the pointer' },
  ] },
  p: { tool: 'stir', colorBy: 'water', count: 1400, gravity: 900, tilt: 0, k: 0.08, kNear: 0.05, visc: 0.08, surface: true, energy: true, postR: 1.5, floatR: 2.4, floatRho: 0.6, rand: false },
  random: { key: 'rand', label: 'Random posts', tip: 'Random sizes: each post or float you place gets a random size' },
  presetId: 'dam',
  presets: [
    { id: 'dam', label: 'Dam break', params: { gravity: 900, tilt: 0, count: 1400 } },
    { id: 'posts', label: 'Obstacle course', params: { gravity: 900, tilt: 0, count: 1400 } },
    { id: 'drop', label: 'Droplet splash', params: { gravity: 900, tilt: 0, count: 1400 } },
    { id: 'twin', label: 'Twin columns', params: { gravity: 900, tilt: 0, count: 1400 } },
    { id: 'zerog', label: 'Zero-g collision', params: { gravity: 0, tilt: 0, count: 1400 } },
    { id: 'floats', label: 'Floats', params: { gravity: 900, tilt: 0, count: 2600 } },
  ],
  groups: [
    { id: 'setup', label: 'Setup', icon: 'flag' },
    { id: 'physics', label: 'Physics', icon: 'balance' },
    { id: 'posts', label: 'New posts and floats', icon: 'radio_button_checked' },
    { id: 'display', label: 'Display', icon: 'visibility' },
  ],
  controls: [
    { type: 'seg', key: 'colorBy', label: 'Colour', options: [['water', 'Water'], ['speed', 'Speed'], ['density', 'Density']], group: 'display' },
    { type: 'toggle', key: 'energy', label: 'Energy map: where the motion is, on the back of the tank', short: 'Energy map', group: 'display' },
    { type: 'range', key: 'count', label: 'Particles', min: 300, max: 3000, step: 50, rebuild: true, group: 'setup' },
    { type: 'range', key: 'gravity', label: 'Gravity', min: 0, max: 2000, step: 10, qty: 'acc', group: 'physics' },
    { type: 'range', key: 'tilt', label: 'Gravity tilt', min: -90, max: 90, step: 1, unit: '°', group: 'physics' },
    { type: 'range', key: 'k', label: 'Stiffness k', min: 0.01, max: 0.2, step: 0.005, note: 'Higher values resist compression more.', group: 'physics' },
    { type: 'range', key: 'kNear', label: 'Near stiffness k-near', min: 0.005, max: 0.3, step: 0.005, note: 'Higher values spread the liquid into a lighter, foamier body.', group: 'physics' },
    { type: 'range', key: 'visc', label: 'Viscosity σ', min: 0, max: 0.8, step: 0.01, group: 'physics' },
    { type: 'toggle', key: 'surface', label: 'Liquid surface rendering (GPU)', group: 'display', short: 'Liquid surface (GPU)' },
    { type: 'range', key: 'postR', label: 'Radius of new posts', min: 0.6, max: 3, step: 0.1, fmt: v => (fluid.U ? fmtQ(fluid, 'len', v * fluid.U) : v.toFixed(1)), note: 'Place posts with the Obstacle tool; a larger post parts the flow more widely.', group: 'posts' },
    { type: 'range', key: 'floatR', label: 'Radius of new floats', min: 1, max: 3.5, step: 0.1, fmt: v => (fluid.U ? fmtQ(fluid, 'len', v * fluid.U) : v.toFixed(1)), note: 'A small float rides high: surface tension helps hold it up.', group: 'posts' },
    { type: 'range', key: 'floatRho', label: 'Density of new floats', min: 0.2, max: 2, step: 0.05, fmt: v => `${v.toFixed(2)}× water`, note: 'Set floats on the water with the Float tool: under 1× they float, over it they sink.', group: 'posts' },
    { type: 'toggle', key: 'rand', label: 'Random posts: a random size for each post or float placed', short: 'Random sizes', group: 'posts' },
  ],
  actions: [
    { label: 'Level the tank', run() { setParam(fluid, 'tilt', 0); } },
    { label: 'Splash upward', run() { const f = fluid; for (let i = 0; i < f.n; i++) f.vy[i] -= rand(0.04, 0.09); } },
    { label: 'Start a slosh', run() { fluid.slosh(); } },
    { label: 'Remove obstacles', run() { fluid.obs = []; } },
  ],
  // One pixel is PX_M metres (core/units.js): the default gravity of 900 px/s² is 9.81 m/s².
  units: { len: 'px', m: PX_M }, scaleNote: 'In Fluid one pixel is 1.09 cm, set so the default gravity of 900 px/s² is 9.81 m/s².',
  U: 20, Wu: 40, Hu: 30, cols: 1, rows: 1, n: 0, rho0: 3, spacing: 0.42, obs: [], seed: 1,
  x: new Float64Array(FL_CAP), y: new Float64Array(FL_CAP), px: new Float64Array(FL_CAP), py: new Float64Array(FL_CAP),
  vx: new Float64Array(FL_CAP), vy: new Float64Array(FL_CAP), rho: new Float32Array(FL_CAP), bin: new Uint8Array(FL_CAP),
  // Each particle's number, kept through the swap that removes one, so its track follows the same drop of water.
  uid: new Uint32Array(FL_CAP), nextUid: 0,
  cellOf: new Int32Array(FL_CAP), cellItems: new Int32Array(FL_CAP), cellStart: new Int32Array(2), fillPos: new Int32Array(2),
  ptr: null, vel: velocityTracker(), pourClock: 0, series: new Series(400), lastSample: -1, peak: 1, mean: 1, clamped: 0, ticks: 0, clampRate: 0,
  TICK: 1 / 240,
  dt() { return this.TICK; }, maxSteps: 16,

  setup(w, h) {
    this.U = Math.sqrt(w * h / 1250); this.Wu = w / this.U; this.Hu = h / this.U;
    this.cols = Math.ceil(this.Wu) + 1; this.rows = Math.ceil(this.Hu) + 1;
    const cells = this.cols * this.rows;
    this.cellStart = new Int32Array(cells + 1); this.fillPos = new Int32Array(cells + 1);
    this.rho0 = latticeDensity(this.spacing);
    if (!this.ghost) this.ghost = ghostTables(this.spacing);
    // The energy map: one cell per interaction radius or so, fitted to the tank exactly.
    this.heatW = Math.max(8, Math.round(this.Wu)); this.heatH = Math.max(6, Math.round(this.Hu));
    const hc = this.heatW * this.heatH;
    this.heat = new Float32Array(hc); this.heatNow = new Float32Array(hc); this.heatWet = new Uint16Array(hc); this.heatLevel = new Uint8Array(hc); this.heatSort = new Float32Array(hc);
    this.heatCol = new Uint8Array(this.heatW);
  },
  add(x, y, vx = 0, vy = 0) {
    if (this.n >= FL_CAP) return false;
    for (const o of this.obs) if ((x - o.x) ** 2 + (y - o.y) ** 2 < (o.r + 0.2) ** 2) return true;
    const i = this.n++;
    this.x[i] = x; this.y[i] = y; this.px[i] = x; this.py[i] = y; this.vx[i] = vx; this.vy[i] = vy; this.rho[i] = this.rho0; this.uid[i] = ++this.nextUid;
    return true;
  },
  removeAt(i) {
    const l = --this.n;
    if (i !== l) { this.x[i] = this.x[l]; this.y[i] = this.y[l]; this.px[i] = this.px[l]; this.py[i] = this.py[l]; this.vx[i] = this.vx[l]; this.vy[i] = this.vy[l]; this.rho[i] = this.rho[l]; this.uid[i] = this.uid[l]; }
  },
  fillBlock(x0, y0, x1, y1, max, vx = 0, vy = 0) {
    const s = this.spacing, rs = s * Math.sqrt(3) / 2; let c = 0;
    for (let j = 0; y1 - j * rs >= y0 && c < max; j++) {
      const y = y1 - j * rs;
      for (let x = x0 + ((j & 1) ? s / 2 : 0); x <= x1 && c < max; x += s) { if (!this.add(x, y, vx, vy)) return c; c++; }
    }
    return c;
  },
  fillDisc(cx, cy, R, max, vx = 0, vy = 0) {
    const s = this.spacing, rs = s * Math.sqrt(3) / 2; let c = 0;
    for (let j = -Math.ceil(R / rs); j <= Math.ceil(R / rs) && c < max; j++) {
      const y = cy + j * rs;
      for (let x = cx - R + ((j & 1) ? s / 2 : 0); x <= cx + R && c < max; x += s) {
        if ((x - cx) ** 2 + (y - cy) ** 2 <= R * R) { if (!this.add(x, y, vx, vy)) return c; c++; }
      }
    }
    return c;
  },
  /* The posts are the user's edit to the tank, so a rebuild that a parameter asks for carries them over. */
  keep() { return { obs: this.obs.map(o => ({ ...o })) }; },
  build(preset, w, h) {
    this.setup(w, h); this.n = 0; this.series.clear(); this.lastSample = -1; this.ptr = null; this.obs = []; this.clamped = 0; this.ticks = 0; this.clampRate = 0; this.seed = rand(0, 4294967296) | 0;
    this.conc = NaN;
    const s = this.spacing, A = s * s * Math.sqrt(3) / 2, N = Math.round(this.p.count), Wu = this.Wu, Hu = this.Hu, m = 0.45;
    // Posts go in before the liquid, so no particle starts inside one; kept posts outside a smaller tank are dropped.
    if (this.kept) this.obs = this.kept.obs.filter(o => o.x - o.r > m && o.x + o.r < Wu - m && o.y - o.r > m && o.y + o.r < Hu - m);
    this.numberPosts();
    if (preset === 'dam' || preset === 'posts') {
      if (preset === 'posts' && !this.kept) {
        const r = 1.5;
        this.addPost(Wu * 0.55, Hu * 0.72, r); this.addPost(Wu * 0.7, Hu * 0.5, r); this.addPost(Wu * 0.84, Hu * 0.74, r); this.addPost(Wu * 0.62, Hu * 0.3, 1.1);
      }
      const bw = Math.min(Wu * 0.4, Wu - 1), ht = Math.min(Hu - 1.2, N * A / bw);
      this.fillBlock(m, Hu - m - ht, m + bw, Hu - m, N);
    } else if (preset === 'drop') {
      const pool = Math.round(N * 0.62), depth = Math.min(Hu * 0.5, pool * A / (Wu - 2 * m));
      this.fillBlock(m, Hu - m - depth, Wu - m, Hu - m, pool);
      const R = Math.sqrt((N - pool) * A / Math.PI);
      this.fillDisc(Wu / 2, Math.max(R + 1, Hu * 0.2), R, N - pool, 0, 0.004);
    } else if (preset === 'twin') {
      const half = Math.round(N / 2), bw = Wu * 0.2, ht = Math.min(Hu - 1.2, half * A / bw);
      this.fillBlock(m, Hu - m - ht, m + bw, Hu - m, half);
      this.fillBlock(Wu - m - bw, Hu - m - ht, Wu - m, Hu - m, N - half);
    } else if (preset === 'zerog') {
      const half = Math.round(N / 2), R = Math.sqrt(half * A / Math.PI);
      this.fillDisc(Wu * 0.27, Hu * 0.42, R, half, 0.025, 0.002);
      this.fillDisc(Wu * 0.73, Hu * 0.58, R, N - half, -0.025, -0.002);
    } else if (preset === 'floats') {
      // A still pool, and four floats held just above it: cork, pine, ice and stone, by their density against water.
      const depth = Math.min(Hu * 0.6, N * A / (Wu - 2 * m)), top = Hu - m - depth, r = clamp(depth * 0.36, 0.9, 3);
      if (!this.kept) [0.25, 0.5, 0.75, 1.6].forEach((rho, k) => this.addFloat(Wu * (0.2 + 0.2 * k), top - r - 0.8, r, rho));
      this.fillBlock(m, top, Wu - m, Hu - m, N);
    }
  },
  worldRect() { return { w: this.Wu * this.U, h: this.Hu * this.U }; },
  enabled(key) {
    if (key === 'surface' && is3D(this)) return 'Shapes the 2D view; the 3D tank always draws the water.';
    if ((key === 'postR' || key === 'floatR') && this.p.rand) return 'Random posts picks each size.';
    return true;
  },
  /* The radius the next post will have, in particle spacings. With Random posts on it is drawn ahead, so the
     preview ring shows the post that a click will place. */
  pendR: null,
  nextPostR() {
    const fl = this.p.tool === 'float';
    if (!this.p.rand) return fl ? this.p.floatR : this.p.postR;
    // A float drawn ahead stays a float's size: a pending draw from the other tool is thrown away.
    if (this.pendR == null || this.pendFor !== fl) { this.pendR = Number((fl ? 1.4 + Math.random() * 1.8 : 0.8 + Math.random() * 1.8).toFixed(2)); this.pendFor = fl; }
    return this.pendR;
  },
  pendFor: false,
  buildGrid() {
    const n = this.n, cols = this.cols, rows = this.rows, start = this.cellStart, fill = this.fillPos, cellOf = this.cellOf, items = this.cellItems;
    start.fill(0);
    for (let i = 0; i < n; i++) { const c = clamp(this.y[i] | 0, 0, rows - 1) * cols + clamp(this.x[i] | 0, 0, cols - 1); cellOf[i] = c; start[c + 1]++; }
    for (let c = 1; c < start.length; c++) start[c] += start[c - 1];
    fill.set(start);
    for (let i = 0; i < n; i++) items[fill[cellOf[i]]++] = i;
  },
  /* Mulberry32 over a seed kept in snapshots, so a replay repeats the wall jitter exactly. */
  jitter() {
    const s = this.seed = (this.seed + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  },
  bounds() {
    const m = 0.25, W = this.Wu - m, H = this.Hu - m, X = this.x, Y = this.y, n = this.n;
    for (let i = 0; i < n; i++) {
      if (X[i] < m) X[i] = m + this.jitter() * 1e-3; else if (X[i] > W) X[i] = W - this.jitter() * 1e-3;
      if (Y[i] < m) Y[i] = m + this.jitter() * 1e-3; else if (Y[i] > H) Y[i] = H - this.jitter() * 1e-3;
    }
    for (const o of this.obs) {
      const rr = o.r + 0.25, rr2 = rr * rr;
      if (o.rho == null) {
        const x0 = o.x - rr, x1 = o.x + rr, y0 = o.y - rr, y1 = o.y + rr;
        for (let i = 0; i < n; i++) {
          const x = X[i], y = Y[i];
          if (x < x0 || x > x1 || y < y0 || y > y1) continue;
          const dx = x - o.x, dy = y - o.y, d2 = dx * dx + dy * dy;
          if (d2 >= rr2) continue;
          const d = Math.sqrt(d2);
          if (d < 1e-6) { X[i] = o.x; Y[i] = o.y - rr; continue; }
          X[i] = o.x + dx / d * rr; Y[i] = o.y + dy / d * rr;
        }
        continue;
      }
      // A float and a particle that overlap are pushed apart in inverse proportion to their masses, so the liquid's
      // pressure moves the float as much as the float moves the liquid: that exchange is what buoyancy is made of.
      const M = this.floatMass(o), wp = M / (M + 1), wb = 1 / (M + 1), VX = this.vx, VY = this.vy;
      let c = 0, fx = 0, fy = 0;
      for (let i = 0; i < n; i++) {
        const dx = X[i] - o.x, dy = Y[i] - o.y;
        if (dx > rr || dx < -rr || dy > rr || dy < -rr) continue;
        const d2 = dx * dx + dy * dy;
        if (d2 >= rr2) continue;
        const d = Math.sqrt(d2), ux = d > 1e-6 ? dx / d : 0, uy = d > 1e-6 ? dy / d : -1, pen = rr - d;
        c++; fx += VX[i]; fy += VY[i];
        // A particle pinned between a body and the floor cannot give way downward: it slips out sideways, so a
        // sinker squeezes the last film of liquid from under it and comes to rest on the floor.
        if (Y[i] + uy * pen * wp > H) { const sx = dx > 0 || (dx === 0 && this.jitter() < 0.5) ? 1 : -1; X[i] += sx * pen * wp; o.x -= sx * pen * wb; continue; }
        X[i] += ux * pen * wp; Y[i] += uy * pen * wp; o.x -= ux * pen * wb; o.y -= uy * pen * wb;
      }
      // How wet the hull is (the share of a full ring of neighbours touching it) and how the liquid there moves,
      // for the drag the next tick applies.
      o.wet = Math.min(1, c * this.spacing / (TAU * rr)); o.fvx = c ? fx / c : 0; o.fvy = c ? fy / c : 0;
    }
    this.floatBounds();
  },
  /* ---------- floats: free discs that the liquid holds up, or not ---------- */
  floatsNow: [], ghost: null,
  /* The rest area of one particle on the starting lattice. */
  get AREA() { return this.spacing * this.spacing * Math.sqrt(3) / 2; },
  /* A float's mass in particles: its density against water, times the liquid it would displace whole. The liquid
     keeps its particles a quarter spacing off the hull, so the disc it gives way to is r + ¼, and settled water
     holds WATER_N particles per unit area at the default stiffness. */
  floatMass(o) { const rr = o.r + 0.25; return o.rho * Math.PI * rr * rr * WATER_N / this.AREA; },
  /* A float's colour by its density, and the band that holds the energy profile, for the renderers. */
  toneOf(rho) { return floatTone(rho); },
  heatBand: HEAT_BAND,
  addFloat(x, y, r, rho) { const o = { x, y, r, id: ++this.postUid, rho, vx: 0, vy: 0, px: x, py: y }; this.obs.push(o); return o; },
  /* Floats against the walls, the posts and each other; a post does not give, two floats share the push by mass. */
  floatBounds() {
    const W = this.Wu, H = this.Hu;
    for (const o of this.obs) {
      if (o.rho == null) continue;
      const m = o.r + 0.1;
      o.x = clamp(o.x, m, W - m); o.y = clamp(o.y, m, H - m);
      for (const q of this.obs) {
        if (q === o) continue;
        const dx = o.x - q.x, dy = o.y - q.y, R = o.r + q.r + 0.1, d2 = dx * dx + dy * dy;
        if (d2 >= R * R) continue;
        const d = Math.sqrt(d2), ux = d > 1e-6 ? dx / d : 0, uy = d > 1e-6 ? dy / d : -1, pen = R - d;
        if (q.rho == null) { o.x += ux * pen; o.y += uy * pen; continue; }
        const a = this.floatMass(o), f = this.floatMass(q) / (a + this.floatMass(q));
        o.x += ux * pen * f; o.y += uy * pen * f; q.x -= ux * pen * (1 - f); q.y -= uy * pen * (1 - f);
      }
    }
  },
  applyPointer() {
    const P = this.ptr;
    if (!P || !P.down) return;
    const tool = this.p.tool, U = this.U, T = this.TICK;
    const px = P.x / U, py = P.y / U, pvx = this.vel.vx * T / U, pvy = this.vel.vy * T / U;
    if (tool === 'obstacle' || tool === 'float') return;
    if (tool === 'pour') {
      if ((this.pourClock += 1) >= 2) {
        this.pourClock = 0;
        const a = rand(0, TAU), r = Math.sqrt(Math.random()) * 0.6;
        this.add(clamp(px + r * Math.cos(a), 0.3, this.Wu - 0.3), clamp(py + r * Math.sin(a), 0.3, this.Hu - 0.3), pvx * 0.5, pvy * 0.5 + 0.01);
      }
      return;
    }
    if (tool === 'drain') {
      for (let i = this.n - 1; i >= 0; i--) if ((this.x[i] - px) ** 2 + (this.y[i] - py) ** 2 < 4) this.removeAt(i);
      return;
    }
    const R = 3.2, R2 = R * R, X = this.x, Y = this.y, VX = this.vx, VY = this.vy;
    for (let i = 0; i < this.n; i++) {
      const dx = X[i] - px, dy = Y[i] - py, d2 = dx * dx + dy * dy;
      if (d2 >= R2) continue;
      const d = Math.sqrt(d2) || 1e-6, w = 1 - d / R;
      if (tool === 'stir') { VX[i] += (pvx - VX[i]) * 0.15 * w; VY[i] += (pvy - VY[i]) * 0.15 * w; }
      else if (tool === 'push') { VX[i] += dx / d * 0.02 * w; VY[i] += dy / d * 0.02 * w; }
      else { VX[i] -= dx / d * 0.012 * w; VY[i] -= dy / d * 0.012 * w; VX[i] *= 1 - 0.04 * w; VY[i] *= 1 - 0.04 * w; }
    }
  },
  step() {
    const X = this.x, Y = this.y, PX = this.px, PY = this.py, VX = this.vx, VY = this.vy;
    const T = this.TICK, g = this.p.gravity * T * T / this.U, a = this.p.tilt * Math.PI / 180, gx = g * Math.sin(a), gy = g * Math.cos(a);
    for (let i = 0; i < this.n; i++) { VX[i] += gx; VY[i] += gy; }
    this.applyPointer();
    const n = this.n, cols = this.cols, rows = this.rows, start = this.cellStart, items = this.cellItems, cellOf = this.cellOf;
    this.buildGrid();
    const sig = this.p.visc, beta = 0.25;
    if (sig > 0) {
      for (let i = 0; i < n; i++) {
        const c = cellOf[i], cx = c % cols, cy = (c / cols) | 0;
        for (let yy = Math.max(0, cy - 1); yy <= Math.min(rows - 1, cy + 1); yy++) for (let xx = Math.max(0, cx - 1); xx <= Math.min(cols - 1, cx + 1); xx++) {
          const cc = yy * cols + xx;
          for (let k = start[cc], e = start[cc + 1]; k < e; k++) {
            const j = items[k]; if (j <= i) continue;
            const dx = X[j] - X[i], dy = Y[j] - Y[i], r2 = dx * dx + dy * dy;
            if (r2 >= 1 || r2 < 1e-12) continue;
            const r = Math.sqrt(r2), ux = dx / r, uy = dy / r, u = (VX[i] - VX[j]) * ux + (VY[i] - VY[j]) * uy;
            if (u > 0) { const I = (1 - r) * (sig * u + beta * u * u) * 0.5; VX[i] -= I * ux; VY[i] -= I * uy; VX[j] += I * ux; VY[j] += I * uy; }
          }
        }
      }
    }
    let clamped = 0;
    for (let i = 0; i < n; i++) {
      const s2 = VX[i] * VX[i] + VY[i] * VY[i];
      if (s2 > 0.36) { const k = 0.6 / Math.sqrt(s2); VX[i] *= k; VY[i] *= k; clamped++; }
      PX[i] = X[i]; PY[i] = Y[i]; X[i] += VX[i]; Y[i] += VY[i];
    }
    for (const o of this.obs) {
      if (o.rho == null) continue;
      o.vx += gx; o.vy += gy;
      // Drag: a float's motion through the liquid sheds its energy into waves and eddies. Without it a float set on
      // the water dips well past its level, and a settled pool is stiff enough to hold it there.
      if (o.wet) { const k = 1 - Math.exp(-FLOAT_DRAG * o.wet * this.TICK); o.vx += (o.fvx - o.vx) * k; o.vy += (o.fvy - o.vy) * k; }
      const s2 = o.vx * o.vx + o.vy * o.vy;
      if (s2 > 0.36) { const q = 0.6 / Math.sqrt(s2); o.vx *= q; o.vy *= q; }
      o.px = o.x; o.py = o.y; o.x += o.vx; o.y += o.vy;
    }
    this.clamped += clamped; this.ticks++;
    this.bounds();
    this.buildGrid();
    const k = this.p.k, kn = this.p.kNear, r0 = this.rho0, RHO = this.rho, FL = this.floatsNow, G = this.ghost;
    FL.length = 0; for (const o of this.obs) if (o.rho != null) FL.push(o);
    for (let i = 0; i < n; i++) {
      const c = cellOf[i], cx = c % cols, cy = (c / cols) | 0, x0 = Math.max(0, cx - 1), x1 = Math.min(cols - 1, cx + 1), y0 = Math.max(0, cy - 1), y1 = Math.min(rows - 1, cy + 1);
      let rho = 0, rhoN = 0;
      const xi = X[i], yi = Y[i];
      for (let yy = y0; yy <= y1; yy++) for (let xx = x0; xx <= x1; xx++) {
        const cc = yy * cols + xx;
        for (let q = start[cc], e = start[cc + 1]; q < e; q++) {
          const j = items[q]; if (j === i) continue;
          const dx = X[j] - xi, dy = Y[j] - yi, r2 = dx * dx + dy * dy;
          if (r2 >= 1) continue;
          const qq = 1 - Math.sqrt(r2); rho += qq * qq; rhoN += qq * qq * qq;
        }
      }
      // A float's hull counts as liquid, so the liquid wets it.
      for (let f = 0; f < FL.length; f++) {
        const o = FL[f], d = Math.hypot(xi - o.x, yi - o.y) - o.r - 0.25;
        if (d < 1) { const q = Math.max(0, Math.round(d * GHOST_N)); rho += G.g[q]; rhoN += G.gn[q]; }
      }
      RHO[i] = rho;
      const P = k * (rho - r0), PN = kn * rhoN;
      let dxi = 0, dyi = 0;
      for (let yy = y0; yy <= y1; yy++) for (let xx = x0; xx <= x1; xx++) {
        const cc = yy * cols + xx;
        for (let q = start[cc], e = start[cc + 1]; q < e; q++) {
          const j = items[q]; if (j === i) continue;
          const dx = X[j] - xi, dy = Y[j] - yi, r2 = dx * dx + dy * dy;
          if (r2 >= 1 || r2 < 1e-12) continue;
          const r = Math.sqrt(r2), qq = 1 - r, D = (P * qq + PN * qq * qq) * 0.5, ux = dx / r * D, uy = dy / r * D;
          X[j] += ux; Y[j] += uy; dxi -= ux; dyi -= uy;
        }
      }
      X[i] += dxi; Y[i] += dyi;
    }
    this.bounds();
    for (let i = 0; i < n; i++) { VX[i] = X[i] - PX[i]; VY[i] = Y[i] - PY[i]; }
    for (const o of this.obs) if (o.rho != null) { o.vx = o.x - o.px; o.vy = o.y - o.py; }
  },
  after(dt) {
    if (dt > 0) this.energyMap(dt);
    if (this.t - this.lastSample >= 0.1) {
      this.lastSample = this.t;
      const s = this.U / this.TICK; let ke = 0, sum = 0, cnt = 0, peak = 0;
      for (let i = 0; i < this.n; i++) {
        ke += 0.5 * (this.vx[i] ** 2 + this.vy[i] ** 2) * s * s;
        const r = this.rho[i] / this.rho0; if (r > 0.3) { sum += r; cnt++; } if (r > peak) peak = r;
      }
      this.mean = cnt ? sum / cnt : 0; this.peak = peak;
      this.series.push(this.t, this.n ? ke / this.n : 0);
      if (this.ticks) { this.clampRate += (this.clamped / (Math.max(1, this.n) * this.ticks) - this.clampRate) * 0.4; this.clamped = 0; this.ticks = 0; }
    }
  },
  /* ---------- the energy map: where the liquid's kinetic energy is, cell by cell ---------- */
  heatW: 8, heatH: 6, heat: new Float32Array(48), heatNow: new Float32Array(48), heatWet: new Uint16Array(48), heatLevel: new Uint8Array(48), heatSort: new Float32Array(48), heatCol: new Uint8Array(8), heatAmt: 0, conc: NaN,
  /* Each cell's kinetic energy per unit mass, ½v² summed over its particles in px²/s², smoothed over a fifth of a
     second so the map shows where the energy is going rather than each tick's jostle. heatLevel holds what the
     back of the tank shows, 0 to 255: the speed a cell full of liquid would need to hold that energy, against
     HEAT_V. heatCol holds the profile along the tank, 0 to 255 a column: each column's share of all the energy, so an
     even spread stands a quarter high and a surge stands tall over a few columns; heatAmt, 0 to 1, is how much energy
     there is, which sets how brightly the profile glows. conc is the share of all the energy held by the busiest
     tenth of the cells the liquid fills. */
  energyMap(dt) {
    const W = this.heatW, H = this.heatH, kx = W / this.Wu, ky = H / this.Hu, now = this.heatNow, wet = this.heatWet, E = this.heat, s = this.U / this.TICK;
    now.fill(0); wet.fill(0);
    for (let i = 0; i < this.n; i++) {
      const c = clamp((this.y[i] * ky) | 0, 0, H - 1) * W + clamp((this.x[i] * kx) | 0, 0, W - 1);
      now[c] += 0.5 * (this.vx[i] * this.vx[i] + this.vy[i] * this.vy[i]) * s * s; wet[c]++;
    }
    const a = 1 - Math.exp(-dt / 0.2);
    let tot = 0, k = 0;
    for (let c = 0; c < E.length; c++) { E[c] += (now[c] - E[c]) * a; if (wet[c]) { this.heatSort[k++] = E[c]; tot += E[c]; } }
    // Spread over the cells next door for the picture, which keeps the total and loses the grid's blockiness.
    const full = 1 / (this.AREA * kx * ky), v2 = HEAT_V * HEAT_V;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let e = 0, w = 0;
      for (let j = Math.max(0, y - 1); j <= Math.min(H - 1, y + 1); j++) for (let i = Math.max(0, x - 1); i <= Math.min(W - 1, x + 1); i++) { const q = i === x && j === y ? 4 : i === x || j === y ? 2 : 1; e += E[j * W + i] * q; w += q; }
      this.heatLevel[y * W + x] = Math.round(255 * (1 - Math.exp(-Math.sqrt(2 * e / w / full / v2))));
    }
    let all = 0; for (let c = 0; c < E.length; c++) all += E[c];
    for (let x = 0; x < W; x++) { let e = 0; for (let y = 0; y < H; y++) e += E[y * W + x]; this.heatCol[x] = all > 0 ? Math.round(255 * (1 - Math.exp(-0.3 * W * e / all))) : 0; }
    this.heatAmt = this.n ? 1 - Math.exp(-Math.sqrt(2 * all / this.n) / (0.25 * HEAT_V)) : 0;
    // Under a mean speed of about 9 px/s (0.1 m/s) what is left is jostle, not a motion whose spread means anything.
    if (k < 10 || tot / this.n < 40) { this.conc = NaN; return; }
    const top = this.heatSort.subarray(0, k).sort(), m = Math.max(1, Math.round(k / 10));
    let hi = 0; for (let i = k - m; i < k; i++) hi += top[i];
    this.conc = hi / tot;
  },
  /* ---------- the slosh ---------- */
  /* Start the slowest standing wave on purpose: the flow that mode has, along the tank and strongest mid-way. */
  slosh() {
    const L = this.Wu - 0.5;
    for (let i = 0; i < this.n; i++) this.vx[i] += 0.022 * Math.sin(Math.PI * (this.x[i] - 0.25) / L);
    announce('The tank is sloshing.');
  },
  /* ---------- Archimedes: how deep a float rides, against the weight of the liquid it displaces ---------- */
  /* The liquid's surface either side of a float: the top of the water standing beside it, where its particle centres
     stop (spray, thinner than half the rest density, does not count). */
  waterAt(o) {
    const X = this.x, Y = this.y, R = this.rho, r0 = this.rho0, rr = o.r + 0.25, out = [];
    for (const side of [-1, 1]) {
      const a = side < 0 ? o.x - rr - 1.8 : o.x + rr + 0.3, b = side < 0 ? o.x - rr - 0.3 : o.x + rr + 1.8;
      if (a < 0.25 || b > this.Wu - 0.25) continue;
      let top = Infinity, c = 0;
      for (let i = 0; i < this.n; i++) if (X[i] >= a && X[i] <= b && R[i] > 0.5 * r0) { c++; if (Y[i] < top) top = Y[i]; }
      if (c >= 4) out.push(top);
    }
    return out;
  },
  /* A float's share under the surface, measured, against Archimedes: it sinks until the liquid it pushes aside weighs
     as much as it does, so the share under is its density against the water's, ρ / ρ_water. Both edges of the water
     are where its particle centres stop: the top row of the pool, and r + ¼ off the hull, the disc its mass is
     counted over (floatMass). */
  archimedes(o) {
    const sides = this.waterAt(o);
    if (!sides.length) return null;
    const surf = sides.reduce((v, y) => v + y, 0) / sides.length, r = o.r + 0.25;
    const h = clamp(o.y + r - surf, 0, 2 * r), A = r * r * Math.acos((r - h) / r) - (r - h) * Math.sqrt(Math.max(0, 2 * r * h - h * h));
    const floor = o.y + o.r >= this.Hu - 0.35;
    return { sim: A / (Math.PI * r * r), theory: Math.min(1, o.rho), sunk: o.rho >= 1 || (floor && h >= 2 * r - 1e-6), floor, surf, speed: Math.hypot(o.vx, o.vy) * this.U / this.TICK };
  },
  /* The post under a point, by index; -1 for none. reach is in particle spacings beyond its edge. */
  hitPost(p, reach = 0.3) { const ux = p.x / this.U, uy = p.y / this.U; return this.obs.findIndex(o => (o.x - ux) ** 2 + (o.y - uy) ** 2 < (o.r + reach) ** 2); },
  /* The top of the water under a span of width 2r about x: the highest particle centre there, or null if the
     liquid there is too thin to float on. */
  surfaceUnder(x, r) {
    const X = this.x, Y = this.y, R = this.rho, r0 = this.rho0;
    let top = Infinity, c = 0;
    for (let i = 0; i < this.n; i++) if (Math.abs(X[i] - x) < r && R[i] > 0.5 * r0) { c++; if (Y[i] < top) top = Y[i]; }
    return c >= 4 ? top : null;
  },
  /* A float lighter than water is set on the surface under the click, its hull just touching the water, so it
     settles from rest. Dropped from a height it would plunge under, and a settled pool is stiff enough to hold a
     near-neutral float down. A sinker, or a float over dry floor, is let go where the click is. */
  setFloat(x, y, r, rho) { return this.addFloat(x, this.floatSpot(x, y, r, rho), r, rho); },
  /* Where setFloat puts a float's centre, in units down from the top; the placing previews draw it there. A float
     that would land on a post or another float is set on top of it instead, to roll off: an overlap would be pushed
     apart in one tick, and that push would fling both across the tank. */
  floatSpot(x, y, r, rho) {
    const top = rho < 1 ? this.surfaceUnder(x, r) : null;
    let s = top == null ? y : top - r - 0.25;
    for (let pass = 0; pass < 3; pass++) {
      for (const o of this.obs) {
        const R = r + o.r + 0.15, dx = x - o.x;
        if (Math.abs(dx) < R && (s - o.y) ** 2 + dx * dx < R * R) s = Math.min(s, o.y - Math.sqrt(R * R - dx * dx));
      }
    }
    return Math.max(r + 0.1, s);
  },
  /* Posts are numbered, so the selection and the list follow a post through rebuilds, rewinds and saved states. */
  postUid: 0,
  addPost(x, y, r) { const o = { x, y, r, id: ++this.postUid }; this.obs.push(o); return o; },
  /* A post from before posts had numbers, or with a number already taken, gets a fresh one. */
  numberPosts() {
    const seen = new Set();
    for (const o of this.obs) { if (Number.isInteger(o.id) && o.id > 0 && !seen.has(o.id)) seen.add(o.id); else o.id = 0; }
    this.postUid = Math.max(this.postUid, ...seen);
    for (const o of this.obs) if (!o.id) o.id = ++this.postUid;
  },
  pointerDown(p) {
    // Any tool but Obstacle selects a post it lands on, for the Inspect pane, instead of acting on the liquid there.
    const post = this.hitPost(p);
    const placing = this.p.tool === 'obstacle' || this.p.tool === 'float';
    if (!placing && post >= 0) { this.selId = this.obs[post].id; return; }
    this.vel.reset(p); this.ptr = { x: p.x, y: p.y, down: true }; this.pourClock = 2;
    if (placing) {
      const hit = post, ux = p.x / this.U, uy = p.y / this.U;
      if (hit >= 0) { if (this.post() === this.obs[hit]) this.selId = null; this.obs.splice(hit, 1); }
      else if (this.obs.length < 24) { if (this.p.tool === 'float') this.setFloat(ux, uy, this.nextPostR(), this.p.floatRho); else this.addPost(ux, uy, this.nextPostR()); this.pendR = null; }
      else announce('Limit reached: 24 posts and floats.');
    }
  },
  pointerMove(p, e, down) { if (this.ptr) { this.ptr.x = p.x; this.ptr.y = p.y; } if (down) this.vel.update(p); },
  /* ---------- the selection contract (ARCHITECTURE.md): a post by its number, which a rebuild carries over ---------- */
  selId: null,
  post() { return this.selId == null ? null : this.obs.find(o => o.id === this.selId) || null; },
  selectedId() { return this.post() ? this.selId : null; },
  select(id) { if (id == null) { this.selId = null; return true; } if (!this.obs.some(o => o.id === id)) return false; this.selId = id; return true; },
  pick(s) { const f = pickFrame(this, s), k = f ? this.hitPost(f.p, PICK_PX * f.k / this.U) : -1; return k >= 0 ? this.obs[k].id : null; },
  objectsName: 'Posts',
  objectsEmpty: 'No posts in the tank. Place one with the Obstacle tool.',
  objectCols: [
    { label: 'Radius', unit: () => unitOf(fluid, 'len')[1], text: v => sig(v * unitOf(fluid, 'len')[0]) },
    { label: 'Touching', unit: () => 'particles', text: v => String(v) },
    { label: 'Flow', unit: () => unitOf(fluid, 'speed')[1], text: v => (Number.isFinite(v) ? sig(v * unitOf(fluid, 'speed')[0]) : '—') },
  ],
  objects() {
    let np = 0, nf = 0;
    return this.obs.map(o => { const f = this.postFlow(o), fl = o.rho != null; return { id: o.id, name: fl ? `Float ${++nf}` : `Post ${++np}`, kind: fl ? `Float, ${o.rho.toFixed(2)}× water` : 'Steel post', v: [o.r * this.U, f.touch, f.nf ? f.sp / f.nf : NaN] }; });
  },
  /* A body's place among its own kind: Post 2, Float 1. */
  bodyName(o) { const fl = o.rho != null, same = this.obs.filter(q => (q.rho != null) === fl); return [fl ? 'Float' : 'Post', same.indexOf(o) + 1, same.length]; },
  /* The liquid at a post this frame: the particles touching it and their density, and the speed of the flow round it. */
  postFlow(o) {
    const s = this.U / this.TICK, X = this.x, Y = this.y, near = (o.r + 0.45) ** 2, flow = (o.r + 1.5) ** 2;
    let touch = 0, dens = 0, nf = 0, sp = 0;
    for (let i = 0; i < this.n; i++) {
      const d2 = (X[i] - o.x) ** 2 + (Y[i] - o.y) ** 2;
      if (d2 < near) { touch++; dens += this.rho[i] / this.rho0; }
      if (d2 < flow) { nf++; sp += Math.hypot(this.vx[i], this.vy[i]) * s; }
    }
    return { touch, dens, nf, sp };
  },
  inspectHint: 'Click a post with Select (Q), or with any tool except Obstacle, to inspect it here.',
  cursorAt(p) { return this.p.tool !== 'obstacle' && this.p.tool !== 'float' && this.hitPost(p) >= 0 ? 'pointer' : 'crosshair'; },
  /* Read-only figures of the selected post, measured from the particles around it this frame. */
  inspect() {
    const o = this.post(); if (!o) return null;
    if (o.rho != null) return this.inspectFloat(o);
    const U = this.U, { touch, dens, nf, sp } = this.postFlow(o), [, k, of] = this.bodyName(o);
    return { id: `post-${o.id}`, kicker: `Post ${k} of ${of}`, short: `Post ${k}`, focus: 'Liquid touching it', title: 'Steel post', color: '#56677c', rows: [
      ['Centre', fmtPos(this, o.x * U, o.y * U), 'Across and down from the tank\'s top-left corner.'],
      ['Radius', fmtQ(this, 'len', o.r * U), 'The post\'s size, which is also how far it pushes liquid back.'],
      ['Liquid touching it', `${touch} particles`, 'Particles within half a particle spacing of its surface right now.'],
      ['Density at its surface ρ / ρ₀', touch ? (dens / touch).toFixed(3) : '—', 'Touching particles\' mean density over rest; above 1 they press on the post.'],
      ['Flow speed around it', nf ? fmtQ(this, 'speed', sp / nf) : '—', 'Mean speed of the particles within 1.5 spacings of its surface.'],
    ], actions: [{ label: 'Remove this post', run: () => { this.obs = this.obs.filter(q => q !== o); this.selId = null; } }] };
  },
  /* A float: how deep it rides, measured from the water beside it, against what Archimedes says. */
  inspectFloat(o) {
    const U = this.U, [, k, of] = this.bodyName(o), a = this.archimedes(o), tone = floatTone(o.rho);
    const ride = !a ? 'Out of the water' : a.sunk ? (a.floor ? 'Sunk to the floor' : 'Sinking') : `${(a.sim * 100).toFixed(0)} % under`;
    return { id: `float-${o.id}`, kicker: `Float ${k} of ${of}`, short: `Float ${k}`, focus: 'Share submerged', title: o.rho < 1 ? 'Float' : 'Sinker', color: tone.css, rows: [
      ['Centre', fmtPos(this, o.x * U, o.y * U), 'Across and down from the tank\'s top-left corner.'],
      ['Radius', fmtQ(this, 'len', o.r * U), 'Its size; the liquid keeps a quarter spacing off its hull.'],
      ['Density ρ / ρ_water', `${o.rho.toFixed(2)}×`, 'Below 1 it floats; above 1 it sinks.'],
      ['Share submerged', ride, 'How much of it sits below the level of the water beside it, measured now.'],
      ['Archimedes says', !a ? '—' : a.theory >= 1 ? 'Sinks' : `${(a.theory * 100).toFixed(0)} % under`, 'Its density over the water\'s: the share that displaces its own weight.'],
      ['Speed', fmtQ(this, 'speed', Math.hypot(o.vx, o.vy) * U / this.TICK), 'Near zero once it has settled.'],
    ], actions: [{ label: 'Remove this float', run: () => { this.obs = this.obs.filter(q => q !== o); this.selId = null; } }] };
  },
  /* The float the Math page checks: the selected one, or the floating one nearest half under. */
  mathFloat() {
    const sel = this.post();
    if (sel && sel.rho != null) return sel;
    let best = null, bd = Infinity;
    for (const o of this.obs) if (o.rho != null && o.rho < 1) { const d = Math.abs(o.rho - 0.5); if (d < bd) { bd = d; best = o; } }
    return best;
  },
  /* The director's areas of interest (js/shell/director.js), in stage pixels: the splash front, where the particles
     moving faster than twice the mean are (a breaking dam, a landing drop, two blobs meeting), and the fastest patch
     of the tank, each weighted by its speed in px/s, so water at rest offers nothing. */
  interest() {
    const out = [], n = this.n, U = this.U, k = U / this.TICK;
    if (!n) return out;
    const f = fastGroup(this.x, this.y, this.vx, this.vy, n, 2, U);
    if (f.count >= 6) out.push({ x: f.x, y: f.y, r: Math.max(f.r, U * 3), w: clamp((f.speed * k - 60) / 400, 0.05, 0.85), key: 'splash', label: 'The splash front' });
    const c = fastestCell(this.x, this.y, this.vx, this.vy, n, this.Wu * U, this.Hu * U, U);
    if (c.count) out.push({ x: c.x, y: c.y, r: c.r, w: clamp((c.speed * k - 80) / 500, 0.05, 0.7), key: 'flow', label: 'The fastest flow' });
    return out;
  },
  /* The head-up display: its readings, and a post in stage pixels, on the tank's mid-plane in 3D. */
  hud: [['Particles', 'PARTICLES'], ['Mean density ρ / ρ₀', 'MEAN ρ/ρ₀'], ['Peak compression', 'PEAK ρ/ρ₀'], ['Fastest particle speed', 'TOP SPEED']],
  spot(id, three) {
    const o = id == null ? null : this.obs.find(q => q.id === id); if (!o) return null;
    const U = this.U;
    if (three) {
      const d = this.rig3.depth / 2 + 0.05, c = this.project3(o.x * U, o.y * U, d), e = c && this.project3((o.x + o.r) * U, o.y * U, d);
      return c && e && { x: c.x, y: c.y, r: Math.hypot(e.x - c.x, e.y - c.y) };
    }
    const s = toScreen(this, o.x * U, o.y * U); return { x: s.x, y: s.y, r: o.r * U * s.z };
  },
  pointerUp() { this.ptr = null; this.vel.vx = 0; this.vel.vy = 0; },
  draw(g, w, h) {
    const px = 1 / camOf(this).z;
    g.fillStyle = THEME.ink; g.fillRect(0, 0, w, h);
    g.strokeStyle = THEME.rule; g.lineWidth = 2 * px; g.strokeRect(px, px, w - 2 * px, h - 2 * px);
    const n = this.n, U = this.U, rad = U * 0.5, s = U / this.TICK, BINS = 20, bin = this.bin, byDens = this.p.colorBy === 'density';
    const back = g.createLinearGradient(0, 0, 0, h);
    back.addColorStop(0, '#0b1018'); back.addColorStop(1, '#0d1622');
    g.fillStyle = back; g.fillRect(2 * px, 2 * px, w - 4 * px, h - 4 * px);
    if (this.p.energy) { this.drawHeat(g, w, h, 0.9); this.drawProfile(g, w, h); }
    if (this.p.surface && fluidGL.render(this, view.w, view.h, camXf(this))) {
      g.save(); g.setTransform(view.dpr, 0, 0, view.dpr, 0, 0); g.imageSmoothingEnabled = true;
      g.drawImage(fluidGL.canvas, 0, 0, view.w, view.h); g.restore(); this.renderer = 'gpu';
    } else {
      this.renderer = 'cpu';
      if (this.p.surface) this.surfaceFailed();
    }
    if (this.renderer === 'cpu') for (let i = 0; i < n; i++) {
      const t = byDens ? (this.rho[i] / this.rho0 - 0.4) / 1.2 : Math.hypot(this.vx[i], this.vy[i]) * s / 480;
      bin[i] = clamp((t * BINS) | 0, 0, BINS - 1);
    }
    if (this.renderer === 'cpu') for (let b = 0; b < BINS; b++) {
      g.fillStyle = byDens ? RAMP_DENS.css[Math.round(255 * b / (BINS - 1))] : RAMP_HEAT.css[Math.round(55 + 200 * b / (BINS - 1))];
      g.beginPath(); let any = false;
      for (let i = 0; i < n; i++) if (bin[i] === b) { const X = this.x[i] * U, Y = this.y[i] * U; g.moveTo(X + rad, Y); g.arc(X, Y, rad, 0, TAU); any = true; }
      if (any) g.fill();
    }
    const sel = this.post();
    for (const o of this.obs) {
      const X = o.x * U, Y = o.y * U, R = o.r * U, fl = o.rho != null, tone = fl ? floatTone(o.rho) : null;
      drawSphere(g, X, Y, R, fl ? tone.rgb : [70, 82, 98]);
      g.strokeStyle = fl ? tone.css : THEME.amber; g.globalAlpha = 0.7; g.lineWidth = 1.5 * px; g.beginPath(); g.arc(X, Y, R, 0, TAU); g.stroke(); g.globalAlpha = 1;
      if (fl && R > 12 * px) {
        // Each float carries its density, so which one floats and which sinks reads at a glance.
        g.font = `600 ${Math.round(Math.min(R * 0.62, 15 * px))}px ${THEME.mono}`; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillStyle = o.rho > 0.7 ? 'rgba(255,248,236,0.92)' : 'rgba(40,28,16,0.88)'; g.fillText(o.rho.toFixed(2), X, Y);
      }
      g.strokeStyle = fl ? tone.css : THEME.amber;
      if (o === sel) { g.setLineDash([4 * px, 3 * px]); g.lineWidth = 1.6 * px; g.beginPath(); g.arc(X, Y, R + 6 * px, 0, TAU); g.stroke(); g.setLineDash([]); }
    }
    const hv = this.hover, tool = this.p.tool, placing = tool === 'obstacle' || tool === 'float';
    if (hv && !placing) brushRing(g, hv, tool === 'pour' ? 0.6 * U : tool === 'drain' ? 2 * U : 3.2 * U, tool === 'drain' ? THEME.crit : THEME.text);
    if (hv && placing) {
      const R = this.nextPostR(), spot = tool === 'float' && this.hitPost(hv) < 0 ? { x: hv.x, y: this.floatSpot(hv.x / U, hv.y / U, R, this.p.floatRho) * U } : hv;
      brushRing(g, spot, R * U, tool === 'float' ? floatTone(this.p.floatRho).css : THEME.amber);
    }
  },
  /* The energy map in 2D: one pixel a cell on a small canvas, smoothed up to the tank and laid behind the liquid. */
  heatCv: null,
  /* The energy profile in 2D: a glowing bar a column across the top of the tank, as on the 3D tank's back panel. */
  drawProfile(g, w, h) {
    const W = this.heatW, cw = w / W, top = h * (1 - HEAT_BAND[1]), base = h * (1 - HEAT_BAND[0]), px = 1 / camOf(this).z;
    const grad = g.createLinearGradient(0, base, 0, top), rgb = RAMP_HEAT.rgb;
    for (let k = 0; k <= 4; k++) { const i = Math.round(92 + 163 * k / 4) * 3; grad.addColorStop(k / 4, `rgb(${rgb[i]},${rgb[i + 1]},${rgb[i + 2]})`); }
    g.save(); g.globalAlpha = 0.75 * this.heatAmt; g.fillStyle = grad;
    for (let x = 0; x < W; x++) { const v = this.heatCol[x] / 255 * (base - top); if (v > 0.5 * px) g.fillRect(x * cw + cw * 0.14, base - v, cw * 0.72, v); }
    g.globalAlpha = 0.35; g.fillStyle = THEME.cyan; g.fillRect(0, base, w, px);
    g.restore();
  },
  drawHeat(g, w, h, alpha) {
    const W = this.heatW, H = this.heatH;
    if (!this.heatCv || this.heatCv.width !== W || this.heatCv.height !== H) { this.heatCv = document.createElement('canvas'); this.heatCv.width = W; this.heatCv.height = H; this.heatImg = null; }
    const cx = this.heatCv.getContext('2d'), img = this.heatImg || (this.heatImg = cx.createImageData(W, H)), d = img.data, rgb = RAMP_HEAT.rgb;
    for (let c = 0; c < W * H; c++) {
      const t = heatTone(this.heatLevel[c]), o = c * 4;
      d[o] = rgb[t.i * 3]; d[o + 1] = rgb[t.i * 3 + 1]; d[o + 2] = rgb[t.i * 3 + 2]; d[o + 3] = Math.round(255 * t.a * alpha);
    }
    cx.putImageData(img, 0, 0);
    g.save(); g.imageSmoothingEnabled = true; g.drawImage(this.heatCv, 0, 0, w, h); g.restore();
  },
  /* Screen overlay in 3D: each tool's reach, drawn where it acts, on the tank's mid-plane.
     A post is previewed at both its ends; red marks the post a click would remove. */
  overlay3(g, w, h) {
    if (this.p.gravity > 0 && this.p.tilt !== 0) this.gravityMark(g, h);
    const sel = this.post();
    if (sel) {
      const c = this.project3(sel.x * this.U, sel.y * this.U, this.rig3.depth / 2 + 0.05), e = c && this.project3((sel.x + sel.r) * this.U, sel.y * this.U, this.rig3.depth / 2 + 0.05);
      if (c && e) { g.strokeStyle = THEME.amber; g.lineWidth = 1.6; g.setLineDash([4, 3]); g.beginPath(); g.arc(c.x, c.y, Math.hypot(e.x - c.x, e.y - c.y) + 7, 0, TAU); g.stroke(); g.setLineDash([]); }
    }
    const hv = this.hover; if (!hv) return;
    const tool = this.p.tool, U = this.U, d = this.rig3.depth / 2;
    const ring = (x, y, r, lift, a0 = 0, a1 = TAU) => {
      g.beginPath();
      for (let i = 0; i <= 48; i++) {
        const a = a0 + (a1 - a0) * i / 48, s = this.project3(x + r * Math.cos(a), y + r * Math.sin(a), lift);
        if (s) g.lineTo(s.x, s.y);
      }
      g.stroke();
    };
    const spoke = (ax, ay, az, bx, by, bz) => { const p = this.project3(ax, ay, az), q = this.project3(bx, by, bz); if (p && q) { g.moveTo(p.x, p.y); g.lineTo(q.x, q.y); } };
    const rays = (n, r0, r1, turn = 0) => {
      g.beginPath();
      for (let i = 0; i < n; i++) { const a = i / n * TAU + turn, c = Math.cos(a), s = Math.sin(a); spoke(hv.x + r0 * c, hv.y + r0 * s, 0, hv.x + r1 * c, hv.y + r1 * s, 0); }
      g.stroke();
    };
    g.save(); g.lineWidth = 1.5; g.lineCap = 'round';
    if (tool === 'obstacle' || tool === 'float') {
      const hit = this.obs.find(o => (o.x - hv.x / U) ** 2 + (o.y - hv.y / U) ** 2 < (o.r + 0.3) ** 2);
      const R = this.nextPostR(), r = (hit ? hit.r : R) * U, x = hit ? hit.x * U : hv.x;
      const y = hit ? hit.y * U : tool === 'float' ? this.floatSpot(hv.x / U, hv.y / U, R, this.p.floatRho) * U : hv.y;
      g.strokeStyle = hit ? THEME.crit : tool === 'float' ? floatTone(this.p.floatRho).css : THEME.amber; g.globalAlpha = 0.85;
      if (!hit) g.setLineDash([5, 5]);
      ring(x, y, r, d);
      g.globalAlpha = 0.45; ring(x, y, r, -d);
      g.setLineDash([]); g.beginPath();
      for (let i = 0; i < 4; i++) { const a = (i + 0.5) * TAU / 4, c = x + r * Math.cos(a), s = y + r * Math.sin(a); spoke(c, s, d, c, s, -d); }
      g.stroke();
    } else {
      const R = (tool === 'pour' ? 0.6 : tool === 'drain' ? 2 : 3.2) * U;
      g.strokeStyle = tool === 'drain' ? THEME.crit : tool === 'pour' ? THEME.cyan : THEME.text; g.globalAlpha = 0.75;
      g.setLineDash([4, 5]); ring(hv.x, hv.y, R, 0); g.setLineDash([]);
      if (tool === 'stir') {
        const a = 1.7, c = R * 0.62, tip = [hv.x + c * Math.cos(a), hv.y + c * Math.sin(a)];
        ring(hv.x, hv.y, c, 0, -2.2, a);
        g.beginPath();
        for (const k of [0.82, 1.18]) spoke(hv.x + c * k * Math.cos(a - 0.24), hv.y + c * k * Math.sin(a - 0.24), 0, tip[0], tip[1], 0);
        g.stroke();
      } else if (tool === 'push') rays(8, R * 0.56, R * 0.84);
      else if (tool === 'pull') rays(8, R * 0.84, R * 0.56);
      else if (tool === 'drain') rays(6, R * 0.86, R * 0.5, 0.26);
      else if (tool === 'pour') { g.lineWidth = 2; g.beginPath(); spoke(hv.x, hv.y - R * 6, 0, hv.x, hv.y - R * 1.4, 0); g.stroke(); }
    }
    g.restore();
  },
  gravityMark(g, h) {
    const a = this.p.tilt * Math.PI / 180, cx = 34, cy = h - 64;
    g.save(); g.strokeStyle = THEME.amber; g.fillStyle = THEME.amber; g.lineWidth = 2;
    g.beginPath(); g.moveTo(cx - 14 * Math.sin(a), cy - 14 * Math.cos(a)); g.lineTo(cx + 14 * Math.sin(a), cy + 14 * Math.cos(a)); g.stroke();
    g.beginPath(); g.arc(cx + 14 * Math.sin(a), cy + 14 * Math.cos(a), 3.5, 0, TAU); g.fill(); g.restore();
  },
  mini(g, k) {
    const U = this.U, r = Math.max(U * 0.42, 0.9 / k);
    g.fillStyle = '#2fa6c8';
    for (let i = 0; i < this.n; i++) g.fillRect(this.x[i] * U - r, this.y[i] * U - r, 2 * r, 2 * r);
    g.fillStyle = THEME.amber;
    for (const o of this.obs) { g.beginPath(); g.arc(o.x * U, o.y * U, o.r * U, 0, TAU); g.fill(); }
  },
  drawScreen(g, w, h) { if (this.p.gravity > 0 && this.p.tilt !== 0) this.gravityMark(g, h); },
  // The readings this lab is about lead the deck with larger figures; the rest follow as secondary.
  primary: ['Mean density ρ / ρ₀', 'Peak compression'],
  readouts() {
    let vmax = 0;
    for (let i = 0; i < this.n; i++) { const s2 = this.vx[i] ** 2 + this.vy[i] ** 2; if (s2 > vmax) vmax = s2; }
    const pk = this.peak;
    return [
      ['Particles', `${this.n} / ${FL_CAP}`],
      ['Mean density ρ / ρ₀', this.mean.toFixed(3)],
      ['Peak compression', pk.toFixed(2) + '×', pk < 1.5 ? 'ok' : pk < 2.2 ? 'warn' : 'crit'],
      ['Fastest particle speed', fmtQ(this, 'speed', Math.sqrt(vmax) * this.U / this.TICK)],
      ['Speed-capped particles', pct(this.clampRate), this.clampRate < 0.002 ? 'ok' : this.clampRate < 0.02 ? 'warn' : 'crit'],
      ['Energy in the busiest tenth', Number.isFinite(this.conc) ? pct(this.conc) : 'At rest'],
      ['Obstacles', String(this.obs.filter(o => o.rho == null).length)],
      ['Floats', String(this.obs.filter(o => o.rho != null).length)],
    ];
  },
  diagnose() {
    const out = [];
    if (this.n < 20) { out.push({ id: 'f-empty', level: 'info', title: 'Almost empty tank', body: 'Choose Pour and hold the pointer down to add liquid, or reset the scene.' }); return out; }
    if (this.peak > 1.5) {
      const nk = Math.min(0.2, +(this.p.k * 1.8).toFixed(3));
      out.push({ id: 'f-compress', level: this.peak > 2.2 ? 'crit' : 'warn', title: 'The liquid is compressing', body: `The densest particles sit at <b>${this.peak.toFixed(2)}×</b> rest density. Stiffness k = ${this.p.k} is too soft for gravity of ${fmtQ(this, 'acc', this.p.gravity)}, so the bottom layers squash.`,
        fixes: nk > this.p.k ? [{ label: `Raise k to ${nk}`, run() { setParam(fluid, 'k', nk); } }] : [] });
    }
    if (this.mean < 0.7) {
      const nn = Math.max(0.005, +(this.p.kNear * 0.4).toFixed(3));
      out.push({ id: 'f-foam', level: 'warn', title: 'The liquid is foaming', body: `Average density is only <b>${this.mean.toFixed(2)}</b> of rest. Near stiffness ${this.p.kNear} pushes neighbours apart harder than k = ${this.p.k} can pull them back.`,
        fixes: [{ label: `Lower k-near to ${nn}`, run() { setParam(fluid, 'kNear', nn); } }] });
    }
    if (this.clampRate > 0.005) {
      out.push({ id: 'f-clamp', level: this.clampRate > 0.03 ? 'crit' : 'warn', title: 'Particles are hitting the speed cap', body: `<b>${pct(this.clampRate)}</b> of particle moves are capped at 0.6 h per tick. Clipped motion loses energy unphysically and can look like syrup.`,
        fixes: [{ label: 'Raise viscosity', run() { setParam(fluid, 'visc', Math.min(0.8, +(fluid.p.visc + 0.15).toFixed(2))); } }, ...(this.p.gravity > 1000 ? [{ label: 'Gravity 900', run() { setParam(fluid, 'gravity', 900); } }] : [])] });
    }
    if (this.p.gravity === 0) out.push({ id: 'f-zerog', level: 'info', title: 'Surface tension at work', body: 'Without gravity, the cohesion from negative pressure plus near-pressure pulls each blob toward a circle, the shape with the least boundary.' });
    if (this.n >= FL_CAP) out.push({ id: 'f-cap', level: 'info', title: 'Particle limit reached', body: `The tank holds at most ${FL_CAP} particles. Use Drain to make room.` });
    if (Math.abs(this.p.tilt) > 45 && this.p.gravity > 0) out.push({ id: 'f-tilt', level: 'info', title: 'Steep tilt', body: `Gravity points ${Math.abs(this.p.tilt)}° off vertical, so the liquid piles against the ${this.p.tilt > 0 ? 'right' : 'left'} wall.` });
    return out;
  },
  /* The GPU could not draw the surface: fall back to discs and say so. */
  surfaceFailed() {
    setParam(this, 'surface', false);
    sticky({ id: 'f-gpu-lost', level: 'warn', title: 'Liquid surface unavailable', body: 'The GPU stopped drawing the liquid surface, so the tank now draws plain discs. Turn Liquid surface rendering back on under Parameters to try again.' }, 14);
  },
  /* Twice a second from diagnostics: a surface this device cannot keep up with falls back to discs. */
  slowSurface: 0,
  watchDraw(perf) {
    if (is3D(this) || !(this.p.surface && this.renderer === 'gpu' && perf.draw > 40 && perf.fps < 24)) { this.slowSurface = 0; return; }
    if ((this.slowSurface += 0.5) < 4) return;
    this.slowSurface = 0;
    setParam(this, 'surface', false);
    sticky({ id: 'f-gpu-slow', level: 'info', title: 'Switched to simple discs', body: `The liquid surface took about ${perf.draw.toFixed(0)} ms per frame on this device, so the tank now draws plain discs. Turn on Liquid surface rendering under Parameters to try it again.` }, 14);
  },
  drawFixes() { return this.p.surface && !is3D(this) ? [{ label: 'Use simple discs', run() { setParam(fluid, 'surface', false); } }] : []; },
  perfFixes() { return this.n > 800 ? [{ label: `Restart with ${Math.round(this.n * 0.6 / 50) * 50} particles`, run() { setParam(fluid, 'count', clamp(Math.round(fluid.n * 0.6 / 50) * 50, 300, 3000)); } }] : []; },
  sane() { for (let i = 0; i < this.n; i++) if (!Number.isFinite(this.x[i]) || !Number.isFinite(this.y[i])) return false; return true; },
  chart: {
    title: 'Mean kinetic energy per particle',
    get caption() { return `Viscosity and contact with walls and posts turn bulk motion into heat; the curve decays after every disturbance. Per particle, in ${unitOf(fluid, 'spec')[1]}.`; },
    draw(c) {
      const s = fluid.series, k = unitOf(fluid, 'spec')[0];
      if (s.n < 2) { chartMessage(c.g, c.w, c.h, 'Collecting samples…'); return; }
      const [, hi] = seriesRange([s]), box = chartFrame(c.g, c.w, c.h, 0, hi * 1.08, v => fmtSI(v * k));
      drawSeries(c.g, box, s, 0, hi * 1.08, THEME.amber, { fill: true });
    },
  },
  /* The Math page's live panels (livemath.js). */
  mathLive: {
    density: {
      vars: L => [['ρ₀', L.rho0.toFixed(2), 'Rest density, in neighbour-weight units.'], ['ρ̄ / ρ₀', L.mean.toFixed(3), 'Mean density over the rest density; a settled tank sits about a tenth under.'], ['peak', `${L.peak.toFixed(2)}×`, 'The densest particle.']],
      /* Near-pressure holds neighbours a little apart, so a settled tank rests about a tenth under ρ₀ throughout, with
         gravity or without; what incompressible means here is that the density stays even from top to bottom. The
         check sets the densest tenth of the particles against the median: 1 is perfectly even, and a squeezed bottom
         pulls it up. */
      check: L => {
        if (L.n < 20) return { text: 'Pour some liquid to measure its density.' };
        const r = Float32Array.from(L.rho.subarray(0, L.n)).sort(), med = r[(L.n - 1) >> 1];
        return { what: 'Densest tenth against the median', theory: 1, sim: med > 0 ? r[Math.floor(0.9 * (L.n - 1))] / med : NaN, fmt: v => `${v.toFixed(3)}×`, tol: 0.1, wait: 'Waiting for liquid…' };
      },
      /* How the particles' densities spread around ρ₀: a narrow peak at 1 is a calm, incompressible liquid. */
      plot: (c, L) => {
        const { g, w, h } = c, B = 40, top = 2.5, hist = new Float64Array(B);
        for (let i = 0; i < L.n; i++) hist[Math.min(B - 1, Math.max(0, Math.floor(L.rho[i] / L.rho0 / top * B)))]++;
        let mx = 1; for (const v of hist) mx = Math.max(mx, v);
        const x0 = 8, x1 = w - 8, y1 = h - 18, bw = (x1 - x0) / B;
        g.fillStyle = THEME.cyan; g.globalAlpha = 0.6;
        hist.forEach((v, k) => { const hh = v / mx * (y1 - 10); g.fillRect(x0 + k * bw + 0.5, y1 - hh, bw - 1, hh); });
        g.globalAlpha = 1; const xr = x0 + (1 / top) * (x1 - x0);
        g.strokeStyle = THEME.amber; g.setLineDash([4, 3]); g.beginPath(); g.moveTo(xr, 6); g.lineTo(xr, y1); g.stroke(); g.setLineDash([]);
        g.font = `400 10px ${THEME.mono}`; g.fillStyle = THEME.muted; g.textBaseline = 'alphabetic';
        g.textAlign = 'left'; g.fillText('0', x0, h - 5); g.textAlign = 'center'; g.fillStyle = THEME.amber; g.fillText('ρ₀', xr, h - 5);
        g.fillStyle = THEME.muted; g.textAlign = 'right'; g.fillText(`${top} ρ₀`, x1, h - 5);
      },
      plotLabel: 'Histogram of particle densities, with the rest density marked',
    },
    pressure: {
      params: ['k', ['kNear', 'k-near']],
      vars: L => [['k', L.p.k.toFixed(3), 'Stiffness: pressure per unit of excess density.'], ['k-near', L.p.kNear.toFixed(3), 'Near stiffness: keeps neighbours from clumping.'], ['P̄', (L.p.k * (L.mean - 1) * L.rho0).toFixed(4), 'The pressure at the mean density, k (ρ̄ − ρ₀), in solver units.']],
      // A settled tank often sits just under rest density everywhere, near-pressure holding neighbours a little apart;
      // then nothing is squeezed, and the check says so rather than giving a negative excess.
      check: L => (L.n < 20 ? { text: 'Pour some liquid to see the pressure hold it up.' } : L.mean < 0.7 ? { text: `The liquid is foaming at ${L.mean.toFixed(2)} ρ₀ on average: near-pressure pushes neighbours apart harder than k = ${L.p.k} pulls them back.`, state: 'warn' } : L.peak < 1 ? { text: `No particle is squeezed past rest density, the densest sitting at ${L.peak.toFixed(2)} ρ₀: near-pressure keeps neighbours a little apart, and k holds the liquid incompressible.`, state: 'ok' }
        : { text: L.peak > 1.5 ? `The bottom is squeezed to ${L.peak.toFixed(2)} ρ₀: raise k to stiffen the liquid against gravity.` : `Densities stay within ${((L.peak - 1) * 100).toFixed(0)} % of rest: k holds the liquid nearly incompressible.`, state: L.peak > 2.2 ? 'crit' : L.peak > 1.5 ? 'warn' : 'ok' }),
    },
    visc: {
      params: ['visc'],
      vars: L => [['σ', L.p.visc.toFixed(2), 'Linear viscosity: how strongly approaching neighbours lose relative speed.'], ['Δt', `${(L.TICK * 1000).toFixed(2)} ms`, 'One solver tick.']],
      check: L => ({ text: L.p.visc > 0.3 ? 'High σ: ripples die within a few sloshes, like syrup.' : L.p.visc > 0 ? 'Some σ: splashes settle while the liquid still flows freely.' : 'σ = 0: only the near-pressure damps motion, so the liquid sloshes for a long time.' }),
    },
    buoyancy: {
      params: [['floatRho', 'ρ new']],
      vars: L => { const o = L.mathFloat(), a = o && L.archimedes(o); return [['ρ / ρ_w', o ? o.rho.toFixed(2) : '—', 'Density over water\'s, of the selected float or the one nearest half under.'], ['under', a ? `${(a.sim * 100).toFixed(0)} %` : '—', 'Its share below the level of the water beside it, measured now.'], ['m', o ? `${L.floatMass(o).toFixed(0)} particles` : '—', 'Its mass, counted in particles of liquid.']]; },
      /* The share under is the float's density over the water's. A small or light float rides a little high: the
         liquid has some surface tension, and a settled pool is slightly stiff. */
      check: L => {
        const o = L.mathFloat();
        if (!o) return { text: 'Set a float lighter than water on the pool with the Float tool, or load the Floats scene.' };
        const a = L.archimedes(o);
        if (!a) return { text: 'The checked float is out of the water.' };
        if (a.speed > 25) return { text: 'Waiting for the float to settle…' };
        return { what: 'Share of the float under the surface', theory: a.theory, sim: a.sim, fmt: v => `${(v * 100).toFixed(1)} %`, tol: 0.12 };
      },
    },
    energy: {
      vars: L => [['busiest tenth', Number.isFinite(L.conc) ? pct(L.conc) : 'at rest', 'Share of the kinetic energy in the busiest tenth of the cells the liquid fills.'], ['KE / m', L.series.n ? fmtQ(L, 'spec', L.series.last()) : '—', 'Mean kinetic energy per particle per unit mass, ½v².']],
      check: L => (!Number.isFinite(L.conc) ? { text: 'The liquid is at rest: no energy to map. Stir it, or Start a slosh.' }
        : { text: L.conc > 0.35 ? `The energy is packed together: ${pct(L.conc)} of it in a tenth of the liquid, a surge or splash still carrying it.` : L.conc >= 0.3 ? `The energy is spreading out: the busiest tenth holds ${pct(L.conc)} of it.` : `The energy is spread through the liquid: the busiest tenth holds only ${pct(L.conc)}, against the 10 % of a perfectly even spread.`, state: 'ok' }),
    },
    velocity: {
      vars: L => { let vmax = 0; for (let i = 0; i < L.n; i++) vmax = Math.max(vmax, L.vx[i] ** 2 + L.vy[i] ** 2); return [['v max', fmtQ(L, 'speed', Math.sqrt(vmax) * L.U / L.TICK), 'The fastest particle now.'], ['capped', `${(L.clampRate * 100).toFixed(2)} %`, 'Particles that hit the per-tick speed cap.']]; },
      check: L => ({ what: 'Particles at the speed cap', theory: 0, sim: L.clampRate, fmt: v => `${(v * 100).toFixed(2)} %`, text: L.clampRate < 0.002 ? `Only ${(L.clampRate * 100).toFixed(2)} % of particles touch the cap: velocities are the liquid's own.` : `${(L.clampRate * 100).toFixed(2)} % of particles hit the cap: the motion is faster than a tick can follow.`, state: L.clampRate < 0.002 ? 'ok' : L.clampRate < 0.02 ? 'warn' : 'crit' }),
    },
  },
  math: `
    <p>Density and near-density sum over neighbours closer than the interaction radius <i>h</i>, with q = r<sub>ij</sub> / h:</p>
    <div class="f" data-live="density" data-tex="\\rho_i = \\sum_j (1 - q)^2, \\qquad \\rho_i^{\\text{near}} = \\sum_j (1 - q)^3"></div>
    <p>The near-pressure below holds neighbours a little apart, so a settled tank rests about a tenth under ρ<sub>0</sub>, with gravity or without. The liquid is incompressible in the sense that its density stays even from top to bottom: the panel sets the densest tenth of the particles against the median.</p>
    <p>They set a pressure and a near-pressure:</p>
    <div class="f" data-live="pressure" data-tex="P_i = k\\,(\\rho_i - \\rho_0), \\qquad P_i^{\\text{near}} = k^{\\text{near}}\\,\\rho_i^{\\text{near}}"></div>
    <p>Each neighbour pair is pushed apart along r̂<sub>ij</sub>, half to each particle:</p>
    <div class="f" data-tex="\\mathbf D_{ij} = \\Delta t^2 \\left[ P_i\\,(1 - q) + P_i^{\\text{near}}\\,(1 - q)^2 \\right] \\hat{\\mathbf r}_{ij}"></div>
    <p>Approaching pairs lose relative speed <i>u</i> to viscosity:</p>
    <div class="f" data-live="visc" data-tex="\\mathbf I = \\Delta t\\,(1 - q)\\,(\\sigma u + \\beta u^2)\\,\\hat{\\mathbf r}_{ij}"></div>
    <p>Velocities come back from positions, capped at 0.6 h per tick so one bad step cannot explode. Method of <cite>Clavet, Beaudoin &amp; Poulin (2005)</cite>.</p>
    <div class="f" data-live="velocity" data-tex="\\mathbf v = \\frac{\\mathbf x - \\mathbf x_{\\text{prev}}}{\\Delta t}"></div>
    <p>A float is a free disc. Where it and a particle overlap they are pushed apart in inverse proportion to their masses, so the liquid's pressure lifts the float exactly as hard as the float presses on the liquid. Drag brings it to the speed of the liquid round it, so it settles rather than bobbing. It settles where the liquid it pushes aside weighs as much as it does, which is Archimedes' principle; the panel compares the share under the surface with that weight. A settled pool is slightly stiff and has some surface tension, so a float can stop a few hundredths off its level, most often high, and a small or very light one further:</p>
    <div class="f" data-live="buoyancy" data-tex="\\frac{A_{\\text{under}}}{A} = \\frac{m}{\\rho_{\\text{w}} A} = \\frac{\\rho}{\\rho_{\\text{w}}}"></div>
    <p>The energy map on the back of the tank shows each cell's kinetic energy, ½ρv² per unit area, smoothed over a fifth of a second. A surge packs the energy into a small part of the liquid; as it breaks and sloshes, the energy spreads, and viscosity turns it into heat. The panel follows the share the busiest tenth of the liquid holds:</p>
    <div class="f" data-live="energy" data-tex="e = \\tfrac12 \\rho\\, v^2"></div>
    <p>The water surface is drawn on the GPU. Each particle adds a smooth bump to a density field, the liquid is wherever that sum crosses a threshold, and the field’s slope and depth give the highlights and colour.</p>`,
};


/* ---------- capture hooks: rewind snapshots, datasets, saved states ---------- */
Object.assign(fluid, genericState, {
  histBudget: 16e6, histInterval: 0.25,
  snapshot() {
    const n = this.n, a = new Float64Array(n * 4), { gravity, tilt, k, kNear, visc } = this.p;
    for (let i = 0; i < n; i++) { const o = i * 4; a[o] = this.x[i]; a[o + 1] = this.y[i]; a[o + 2] = this.vx[i]; a[o + 3] = this.vy[i]; }
    return { n, a, rho: this.rho.slice(0, n), uid: this.uid.slice(0, n), nextUid: this.nextUid, obs: this.obs.map(o => ({ ...o })), seed: this.seed, p: { gravity, tilt, k, kNear, visc } };
  },
  restore(s) {
    Object.assign(this.p, s.p);
    this.n = s.n;
    for (let i = 0; i < s.n; i++) {
      const o = i * 4;
      this.x[i] = s.a[o]; this.y[i] = s.a[o + 1]; this.vx[i] = s.a[o + 2]; this.vy[i] = s.a[o + 3];
      this.px[i] = this.x[i] - this.vx[i]; this.py[i] = this.y[i] - this.vy[i]; this.rho[i] = s.rho ? s.rho[i] : this.rho0;
    }
    // Particle numbers come back with them; a state saved before they existed numbers its particles afresh.
    if (s.uid && s.uid.length >= s.n) { for (let i = 0; i < s.n; i++) this.uid[i] = s.uid[i]; this.nextUid = Math.max(this.nextUid, s.nextUid || 0, ...Array.from(s.uid).slice(0, s.n)); }
    else for (let i = 0; i < s.n; i++) this.uid[i] = ++this.nextUid;
    this.obs = s.obs.map(o => ({ ...o })); this.numberPosts(); this.ptr = null; this.seed = s.seed ?? this.seed;
    this.series.truncateAfter(this.t); this.lastSample = this.t;
    return true;
  },
  dataColumns: ['t_s', 'particles', 'mean_density_ratio', 'peak_compression', 'ke_per_particle', 'speed_capped_fraction', 'fastest_px_s', 'obstacles', 'floats', 'energy_top_tenth'],
  /* What each recorded column means, for a dataset's README and data package: [unit, meaning, SI unit, factor to it]. */
  dataInfo: {
    t_s: ['s', 'Simulated time on the lab clock.', 's', 1],
    particles: ['count', 'Fluid particles.'],
    mean_density_ratio: ['1', 'Mean density of the particles, over the rest density ρ₀ (counting particles above 0.3 ρ₀, so spray does not drag it down).'],
    peak_compression: ['1', 'Highest particle density over ρ₀: how far the most squeezed spot is compressed.'],
    ke_per_particle: ['px²/s²', 'Mean kinetic energy per particle per unit mass, ½v².', 'J/kg', PX_M * PX_M],
    speed_capped_fraction: ['1', 'Share of particles held at the solver\'s speed limit, a sign the run is pushed too hard.'],
    fastest_px_s: ['px/s', 'Speed of the fastest particle.', 'm/s', PX_M],
    obstacles: ['count', 'Posts in the tank.'],
    floats: ['count', 'Floats in the tank, free discs the liquid holds up or lets sink.'],
    energy_top_tenth: ['1', 'Share of the kinetic energy held by the busiest tenth of the cells the liquid fills: near 1 when a surge carries it, near 0.1 when it is spread evenly. Empty when the liquid is at rest.'],
    particle_id: ['id', 'The particle\'s number: unique in this run, never reused.'],
    x: ['px', 'Position, x.', 'm', PX_M],
    y: ['px', 'Position, y (downward).', 'm', PX_M],
    vx: ['px/s', 'Velocity, x.', 'm/s', PX_M],
    vy: ['px/s', 'Velocity, y (downward).', 'm/s', PX_M],
    density_ratio: ['1', 'The particle\'s density over the rest density ρ₀: above 1 it is squeezed, below it stretched or in spray.'],
  },
  dataNote: 'Positions are in the stage\'s world: x to the right and y downward, from the tank\'s top-left corner. One pixel is 1.09 cm, set so the 900 px/s² of gravity is 9.81 m/s². The tracks follow one particle in eight, chosen by number, so the same particles are followed all run.',
  /* The tank and its posts when a recording starts, in pixels. */
  dataContext() {
    const U = this.U;
    return {
      facts: [['Tank', `${(this.Wu * U).toFixed(0)} × ${(this.Hu * U).toFixed(0)} px (${(this.Wu * U * PX_M).toFixed(2)} × ${(this.Hu * U * PX_M).toFixed(2)} m)`], ['Particles', this.n],
        ['Particle spacing at rest', `${(this.spacing * U).toFixed(1)} px`], ['Gravity', this.p.gravity ? `${this.p.gravity} px/s², ${this.p.tilt}° from straight down` : 'off'], ['Posts', this.obs.filter(o => o.rho == null).length], ['Floats', this.obs.filter(o => o.rho != null).length]],
      tables: [{ title: 'Posts at the start', note: 'Round posts the liquid flows round, as the Obstacle tool placed them.', head: ['Post', 'x (px)', 'y (px)', 'Radius (px)'], rows: this.obs.filter(o => o.rho == null).map((o, k) => [k + 1, o.x * U, o.y * U, o.r * U]) },
        { title: 'Floats at the start', note: 'Free discs, by their density against water: under 1 they float.', head: ['Float', 'x (px)', 'y (px)', 'Radius (px)', 'Density (× water)'], rows: this.obs.filter(o => o.rho != null).map((o, k) => [k + 1, o.x * U, o.y * U, o.r * U, o.rho]) }],
    };
  },
  trackLabel: 'Particle tracks',
  trackColumns: ['t_s', 'particle_id', 'x', 'y', 'vx', 'vy', 'density_ratio'],
  trackRows(out) {
    const U = this.U, s = U / this.TICK;
    for (let i = 0; i < this.n; i++) if (this.uid[i] % 8 === 0) out.push([this.t, this.uid[i], this.x[i] * U, this.y[i] * U, this.vx[i] * s, this.vy[i] * s, this.rho[i] / this.rho0]);
  },
  dataRow() {
    let vmax = 0, ke = 0;
    const s = this.U / this.TICK;
    for (let i = 0; i < this.n; i++) { const s2 = this.vx[i] ** 2 + this.vy[i] ** 2; ke += s2; if (s2 > vmax) vmax = s2; }
    const fl = this.obs.filter(o => o.rho != null).length;
    return [this.t, this.n, this.mean, this.peak, this.n ? 0.5 * ke * s * s / this.n : 0, this.clampRate, Math.sqrt(vmax) * s, this.obs.length - fl, fl, Number.isFinite(this.conc) ? this.conc : ''];
  },
});
