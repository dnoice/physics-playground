/*
✒ Metadata
    - Title: Waves Lab (digiSpace Edition - v2.27)
    - File Name: waves.js
    - Relative Path: js/labs/waves.js
    - Artifact Type: javascript
    - Version: 2.27.0
    - Date: 12/04/2026
    - Update: Friday, December 4, 2026
    - Author: Dennis 'dendogg' Smaltz
    - A.I. Acknowledgement: Anthropic - Claude Opus 5.5
    - Signature: ︻デ═─── ✦ ✦ ✦ | Aim Twice, Shoot Once!

✒ Changelog:
    - 2.27.0 (12/04/2026) [dendogg + Anthropic - Claude Fable 5.2] — On
      Dennis's call for math that is easier to scan: the Mach cone, Doppler
      and beam-steering cards carry math rows.
    - 2.24.0 (12/03/2026) [dendogg + Anthropic - Claude Opus 5.5] — On
      Dennis's call to make Waves more involved: the Probe tool, up to four
      probes that record the surface, with a trace beside each and Inspect
      figures; the Standing waves, Elliptical mirror and Beats scenes, their
      measurements and Math panels; every scene sets its damping.
    - 2.21.1 (12/03/2026) [dendogg + Anthropic - Claude Opus 5.5] — On
      Dennis's call for shorter tooltips: the Random dice's tip and the
      Random switch's full name are shorter.
    Earlier entries: see CHANGELOG.md

✒ Description:
    The 2-D wave equation on a grid with slits, sources, a phased array, a
    glass lens, a moving source, a standing-wave cavity, an elliptical mirror
    and beating sources, with probes that record the surface.

✒ Key Features:
    - Second-order finite differences with a Courant check and absorbing
      edges.
    - Detector chart of time-averaged intensity along the screen edge.
    - Random sources: each new source runs at its own multiple of f, from half
      to twice, with a random phase.
    - The Probe tool: up to four probes that read the surface 60 times a
      simulated second, with a scope trace beside each and Inspect figures
      for amplitude, frequency and beat period.
    - Standing waves: node spacing, cavity gain and the resonances
      f_m = m c / 2D, measured against theory.
    - Elliptical mirror: the far focus found in the time-averaged intensity.
    - Beats: two sources a fifth of f apart, timed by a probe.
    - In 3D mode, a ripple tank on the shared plane camera.

✒ Other Important Information:
    - Dependencies: none beyond the modules it imports
    - Compatible platforms: Evergreen browsers with ES modules, import maps
      and container queries (Chrome and Edge 105+, Firefox 110+, Safari
      16.4+)
---------
*/
import { chartFrame, chartMessage } from '../core/chart.js';
import { genericState } from '../core/codec.js';
import { RAMP_GLOW, RAMP_WAVE, THEME } from '../core/color.js';
import { brushRing } from '../core/draw.js';
import { FOV3 } from '../core/math3d.js';
import { fmtPos, fmtQ, sig, unitOf, unitSystem } from '../core/units.js';
import { TAU, clamp, rand } from '../core/util.js';
import { view } from '../core/view.js';
import { camOf, toScreen } from '../shell/camera.js';
import { setParam } from '../shell/lifecycle.js';
import { refreshEnabled } from '../shell/panel.js';
import { PICK_PX, pickFrame } from '../shell/stage.js';
import { active } from '../shell/state.js';

/* Probes: at most PROBE_MAX on the water, each reading the surface under it PROBE_RATE times a simulated second and
   keeping the last PROBE_N readings (8 s). */
const PROBE_MAX = 4, PROBE_RATE = 60, PROBE_N = 480, TRACE_W = 96, TRACE_H = 32;
const num = (v, d = 2) => (Number.isFinite(v) ? v.toFixed(d) : '—');

/* ================================================================== */
/*  Lab 4 · Waves (ripple tank)                                        */
/* ================================================================== */
export const waves = {
  id: 'waves', name: 'Waves', title: 'Ripple tank',
  zoomRange: [0.5, 10],
  rig3: { plane: 'floor', yaw: -0.6, pitch: 0.68, fit: 1.04, height: 1.5, pitchMin: 0.14, target: [0.2, -0.2, 0] },
  /* The tank in scene units: water depth, depth over a glass slab, barrier height above the water, surface height of a
     unit wave, and how far a probe's buoy stands above the surface it rides. */
  tank3: { depth: 0.46, shallow: 0.15, wall: 0.3, amp: 0.085, mast: 0.32 },
  eq: '∂<sup>2</sup>u/∂t<sup>2</sup> = c<sup>2</sup>∇<sup>2</sup>u',
  eqTex: '\\frac{\\partial^2 u}{\\partial t^2} = c^2 \\nabla^2 u',
  aria: 'Wave simulation: a two-dimensional ripple tank',
  blurb: 'The two-dimensional wave equation on a grid, stepped with second-order finite differences. Slits diffract, paired sources interfere, a phased array steers its beam, slower glass bends wavefronts into a focus, a source outrunning its own waves drags a Mach cone behind it, a wall turns a wave back into a standing one, an elliptical mirror gathers a source\'s waves at its other focus, and two close frequencies beat.',
  interact: [
    'Pick a tool from the dock, then click or drag on the tank.',
    '<b>Pulse</b> drops a disturbance. <b>Wall</b> and <b>Erase</b> paint barriers. <b>Source</b> adds an oscillator, or removes one you click. <b>Glass</b> paints a slower medium.',
    '<b>Probe</b> sets a float on the water that records the surface under it: a small trace beside it shows the last two seconds, and Inspect reads its amplitude, frequency and beat period. Drag a probe with the same tool to move it; up to four float at once.',
    'Switch the view to <b>Intensity</b> to see the time-averaged interference pattern. Every tool works in 3D too.',
    '<b>Random</b>, under the tools, gives each source you add its own frequency, from half to twice f, and a random phase; sources of different frequencies beat instead of holding a still pattern.',
  ],
  views: { key: 'view', label: 'View', options: [
    { id: 'disp', label: 'Height', icon: 'disp', tip: 'Height: the displacement of the surface right now, up and down' },
    { id: 'int', label: 'Intensity', icon: 'int', tip: 'Intensity: the time-averaged energy, where fringes show' },
  ] },
  dock: { key: 'tool', label: 'Pointer tool', options: [
    { id: 'pulse', label: 'Pulse', key: 'p', icon: 'pulse', hint: 'Click to drop a pulse · drag to leave a wake' },
    { id: 'wall', label: 'Wall', key: 'w', icon: 'wall', hint: 'Drag to paint a barrier' },
    { id: 'erase', label: 'Erase', key: 'e', icon: 'eraser', hint: 'Drag to erase walls and glass' },
    { id: 'source', label: 'Source', key: 's', icon: 'source', hint: 'Click to add an oscillating source · click a source to inspect it, and remove it from there' },
    { id: 'glass', label: 'Glass', key: 'g', icon: 'glass', hint: 'Drag to paint glass, where waves travel at c / n' },
    { id: 'probe', label: 'Probe', key: 'i', icon: 'probe', hint: 'Click to float a probe that records the surface · drag one to move it' },
  ] },
  // A ripple-tank scale: one grid cell is 4 mm, so the default 60 cells/s is 24 cm/s, about the slowest real ripples.
  units: { len: 'cells', m: 0.004 }, scaleNote: 'In Waves one grid cell is 4 mm, a ripple-tank scale: the default wave speed of 60 cells/s is 24 cm/s and a 2.5 Hz source sends out 9.6 cm waves.',
  p: { tool: 'pulse', view: 'disp', c: 60, f: 2.5, gain: 1, damp: 0.02, absorb: true, glassN: 1.6, srcSpeed: 0, phaseStep: 0, relief: 1, rand: false },
  random: { key: 'rand', label: 'Random sources', tip: 'Random sources: a random frequency and phase each' },
  presetId: 'double',
  presets: [
    // Every scene sets the damping, since three of them need their own and a preset only sets what it names.
    { id: 'ripple', label: 'Open tank', params: { srcSpeed: 0, phaseStep: 0, damp: 0.02 } },
    { id: 'double', label: 'Double slit', params: { f: 4, srcSpeed: 0, phaseStep: 0, damp: 0.02 } },
    { id: 'single', label: 'Single slit', params: { f: 4, srcSpeed: 0, phaseStep: 0, damp: 0.02 } },
    { id: 'twosrc', label: 'Two sources', params: { f: 3, srcSpeed: 0, phaseStep: 0, damp: 0.02 } },
    { id: 'phased', label: 'Phased array', params: { f: 4, srcSpeed: 0, phaseStep: 45, damp: 0.02 } },
    { id: 'lens', label: 'Glass lens', params: { f: 4, glassN: 1.6, srcSpeed: 0, phaseStep: 0, damp: 0.02 } },
    { id: 'doppler', label: 'Moving source', params: { f: 3, srcSpeed: 0.6, phaseStep: 0, damp: 0.02 } },
    { id: 'standing', label: 'Standing waves', params: { f: 2.8, srcSpeed: 0, phaseStep: 0, damp: 0.2 } },
    { id: 'ellipse', label: 'Elliptical mirror', params: { f: 4, srcSpeed: 0, phaseStep: 0, damp: 0.3 } },
    { id: 'beats', label: 'Beats', params: { f: 2.5, srcSpeed: 0, phaseStep: 0, damp: 0.02 } },
  ],
  groups: [
    { id: 'medium', label: 'Medium', icon: 'balance' },
    { id: 'sources', label: 'Sources', icon: 'radar' },
    { id: 'display', label: 'Display', icon: 'visibility' },
  ],
  controls: [
    { type: 'range', key: 'c', label: 'Wave speed c', min: 20, max: 120, step: 1, qty: 'speed', group: 'medium' },
    { type: 'range', key: 'f', label: 'Source frequency f', min: 0.5, max: 8, step: 0.1, unit: 'Hz', group: 'sources' },
    { type: 'range', key: 'phaseStep', label: 'Source phase step Δφ', min: -180, max: 180, step: 1, unit: '°', note: 'Each point source lags the one before it by Δφ.', group: 'sources' },
    { type: 'range', key: 'srcSpeed', label: 'Source speed', min: 0, max: 1.8, step: 0.01, fmt: v => v.toFixed(2) + '× c', group: 'sources' },
    { type: 'range', key: 'glassN', label: 'Glass refractive index n', min: 1.1, max: 2.5, step: 0.05, group: 'medium' },
    { type: 'range', key: 'damp', label: 'Damping γ', min: 0, max: 1.5, step: 0.01, unit: '/s', group: 'medium' },
    { type: 'range', key: 'gain', label: 'Display gain', min: 0.25, max: 4, log: true, fmt: v => v.toFixed(2) + '×', group: 'display' },
    { type: 'range', key: 'relief', label: 'Relief height', min: 0.25, max: 4, log: true, fmt: v => v.toFixed(2) + '×', note: 'Vertical exaggeration of the 3D surface.', group: 'display' },
    { type: 'toggle', key: 'absorb', label: 'Absorbing edges', group: 'medium' },
    { type: 'toggle', key: 'rand', label: 'Random sources: a frequency from f/2 to 2f and a random phase each', short: 'Random frequency and phase', group: 'sources' },
  ],
  actions: [
    { label: 'Calm the water', run() { waves.calm(); } },
    { label: 'Clear walls and glass', run() { waves.wall.fill(0); waves.glass.fill(0); waves.geomVer++; refreshEnabled(); } },
    { label: 'Remove sources', run() { waves.sources = []; refreshEnabled(); } },
    { label: 'Remove probes', run() { waves.probes = []; refreshEnabled(); } },
  ],
  Nx: 2, Ny: 2, cs: 4, Ls: 20, u: null, u0: null, wall: null, glass: null, sponge: null, inten: null, slits: null, cavity: null, ellipse: null,
  probes: [], probeClock: 0, dragProbe: null,
  off: null, octx: null, img: null, sources: [], time: 0, drawing: false, last: null, lastPulse: null,
  steps: 0, stepClock: 0, stepRate: 0, maxU: 0,
  dt() { return 0.5 / this.p.c; }, maxSteps: 24,

  setup(w, h) {
    this.cs = clamp(Math.round(Math.sqrt(w * h / 42000)), 3, 6);
    const Nx = Math.ceil(w / this.cs), Ny = Math.ceil(h / this.cs), N = Nx * Ny;
    this.Nx = Nx; this.Ny = Ny;
    this.u = new Float32Array(N); this.u0 = new Float32Array(N); this.inten = new Float32Array(N);
    this.wall = new Uint8Array(N); this.glass = new Uint8Array(N); this.sponge = new Float32Array(N);
    this.Ls = clamp(Math.round(Math.min(Nx, Ny) * 0.12), 10, 26);
    for (let y = 0; y < Ny; y++) for (let x = 0; x < Nx; x++) {
      const d = Math.min(x, y, Nx - 1 - x, Ny - 1 - y);
      this.sponge[y * Nx + x] = d < this.Ls ? ((this.Ls - d) / this.Ls) ** 2 : 0;
    }
    this.geomVer = (this.geomVer || 0) + 1;
    this.off = document.createElement('canvas'); this.off.width = Nx; this.off.height = Ny;
    this.octx = this.off.getContext('2d'); this.img = this.octx.createImageData(Nx, Ny);
  },
  /* Still water, and probes that start their records again. */
  calm() { this.u.fill(0); this.u0.fill(0); this.inten.fill(0); for (const q of this.probes) { q.head = 0; q.n = 0; } },
  build(preset, w, h) {
    this.setup(w, h); this.sources = []; this.time = 0; this.maxU = 0; this.slits = null; this.cavity = null; this.ellipse = null;
    this.probes = []; this.probeClock = 0; this.dragProbe = null;
    const Nx = this.Nx, Ny = this.Ny, cy = Ny / 2, Ls = this.Ls;
    const point = (x, y) => this.sources.push({ id: ++this.srcId, type: 'point', x, y, phase: 0, t0: 0, dir: 1 });
    const lineSource = () => this.sources.push({ id: ++this.srcId, type: 'line', x: Ls + 2, y: 0, phase: 0, t0: 0, dir: 1 });
    const barrier = (bx, open) => { for (let y = 1; y < Ny - 1; y++) if (!open(y)) for (let k = 0; k < 2; k++) this.wall[y * Nx + bx + k] = 1; };
    if (preset === 'ripple') {
      for (let k = 0; k < 3; k++) this.pulse(rand(Nx * 0.25, Nx * 0.75), rand(Ny * 0.25, Ny * 0.75), 2.4);
    } else if (preset === 'double') {
      const bx = Math.round(Nx * 0.36), half = Math.round(Ny * 0.12);
      barrier(bx, y => Math.abs(y - (cy - half)) <= 2 || Math.abs(y - (cy + half)) <= 2);
      lineSource(); this.slits = { x: bx + 1, d: 2 * half };
    } else if (preset === 'single') {
      barrier(Math.round(Nx * 0.36), y => Math.abs(y - cy) <= 8);
      lineSource();
    } else if (preset === 'twosrc') {
      const off = Math.round(Ny * 0.16);
      point(Nx * 0.3, cy - off); point(Nx * 0.3, cy + off);
    } else if (preset === 'phased') {
      const d = this.p.c / this.p.f / 2;
      for (let k = 0; k < 8; k++) point(Nx * 0.2, cy + (k - 3.5) * d);
    } else if (preset === 'lens') {
      const xL = Nx * 0.42, R = Ny * 0.75, t2 = Ny * 0.08;
      for (let y = 0; y < Ny; y++) for (let x = 0; x < Nx; x++) {
        const a = (x - (xL - (R - t2))) ** 2 + (y - cy) ** 2 < R * R, b = (x - (xL + (R - t2))) ** 2 + (y - cy) ** 2 < R * R;
        if (a && b) this.glass[y * Nx + x] = 1;
      }
      lineSource();
    } else if (preset === 'doppler') {
      point(Nx * 0.25, cy);
    } else if (preset === 'standing') {
      // A line source facing a reflecting wall D away: the waves it sends and the waves coming back stand between them.
      // D is seven half-wavelengths, so the cavity rings from the start; at the scene's 2.8 Hz and 60 cells/s that is
      // 75 cells, and the resonances either side, 2.4 and 3.2 Hz, sit on the slider's own steps.
      const lam = this.p.c / this.p.f, x0 = Ls + 2, m = Math.min(7, Math.max(1, Math.floor((Nx - 2 * Ls - 8) / (lam / 2)))), x1 = x0 + Math.round(m * lam / 2);
      for (let y = 1; y < Ny - 1; y++) for (let k = 0; k < 2; k++) this.wall[y * Nx + x1 + k] = 1;
      lineSource(); this.cavity = { x0, x1 };
    } else if (preset === 'ellipse') {
      // A closed elliptical wall with a source at one focus: every path from a focus off the wall to the other focus is
      // the same length, 2a, so the reflections arrive there together. The major axis lies across the stage, no more
      // than 1.5 times the minor one, so the foci stay clear of the wall.
      const cx = Nx / 2, a0 = (Nx - 2 * Ls - 12) / 2, b0 = (Ny - 2 * Ls - 8) / 2, b = Math.min(b0, a0 / 1.25), a = Math.min(a0, b * 1.5), e = Math.sqrt(a * a - b * b), t = 2.5;
      for (let y = 1; y < Ny - 1; y++) for (let x = 1; x < Nx - 1; x++) {
        const dx = x - cx, dy = y - cy;
        if ((dx / a) ** 2 + (dy / b) ** 2 >= 1 && (dx / (a + t)) ** 2 + (dy / (b + t)) ** 2 < 1) this.wall[y * Nx + x] = 1;
      }
      point(cx - e, cy); this.ellipse = { cx, y: cy, a, b, x1: cx - e, x2: cx + e };
    } else if (preset === 'beats') {
      // Two sources a fifth of f apart, either side of the axis, and a probe on it where they arrive equally strong.
      for (const [y, fm] of [[cy - 4, 1], [cy + 4, 1.2]]) this.sources.push({ id: ++this.srcId, type: 'point', x: Nx * 0.25, y, phase: 0, fm, t0: 0, dir: 1 });
      this.addProbe(Nx * 0.62, cy);
    }
  },
  worldRect() { return { w: this.Nx * this.cs, h: this.Ny * this.cs }; },
  unit() { return { name: 'cells', k: 1 / this.cs }; },
  mini(g) { g.imageSmoothingEnabled = true; g.drawImage(this.off, 0, 0, this.Nx * this.cs, this.Ny * this.cs); },
  /* What source s, the k-th point source, is driving the water to right now; the solver's own expression. */
  signal3(s, k) {
    const t = this.time - s.t0, phase = s.type === 'point' ? s.phase - k * this.p.phaseStep * Math.PI / 180 : s.phase;
    return clamp(t / 0.6, 0, 1) * Math.sin(TAU * this.p.f * (s.fm || 1) * t + phase);
  },
  /* The tank lies across the view on a wide stage, so the whole apparatus has to fit, not just the plane under it. */
  dist0() {
    const P = this.plane3(), R = this.rig3, t = Math.tan(FOV3 / 2), a = view.w / Math.max(1, view.h), X = P.hw + 0.5, Z = P.hh + 0.5;
    const sy = Math.abs(Math.sin(R.yaw)), cy = Math.abs(Math.cos(R.yaw));
    return Math.max((X * cy + Z * sy) / (t * a), ((X * sy + Z * cy) * Math.sin(R.pitch) + 1.3 * Math.cos(R.pitch)) / t) * R.fit;
  },
  /* Surface height of displacement u in scene units, compressed so strong sources stay readable. */
  height3(u) { const v = u * this.p.gain; return this.tank3.amp * this.p.relief * v / (1 + Math.abs(v)); },
  /* The ray lands on the moving water rather than its rest plane, and off the tank it lands on nothing. */
  pick3(s) {
    const hit = this.rayHit(s); if (!hit) return null;
    const { p, P } = hit, e = this.basis3().eye, dy = p[1] - e[1], Nx = this.Nx, Ny = this.Ny, cs = this.cs;
    let x = p[0], z = p[2];
    for (let i = 0; i < 3; i++) {
      const cx = clamp(Math.round((x / P.k + P.cx) / cs), 0, Nx - 1), cy = clamp(Math.round((z / P.k + P.cy) / cs), 0, Ny - 1);
      const t = (P.o[1] + this.height3(this.u[cy * Nx + cx]) - e[1]) / dy;
      x = e[0] + (p[0] - e[0]) * t; z = e[2] + (p[2] - e[2]) * t;
    }
    const wx = x / P.k + P.cx, wy = z / P.k + P.cy;
    return wx >= 0 && wy >= 0 && wx <= P.cx * 2 && wy <= P.cy * 2 ? { x: wx, y: wy } : null;
  },
  /* Screen overlays for the 3D view: phase labels and a preview of what the tool under the cursor will do. */
  overlay3(g, w) {
    const cs = this.cs, T = this.tank3, hv = this.hover, tool = this.p.tool;
    const ring = (x, y, r, lift, n = 40) => {
      g.beginPath();
      let pen = false;
      for (let i = 0; i <= n; i++) {
        const q = this.project3(x + r * Math.cos(i / n * TAU), y + r * Math.sin(i / n * TAU), lift);
        if (!q) { pen = false; continue; }
        if (pen) g.lineTo(q.x, q.y); else g.moveTo(q.x, q.y);
        pen = true;
      }
    };
    g.save(); g.lineWidth = 1.3;
    const sel = this.source();
    if (sel && sel.type === 'point') { g.strokeStyle = THEME.amber; g.setLineDash([4, 3]); ring(sel.x * cs, sel.y * cs, 5.5 * cs, 0.05); g.stroke(); g.setLineDash([]); }
    if (this.p.phaseStep !== 0 && this.pointCount() > 1) {
      let k = 0, lx = -99, ly = -99;
      g.font = `400 11px ${THEME.mono}`; g.fillStyle = THEME.text; g.textAlign = 'right'; g.textBaseline = 'middle';
      for (const s of this.sources) {
        if (s.type !== 'point') continue;
        const q = this.project3(s.x * cs, s.y * cs, 0.86), ph = ((-k * this.p.phaseStep) % 360 + 360) % 360;
        k++;
        // A row seen end-on would stack its labels, so each keeps a line of clear space.
        if (!q || Math.hypot(q.x - lx, q.y - ly) < 13) continue;
        g.fillText(`${ph.toFixed(0)}°`, q.x - 7, q.y); lx = q.x; ly = q.y;
      }
    }
    // Each probe's trace hangs beside the top of its buoy; the selected one is ringed on the water.
    this.probes.forEach((q, j) => {
      const x = q.x * cs, y = q.y * cs, top = this.project3(x, y, this.height3(this.uAt(q.x, q.y)) + T.mast);
      if (q.id === this.selSrc) { g.strokeStyle = THEME.ok; g.setLineDash([4, 3]); ring(x, y, 5.5 * cs, 0.02); g.stroke(); g.setLineDash([]); }
      if (!top) return;
      const bx = top.x + 10 + TRACE_W > w ? top.x - 10 - TRACE_W : top.x + 10, by = top.y - 21 - TRACE_H < 0 ? top.y + 21 : top.y - 10 - TRACE_H;
      this.traceBox(g, q, bx, by, 1, `P${j + 1}`);
    });
    if (hv && tool === 'probe') {
      const c = this.toCell(hv), at = this.probes.find(q => Math.hypot(q.x - c.x, q.y - c.y) < 4);
      g.strokeStyle = THEME.ok;
      if (at) { ring(at.x * cs, at.y * cs, 4 * cs, 0.02); g.stroke(); }
      else if (!this.dragProbe) { g.globalAlpha = 0.85; ring(hv.x, hv.y, 2.2 * cs, 0.02); g.stroke(); }
    } else if (hv && tool === 'source') {
      const c = this.toCell(hv), at = this.sources.find(s => s.type === 'point' && Math.hypot(s.x - c.x, s.y - c.y) < 4);
      if (at) { g.strokeStyle = THEME.amber; ring(at.x * cs, at.y * cs, 4 * cs, 0.02); g.stroke(); }
      else {
        const b = this.project3(hv.x, hv.y, 0.02), t = this.project3(hv.x, hv.y, 0.7);
        g.strokeStyle = g.fillStyle = THEME.amber; g.globalAlpha = 0.85;
        ring(hv.x, hv.y, 2.2 * cs, 0.02); g.stroke();
        if (b && t) { g.setLineDash([3, 3]); g.beginPath(); g.moveTo(b.x, b.y); g.lineTo(t.x, t.y); g.stroke(); g.setLineDash([]); g.beginPath(); g.arc(t.x, t.y, 3, 0, TAU); g.fill(); }
      }
    } else if (hv) {
      const r = { pulse: 3, wall: 1.6, erase: 3.2, glass: 3.2 }[tool] * cs;
      if (tool === 'wall') {
        g.strokeStyle = THEME.text; g.fillStyle = 'rgba(205,214,224,0.14)';
        for (let i = 0; i < 4; i++) {
          const a = i / 4 * TAU + 0.6, b = this.project3(hv.x + r * Math.cos(a), hv.y + r * Math.sin(a), 0), t = this.project3(hv.x + r * Math.cos(a), hv.y + r * Math.sin(a), T.wall);
          if (b && t) { g.beginPath(); g.moveTo(b.x, b.y); g.lineTo(t.x, t.y); g.stroke(); }
        }
        ring(hv.x, hv.y, r, 0); g.stroke();
        ring(hv.x, hv.y, r, T.wall); g.fill(); g.stroke();
      } else if (tool === 'glass') {
        g.strokeStyle = THEME.cyan; g.fillStyle = 'rgba(95,208,223,0.12)';
        ring(hv.x, hv.y, r, -T.shallow); g.fill();
        g.setLineDash([3, 4]); g.stroke(); g.setLineDash([]);
        ring(hv.x, hv.y, r, 0.01); g.stroke();
      } else if (tool === 'erase') {
        g.strokeStyle = THEME.crit; g.setLineDash([3, 4]);
        ring(hv.x, hv.y, r, 0.01); g.stroke(); g.setLineDash([]);
      } else {
        g.strokeStyle = THEME.amber;
        ring(hv.x, hv.y, r, 0.01); g.stroke();
        g.globalAlpha = 0.4; ring(hv.x, hv.y, r * 1.7, 0.01); g.stroke();
      }
    }
    g.restore();
  },
  pointCount() { let n = 0; for (const s of this.sources) if (s.type === 'point') n++; return n; },
  enabled(key) {
    const points = this.pointCount();
    if (key === 'f') return this.sources.length ? true : 'Add a source with the Source tool to use this.';
    if (key === 'srcSpeed') return points ? true : 'Moves point sources; add one with the Source tool.';
    if (key === 'phaseStep') return points > 1 ? true : 'Needs two or more point sources.';
    if (key === 'glassN') return this.glass && this.glass.includes(1) ? true : 'Paint glass, or load the Glass lens scene.';
    if (key === 'relief') return this.is3D() ? true : 'Shapes the 3D view.';
    return true;
  },
  pulse(cx, cy, amp, rad = 3) {
    const Nx = this.Nx, Ny = this.Ny, R = Math.ceil(rad * 2.5), r2 = rad * rad;
    for (let y = Math.max(1, Math.floor(cy - R)); y <= Math.min(Ny - 2, Math.ceil(cy + R)); y++)
      for (let x = Math.max(1, Math.floor(cx - R)); x <= Math.min(Nx - 2, Math.ceil(cx + R)); x++) {
        const i = y * Nx + x; if (this.wall[i]) continue;
        const v = amp * Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / r2);
        this.u[i] += v; this.u0[i] += v;
      }
  },
  paint(cx, cy, rad, fn) {
    const Nx = this.Nx, Ny = this.Ny;
    for (let y = Math.max(1, Math.floor(cy - rad)); y <= Math.min(Ny - 2, Math.ceil(cy + rad)); y++)
      for (let x = Math.max(1, Math.floor(cx - rad)); x <= Math.min(Nx - 2, Math.ceil(cx + rad)); x++)
        if ((x - cx) ** 2 + (y - cy) ** 2 <= rad * rad) fn(y * Nx + x);
  },
  applySources(dt) {
    const Nx = this.Nx, Ny = this.Ny, u = this.u, wall = this.wall, w = TAU * this.p.f, t = this.time, dphi = this.p.phaseStep * Math.PI / 180;
    const lo = this.Ls + 3, hi = Nx - this.Ls - 4;
    let k = 0;
    for (const s of this.sources) {
      if (s.type === 'point' && this.p.srcSpeed > 0) {
        s.x += s.dir * this.p.srcSpeed * this.p.c * dt;
        if (s.x > hi) { s.x = hi; s.dir = -1; } else if (s.x < lo) { s.x = lo; s.dir = 1; }
      }
      const phase = s.type === 'point' ? s.phase - k++ * dphi : s.phase;
      // A source placed with Random sources on runs at its own multiple fm of the shared frequency.
      const env = Math.min(1, (t - s.t0) / 0.6), val = env * Math.sin(w * (s.fm || 1) * (t - s.t0) + phase);
      if (s.type === 'line') {
        const x = Math.round(s.x);
        for (let y = 1; y < Ny - 1; y++) { const i = y * Nx + x; if (!wall[i]) u[i] = val; }
      } else {
        const cx = Math.round(s.x), cy = Math.round(s.y);
        for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
          const r2 = dx * dx + dy * dy; if (r2 > 5) continue;
          const x = cx + dx, y = cy + dy; if (x < 1 || y < 1 || x > Nx - 2 || y > Ny - 2) continue;
          const i = y * Nx + x; if (wall[i]) continue;
          const wgt = Math.exp(-r2 / 1.5); u[i] = u[i] * (1 - wgt) + val * wgt;
        }
      }
    }
  },
  step(dt) {
    const Nx = this.Nx, Ny = this.Ny, wall = this.wall, glass = this.glass, sp = this.sponge;
    this.time += dt;
    this.applySources(dt);
    const u = this.u, u0 = this.u0, c = this.p.c, k0 = (c * dt) ** 2, kG = k0 / (this.p.glassN ** 2), gam = this.p.damp, sMax = this.p.absorb ? 0.75 * c : 0;
    for (let y = 1; y < Ny - 1; y++) {
      const row = y * Nx;
      for (let x = 1; x < Nx - 1; x++) {
        const i = row + x;
        if (wall[i]) { u0[i] = 0; continue; }
        const lap = u[i - 1] + u[i + 1] + u[i - Nx] + u[i + Nx] - 4 * u[i], g = (gam + sMax * sp[i]) * dt * 0.5;
        u0[i] = (2 * u[i] - (1 - g) * u0[i] + (glass[i] ? kG : k0) * lap) / (1 + g);
      }
    }
    this.u = u0; this.u0 = u;
    const I = this.inten, nu = this.u, a = dt / 1.2;
    for (let i = 0, N = nu.length; i < N; i++) I[i] += (nu[i] * nu[i] - I[i]) * a;
    this.steps++;
    // A probe reads on its own clock, between the surface before this step and after it, so its record keeps time
    // whatever the step.
    if (!this.probes.length) { this.probeClock = 0; return; }
    const T = 1 / PROBE_RATE;
    this.probeClock += dt;
    while (this.probeClock >= T) {
      this.probeClock -= T;
      const at = clamp(1 - this.probeClock / dt, 0, 1);
      for (const q of this.probes) {
        q.buf[q.head] = this.uAt(q.x, q.y, u) * (1 - at) + this.uAt(q.x, q.y, nu) * at;
        q.head = (q.head + 1) % PROBE_N; if (q.n < PROBE_N) q.n++;
      }
    }
  },
  /* The displacement at a point between cells (x, y), bilinear in the four around it. */
  uAt(x, y, u = this.u) {
    const Nx = this.Nx, x0 = clamp(Math.floor(x), 0, Nx - 2), y0 = clamp(Math.floor(y), 0, this.Ny - 2), fx = clamp(x - x0, 0, 1), fy = clamp(y - y0, 0, 1), i = y0 * Nx + x0;
    return (u[i] * (1 - fx) + u[i + 1] * fx) * (1 - fy) + (u[i + Nx] * (1 - fx) + u[i + Nx + 1] * fx) * fy;
  },
  /* ---------- probes ---------- */
  /* A probe at cell (x, y); with PROBE_MAX already on the water, the oldest makes way. */
  addProbe(x, y) {
    if (this.probes.length >= PROBE_MAX) { const old = this.probes.shift(); if (this.selSrc === old.id) this.selSrc = null; }
    const q = { id: ++this.srcId, x: clamp(x, 1, this.Nx - 2), y: clamp(y, 1, this.Ny - 2), buf: new Float32Array(PROBE_N), head: 0, n: 0 };
    this.probes.push(q);
    return q;
  },
  probe() { return this.selSrc == null ? null : this.probes.find(q => q.id === this.selSrc) || null; },
  hitProbe(p, reach = 4) { const c = this.toCell(p); return this.probes.find(q => Math.hypot(q.x - c.x, q.y - c.y) < reach) || null; },
  /* The last span seconds of a probe's record, oldest first. */
  trace(q, span = PROBE_N / PROBE_RATE) {
    const n = Math.min(q.n, Math.round(span * PROBE_RATE)), out = new Float32Array(n);
    for (let k = 0; k < n; k++) out[k] = q.buf[(q.head - n + k + PROBE_N) % PROBE_N];
    return out;
  },
  /* What a probe has recorded: the height now; the frequency from the upward zero crossings of the last 4 s (past a
     small hysteresis, so noise near zero does not count twice), NaN with fewer than three; the amplitude, half the
     swing over the last two periods (or the last second before a frequency shows); and the mean square of the whole
     record. */
  probeStats(q) {
    const s = this.trace(q), n = s.length, T = 1 / PROBE_RATE, span = n * T;
    if (n < 8) return { now: n ? s[n - 1] : 0, amp: NaN, f: NaN, ms: NaN, span };
    let ms = 0, top = 0;
    for (const v of s) { ms += v * v; top = Math.max(top, Math.abs(v)); }
    const eps = 0.04 * top, ups = [];
    let armed = false;
    for (let k = 1; k < n; k++) {
      if (s[k - 1] < -eps) armed = true;
      if (armed && s[k - 1] < 0 && s[k] >= 0) { ups.push((k - 1 - s[k - 1] / (s[k] - s[k - 1])) * T); armed = false; }
    }
    const recent = ups.filter(t => t > span - 4), f = recent.length >= 3 && top > 1e-3 ? (recent.length - 1) / (recent[recent.length - 1] - recent[0]) : NaN;
    const w = Math.min(n, Math.round((Number.isFinite(f) ? 2 / f : 1) * PROBE_RATE));
    let lo = Infinity, hi = -Infinity;
    for (let k = n - w; k < n; k++) { lo = Math.min(lo, s[k]); hi = Math.max(hi, s[k]); }
    return { now: s[n - 1], amp: (hi - lo) / 2, f, ms: ms / n, span };
  },
  /* The beat period at a probe: the mean time between the quiet moments of its envelope, NaN until two show. The
     envelope is the largest |u| of each half-cycle; a quiet moment is the lowest point of a dip below half its top,
     and a dip cut off by the start of the record does not count. */
  beatPeriod(q) {
    const s = this.trace(q), n = s.length, T = 1 / PROBE_RATE;
    if (n < PROBE_RATE * 3) return NaN;
    const env = [];
    let pk = 0, at = 0;
    for (let k = 1; k < n; k++) {
      const v = Math.abs(s[k]); if (v > pk) { pk = v; at = k; }
      if ((s[k - 1] < 0) !== (s[k] < 0)) { env.push([at * T, pk]); pk = 0; }
    }
    if (env.length < 8) return NaN;
    let top = 0; for (const e of env) top = Math.max(top, e[1]);
    if (top < 1e-3) return NaN;
    const mins = [];
    let best = null, cut = env[0][1] < 0.5 * top;
    for (const [t, v] of env) {
      if (v < 0.5 * top) { if (!best || v < best[1]) best = [t, v]; } else { if (best && !cut) mins.push(best[0]); best = null; cut = false; }
    }
    return mins.length >= 2 ? (mins[mins.length - 1] - mins[0]) / (mins.length - 1) : NaN;
  },
  /* ---------- the scenes' measurements ---------- */
  /* Standing waves: the spacing of the intensity's nodes along the middle row of the cavity, each placed between cells
     by a parabola through its three lowest; NaN until two show. A shallow node can go unseen, so the span from the
     first to the last is divided by the number of node gaps it holds, counted against the median gap. */
  nodeSpacing() {
    const C = this.cavity; if (!C) return NaN;
    const Nx = this.Nx, row = (this.Ny >> 1) * Nx, I = this.inten, at = x => I[row + x];
    let top = 0; for (let x = C.x0 + 2; x < C.x1 - 1; x++) top = Math.max(top, at(x));
    if (top < 1e-4) return NaN;
    const nodes = [];
    for (let x = C.x0 + 3; x < C.x1 - 2; x++) {
      const a = at(x - 1), b = at(x), c = at(x + 1);
      if (b < a && b <= c && b < 0.2 * top) { const d = a - 2 * b + c; nodes.push(x + (d > 0 ? (a - c) / (2 * d) : 0)); }
    }
    if (nodes.length < 2) return NaN;
    const gaps = nodes.slice(1).map((x, k) => x - nodes[k]).sort((a, b) => a - b), med = gaps[gaps.length >> 1], span = nodes[nodes.length - 1] - nodes[0];
    return span / Math.max(1, Math.round(span / med));
  },
  /* How far the cavity raises the wave: the largest amplitude √(2⟨u²⟩) along its middle row, against the source's 1. */
  cavityGain() {
    const C = this.cavity; if (!C) return NaN;
    const row = (this.Ny >> 1) * this.Nx;
    let top = 0; for (let x = C.x0 + 2; x < C.x1 - 1; x++) top = Math.max(top, this.inten[row + x]);
    return Math.sqrt(2 * top);
  },
  /* The cavity's resonances nearest f: f_m = m c / 2D, where a whole number m of half-wavelengths fits between the
     source and the wall. */
  resonances() {
    const C = this.cavity; if (!C) return null;
    const D = C.x1 - C.x0, step = this.p.c / (2 * D), m = this.p.f / step;
    return { D, step, below: Math.max(1, Math.floor(m)) * step, above: Math.max(1, Math.ceil(m)) * step, m };
  },
  /* The elliptical mirror: the brightest point of the time-averaged intensity on the axis in the far half, between
     cells by a parabola; NaN until waves have filled it. It lies inside the focal spot, within about λ/3 of the
     focus: the direct wave from the source crosses the spot, and its phase there, which the tank's size sets, moves
     the peak. Damping does not pin it, and smoothing out the λ/2 ripple along the axis does not either. */
  ellipseFocus() {
    const E = this.ellipse; if (!E) return NaN;
    const Nx = this.Nx, row = Math.round(E.y) * Nx, I = this.inten, x0 = Math.ceil(E.cx + 0.2 * E.a), x1 = Math.floor(E.cx + E.a) - 3;
    let best = 0, at = -1;
    for (let x = x0; x <= x1; x++) if (I[row + x] > best) { best = I[row + x]; at = x; }
    if (at < 0 || best < 1e-4) return NaN;
    const a = I[row + at - 1], b = best, c = I[row + at + 1], d = a - 2 * b + c;
    return at + (d < 0 ? (a - c) / (2 * d) : 0);
  },
  after(simDt) {
    this.stepClock += simDt;
    if (this.stepClock >= 0.5) {
      this.stepRate = this.steps / this.stepClock; this.steps = 0; this.stepClock = 0;
      let m = 0; const u = this.u; for (let i = 0; i < u.length; i += 7) { const v = Math.abs(u[i]); if (v > m) m = v; } this.maxU = m;
    }
  },
  /* Clear of the corners where the sponges meet, which brighten a fringe that lands there. */
  detectorX() { return this.p.absorb ? this.Nx - this.Ls - 12 : this.Nx - 8; },
  toCell(p) { return { x: p.x / this.cs, y: p.y / this.cs }; },
  applyTool(p, first) {
    const c = this.toCell(p), tool = this.p.tool;
    if (tool === 'pulse') {
      if (first || !this.lastPulse || Math.hypot(c.x - this.lastPulse.x, c.y - this.lastPulse.y) > 3) { this.pulse(c.x, c.y, first ? 2.4 : 0.9); this.lastPulse = c; }
      return;
    }
    if (tool === 'probe') {
      // A new probe follows the pointer until it lifts, so it can be placed and set down in one move.
      if (first) { this.dragProbe = this.addProbe(c.x, c.y); refreshEnabled(); }
      return;
    }
    if (tool === 'source') {
      if (!first) return;
      // Random sources: a frequency from half to twice f, spread evenly in log, and any phase.
      const r = this.p.rand, fm = r ? Number(Math.pow(2, Math.random() * 2 - 1).toFixed(2)) : 1, phase = r ? Math.random() * TAU : 0;
      this.sources.push({ id: ++this.srcId, type: 'point', x: c.x, y: c.y, phase, fm, t0: this.time, dir: 1 });
      refreshEnabled();
      return;
    }
    const from = first || !this.last ? c : this.last, steps = Math.max(1, Math.ceil(Math.hypot(c.x - from.x, c.y - from.y)));
    for (let s = 0; s <= steps; s++) {
      const x = from.x + (c.x - from.x) * s / steps, y = from.y + (c.y - from.y) * s / steps;
      if (tool === 'wall') this.paint(x, y, 1.6, i => { this.wall[i] = 1; this.u[i] = 0; this.u0[i] = 0; });
      else if (tool === 'erase') this.paint(x, y, 3.2, i => { this.wall[i] = 0; this.glass[i] = 0; });
      else if (tool === 'glass') this.paint(x, y, 3.2, i => { if (!this.wall[i]) this.glass[i] = 1; });
    }
    this.last = c; this.geomVer = (this.geomVer || 0) + 1;
    if (tool === 'glass' || tool === 'erase') refreshEnabled();
  },
  cursorAt(p) {
    if (this.dragProbe) return 'grabbing';
    if (p && this.hitSource(p)) return 'pointer';
    if (p && this.hitProbe(p)) return this.p.tool === 'probe' ? 'grab' : 'pointer';
    return this.p.tool === 'source' || this.p.tool === 'probe' ? 'copy' : 'crosshair';
  },
  /* Any tool selects a source or probe it lands on, for the Inspect pane, instead of acting on the water there; the
     Probe tool picks a probe up as well, to move it. */
  pointerDown(p) {
    const s = this.hitSource(p);
    if (s) { this.selSrc = s.id; return; }
    const q = this.hitProbe(p);
    if (q) { this.selSrc = q.id; if (this.p.tool === 'probe') this.dragProbe = q; return; }
    this.drawing = true; this.last = null; this.applyTool(p, true);
  },
  srcId: 0, selSrc: null,
  /* The source at a point, within reach cells of a point source (a line source, which spans the tank, within 0.6 of
     it). */
  hitSource(p, reach = 4) {
    const c = this.toCell(p);
    return this.sources.find(s => s.type === 'point' ? Math.hypot(s.x - c.x, s.y - c.y) < reach : Math.abs(Math.round(s.x) - c.x) < reach * 0.625) || null;
  },
  source() { return this.selSrc == null ? null : this.sources.find(s => s.id === this.selSrc) || null; },
  /* ---------- the selection contract (ARCHITECTURE.md): a source by its id ---------- */
  selectedId() { return this.source() || this.probe() ? this.selSrc : null; },
  select(id) { if (id == null) { this.selSrc = null; return true; } if (!this.sources.some(s => s.id === id) && !this.probes.some(q => q.id === id)) return false; this.selSrc = id; return true; },
  pick(s) {
    const f = pickFrame(this, s); if (!f) return null;
    const r = Math.max(4, PICK_PX * f.k / this.cs), q = this.hitSource(f.p, r) || this.hitProbe(f.p, r);
    return q ? q.id : null;
  },
  objectsName: 'Sources and probes',
  objectsEmpty: 'Nothing in the tank yet. Add a source with the Source tool, or a probe with the Probe tool.',
  // A probe lists the frequency it measures; wavelength and phase belong to sources, so its other cells show a dash.
  objectCols: [
    { label: 'Frequency', unit: () => 'Hz', text: v => num(v) },
    { label: 'Wavelength', unit: () => unitOf(waves, 'len')[1], text: v => (Number.isFinite(v) ? sig(v * unitOf(waves, 'len')[0]) : '—') },
    { label: 'Phase', unit: () => '°', text: v => num(v, 0) },
  ],
  objects() {
    const pts = this.sources.filter(q => q.type === 'point'), p = this.p;
    return [...this.sources.map(s => {
      const point = s.type === 'point', k = pts.indexOf(s), f = p.f * (s.fm || 1), ph = point ? s.phase - k * p.phaseStep * Math.PI / 180 : s.phase;
      return { id: s.id, name: point ? `Source ${k + 1}` : 'Line source', kind: point ? 'Point oscillator' : 'Plane-wave paddle', v: [f, p.c / f, ((ph * 180 / Math.PI) % 360 + 360) % 360] };
    }), ...this.probes.map((q, k) => ({ id: q.id, name: `Probe ${k + 1}`, kind: 'Surface probe', v: [this.probeStats(q).f, NaN, NaN] }))];
  },
  inspectHint: 'Click a source or a probe with any tool, or with Select (Q), to inspect it here.',
  /* Read-only figures of the selected source. Frequency and phase step are shared settings, so they stay in Controls;
     a source placed with Random sources on runs at its own multiple of the shared frequency. */
  inspect() {
    const q = this.probe(); if (q) return this.probeCard(q);
    const s = this.source(); if (!s) return null;
    const pts = this.sources.filter(q => q.type === 'point'), k = pts.indexOf(s), point = s.type === 'point', p = this.p;
    const phase = point ? s.phase - k * p.phaseStep * Math.PI / 180 : s.phase, deg = ((phase * 180 / Math.PI) % 360 + 360) % 360;
    const fm = s.fm || 1, f = p.f * fm, age = this.time - s.t0, out = Math.min(1, age / 0.6) * Math.sin(TAU * f * age + phase);
    const cx = clamp(Math.round(s.x), 0, this.Nx - 1), cy = clamp(Math.round(point ? s.y : this.Ny / 2), 0, this.Ny - 1), I = this.inten[cy * this.Nx + cx];
    const rows = [
      [point ? 'Position' : 'Line at', point ? fmtPos(this, s.x, s.y) : `x = ${fmtQ(this, 'len', s.x)}`, 'Across and down from the tank\'s top-left corner.'],
      ['Frequency f', `${f.toFixed(fm === 1 ? 1 : 2)} Hz`, fm === 1 ? 'Shared by every source; set it under Controls.' : `Its own: ${fm.toFixed(2)}× the shared f, set by the scene or drawn by Random sources, so it follows f.`],
      ['Wavelength λ = c/f', fmtQ(this, 'len', p.c / f), 'The distance between crests this source sends out, in open water.'],
      ['Phase', `${deg.toFixed(0)}°`, point && pts.length > 1 ? 'Its own phase, after the phase step Δφ for its place in the row.' : 'Where in its cycle it started.'],
      ['Driving now', out.toFixed(2), 'The displacement this source is holding its cells at this instant, between −1 and 1.'],
      ['Running for', `${age.toFixed(1)} s`, 'Simulated time since it started.'],
      ['Intensity here ⟨u²⟩', I.toFixed(3), 'The time-averaged intensity at its own cell.'],
    ];
    if (point && p.srcSpeed > 0) rows.push(['Speed', `${fmtQ(this, 'speed', p.srcSpeed * p.c)} ${s.dir > 0 ? 'right' : 'left'}`, 'Point sources move together at the Source speed setting.']);
    return { id: `src-${s.id}`, focus: 'Driving now', kicker: point ? `Source ${k + 1} of ${pts.length}` : 'Line source', short: point ? `Source ${k + 1}` : 'Line source', title: point ? 'Point oscillator' : 'Plane-wave paddle', color: '#f2a541', rows,
      actions: [{ label: 'Remove this source', run: () => { this.sources = this.sources.filter(q => q !== s); this.selSrc = null; refreshEnabled(); } }] };
  },
  /* A probe's card: what the surface under it has done, from its own record. */
  probeCard(q) {
    const k = this.probes.indexOf(q), st = this.probeStats(q), bp = this.beatPeriod(q), Nx = this.Nx;
    const I = this.inten[clamp(Math.round(q.y), 0, this.Ny - 1) * Nx + clamp(Math.round(q.x), 0, Nx - 1)];
    const rows = [
      ['Position', fmtPos(this, q.x, q.y), 'Across and down from the tank\'s top-left corner. Drag it with the Probe tool to move it.'],
      ['Height now', st.now.toFixed(2), 'The displacement of the surface under the probe at this instant; a source drives between −1 and 1.'],
      ['Amplitude', num(st.amp), 'Half the swing from trough to crest over the last two periods.'],
      ['Frequency', Number.isFinite(st.f) ? `${st.f.toFixed(2)} Hz` : '—', 'Counted from the crests that passed in the last 4 s.'],
      ['Beat period', Number.isFinite(bp) ? `${bp.toFixed(2)} s` : '—', 'The time between the quiet moments when two close frequencies cancel: 1 / |f₁ − f₂|. A dash while none repeat.'],
      ['Intensity here ⟨u²⟩', I.toFixed(3), 'The time-averaged intensity at its cell, the same the Intensity view shows.'],
      ['Recorded', `${st.span.toFixed(1)} s`, `Its record holds the last ${PROBE_N / PROBE_RATE} s, ${PROBE_RATE} readings a second; it starts again when the probe moves.`],
    ];
    // The focus chart samples a few times a second, too slowly to follow the surface itself, so it follows the amplitude.
    return { id: `probe-${q.id}`, focus: 'Amplitude', kicker: `Probe ${k + 1} of ${this.probes.length}`, short: `Probe ${k + 1}`, title: 'Surface probe', color: '#6fcf97', rows,
      actions: [{ label: 'Remove this probe', run: () => { this.probes = this.probes.filter(x => x !== q); this.selSrc = null; refreshEnabled(); } }] };
  },
  /* The director's areas of interest (js/shell/director.js), in stage pixels: the point sources (a moving one most of
     all), the interference pattern beyond the slits or ahead of two or more sources, the detector line where a line
     source's fringes land, and the brightest spot of the time-averaged intensity (a lens's focus, a bright fringe). */
  interest() {
    const out = [], cs = this.cs, Nx = this.Nx, Ny = this.Ny, Ls = this.Ls, I = this.inten, lam = this.p.c / this.p.f, P = this.sources.filter(s => s.type === 'point');
    if (P.length) {
      let x = 0, y = 0, r = 0;
      for (const s of P) { x += s.x / P.length; y += s.y / P.length; }
      for (const s of P) r = Math.max(r, Math.hypot(s.x - x, s.y - y));
      const moving = this.p.srcSpeed > 0;
      out.push({ x: x * cs, y: y * cs, r: (r + lam * (moving ? 3 : 2)) * cs, w: moving ? 0.7 : 0.45, key: 'sources', label: moving ? 'The moving source' : P.length > 1 ? 'The sources' : 'The source' });
      const x0 = x + lam, x1 = Nx - Ls;
      if (P.length > 1 && x1 > x0) out.push({ x: (x0 + x1) / 2 * cs, y: Ny / 2 * cs, r: (x1 - x0) / 2 * cs, w: 0.5, key: 'pattern', label: 'The interference pattern' });
    }
    if (this.slits && !out.some(p => p.key === 'pattern')) { const x0 = this.slits.x, x1 = this.detectorX(); out.push({ x: (x0 + x1) / 2 * cs, y: Ny / 2 * cs, r: (x1 - x0) * 0.55 * cs, w: 0.55, key: 'pattern', label: 'The interference pattern' }); }
    if (this.sources.some(s => s.type === 'line')) {
      const xd = this.detectorX();
      let py = Ny >> 1, pv = 0;
      for (let y = Ls; y < Ny - Ls; y++) { const v = I[y * Nx + xd]; if (v > pv) { pv = v; py = y; } }
      if (pv > 0) out.push({ x: xd * cs, y: py * cs, r: Ny * 0.2 * cs, w: 0.5, key: 'detector', label: 'The detector' });
    }
    let bi = -1, bv = 0;
    for (let y = Ls; y < Ny - Ls; y += 2) for (let x = Ls; x < Nx - Ls; x += 2) { const v = I[y * Nx + x]; if (v > bv) { bv = v; bi = y * Nx + x; } }
    if (bi >= 0) out.push({ x: (bi % Nx) * cs, y: Math.floor(bi / Nx) * cs, r: lam * 3 * cs, w: 0.4, key: 'bright', label: 'The brightest spot' });
    this.probes.forEach((q, k) => out.push({ x: q.x * cs, y: q.y * cs, r: lam * 1.5 * cs, w: 0.35, key: `probe-${q.id}`, label: this.probes.length > 1 ? `Probe ${k + 1}` : 'The probe' }));
    if (this.ellipse) { const E = this.ellipse; out.push({ x: E.x2 * cs, y: E.y * cs, r: lam * 2 * cs, w: 0.5, key: 'focus', label: 'The far focus' }); }
    return out;
  },
  /* The head-up display: its readings, and a source or a probe in stage pixels; a line source at its middle. */
  hud: [['Wavelength λ = c/f', 'WAVELENGTH λ'], ['Sources', 'SOURCES'], ['Courant number cΔt/Δx', 'COURANT'], ['Beam steering angle', 'BEAM θ']],
  spot(id, three) {
    const s = id == null ? null : this.sources.find(q => q.id === id) || this.probes.find(q => q.id === id); if (!s) return null;
    const cs = this.cs, x = s.x * cs, y = (s.type === 'line' ? this.Ny / 2 : s.y) * cs;
    if (three) { const c = this.project3(x, y, 0.05), e = c && this.project3(x + 5.5 * cs, y, 0.05); return c && e && { x: c.x, y: c.y, r: Math.hypot(e.x - c.x, e.y - c.y) }; }
    const p = toScreen(this, x, y); return { x: p.x, y: p.y, r: 9 };
  },
  pointerMove(p, e, down) {
    const q = this.dragProbe;
    if (down && q) {
      const c = this.toCell(p), x = clamp(c.x, 1, this.Nx - 2), y = clamp(c.y, 1, this.Ny - 2);
      // A probe in a new place starts its record again, so it never mixes two places' waves.
      if (Math.hypot(x - q.x, y - q.y) > 0.05) { q.x = x; q.y = y; q.head = 0; q.n = 0; }
      return;
    }
    if (down && this.drawing) this.applyTool(p, false);
  },
  pointerUp() { this.drawing = false; this.last = null; this.lastPulse = null; this.dragProbe = null; },
  draw(g, w, h) {
    const Nx = this.Nx, Ny = this.Ny, N = Nx * Ny, u = this.u, I = this.inten, wall = this.wall, glass = this.glass, d = this.img.data;
    const disp = this.p.view === 'disp', gain = this.p.gain, RW = RAMP_WAVE.rgb, RG = RAMP_GLOW.rgb;
    for (let i = 0, o = 0; i < N; i++, o += 4) {
      let r, gg, b;
      if (wall[i]) { r = 74; gg = 83; b = 98; }
      else {
        if (disp) { const v = u[i] * gain, idx = clamp((256 + (v / (1 + Math.abs(v))) * 255) | 0, 0, 511) * 3; r = RW[idx]; gg = RW[idx + 1]; b = RW[idx + 2]; }
        else { const v = Math.sqrt(I[i]) * gain * 1.4, idx = clamp(((1 - Math.exp(-v)) * 255) | 0, 0, 255) * 3; r = RG[idx]; gg = RG[idx + 1]; b = RG[idx + 2]; }
        if (glass[i]) { r = r * 0.72 + 26; gg = gg * 0.72 + 52; b = b * 0.72 + 66; }
      }
      d[o] = r; d[o + 1] = gg; d[o + 2] = b; d[o + 3] = 255;
    }
    this.octx.putImageData(this.img, 0, 0);
    g.fillStyle = THEME.ink; g.fillRect(0, 0, w, h);
    g.imageSmoothingEnabled = true;
    g.drawImage(this.off, 0, 0, Nx * this.cs, Ny * this.cs);
    const cs = this.cs, px = 1 / camOf(this).z;
    if (this.p.absorb) {
      g.strokeStyle = THEME.muted; g.globalAlpha = 0.22; g.setLineDash([2 * px, 6 * px]); g.lineWidth = px;
      g.strokeRect(this.Ls * cs, this.Ls * cs, (Nx - 2 * this.Ls) * cs, (Ny - 2 * this.Ls) * cs);
      g.globalAlpha = 1;
    }
    const xd = this.detectorX() * cs;
    g.setLineDash([5 * px, 5 * px]); g.strokeStyle = THEME.cyan; g.globalAlpha = 0.65; g.lineWidth = 1.2 * px;
    g.beginPath(); g.moveTo(xd, 0); g.lineTo(xd, h); g.stroke();
    g.setLineDash([]); g.globalAlpha = 1;
    let k = 0;
    for (const s of this.sources) {
      g.strokeStyle = THEME.amber; g.fillStyle = THEME.amber; g.lineWidth = 2 * px;
      if (s.type === 'line') {
        g.globalAlpha = 0.6; g.fillRect(Math.round(s.x) * cs - px, 0, 3 * px, h); g.globalAlpha = 1;
        if (s.id === this.selSrc) { g.lineWidth = 1.6 * px; g.setLineDash([4 * px, 3 * px]); g.strokeRect(Math.round(s.x) * cs - 6 * px, 2 * px, 12 * px, h - 4 * px); g.setLineDash([]); }
        continue;
      }
      g.beginPath(); g.arc(s.x * cs, s.y * cs, 6 * px, 0, TAU); g.stroke(); g.beginPath(); g.arc(s.x * cs, s.y * cs, 2 * px, 0, TAU); g.fill();
      if (s.id === this.selSrc) { g.lineWidth = 1.6 * px; g.setLineDash([4 * px, 3 * px]); g.beginPath(); g.arc(s.x * cs, s.y * cs, 11 * px, 0, TAU); g.stroke(); g.setLineDash([]); }
      if (this.p.phaseStep !== 0 && this.pointCount() > 1) {
        const ph = ((-k * this.p.phaseStep) % 360 + 360) % 360;
        g.font = `400 ${10 * px}px ${THEME.mono}`; g.fillStyle = THEME.muted; g.textAlign = 'right'; g.textBaseline = 'middle';
        g.fillText(`${ph.toFixed(0)}°`, s.x * cs - 10 * px, s.y * cs);
      }
      k++;
    }
    this.probes.forEach((q, j) => {
      const x = q.x * cs, y = q.y * cs, W = TRACE_W * px, H = TRACE_H * px;
      this.probeMark(g, x, y, px, q.id === this.selSrc);
      // The trace sits up and to the right of its probe, or across from it where that would leave the tank.
      const bx = x + 12 * px + W > Nx * cs ? x - 12 * px - W : x + 12 * px, by = y - 23 * px - H < 0 ? y + 23 * px : y - 12 * px - H;
      this.traceBox(g, q, bx, by, px, `P${j + 1}`);
    });
    const hv = this.hover, tool = this.p.tool;
    if (hv && tool === 'probe') { if (!this.dragProbe && !this.hitProbe(hv)) { g.globalAlpha = 0.6; this.probeMark(g, hv.x, hv.y, px, false); g.globalAlpha = 1; } }
    else if (hv && tool !== 'source') brushRing(g, hv, { pulse: 3, wall: 1.6, erase: 3.2, glass: 3.2 }[tool] * cs, THEME.text);
  },
  /* A probe's mark: a ring with cross hairs, s pixels to the unit, ringed again while it is selected. */
  probeMark(g, x, y, s, sel) {
    g.strokeStyle = THEME.ok; g.lineWidth = 1.6 * s;
    g.beginPath(); g.arc(x, y, 5 * s, 0, TAU);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.moveTo(x + dx * 3 * s, y + dy * 3 * s); g.lineTo(x + dx * 9 * s, y + dy * 9 * s); }
    g.stroke();
    if (sel) { g.lineWidth = 1.4 * s; g.setLineDash([4 * s, 3 * s]); g.beginPath(); g.arc(x, y, 12 * s, 0, TAU); g.stroke(); g.setLineDash([]); }
  },
  /* A probe's last three seconds as a small scope trace in a TRACE_W × TRACE_H box at (x, y), s pixels to the unit,
     scaled to fill it whatever the amplitude (Inspect reads the amplitude itself). A younger record fills from the right. */
  traceBox(g, q, x, y, s, label) {
    const W = TRACE_W * s, H = TRACE_H * s, N = 3 * PROBE_RATE, tr = this.trace(q, 3), n = tr.length, mid = y + H / 2, A = H / 2 - 3 * s;
    let top = 0.02; for (let k = 0; k < n; k++) top = Math.max(top, Math.abs(tr[k]));
    g.fillStyle = 'rgba(11,14,19,0.8)'; g.strokeStyle = THEME.rule; g.lineWidth = s;
    g.beginPath(); g.rect(x, y, W, H); g.fill(); g.stroke();
    g.strokeStyle = THEME.muted; g.globalAlpha = 0.4; g.beginPath(); g.moveTo(x, mid); g.lineTo(x + W, mid); g.stroke(); g.globalAlpha = 1;
    if (n > 1) {
      g.strokeStyle = THEME.ok; g.lineWidth = 1.2 * s; g.lineJoin = 'round'; g.beginPath();
      for (let k = 0; k < n; k++) { const X = x + W - (n - 1 - k) / (N - 1) * W, Y = mid - tr[k] / top * A; if (k) g.lineTo(X, Y); else g.moveTo(X, Y); }
      g.stroke();
    }
    // Its name rides on a tab above the box, clear of the trace.
    g.font = `500 ${9 * s}px ${THEME.mono}`; g.textAlign = 'left'; g.textBaseline = 'bottom';
    g.fillStyle = 'rgba(11,14,19,0.8)'; g.fillRect(x, y - 11 * s, g.measureText(label).width + 6 * s, 11 * s);
    g.fillStyle = THEME.ok; g.fillText(label, x + 3 * s, y - 1.5 * s);
  },
  /* The distinct source frequencies in the tank, lowest first. */
  frequencies() { return [...new Set(this.sources.map(s => +(this.p.f * (s.fm || 1)).toFixed(6)))].sort((a, b) => a - b); },
  /* The array formula's inputs from the first two point sources. It holds for a row of like sources: evenly spaced
     along a line, at one frequency, started in step and differing only by the phase step. `row` says whether the
     sources are such a row; sources placed by hand at other times, or with Random sources, are not. */
  steering() {
    const pts = this.sources.filter(s => s.type === 'point');
    if (pts.length < 2) return null;
    const ex = pts[1].x - pts[0].x, ey = pts[1].y - pts[0].y, d = Math.hypot(ex, ey), lam = this.p.c / this.p.f, s = (this.p.phaseStep * Math.PI / 180) * lam / (TAU * d);
    const f0 = this.p.f * (pts[0].fm || 1);
    const row = d > 0 && pts.every((q, k) => {
      const lag = ((q.t0 - pts[0].t0) * f0) % 1, a = k ? pts[k - 1] : q;
      return (q.fm || 1) === (pts[0].fm || 1) && Math.abs(q.phase - pts[0].phase) < 1e-6 && Math.min(Math.abs(lag), 1 - Math.abs(lag)) < 0.02
        && (!k || Math.hypot(q.x - a.x - ex, q.y - a.y - ey) < 0.75);
    });
    return { d, lam, s, row };
  },
  /* Fringe spacing measured on the detector: twice the offset of the first dark band each side of the centre.
     That band sits at half the angle of the next bright fringe, so it stays on the detector in a short tank. NaN until one shows. */
  fringeSpacing() {
    const xd = this.detectorX(), Nx = this.Nx, I = this.inten, lo = this.Ls + 1, hi = this.Ny - this.Ls - 2, mid = this.Ny >> 1, at = y => I[y * Nx + xd];
    let top = 0; for (let y = lo; y <= hi; y++) top = Math.max(top, at(y));
    const darkFrom = dir => {
      let low = Infinity, yl = mid;
      for (let y = mid; y >= lo && y <= hi; y += dir) {
        const v = at(y);
        if (v < low) { low = v; yl = y; } else if (low < 0.5 * top && v > low + 0.25 * top) return Math.abs(yl - mid);
      }
      return NaN;
    };
    const d = top > 1e-4 ? [darkFrom(1), darkFrom(-1)].filter(Number.isFinite) : [];
    return d.length ? d.reduce((a, v) => a + v) / d.length * 2 : NaN;
  },
  /* The same spacing from the slit geometry at frequency f: 2 L tan θ with sin θ = λ/2d. */
  fringeTheory(f) { const s = Math.min(0.999, this.p.c / f / (2 * this.slits.d)); return 2 * (this.detectorX() - this.slits.x) * s / Math.sqrt(1 - s * s); },
  /* Degrees off the axis of the beam: the centre of the bright lobe on an arc ahead of the point sources. NaN until waves reach it. */
  beamAngle() {
    const pts = this.sources.filter(s => s.type === 'point'), Nx = this.Nx, Ny = this.Ny, Ls = this.Ls, n = pts.length, arc = [];
    const cx = pts.reduce((a, s) => a + s.x, 0) / n, cy = pts.reduce((a, s) => a + s.y, 0) / n, R = Math.min(Nx - Ls - 3 - cx, (Ny / 2 - Ls - 2) * Math.SQRT2);
    let top = 0, sum = 0, mass = 0;
    for (let a = -80; a <= 80; a++) {
      const t = a * Math.PI / 180, x = Math.round(cx + R * Math.cos(t)), y = Math.round(cy + R * Math.sin(t));
      if (x <= Ls || y <= Ls || x >= Nx - Ls - 1 || y >= Ny - Ls - 1) continue;
      const v = this.inten[y * Nx + x]; arc.push([a, v]); top = Math.max(top, v);
    }
    for (const [a, v] of arc) if (v >= 0.5 * top) { sum += a * v; mass += v; }
    return top > 1e-4 ? sum / mass : NaN;
  },
  // The readings this lab is about lead the deck with larger figures; the rest follow as secondary.
  primary: ['Wavelength λ = c/f', 'Sources'],
  readouts() {
    const c = this.p.c, lam = c / this.p.f, hasGlass = this.glass && this.glass.includes(1), st = this.steering();
    return [
      ['Grid size', `${this.Nx} × ${this.Ny} cells · ${unitSystem() === 'sim' ? `${this.cs} px each` : `${fmtQ(this, 'len', this.Nx, { prefix: true })} wide`}`],
      ['Courant number cΔt/Δx', (c * this.dt()).toFixed(2), 'ok'],
      ['Wavelength λ = c/f', this.sources.length ? `${fmtQ(this, 'len', lam)}${hasGlass ? ` · ${fmtQ(this, 'len', lam / this.p.glassN)} in glass` : ''}` : '—', this.sources.length ? (lam / (hasGlass ? this.p.glassN : 1) < 8 ? 'warn' : 'ok') : undefined, 'derived'],
      ['Sources', String(this.sources.length)],
      ['Beam steering angle', st && st.row && this.p.phaseStep !== 0 ? (Math.abs(st.s) <= 1 ? `${(Math.asin(st.s) * 180 / Math.PI).toFixed(1)}°` : 'no main beam') : '—'],
      ...this.sceneReadouts(),
      ['Solver steps per second', this.stepRate.toFixed(0)],
    ];
  },
  /* Readings that only some tanks have: a probe's frequency and beat period (the selected probe's, or the first's),
     and the standing-wave cavity's gain. */
  sceneReadouts() {
    const out = [], q = this.probe() || this.probes[0];
    if (q) {
      const st = this.probeStats(q), bp = this.beatPeriod(q);
      out.push(['Probe frequency', Number.isFinite(st.f) ? `${st.f.toFixed(2)} Hz` : '—']);
      if (Number.isFinite(bp) || new Set(this.sources.map(s => s.fm || 1)).size > 1) out.push(['Beat period', Number.isFinite(bp) ? `${bp.toFixed(2)} s` : '—']);
    }
    if (this.cavity) out.push(['Cavity gain', `${this.cavityGain().toFixed(2)}×`]);
    return out;
  },
  diagnose() {
    const out = [], lam = this.p.c / this.p.f, hasGlass = this.glass && this.glass.includes(1), lamMin = lam / (hasGlass ? this.p.glassN : 1);
    if (this.sources.length && lamMin < 8) {
      const fNew = Math.max(0.5, Math.floor(this.p.c / (hasGlass ? this.p.glassN : 1) / 10 * 10) / 10);
      out.push({ id: 'w-lambda', level: lamMin < 5 ? 'crit' : 'warn', title: 'Wavelength is under-resolved', body: `Waves are only <b>${lamMin.toFixed(1)} cells</b> long${hasGlass ? ' inside the glass' : ''}. Below about 8 cells per wavelength the grid slows short waves down (numerical dispersion), so wavefronts smear into ripples and checkerboards.`,
        fixes: [{ label: `Lower f to ${fNew} Hz`, run() { setParam(waves, 'f', fNew); } }] });
    }
    if (this.maxU > 12) out.push({ id: 'w-pile', level: 'warn', title: 'Energy is piling up', body: `Displacement has reached <b>${this.maxU.toFixed(1)}</b>. Sources keep pumping energy in${this.p.absorb ? '' : ' and the reflecting edges keep it in the tank'}, building standing waves.`,
      fixes: [...(this.p.absorb ? [] : [{ label: 'Absorbing edges', run() { setParam(waves, 'absorb', true); } }]), { label: 'Calm the water', run() { waves.calm(); } }] });
    const pts = this.pointCount();
    if (pts && this.p.srcSpeed > 0) {
      const M = this.p.srcSpeed;
      out.push(M > 1
        ? { id: 'w-mach', level: 'info', title: `Supersonic: Mach ${M.toFixed(2)}`, body: `The source outruns its own waves, which pile up into a cone of half-angle <b>${(Math.asin(1 / M) * 180 / Math.PI).toFixed(1)}°</b>.`, math: [['θ = asin(1/M)', `${(Math.asin(1 / M) * 180 / Math.PI).toFixed(1)}°`, 'the cone\'s half-angle']] }
        : { id: 'w-doppler', level: 'info', title: `Doppler shift at ${M.toFixed(2)}× c`, body: 'Ahead of the source the crests crowd and the frequency rises; behind it they stretch and it falls.',
          math: [['f/(1 − M)', `${(this.p.f / (1 - M)).toFixed(2)} Hz`, 'ahead of the source'], ['f/(1 + M)', `${(this.p.f / (1 + M)).toFixed(2)} Hz`, 'behind it']] });
    }
    const st = this.steering();
    if (st && st.row && pts > 2 && this.p.phaseStep !== 0) {
      out.push(Math.abs(st.s) <= 1
        ? { id: 'w-steer', level: 'info', title: 'Beam steering', body: `Sources ${fmtQ(this, 'len', st.d)} apart, each lagging the last by ${this.p.phaseStep}°, tilt the main beam by <b>${(Math.asin(st.s) * 180 / Math.PI).toFixed(1)}°</b>.${st.d > lam / 2 + 0.5 ? ' Spacing above half a wavelength also lets grating lobes appear.' : ''}`,
          math: [['θ = asin(Δφ λ / 2πd)', `${(Math.asin(st.s) * 180 / Math.PI).toFixed(1)}°`, `for Δφ = ${this.p.phaseStep}° and d = ${fmtQ(this, 'len', st.d)}`]] }
        : { id: 'w-steer', level: 'info', title: 'No main beam', body: `With Δφ = ${this.p.phaseStep}° the required steering sine is ${st.s.toFixed(2)}, beyond 1, so the array cannot form a forward beam; energy leaks into side lobes.` });
    }
    if (!this.p.absorb) out.push({ id: 'w-reflect', level: 'info', title: 'Edges reflect', body: 'With absorbing edges off, every wave bounces back from the walls and the tank fills with standing patterns.' });
    return out;
  },
  perfFixes() { return this.p.c > 70 ? [{ label: 'Wave speed 60', run() { setParam(waves, 'c', 60); } }] : []; },
  sane() { const u = this.u; for (let i = 0; i < u.length; i += 97) if (!Number.isFinite(u[i])) return false; return true; },
  chart: {
    title: 'Detector screen',
    caption: 'Time-averaged intensity ⟨u²⟩ along the dashed cyan line near the right edge, top of the tank at left. Slits and paired sources print fringes here.',
    draw(c) {
      const W = waves, xd = W.detectorX(), Ny = W.Ny, I = W.inten;
      if (!I) return;
      let hi = 0;
      for (let y = 0; y < Ny; y++) hi = Math.max(hi, I[y * W.Nx + xd]);
      if (hi < 1e-6) { chartMessage(c.g, c.w, c.h, 'No waves at the detector yet'); return; }
      const box = chartFrame(c.g, c.w, c.h, 0, hi * 1.1, v => v.toFixed(v >= 1 ? 1 : 2)), g = c.g, sx = y => box.x0 + y / (Ny - 1) * (box.x1 - box.x0);
      const path = () => { g.beginPath(); for (let y = 0; y < Ny; y++) { const X = sx(y), Y = box.sy(I[y * W.Nx + xd]); y ? g.lineTo(X, Y) : g.moveTo(X, Y); } };
      path(); g.lineTo(box.x1, box.y1); g.lineTo(box.x0, box.y1); g.closePath();
      g.globalAlpha = 0.18; g.fillStyle = THEME.cyan; g.fill(); g.globalAlpha = 1;
      path(); g.strokeStyle = THEME.cyan; g.lineWidth = 1.6; g.stroke();
      g.fillStyle = THEME.muted; g.font = `400 10px ${THEME.mono}`; g.textBaseline = 'alphabetic';
      g.textAlign = 'left'; g.fillText('top', box.x0, c.h - 5); g.textAlign = 'right'; g.fillText('bottom', box.x1, c.h - 5);
    },
  },
  /* The Math page's live panels (livemath.js). */
  mathLive: {
    waveeq: {
      params: ['c', 'damp'],
      vars: L => [['c', fmtQ(L, 'speed', L.p.c), 'Wave speed in open water.'], ['Δt', `${(L.dt() * 1000).toFixed(2)} ms`, 'One solver step.'], ['cΔt/Δx', (L.p.c * L.dt()).toFixed(3), 'The Courant number: how many cells a crest crosses per step.'], ['λ', fmtQ(L, 'len', L.p.c / L.p.f), 'Wavelength c / f of the sources.']],
      check: L => ({ text: `Courant number ${(L.p.c * L.dt()).toFixed(3)}, under the stability limit 1/√2 ≈ 0.707: the step adapts to c, so the scheme stays stable at any speed.`, state: 'ok' }),
    },
    snell: {
      params: [['glassN', 'n₂']],
      vars: L => [['n₁', '1', 'Open water.'], ['n₂', L.p.glassN.toFixed(2), 'Glass: waves there travel at c / n.'], ['c / n₂', fmtQ(L, 'speed', L.p.c / L.p.glassN), 'Wave speed inside the glass.'], ['θc', `${(Math.asin(1 / L.p.glassN) * 180 / Math.PI).toFixed(1)}°`, 'Critical angle from glass to water: beyond it, waves reflect back inside.']],
      check: L => ({ text: L.glass && L.glass.includes(1) ? `Waves in the glass are ${L.p.glassN.toFixed(2)}× shorter, so the lens bends them to a focus.` : 'Paint glass with the Glass tool, or load the Glass lens scene, to watch waves bend.', state: L.glass && L.glass.includes(1) ? 'ok' : 'idle' }),
    },
    slits: {
      params: ['f'],
      vars: L => (L.slits ? [['λ', fmtQ(L, 'len', L.p.c / L.p.f), 'Wavelength c / f.'], ['d', fmtQ(L, 'len', L.slits.d), 'Distance between the slit centres.'], ['L', fmtQ(L, 'len', L.detectorX() - L.slits.x), 'From the slits to the detector line.']] : []),
      check: L => (L.slits && !(L.sources.length === 1 && L.sources[0].type === 'line' && (L.sources[0].fm || 1) === 1) ? { text: 'The formula is for one plane wave at f through the slits; other sources in the tank change the pattern. Reset the Double slit scene to measure the fringes.' }
        : L.slits ? { what: 'Fringe spacing Δy', theory: L.fringeTheory(L.p.f), sim: L.fringeSpacing(), fmt: v => fmtQ(L, 'len', v), tol: 0.12, wait: 'Fringe spacing: waiting for the pattern to build up on the detector…' } : { text: 'Load the Double slit scene to measure the fringes.' }),
      plot: (c, L) => L.chart.draw(c),
      plotLabel: 'Time-averaged intensity along the detector line',
    },
    phased: {
      params: ['phaseStep', 'f'],
      vars: L => { const st = L.steering(); return st ? [['Δφ', `${L.p.phaseStep}°`, 'Each source lags the one before it by this much.'], ['d', fmtQ(L, 'len', st.d), 'Spacing of the sources.'], ['λ', fmtQ(L, 'len', st.lam), 'Wavelength.']] : []; },
      check: L => { const st = L.steering(); if (!st) return { text: 'Needs two or more point sources: load the Phased array scene.' }; if (!st.row) return { text: 'The formula is for a row of like sources, evenly spaced and started together; these differ in spacing, frequency or timing. Load the Phased array scene to steer a beam.' }; if (Math.abs(st.s) > 1) return { text: 'Δφ λ / 2πd is beyond 1: no main beam can form at this setting.', state: 'warn' }; return { what: 'Beam angle θ', theory: Math.asin(st.s) * 180 / Math.PI, sim: L.beamAngle(), fmt: v => `${(Math.abs(v) < 0.05 ? 0 : v).toFixed(1)}°`, tol: 0.15, scale: 10, wait: 'Beam angle: waiting for the waves to reach the arc…' }; },
    },
    standing: {
      params: ['f', 'damp'],
      vars: L => { const R = L.resonances(); return R ? [['λ', fmtQ(L, 'len', L.p.c / L.p.f), 'Wavelength c / f.'], ['D', fmtQ(L, 'len', R.D), 'From the line source to the wall.'], ['2D / λ', R.m.toFixed(2), 'Half-wavelengths that fit in the cavity: a whole number m rings.'], ['c / 2D', `${R.step.toFixed(3)} Hz`, 'The spacing of the resonances.']] : []; },
      check: L => {
        const R = L.resonances(); if (!R) return { text: 'Load the Standing waves scene to measure the nodes and find the resonances.' };
        const g = L.cavityGain();
        // Between resonances the cavity barely rings, and ripples from side to side blur its nodes.
        if (g < 2) return { text: `${R.m.toFixed(2)} half-wavelengths fit, not a whole number, so the cavity barely rings (gain ${g.toFixed(1)}×). Its nearest resonances are ${R.below.toFixed(2)} and ${R.above.toFixed(2)} Hz.` };
        return { what: 'Node spacing', theory: L.p.c / L.p.f / 2, sim: L.nodeSpacing(), fmt: v => fmtQ(L, 'len', v), tol: 0.03, wait: 'Node spacing: waiting for the standing wave to build…' };
      },
    },
    ellipse: {
      params: ['f'],
      vars: L => { const E = L.ellipse; return E ? [['a', fmtQ(L, 'len', E.a), 'Half the long axis.'], ['b', fmtQ(L, 'len', E.b), 'Half the short axis.'], ['√(a² − b²)', fmtQ(L, 'len', E.x2 - E.cx), 'From the centre to each focus.'], ['2a', fmtQ(L, 'len', 2 * E.a), 'Every path from one focus off the wall to the other.']] : []; },
      check: L => {
        const E = L.ellipse; if (!E) return { text: 'Load the Elliptical mirror scene to watch it gather the waves.' };
        const p = L.sources.filter(s => s.type === 'point');
        if (p.length !== 1 || Math.hypot(p[0].x - E.x1, p[0].y - E.y) > 1.5 || L.p.srcSpeed > 0) return { text: 'The focus law is for one still source at the other focus; Reset the scene to measure it.' };
        // The brightest point lies inside the focal spot, about λ/2 across, so the measure is a third of a wavelength.
        return { what: 'Far focus from the centre', theory: E.x2 - E.cx, sim: L.ellipseFocus() - E.cx, fmt: v => fmtQ(L, 'len', v), tol: L.p.c / L.p.f / 3 / (E.x2 - E.cx), wait: 'Far focus: waiting for the reflections to fill the mirror…' };
      },
    },
    beats: {
      params: ['f'],
      vars: L => { const fs = L.frequencies(); return fs.length === 2 ? [['f₁', `${fs[0].toFixed(2)} Hz`, 'The lower source frequency.'], ['f₂', `${fs[1].toFixed(2)} Hz`, 'The higher one.'], ['|f₁ − f₂|', `${(fs[1] - fs[0]).toFixed(2)} Hz`, 'How often they fall into and out of step.']] : []; },
      check: L => {
        const fs = L.frequencies(), q = L.probe() || L.probes[0];
        if (fs.length !== 2) return { text: 'Beats need exactly two frequencies in the tank: load the Beats scene, or turn on Random sources and add two.' };
        if (!q) return { text: 'Float a probe with the Probe tool where both sources reach, to time the beats.' };
        return { what: 'Beat period', theory: 1 / (fs[1] - fs[0]), sim: L.beatPeriod(q), fmt: v => `${v.toFixed(2)} s`, tol: 0.05, wait: 'Beat period: waiting for the probe to record two quiet moments…' };
      },
    },
    mach: {
      params: ['srcSpeed'],
      vars: L => [['v_s', fmtQ(L, 'speed', L.p.srcSpeed * L.p.c), 'Speed of the moving sources.'], ['c', fmtQ(L, 'speed', L.p.c), 'Wave speed.'], ['v_s / c', L.p.srcSpeed.toFixed(2), 'The Mach number.']],
      check: L => ({ text: L.p.srcSpeed > 1 ? `Faster than its own waves: they pile into a cone with half-angle ${(Math.asin(1 / L.p.srcSpeed) * 180 / Math.PI).toFixed(1)}°.` : L.p.srcSpeed > 0 ? 'Slower than its waves: crests bunch up ahead and spread out behind (the Doppler effect), but no cone forms.' : 'Raise Source speed above 1× c to form a Mach cone.', state: L.p.srcSpeed > 1 ? 'ok' : 'idle' }),
    },
  },
  math: `
    <p>The tank steps the wave equation with leapfrog finite differences, the five-point Laplacian and damping γ:</p>
    <div class="f" data-live="waveeq" data-tex="u^{n+1} = 2u^n - u^{n-1} + \\frac{c^2\\,\\Delta t^2}{\\Delta x^2}\\,\\nabla^2 u^n"></div>
    <p>It is stable while the Courant number cΔt/Δx stays at or below 1/√2; this tank always steps at 0.5. Accuracy needs about eight cells per wavelength.</p>
    <p>Glass of index <i>n</i> slows the wave to c/n, shortening the wavelength and bending wavefronts by Snell’s law:</p>
    <div class="f" data-live="snell" data-tex="n_1 \\sin\\theta_1 = n_2 \\sin\\theta_2"></div>
    <p>Fringe spacing on a screen at distance <i>L</i> from two slits <i>d</i> apart:</p>
    <div class="f" data-live="slits" data-tex="\\Delta y \\approx \\frac{\\lambda L}{d}"></div>
    <p>A row of sources spaced <i>d</i> apart, each lagging the last by Δφ, steers its beam to:</p>
    <div class="f" data-live="phased" data-tex="\\sin\\theta = \\frac{\\Delta\\varphi\\,\\lambda}{2\\pi d}"></div>
    <p>A source faster than the wave (v<sub>s</sub> &gt; c) leaves a Mach cone of half-angle:</p>
    <div class="f" data-live="mach" data-tex="\\sin\\theta = \\frac{c}{v_s}"></div>
    <p>A wave and its reflection from a wall add into a standing wave: nodes that never move, half a wavelength apart. Between a source and a wall a distance <i>D</i> away, it rings when a whole number <i>m</i> of half-wavelengths fits, and damping alone limits how high it builds:</p>
    <div class="f" data-live="standing" data-tex="\\Delta x_{\\text{node}} = \\frac{\\lambda}{2}, \\qquad f_m = \\frac{m\\,c}{2D}"></div>
    <p>An ellipse sends every ray from one focus, off its wall, to the other focus by a path of the same length, 2<i>a</i>, so a source at one focus is gathered at the other:</p>
    <div class="f" data-live="ellipse" data-tex="PF_1 + PF_2 = 2a, \\qquad c_f = \\sqrt{a^2 - b^2}"></div>
    <p>Diffraction spreads the focus into a spot about half a wavelength across. The wave straight from the source runs through that spot too, and where it meets the gathered waves in step decides where in the spot the brightest point falls: within about a third of a wavelength of the focus, by an amount that changes with the tank's size.</p>
    <p>Two close frequencies drift into and out of step. Their sum is a wave at the mean frequency inside an envelope that falls quiet once every beat period:</p>
    <div class="f" data-live="beats" data-tex="u = 2A\\cos(\\pi\\,\\Delta f\\,t)\\,\\sin(2\\pi \\bar f\\,t), \\qquad T_{\\text{beat}} = \\frac{1}{|f_1 - f_2|}"></div>
    <p>The 3D view lifts each cell to a compressed height, so strong sources stay readable, and refracts the lamp through the surface onto the bed. A crest focuses light, which is why a ripple tank projects its waves as bright lines. Walls stand as blocks in the water; glass is a shallow slab, which is what slows a real ripple.</p>
    <div class="f" data-tex="h = \\frac{H\\,u}{1 + |u|}, \\qquad \\hat{\\mathbf n} \\propto \\left(-\\frac{\\partial h}{\\partial x},\\ 1,\\ -\\frac{\\partial h}{\\partial y}\\right)"></div>`,
};


/* ---------- capture hooks: rewind snapshots, datasets, saved states ---------- */
Object.assign(waves, genericState, {
  histBudget: 36e6, histInterval: 0.5, geomVer: 0,
  snapshot() {
    if (!this._geom || this._geom.v !== this.geomVer) this._geom = { v: this.geomVer, wall: this.wall.slice(), glass: this.glass.slice() };
    const { c, f, damp, absorb, glassN, srcSpeed, phaseStep } = this.p;
    return { Nx: this.Nx, Ny: this.Ny, u: this.u.slice(), u0: this.u0.slice(), inten: this.inten.slice(), shared: this._geom, sources: this.sources.map(s => ({ ...s })), time: this.time, p: { c, f, damp, absorb, glassN, srcSpeed, phaseStep },
      probes: this.probes.map(q => ({ ...q, buf: q.buf.slice() })), probeClock: this.probeClock, scene: { slits: this.slits, cavity: this.cavity, ellipse: this.ellipse } };
  },
  restore(s) {
    if (s.Nx !== this.Nx || s.Ny !== this.Ny) return false;
    Object.assign(this.p, s.p);
    this.u.set(s.u); this.u0.set(s.u0); this.wall.set(s.shared.wall); this.glass.set(s.shared.glass);
    this.geomVer++; this._geom = null;
    // States saved before sources had ids get fresh ones, so their sources can be selected too.
    this.sources = s.sources.map(x => ({ ...x, id: x.id ?? ++this.srcId })); this.time = s.time;
    // Probes and the scene's own geometry arrived with 2.24; older states have neither.
    this.probes = (s.probes || []).map(q => ({ ...q, buf: Float32Array.from(q.buf) })); this.probeClock = s.probeClock || 0; this.dragProbe = null;
    if (s.scene) Object.assign(this, { slits: s.scene.slits || null, cavity: s.scene.cavity || null, ellipse: s.scene.ellipse || null });
    this.srcId = Math.max(this.srcId, ...this.sources.map(x => x.id), ...this.probes.map(x => x.id));
    if (s.inten) this.inten.set(s.inten); else this.inten.fill(0);
    if (this === active) refreshEnabled();
    return true;
  },
  detector() {
    const xd = this.detectorX(); let sum = 0, peak = 0;
    for (let y = 0; y < this.Ny; y++) { const v = this.inten[y * this.Nx + xd]; sum += v; if (v > peak) peak = v; }
    return { mean: sum / this.Ny, peak };
  },
  dataColumns: ['t_s', 'sources', 'max_displacement', 'detector_mean_intensity', 'detector_peak_intensity', 'wave_speed_cells_s', 'frequency_hz', 'phase_step_deg', 'source_speed_c', 'probe_1_displacement', 'probe_2_displacement'],
  /* What each recorded column means, for a dataset's README and data package: [unit, meaning, SI unit, factor to it]. */
  dataInfo: {
    t_s: ['s', 'Simulated time on the lab clock.', 's', 1],
    sources: ['count', 'Wave sources.'],
    max_displacement: ['amplitude', 'Largest |u| over the water, in the sources\' own units (a source drives u between −1 and 1).'],
    detector_mean_intensity: ['amplitude²', 'Mean time-averaged intensity ⟨u²⟩ along the detector line at the screen.'],
    detector_peak_intensity: ['amplitude²', 'Brightest time-averaged intensity on the detector line.'],
    wave_speed_cells_s: ['cells/s', 'Wave speed c.', 'm/s', 0.004],
    frequency_hz: ['Hz', 'Source frequency.', 'Hz', 1],
    phase_step_deg: ['°', 'Phase step between neighbouring sources, which steers a beam.'],
    source_speed_c: ['1', 'Speed of a moving source as a fraction of c: above 1 it outruns its waves.'],
    probe_1_displacement: ['amplitude', 'The surface height under the first probe, in the sources\' units; empty with no probe on the water. A data rate of 30 or 60 Hz follows the wave itself; slower rates sample it.'],
    probe_2_displacement: ['amplitude', 'The same under the second probe; empty with fewer than two.'],
    y_cell: ['cells', 'Position along the detector line, in grid cells from the top.', 'm', 0.004],
    intensity: ['amplitude²', 'Time-averaged intensity ⟨u²⟩ at that cell: a running mean of u² over about 1.2 s.'],
  },
  dataNote: 'Positions are in grid cells: x to the right and y downward, from the top-left of the tank. One cell is 4 mm. Each row of the tracks is one cell of the detector line, so a sample writes a whole profile.',
  /* The tank, the detector line, the slits and the sources when a recording starts, in grid cells. */
  dataContext() {
    return {
      facts: [['Grid', `${this.Nx} × ${this.Ny} cells (${(this.Nx * 0.004).toFixed(2)} × ${(this.Ny * 0.004).toFixed(2)} m)`], ['Detector line', `x = ${this.detectorX()} cells`],
        ['Slits', this.slits ? `a barrier at x = ${this.slits.x} cells, slits ${this.slits.d} cells apart` : 'none'], ['Absorbing edges', this.p.absorb ? 'on' : 'off'],
        ['Wave speed c', `${this.p.c} cells/s`], ['Frequency', `${this.p.f} Hz`]],
      tables: [{ title: 'Sources at the start', note: 'A line source spans the tank\'s height at its x. Phases in radians; a source placed with Random on, or by the Beats scene, runs at its own share of the frequency (fm).',
        head: ['source_id', 'Type', 'x (cells)', 'y (cells)', 'Phase', 'fm'], rows: this.sources.map(q => [q.id, q.type, q.x, q.type === 'line' ? '' : q.y, q.phase || 0, q.fm ?? 1]) },
      ...(this.probes.length ? [{ title: 'Probes at the start', note: 'The probe_1 and probe_2 columns read the first two, in this order.', head: ['probe_id', 'x (cells)', 'y (cells)'], rows: this.probes.map(q => [q.id, q.x, q.y]) }] : [])],
    };
  },
  dataRow() {
    let m = 0; const u = this.u; for (let i = 0; i < u.length; i += 5) { const v = Math.abs(u[i]); if (v > m) m = v; }
    const d = this.detector();
    const pr = k => (this.probes[k] ? this.uAt(this.probes[k].x, this.probes[k].y) : NaN);
    return [this.t, this.sources.length, m, d.mean, d.peak, this.p.c, this.p.f, this.p.phaseStep, this.p.srcSpeed, pr(0), pr(1)];
  },
  trackLabel: 'Detector profile',
  trackColumns: ['t_s', 'y_cell', 'intensity'],
  trackRows(out) { const xd = this.detectorX(); for (let y = 0; y < this.Ny; y++) out.push([this.t, y, this.inten[y * this.Nx + xd]]); },
});
