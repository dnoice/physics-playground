/*
✒ Metadata
    - Title: Fields Lab (digiSpace Edition - v2.30)
    - File Name: fields.js
    - Relative Path: js/labs/fields.js
    - Artifact Type: javascript
    - Version: 2.30.0
    - Date: 12/04/2026
    - Update: Friday, December 4, 2026
    - Author: Dennis 'dendogg' Smaltz
    - A.I. Acknowledgement: Anthropic - Claude Opus 5.5
    - Signature: ︻デ═─── ✦ ✦ ✦ | Aim Twice, Shoot Once!

✒ Changelog:
    - 2.30.0 (12/04/2026) [dendogg + Anthropic - Claude Opus 5.5] — The
      Path tool's ∫E·dl beside V(A) − V(B), the grounded plate with its
      image charge, the mass spectrometer behind a velocity selector, three
      Math checks, the path as an object, and every scene's own settings.
    - 2.27.0 (12/04/2026) [dendogg + Anthropic - Claude Fable 5.2] — On
      Dennis's call for math that is easier to scan: the E×B drift card
      carries math rows.
    - 2.21.1 (12/03/2026) [dendogg + Anthropic - Claude Opus 5.5] — On
      Dennis's call for shorter tooltips: the Random dice's tip, the
      Random switch's full name and the note on new charges are shorter.
    Earlier entries: see CHANGELOG.md

✒ Description:
    Point charges add their fields by superposition; charged test particles
    move through them and through a uniform electric field and a magnetic
    field under the Lorentz force, advanced with the Boris pusher.

✒ Key Features:
    - Potential map, equipotentials by marching squares, field lines with
      direction arrows, and an optional vector grid.
    - Eight scenes: dipole, quadrupole, parallel plates with a beam,
      cyclotron motion, E × B drift, grad-B drift, a charge before a
      grounded plate, and a mass spectrometer behind a velocity selector.
    - Tools: add +, add −, move, launch, probe, path and erase; a click
      places a charge of the chosen size, and a click on a charge changes it
      by one unit.
    - Path: a drawn path's ∫E·dl, by three-point Gauss–Legendre on short
      steps, beside the fall in potential V(A) − V(B) between its ends.
    - Grounded plate: an image charge keeps the plate at V = 0 and the
      field square to it; the Move tool slides it, in 2D and in 3D.
    - Random: 1 to 4 units for each charge placed, and a random charge-to-mass
      ratio and sign for each particle launched.
    - Energy chart of the ringed particle (kinetic, potential, total) and
      readouts for the probe, cyclotron period and drift speed.
    - Rewind, datasets, particle tracks and saved states like every other lab.

✒ Other Important Information:
    - Dependencies: none beyond the modules it imports
    - Compatible platforms: Evergreen browsers with ES modules, import maps
      and container queries (Chrome and Edge 105+, Firefox 110+, Safari
      16.4+)
---------
*/
import { chartFrame, chartMessage, drawSeries, seriesRange } from '../core/chart.js';
import { genericState } from '../core/codec.js';
import { RAMP_WAVE, THEME } from '../core/color.js';
import { brushRing, drawSphere, zoomOf } from '../core/draw.js';
import { Series } from '../core/series.js';
import { PX_M, fmtQ, sig, unitOf, unitSystem } from '../core/units.js';
import { TAU, clamp, coarsePointer, fmtSI, pct, reduceMotion } from '../core/util.js';
import { announce, canvas } from '../shell/state.js';
import { toScreen } from '../shell/camera.js';
import { PICK_PX, pickFrame } from '../shell/stage.js';

/* ================================================================== */
/*  Lab 7 · Fields & charges                                           */
/* ================================================================== */
/* Fixed source charges make an electrostatic field by superposition;
   charged test particles move through it, and through a uniform electric
   field E₀ and a magnetic field B along the screen normal, under the
   Lorentz force. The particles are advanced with the Boris pusher, which
   rotates the velocity exactly in B, so a magnetic field never changes a
   particle's speed. Test particles feel the field but do not make one. */
export const FIELD_P_CAP = 320;
export const FIELD_Q_CAP = 32;
export const FIELD_TRAIL = 160;
const TR = FIELD_TRAIL;         // trail points per particle
const CELL = 4;                 // potential-map cell size, px
const K0 = 5e5;                 // Coulomb constant at strength 1, px³/s² per unit charge
const SOFT = 6;                 // softening length ε, px
const RELIEF = 0.85;            // tallest rise of the 3D potential relief, scene units, before a short stage scales it
const KNEE = 2.2;               // potential at half the relief height, in units of Vscale
const BAR3 = 0.13;              // thickness of a 3D plate, scene units
const RAMP_N = RAMP_WAVE.rgb.length / 3;
const PATH_STEP = 1.5;          // longest sub-step of a path's integral, px
const PATH_GAP = 6;             // spacing of a drawn path's points, px
const PATH_MAX = 400;           // points in one path
const PATH_SNAP = 14;           // an end this near the start, or an end of the last path, lands on it, px
const PATH_LOG = 8;             // finished paths kept
const LANDS = 60;               // ion landings kept on the detector
/* Three-point Gauss–Legendre on each sub-step: it never samples the ends, where the field may jump at a plate. */
const GL_X = [-Math.sqrt(0.6), 0, Math.sqrt(0.6)], GL_W = [5 / 9, 8 / 9, 5 / 9];
/* Field readings round to zero below a millionth of their natural scale, so a
   point of exact symmetry reads 0 rather than a rounding residue like 9e-13. */
const fmtField = (v, scale) => (Math.abs(v) < 1e-6 * scale ? '0' : fmtSI(v));

export const fields = {
  id: 'fields', name: 'Fields', title: 'Electric and magnetic fields',
  zoomRange: [0.5, 10],
  rig3: { plane: 'floor', yaw: 0.4, pitch: 0.86, fit: 1.52, height: 1.3, pitchMin: 0.16, target: [0, -0.62, 0.08] },
  eq: 'F = q(E + v × B)',
  eqTex: '\\mathbf F = q\\,(\\mathbf E + \\mathbf v \\times \\mathbf B)',
  aria: 'Field simulation: point charges, their electric field and charged particles moving through it',
  blurb: 'Point charges add their fields by superposition. The colour map is the electric potential, the thin rings are equipotentials, and the field lines run from positive to negative charge, always crossing the rings at right angles. Launch charged particles to watch the Lorentz force bend them; add a magnetic field to make them circle and drift.',
  interact: [
    '<b>Add +</b> and <b>Add −</b> place a source charge; click an existing charge to add or remove one unit. Keep dragging to position it.',
    '<b>Move</b> drags charges around, and clicking a particle charts its energy. <b>Launch</b>: press and drag to fire a test particle; the arrow is its starting velocity.',
    '<b>Probe</b> pins a field meter that reads |E| and the potential V. <b>Erase</b> brushes away charges and particles.',
    '<b>Path</b> (A): drag a path and the lab adds up the field along it, ∫E·dl, beside the fall in potential from its start A to its end B. End where you began to close a loop. Start or end on the last path\'s end and the two share it, so two roads between the same points can be compared.',
    'Set the size of new charges under Controls, or turn on <b>Random</b>, under the tools: each charge gets 1 to 4 units, and each particle launched a random charge-to-mass ratio and sign.',
  ],
  dock: { key: 'tool', label: 'Pointer tool', options: [
    { id: 'plus', label: 'Add +', key: 'p', icon: 'plus', hint: 'Click to place a positive charge · click a charge to add one unit' },
    { id: 'minus', label: 'Add −', key: 'n', icon: 'minus', hint: 'Click to place a negative charge · click a charge to remove one unit' },
    { id: 'move', label: 'Move', key: 'g', icon: 'move', hint: 'Drag a charge to move it · click a particle to chart its energy' },
    { id: 'launch', label: 'Launch', key: 'l', icon: 'launch', hint: 'Press and drag to fire a test particle · a click releases one at rest' },
    { id: 'probe', label: 'Probe', key: 'i', icon: 'probe', hint: 'Click or drag to place the field meter' },
    { id: 'path', label: 'Path', key: 'a', icon: 'path', hint: 'Drag a path to add up E·dl along it · end where you began to close a loop · start or end on the last path\'s end to share it' },
    { id: 'erase', label: 'Erase', key: 'x', icon: 'erase', hint: 'Brush over charges and particles to remove them' },
  ] },
  get hint3() { return this.plate ? 'drag the grounded plate with any tool' : ''; },
  // Lengths share the mechanical labs' pixel. With q/m read as C/kg, a field that accelerates one C/kg by 1 m/s² is
  // 1 N/C, and B, which turns a velocity into an acceleration per C/kg, is already in tesla.
  units: { len: 'px', m: PX_M }, scaleNote: 'In Fields one pixel is 1.09 cm, as in the mechanical labs. Charge-to-mass ratios read as C/kg, so E is in N/C and B in tesla; source charges stay in simulation units, and the app shows potentials in them too (a dataset gives their factor to volts).',
  p: { tool: 'plus', k: 1, B: 0, gradB: 0, E0: 0, qm: 1, sign: 1, v0: 120, beam: false, map: true, equip: true, lines: true, vectors: false, trails: true, qNew: 1, rand: false },
  random: { key: 'rand', label: 'Random charges and particles', tip: 'Random charges and particles: random sizes, |q|/m and signs' },
  presetId: 'dipole',
  // Every scene sets each field, the beam and what new particles are, so it starts right whatever ran before.
  presets: [
    { id: 'dipole', label: 'Dipole', params: { B: 0, gradB: 0, E0: 0, beam: false, k: 1, sign: 1, v0: 120, qm: 1 } },
    { id: 'quad', label: 'Quadrupole', params: { B: 0, gradB: 0, E0: 0, beam: false, k: 1, sign: 1, v0: 120, qm: 1 } },
    { id: 'plates', label: 'Parallel plates', params: { B: 0, gradB: 0, E0: 0, beam: true, k: 0.6, sign: -1, v0: 150, qm: 1 } },
    { id: 'cyclotron', label: 'Cyclotron motion', params: { B: 1.5, gradB: 0, E0: 0, beam: false, k: 1, sign: 1, v0: 120, qm: 1 } },
    { id: 'exb', label: 'E × B drift', params: { B: 1.5, gradB: 0, E0: 60, beam: false, k: 1, sign: 1, v0: 120, qm: 1 } },
    { id: 'gradb', label: 'Grad-B drift', params: { B: 1.5, gradB: 0.8, E0: 0, beam: false, k: 1, sign: 1, v0: 120, qm: 1 } },
    { id: 'plate', label: 'Grounded plate', params: { B: 0, gradB: 0, E0: 0, beam: false, k: 1, sign: 1, v0: 120, qm: 1 } },
    { id: 'spectro', label: 'Mass spectrometer', params: { B: 1, gradB: 0, E0: 100, beam: true, k: 1, sign: 1, v0: 100, qm: 1 } },
  ],
  groups: [
    { id: 'forces', label: 'Forces', icon: 'balance' },
    { id: 'spawn', label: 'New charges and particles', icon: 'add_circle' },
    { id: 'display', label: 'Display', icon: 'visibility' },
  ],
  controls: [
    { type: 'range', key: 'k', label: 'Charge strength k', min: 0.1, max: 3, step: 0.05, fmt: v => v.toFixed(2) + '×', group: 'forces' },
    { type: 'range', key: 'B', label: 'Magnetic field B', min: -3, max: 3, step: 0.05, fmt: v => (v === 0 ? '0' : (v > 0 ? '⊗ ' : '⊙ ') + Math.abs(v).toFixed(2) + (unitSystem() === 'sim' ? '' : ' T')), note: '⊗ points into the screen, ⊙ out of it.', group: 'forces' },
    { type: 'range', key: 'gradB', label: 'B gradient (down the screen)', min: 0, max: 0.9, step: 0.05, fmt: v => '±' + Math.round(v * 100) + '%', group: 'forces' },
    { type: 'range', key: 'E0', label: 'Uniform field E₀ (down)', min: -150, max: 150, step: 5, qty: 'efield', group: 'forces' },
    { type: 'range', key: 'qNew', label: 'Size of new charges', min: 1, max: 5, step: 1, fmt: v => `${v} unit${v > 1 ? 's' : ''}`, note: 'Add + and Add − place charges this large; a click on a charge adds or takes one.', group: 'spawn' },
    { type: 'range', key: 'qm', label: 'Charge-to-mass |q|/m of new particles', short: 'Charge-to-mass |q|/m', min: 0.2, max: 4, step: 0.1, fmt: v => v.toFixed(1) + (unitSystem() === 'sim' ? '' : ' C/kg'), group: 'spawn' },
    { type: 'seg', key: 'sign', label: 'Sign of new particles', options: [[1, '+ positive'], [-1, '− negative']], group: 'spawn' },
    { type: 'range', key: 'v0', label: 'Beam speed', min: 20, max: 400, step: 5, qty: 'speed', group: 'spawn' },
    { type: 'toggle', key: 'beam', label: 'Fire a beam from the left edge', group: 'spawn', short: 'Beam from the left' },
    { type: 'toggle', key: 'rand', label: 'Random charges and particles: a random size, |q|/m and sign for each', short: 'Random sizes and charges', group: 'spawn' },
    { type: 'toggle', key: 'map', label: 'Show potential map', group: 'display', short: 'Potential map' },
    { type: 'toggle', key: 'equip', label: 'Show equipotentials', group: 'display', short: 'Equipotentials' },
    { type: 'toggle', key: 'lines', label: 'Show field lines', group: 'display', short: 'Field lines' },
    { type: 'toggle', key: 'vectors', label: 'Show field vectors', group: 'display', short: 'Field vectors' },
    { type: 'toggle', key: 'trails', label: 'Show particle trails', group: 'display', short: 'Particle trails' },
  ],
  actions: [
    { label: 'Clear particles', run() { fields.clearParticles(); } },
    { label: 'Clear charges', run() { fields.charges.length = 0; fields.dirty = true; fields.probeRead(); fields.retrack(); } },
    { label: 'Clear the path', run() { fields.clearPath(); } },
  ],
  /* source charges */
  charges: [], nextId: 1, dirty: true,
  /* test particles (struct of arrays) */
  n: 0, pid: new Int32Array(FIELD_P_CAP), x: new Float64Array(FIELD_P_CAP), y: new Float64Array(FIELD_P_CAP),
  vx: new Float64Array(FIELD_P_CAP), vy: new Float64Array(FIELD_P_CAP), qm: new Float64Array(FIELD_P_CAP),
  trail: new Float32Array(FIELD_P_CAP * TR * 2), th: new Int32Array(FIELD_P_CAP), tn: new Int32Array(FIELD_P_CAP), trailClock: 0,
  absorbed: 0, escaped: 0, beamClock: 0, nextPid: 1,
  /* tracked particle and its energy history */
  track: -1, E0track: NaN, sampleClock: 0,
  series: { ke: new Series(900), pe: new Series(900), et: new Series(900) },
  /* derived field geometry, rebuilt when sources change */
  gw: 0, gh: 0, V: null, map: null, mapCtx: null, img: null, contours: null, zero: null, flines: [],
  /* the same grid as a relief for the 3D scene: height, rows of charges standing in for plates, a revision to watch */
  H3: null, geoRev: 0, runs: [], runOf: new Map(), relief3: 1, reliefH: RELIEF, clock3: 0, bar3: BAR3,
  probe: null, probeVal: null, w: 800, h: 600, drag: null, brush: null, aim: null,
  /* The scenes' own apparatus: a grounded plate standing at x (Grounded plate), and a velocity selector, plates
     either side of yc from x0 to x1 with an exit slit, ahead of a detector along x = x1 (Mass spectrometer). */
  plate: null, vsel: null, lands: [], landed: 0, selStruck: 0, beamN: 0,
  dt() { return 1 / 240; }, maxSteps: 48,

  /* ---------- fields ---------- */
  K() { return K0 * this.p.k; },
  Bz(y) { const B = this.p.B; return B === 0 ? 0 : B * (1 + this.p.gradB * (y - this.h / 2) / (this.h / 2)); },
  inSel(x, y) { const S = this.vsel; return !!S && x >= S.x0 && x <= S.x1 && y >= S.yc - S.half && y <= S.yc + S.half; },
  /* The uniform field where it acts: everywhere, or only between the selector's plates, and nowhere with the
     grounded plate, which would have to bend it. */
  E0at(x, y) { return this.plate ? 0 : this.vsel ? (this.inSel(x, y) ? this.p.E0 : 0) : this.p.E0; },
  /* Electric field at (x, y), written into out[0], out[1]. A grounded plate adds each charge's image, the same
     charge reversed as far behind the plate as the charge is in front; behind it, in the metal, there is no field. */
  E(x, y, out) {
    const P = this.plate;
    if (P && x >= P.x) { out[0] = 0; out[1] = 0; return out; }
    let ex = 0, ey = this.E0at(x, y);
    const K = this.K(), Q = this.charges, e2 = SOFT * SOFT;
    for (let i = 0; i < Q.length; i++) {
      const c = Q[i], dx = x - c.x, dy = y - c.y, r2 = dx * dx + dy * dy + e2, f = K * c.q / (r2 * Math.sqrt(r2));
      ex += f * dx; ey += f * dy;
    }
    if (P) for (let i = 0; i < Q.length; i++) {
      const c = Q[i], dx = x - (2 * P.x - c.x), dy = y - c.y, r2 = dx * dx + dy * dy + e2, f = -K * c.q / (r2 * Math.sqrt(r2));
      ex += f * dx; ey += f * dy;
    }
    out[0] = ex; out[1] = ey; return out;
  },
  /* Electric potential, zero at the stage centre for the uniform part, or at the selector's middle line; zero on and
     behind a grounded plate. The selector's ideal field stops dead at its edges, so outside it the potential is 0. */
  Vat(x, y) {
    const P = this.plate, S = this.vsel;
    if (P && x >= P.x) return 0;
    let v = P ? 0 : S ? (this.inSel(x, y) ? -this.p.E0 * (y - S.yc) : 0) : -this.p.E0 * (y - this.h / 2);
    const K = this.K(), Q = this.charges, e2 = SOFT * SOFT;
    for (let i = 0; i < Q.length; i++) { const c = Q[i]; v += K * c.q / Math.sqrt((x - c.x) ** 2 + (y - c.y) ** 2 + e2); }
    if (P) for (let i = 0; i < Q.length; i++) { const c = Q[i]; v -= K * c.q / Math.sqrt((x - 2 * P.x + c.x) ** 2 + (y - c.y) ** 2 + e2); }
    return v;
  },
  /* The field of the images alone at a charge: the plate's pull on it, per unit of its charge. */
  imageField(c) {
    const P = this.plate; if (!P) return NaN;
    const K = this.K(), e2 = SOFT * SOFT; let ex = 0, ey = 0;
    for (const o of this.charges) {
      const dx = c.x - (2 * P.x - o.x), dy = c.y - o.y, r2 = dx * dx + dy * dy + e2, f = -K * o.q / (r2 * Math.sqrt(r2));
      ex += f * dx; ey += f * dy;
    }
    return Math.hypot(ex, ey);
  },
  /* How far a charge may come up to the plate: its own radius and a little. */
  plateMax(c) { return this.plate.x - this.chargeR(c) - 2; },
  /* Where the beam starts: the left edge, or the selector's entrance. */
  beamAt() { const S = this.vsel; return S ? { x: S.x0 + 2, y: S.yc } : { x: 6, y: this.h / 2 }; },
  Vscale() { return this.K() / 70; },
  chargeR(c) { return 9 + 2.2 * Math.min(5, Math.abs(c.q)); },
  /* The size of the next charge placed, in units. With Random on it is drawn ahead, so the 3D preview ring shows it. */
  pendQ: null,
  nextQ() {
    if (!this.p.rand) return this.p.qNew;
    if (this.pendQ == null) this.pendQ = 1 + Math.floor(Math.random() * 4);
    return this.pendQ;
  },

  /* ---------- scene building ---------- */
  addCharge(x, y, q) {
    if (this.charges.length >= FIELD_Q_CAP) { announce(`Charge limit reached (${FIELD_Q_CAP}).`); return null; }
    const c = { id: this.nextId++, x: clamp(x, 0, this.w), y: clamp(y, 0, this.h), q };
    if (this.plate) c.x = Math.min(c.x, this.plateMax(c));
    this.charges.push(c); this.dirty = true; return c;
  },
  addParticle(x, y, vx, vy, qm) {
    if (this.n >= FIELD_P_CAP) return -1;
    const i = this.n++;
    this.pid[i] = this.nextPid++; this.x[i] = x; this.y[i] = y; this.vx[i] = vx; this.vy[i] = vy; this.qm[i] = qm; this.th[i] = 0; this.tn[i] = 0;
    return i;
  },
  removeParticle(i) {
    const last = --this.n;
    if (this.pid[i] === this.track) this.track = -1;
    if (i === last) return;
    this.pid[i] = this.pid[last]; this.x[i] = this.x[last]; this.y[i] = this.y[last]; this.vx[i] = this.vx[last]; this.vy[i] = this.vy[last]; this.qm[i] = this.qm[last];
    this.th[i] = this.th[last]; this.tn[i] = this.tn[last];
    this.trail.copyWithin(i * TR * 2, last * TR * 2, (last + 1) * TR * 2);
  },
  clearParticles() { this.n = 0; this.track = -1; this.absorbed = 0; this.escaped = 0; this.lands = []; this.landed = 0; this.selStruck = 0; for (const s of Object.values(this.series)) s.clear(); },
  indexOf(pid) { for (let i = 0; i < this.n; i++) if (this.pid[i] === pid) return i; return -1; },
  setTrack(pid) {
    this.track = pid; for (const s of Object.values(this.series)) s.clear();
    const i = this.indexOf(pid); this.E0track = i >= 0 ? this.energyOf(i).et : NaN; this.sampleClock = 0;
  },
  /* ---------- the selection contract (ARCHITECTURE.md): the charted particle, once the user has picked it ---------- */
  // The path is 'path', held apart from the charted particle, which keeps charting while the path is inspected.
  picked: false, pathPicked: false,
  selectedId() { return this.pathPicked && this.path ? 'path' : this.picked && this.indexOf(this.track) >= 0 ? this.track : null; },
  select(id) {
    if (id == null) { this.picked = false; this.pathPicked = false; return true; }
    if (id === 'path') { if (!this.path) return false; this.pathPicked = true; this.picked = false; return true; }
    if (this.indexOf(id) < 0) return false;
    if (this.track !== id) this.setTrack(id);
    this.picked = true; this.pathPicked = false; return true;
  },
  pick(s) {
    const f = pickFrame(this, s); if (!f) return null;
    const i = this.hitParticle(f.p, PICK_PX * f.k); if (i >= 0) return this.pid[i];
    return this.hitPath(f.p, PICK_PX * f.k) ? 'path' : null;
  },
  objectsName: 'Particles and path',
  objectsEmpty: 'No test particles. Fire one with the Launch tool.',
  objectCols: [
    { label: 'q/m', unit: () => 'C/kg', text: v => (Number.isFinite(v) ? v.toFixed(2) : '—') },
    { label: 'Speed', unit: () => unitOf(fields, 'speed')[1], text: v => (Number.isFinite(v) ? sig(v * unitOf(fields, 'speed')[0]) : '—') },
    { label: 'Kinetic E', unit: () => 'per mass', text: v => (Number.isFinite(v) ? fmtSI(v) : '—') },
  ],
  objects() {
    const out = [];
    for (let i = 0; i < this.n; i++) out.push({ id: this.pid[i], name: `Particle ${this.pid[i]}`, kind: this.qm[i] > 0 ? 'Positive' : 'Negative', v: [this.qm[i], Math.hypot(this.vx[i], this.vy[i]), 0.5 * (this.vx[i] ** 2 + this.vy[i] ** 2)] });
    out.sort((a, b) => a.id - b.id);
    // The path is an object too, with no charge or speed of its own.
    if (this.path) out.push({ id: 'path', name: 'Path', kind: this.path.closed ? 'Closed loop' : 'Open path', v: [NaN, NaN, NaN] });
    return out;
  },
  inspect() {
    if (this.pathPicked && this.path) return this.pathCard();
    const i = this.picked ? this.indexOf(this.track) : -1; if (i < 0) return null;
    const en = this.energyOf(i), q = this.qm[i], B = this.p.B;
    return { id: `particle-${this.track}`, kicker: `Particle ${this.track}`, focus: 'Kinetic energy per mass', title: q > 0 ? 'Positive charge' : 'Negative charge', color: q > 0 ? '#f2a541' : '#5fd0df', rows: [['Charge-to-mass ratio', q.toFixed(2), 'q/m. Its sign is the sign of the charge.'], ['Speed across the bench', fmtQ(this, 'speed', Math.hypot(this.vx[i], this.vy[i])), 'How fast it moves over the bench.'], ['Kinetic energy per mass', fmtSI(en.ke), 'Energy of motion, per unit mass.'], ['Potential energy per mass', fmtSI(en.pe), 'Energy from its place in the electric field, per unit mass.'], ['Total energy per mass', fmtSI(en.et), 'The sum, which a magnetic field never changes.'], ['Circle radius in B', B ? fmtQ(this, 'len', Math.hypot(this.vx[i], this.vy[i]) / Math.abs(q * B)) : 'no field', 'The Larmor radius of the circle a magnetic field bends it into.']], actions: [] };
  },
  /* The director's areas of interest (js/shell/director.js), in stage pixels: the tracked particle, framed round the
     circle a magnetic field bends it into (centred on its guiding centre, which drifts slowly while the particle
     whirls), then the swarm of test particles and the charges that drive them. */
  interest() {
    const out = [], n = this.n, i = this.indexOf(this.track), C = this.charges;
    const spread = (len, at) => { let x = 0, y = 0, r = 0; for (let k = 0; k < len; k++) { const p = at(k); x += p[0] / len; y += p[1] / len; } for (let k = 0; k < len; k++) { const p = at(k); r = Math.max(r, Math.hypot(p[0] - x, p[1] - y)); } return { x, y, r }; };
    if (i >= 0) {
      // The Boris step turns v by qm·B·(vy, −vx), so the centre of the circle lies (vy, −vx) / (qm·B) away.
      const vx = this.vx[i], vy = this.vy[i], v = Math.hypot(vx, vy), qB = this.qm[i] * this.Bz(this.y[i]), turns = Math.abs(qB) > 1e-9 && v / Math.abs(qB) < Math.max(this.w, this.h);
      out.push({ x: clamp(this.x[i] + (turns ? vy / qB : 0), 0, this.w), y: clamp(this.y[i] - (turns ? vx / qB : 0), 0, this.h), r: Math.max(40, turns ? v / Math.abs(qB) * 1.6 : v * 0.8), w: 0.7, key: `p:${this.track}`, label: 'The tracked particle' });
    }
    if (n > 2) { const c = spread(n, k => [this.x[k], this.y[k]]); out.push({ x: c.x, y: c.y, r: Math.max(c.r * 1.2, 60), w: 0.35, key: 'swarm', label: 'The particles' }); }
    if (C.length) { const c = spread(C.length, k => [C[k].x, C[k].y]); out.push({ x: c.x, y: c.y, r: Math.max(c.r * 1.3, 80), w: 0.3, key: 'charges', label: C.length > 1 ? 'The charges' : 'The charge' }); }
    const P = this.path;
    if (P) { const pts = P.pts, c = spread(pts.length / 2, k => [pts[k * 2], pts[k * 2 + 1]]); out.push({ x: c.x, y: c.y, r: Math.max(c.r * 1.2, 50), w: this.pathPicked ? 0.6 : 0.3, key: 'path', label: 'The path' }); }
    const S = this.vsel;
    if (S) out.push({ x: (S.x0 + S.x1) / 2 + 0.15 * (S.x1 - S.x0), y: S.yc - 0.25 * (S.x1 - S.x0), r: 0.6 * (S.x1 - S.x0), w: 0.35, key: 'spectro', label: 'The selector and the detector' });
    return out;
  },
  /* The head-up display: its readings, and a particle in stage pixels, riding the field's relief in 3D. */
  hud: [['Probe |E|', 'PROBE |E|'], ['Probe potential V', 'PROBE V'], ['Test particles', 'PARTICLES'], ['E × B drift speed E/B', 'DRIFT E/B']],
  spot(id, three) {
    // The path is marked at its start, A.
    const on = id === 'path' && this.path, i = id == null || on ? -1 : this.indexOf(id); if (i < 0 && !on) return null;
    const x = on ? this.path.pts[0] : this.x[i], y = on ? this.path.pts[1] : this.y[i];
    if (three) { const s = this.project3(x, y, this.lift3(x, y) + 0.04); return s && { x: s.x, y: s.y, r: 7 }; }
    const s = toScreen(this, x, y); return { x: s.x, y: s.y, r: 6 };
  },
  inspectHint: 'Click a test particle with Move (G) or with Select (Q) to chart and inspect it here.',
  /* Any change to the sources moves the potential under the charted particle, so its energy count restarts. */
  retrack() { if (this.indexOf(this.track) >= 0) this.setTrack(this.track); },
  energyOf(i) { const ke = 0.5 * (this.vx[i] ** 2 + this.vy[i] ** 2), pe = this.qm[i] * this.Vat(this.x[i], this.y[i]); return { ke, pe, et: ke + pe }; },
  build(preset, w, h) {
    this.w = w; this.h = h; this.charges.length = 0; this.clearParticles();
    this.drag = null; this.brush = null; this.aim = null; this.beamClock = 0; this.beamN = 0;
    this.plate = null; this.vsel = null; this.lands = []; this.landed = 0; this.selStruck = 0; this.plateGrip = null; this.plateHot = false;
    this.path = null; this.pathPrev = null; this.pathLog = []; this.pathPicked = false; this.pathKey = '';
    const cx = w / 2, cy = h / 2, s = Math.min(w, h);
    const qm = this.p.qm;
    if (preset === 'dipole') { this.addCharge(cx - 0.24 * s, cy, 2); this.addCharge(cx + 0.24 * s, cy, -2); this.probe = { x: cx, y: cy - 0.22 * s }; }
    else if (preset === 'quad') {
      const d = 0.2 * s; this.addCharge(cx - d, cy - d, 1); this.addCharge(cx + d, cy - d, -1); this.addCharge(cx + d, cy + d, 1); this.addCharge(cx - d, cy + d, -1);
      this.probe = { x: cx, y: cy };
    } else if (preset === 'plates') {
      const n = 14, x0 = w * 0.3, x1 = w * 0.86, gap = h * 0.2;
      for (let k = 0; k < n; k++) { const x = x0 + (x1 - x0) * k / (n - 1); this.addCharge(x, cy - gap, -1); this.addCharge(x, cy + gap, 1); }
      this.probe = { x: (x0 + x1) / 2, y: cy };
    } else if (preset === 'cyclotron') {
      this.probe = null;
      [[0.3, 50, 1], [0.3, 100, 1], [0.3, 150, 1], [0.7, 70, -1], [0.7, 130, -1]].forEach(([fx, v, sg]) => this.addParticle(w * fx, cy + sg * v / (qm * this.p.B), v, 0, sg * qm));
    } else if (preset === 'exb') {
      this.probe = null;
      for (let k = 0; k < 3; k++) { this.addParticle(w * 0.12, h * (0.25 + 0.25 * k), 0, 0, qm); this.addParticle(w * 0.12 + 40, h * (0.25 + 0.25 * k) + 20, 0, 0, -qm); }
    } else if (preset === 'gradb') {
      this.probe = null;
      // Start each particle one Larmor radius off the midline so its orbit is centred there;
      // positive charges then drift left and negative charges right.
      const v = 110, r = v / (qm * this.p.B);
      this.addParticle(w * 0.7, cy + r, v, 0, qm); this.addParticle(w * 0.3, cy - r, v, 0, -qm);
    } else if (preset === 'plate') {
      // One charge a fifth of the stage in front of a grounded plate; the probe on the plate's face, off to one side.
      const xp = Math.round(w * 0.64), d = Math.min(0.22 * s, xp * 0.5);
      this.plate = { x: xp };
      this.addCharge(xp - d, cy, 2);
      this.probe = { x: xp - 1, y: cy - 0.6 * d };
    } else if (preset === 'spectro') {
      // The selector low on the left, its slit on the middle line; the detector runs up from its top plate, where the
      // ions come back down after half a circle in B.
      const x0 = w * 0.08, x1 = Math.max(x0 + 160, w * 0.42), half = clamp(h * 0.03, 12, 18);
      this.vsel = { x0, x1, yc: h * 0.78, half, slit: 1.5 };
      this.probe = null;
    }
    if (this.n) this.setTrack(this.pid[0]);
    this.dirty = true; this.probeRead();
  },
  onResize(w, h, ow, oh) {
    const sx = ow ? w / ow : 1, sy = oh ? h / oh : 1;
    for (const c of this.charges) { c.x *= sx; c.y *= sy; }
    for (let i = 0; i < this.n; i++) { this.x[i] *= sx; this.y[i] *= sy; this.tn[i] = 0; }
    if (this.probe) { this.probe.x *= sx; this.probe.y *= sy; }
    this.scaleKit(sx, sy);
    this.w = w; this.h = h; this.dirty = true; this.probeRead();
    // Rescaling moves the potential's zero, so restart the energy count.
    this.retrack();
  },
  /* The plate, the selector, the paths and the landings follow the stage when it is resized or a save is restored. */
  scaleKit(sx, sy) {
    if (this.plate) this.plate.x *= sx;
    const S = this.vsel; if (S) { S.x0 *= sx; S.x1 *= sx; S.yc *= sy; S.half *= sy; }
    for (const P of [this.path, this.pathPrev]) if (P) { for (let k = 0; k < P.pts.length; k += 2) { P.pts[k] *= sx; P.pts[k + 1] *= sy; } P.rev = ++this.pathSeq; }
    for (const L of this.lands) L.d *= sy;
  },
  worldRect() { return { w: this.w, h: this.h }; },
  onParam(key) {
    if (key === 'k' || key === 'E0') { this.dirty = true; this.probeRead(); }
    if (key === 'k' || key === 'E0' || key === 'B' || key === 'gradB') this.retrack();
  },
  enabled(key) {
    if (key === 'gradB' && this.p.B === 0) return 'Needs a magnetic field B.';
    if (key === 'gradB' && this.vsel) return 'The spectrometer sorts ions in a uniform field.';
    if (key === 'E0' && this.plate) return 'A field along the plate\'s face would drive charge through it until the field met it square, so E₀ is off with the grounded plate.';
    if (key === 'v0' && !this.p.beam) return 'Sets the speed of beam particles; turn the beam on.';
    if (key === 'equip' && !this.charges.length && this.p.E0 === 0) return 'Place a charge or set E₀ first.';
    if (key === 'qNew' && this.p.rand) return 'Random picks each charge\'s size.';
    return true;
  },

  /* ---------- dynamics: Boris pusher ---------- */
  step(dt) {
    const e = [0, 0], X = this.x, Y = this.y, VX = this.vx, VY = this.vy, QM = this.qm, Q = this.charges, w = this.w, h = this.h, m = 60;
    if (this.p.beam && (this.beamClock += dt) >= 0.35) {
      this.beamClock = 0;
      // Into the spectrometer the source fires two kinds of ion, q/m and 2q/m, each at three speeds round v₀, in turn.
      const sg = this.p.sign, at = this.beamAt(), k = this.beamN++, S = this.vsel;
      const v = S ? this.p.v0 * [1, 0.7, 1.3][k % 3] : this.p.v0, qm = S ? this.p.qm * (k % 2 ? 2 : 1) : this.p.qm;
      const i = this.addParticle(at.x, at.y, v, 0, sg * qm);
      if (i >= 0 && this.indexOf(this.track) < 0) this.setTrack(this.pid[i]);
    }
    const S = this.vsel, plate = this.plate;
    for (let i = this.n - 1; i >= 0; i--) {
      const qm = QM[i], hdt = 0.5 * dt * qm, x0 = X[i], y0 = Y[i];
      this.E(X[i], Y[i], e);
      let vx = VX[i] + hdt * e[0], vy = VY[i] + hdt * e[1];
      const t = hdt * this.Bz(Y[i]);
      if (t !== 0) {
        const s = 2 * t / (1 + t * t), px = vx + vy * t, py = vy - vx * t;
        vx += py * s; vy -= px * s;
      }
      vx += hdt * e[0]; vy += hdt * e[1];
      VX[i] = vx; VY[i] = vy; X[i] += vx * dt; Y[i] += vy * dt;
      let gone = X[i] < -m || X[i] > w + m || Y[i] < -m || Y[i] > h + m;
      if (gone) { this.escaped++; this.removeParticle(i); continue; }
      // The grounded plate takes whatever reaches it.
      if (plate && X[i] >= plate.x) { this.absorbed++; this.removeParticle(i); continue; }
      if (S && this.hitKit(i, x0, y0)) { this.absorbed++; this.removeParticle(i); continue; }
      for (let k = 0; k < Q.length; k++) {
        const c = Q[k];
        if (c.q * qm < 0 && (X[i] - c.x) ** 2 + (Y[i] - c.y) ** 2 < (this.chargeR(c) * 0.8) ** 2) { this.absorbed++; this.removeParticle(i); gone = true; break; }
      }
    }
  },
  /* Particle i's step from (x0, y0), across the spectrometer's walls: the selector's plates, the wall at its exit
     outside the slit, and the detector above the selector along the same line, which records where an ion coming
     back from its half circle strikes it. True when the particle is stopped. */
  hitKit(i, x0, y0) {
    const S = this.vsel, x1 = this.x[i], y1 = this.y[i], top = S.yc - S.half, bot = S.yc + S.half;
    for (const yw of [top, bot]) {
      if ((y0 - yw) * (y1 - yw) > 0 || y0 === y1) continue;
      const xc = x0 + (yw - y0) / (y1 - y0) * (x1 - x0);
      if (xc >= S.x0 && xc <= S.x1) { this.selStruck++; return true; }
    }
    if ((x0 - S.x1) * (x1 - S.x1) > 0 || x0 === x1) return false;
    const yc = y0 + (S.x1 - x0) / (x1 - x0) * (y1 - y0);
    if (yc >= top && yc <= bot) { if (Math.abs(yc - S.yc) > S.slit) { this.selStruck++; return true; } return false; }
    if (yc < top && yc >= 0) {
      if (x1 < x0) {
        this.landed++;
        this.lands.push({ d: S.yc - yc, qm: Math.abs(this.qm[i]), key: `${this.p.E0}|${this.p.B}`, t: this.t });
        if (this.lands.length > LANDS) this.lands.shift();
      }
      return true;
    }
    return false;
  },
  /* The ions on the detector, by charge-to-mass: how many, and the mean distance from the slit, for the fields set now. */
  detLines() {
    const key = `${this.p.E0}|${this.p.B}`, by = new Map();
    for (const L of this.lands) {
      if (L.key !== key) continue;
      const q = Math.round(L.qm * 100) / 100, r = by.get(q) || { qm: q, n: 0, sum: 0 };
      r.n++; r.sum += L.d; by.set(q, r);
    }
    return [...by.values()].map(r => ({ qm: r.qm, n: r.n, d: r.sum / r.n })).sort((a, b) => b.qm - a.qm);
  },
  after(simDt) {
    if (!simDt) return;
    if ((this.trailClock += simDt) >= 1 / 40) {
      this.trailClock = 0;
      for (let i = 0; i < this.n; i++) {
        const o = i * TR * 2, k = this.th[i];
        this.trail[o + k * 2] = this.x[i]; this.trail[o + k * 2 + 1] = this.y[i];
        this.th[i] = (k + 1) % TR; if (this.tn[i] < TR) this.tn[i]++;
      }
    }
    let i = this.indexOf(this.track);
    if (i < 0 && this.n) { this.setTrack(this.pid[this.n - 1]); i = this.n - 1; }
    if (i >= 0 && (this.sampleClock -= simDt) <= 0) {
      this.sampleClock = 1 / 20;
      const en = this.energyOf(i);
      this.series.ke.push(this.t, en.ke); this.series.pe.push(this.t, en.pe); this.series.et.push(this.t, en.et);
    }
    if (this.probe) this.probeRead();
  },
  probeRead() {
    if (!this.probe) { this.probeVal = null; return; }
    const e = this.E(this.probe.x, this.probe.y, [0, 0]);
    this.probeVal = { ex: e[0], ey: e[1], E: Math.hypot(e[0], e[1]), V: this.Vat(this.probe.x, this.probe.y), B: this.Bz(this.probe.y) };
  },

  /* ---------- derived geometry: potential map, equipotentials, field lines ---------- */
  rebuildGeometry() {
    this.dirty = false;
    // A short stage brings plates and charges closer than the relief is tall, and tall peaks would hide what stands behind them.
    this.reliefH = Math.min(RELIEF, 1.45 * Math.min(this.w, this.h) / Math.max(this.w, this.h));
    const gw = Math.max(2, Math.ceil(this.w / CELL) + 1), gh = Math.max(2, Math.ceil(this.h / CELL) + 1);
    if (gw !== this.gw || gh !== this.gh || !this.V) {
      this.gw = gw; this.gh = gh; this.V = new Float32Array(gw * gh);
      this.map = document.createElement('canvas'); this.map.width = gw; this.map.height = gh;
      this.mapCtx = this.map.getContext('2d'); this.img = this.mapCtx.createImageData(gw, gh);
      this.H3 = new Float32Array(gw * gh);
    }
    const V = this.V, H = this.H3, Vs = this.Vscale(), d = this.img.data, R = RAMP_WAVE.rgb, cw = this.w / (gw - 1), ch = this.h / (gh - 1);
    for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
      const v = this.Vat(i * cw, j * ch) / Vs, s = Math.tanh(v), k = j * gw + i;
      V[k] = s; H[k] = v / (KNEE + Math.abs(v));
      const r = clamp(Math.round((0.5 + 0.5 * s) * (RAMP_N - 1)), 0, RAMP_N - 1) * 3, o = k * 4;
      d[o] = R[r]; d[o + 1] = R[r + 1]; d[o + 2] = R[r + 2]; d[o + 3] = 255;
    }
    this.mapCtx.putImageData(this.img, 0, 0);
    this.contours = this.march([-0.875, -0.75, -0.625, -0.5, -0.375, -0.25, -0.125, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875], cw, ch);
    this.zero = this.march([0], cw, ch);
    this.traceLines();
    this.findRuns();
    this.geoRev++;
  },
  /* Marching squares over the compressed potential grid; returns segment endpoints. */
  march(levels, cw, ch) {
    const V = this.V, gw = this.gw, gh = this.gh, out = [];
    const lerp = (a, b, L) => (L - a) / ((b - a) || 1e-9);
    for (let j = 0; j < gh - 1; j++) for (let i = 0; i < gw - 1; i++) {
      const a = V[j * gw + i], b = V[j * gw + i + 1], c = V[(j + 1) * gw + i + 1], dd = V[(j + 1) * gw + i];
      const lo = Math.min(a, b, c, dd), hi = Math.max(a, b, c, dd);
      for (const L of levels) {
        if (L <= lo || L > hi) continue;
        const x0 = i * cw, y0 = j * ch, pts = [];
        if ((a < L) !== (b < L)) pts.push(x0 + cw * lerp(a, b, L), y0);
        if ((b < L) !== (c < L)) pts.push(x0 + cw, y0 + ch * lerp(b, c, L));
        if ((dd < L) !== (c < L)) pts.push(x0 + cw * lerp(dd, c, L), y0 + ch);
        if ((a < L) !== (dd < L)) pts.push(x0, y0 + ch * lerp(a, dd, L));
        if (pts.length === 4) out.push(...pts);
        else if (pts.length === 8) {
          const mid = (a + b + c + dd) / 4;
          if ((mid < L) === (a < L)) out.push(pts[0], pts[1], pts[2], pts[3], pts[4], pts[5], pts[6], pts[7]);
          else out.push(pts[0], pts[1], pts[6], pts[7], pts[2], pts[3], pts[4], pts[5]);
        }
      }
    }
    return new Float32Array(out);
  },
  /* Field lines by midpoint integration along the unit field direction. */
  traceLines() {
    const Q = this.charges, lines = [], e = [0, 0], w = this.w, h = this.h, ds = 3;
    let qp = 0, qn = 0; for (const c of Q) { if (c.q > 0) qp += c.q; else qn -= c.q; }
    const dir = qp >= qn ? 1 : -1, seeds = [];
    for (const c of Q) {
      if (Math.sign(c.q) !== dir) continue;
      const nl = Math.min(24, 6 * Math.abs(c.q)), r0 = this.chargeR(c) + 2;
      for (let k = 0; k < nl; k++) { const a = (k + 0.5) / nl * TAU; seeds.push([c.x + r0 * Math.cos(a), c.y + r0 * Math.sin(a), dir]); }
    }
    const S = this.vsel;
    if (this.p.E0 !== 0 && S) {
      // Between the selector's plates only, from the plate the field leaves.
      const y = this.p.E0 > 0 ? S.yc - S.half + 1 : S.yc + S.half - 1;
      for (let x = S.x0 + 12; x < S.x1 - 4; x += 28) seeds.push([x, y, 1]);
    } else if (this.p.E0 !== 0 && !this.plate) {
      const y = this.p.E0 > 0 ? 2 : h - 2, sp = clamp(4800 / Math.abs(this.p.E0), 36, 140);
      for (let x = sp / 2; x < w; x += sp) seeds.push([x, y, 1]);
    }
    const unit = (x, y, sg) => { this.E(x, y, e); const m = Math.hypot(e[0], e[1]) || 1e-12; return [sg * e[0] / m, sg * e[1] / m, m]; };
    for (const [sx, sy, sg] of seeds) {
      const pts = [sx, sy]; let x = sx, y = sy;
      for (let it = 0; it < 1400; it++) {
        const [ux, uy, m] = unit(x, y, sg); if (m < 1e-6) break;
        const [mx, my] = unit(x + ux * ds * 0.5, y + uy * ds * 0.5, sg);
        x += mx * ds; y += my * ds; pts.push(x, y);
        if (x < -20 || x > w + 20 || y < -20 || y > h + 20) break;
        let sink = false;
        for (const c of Q) if (Math.sign(c.q) === -sg && (x - c.x) ** 2 + (y - c.y) ** 2 < (this.chargeR(c) * 0.9) ** 2) { sink = true; break; }
        if (sink) break;
      }
      if (pts.length >= 6) lines.push(new Float32Array(pts));
    }
    this.flines = lines;
  },

  /* ---------- pointer tools ---------- */
  hitCharge(p) {
    let best = null, bd = Infinity;
    for (const c of this.charges) { const d = Math.hypot(c.x - p.x, c.y - p.y); if (d < this.chargeR(c) + 6 && d < bd) { bd = d; best = c; } }
    return best;
  },
  hitParticle(p, reach = 14) {
    let best = -1, bd = reach * reach;
    for (let i = 0; i < this.n; i++) { const d = (this.x[i] - p.x) ** 2 + (this.y[i] - p.y) ** 2; if (d < bd) { bd = d; best = i; } }
    return best;
  },
  eraseAt(p) {
    const r = 24, had = this.charges.length;
    for (let k = this.charges.length - 1; k >= 0; k--) { const c = this.charges[k]; if (Math.hypot(c.x - p.x, c.y - p.y) < r + this.chargeR(c) * 0.5) { this.charges.splice(k, 1); this.dirty = true; } }
    for (let i = this.n - 1; i >= 0; i--) if (Math.hypot(this.x[i] - p.x, this.y[i] - p.y) < r) this.removeParticle(i);
    if (this.charges.length !== had) this.retrack();
  },
  hitPlate(p, reach = 8) { return !!this.plate && Math.abs(p.x - this.plate.x) < reach && p.y >= -reach && p.y <= this.h + reach; },
  /* The plate moves left and right, never past a charge in front of it nor off the stage. */
  setPlate(x) {
    let lo = 40; for (const c of this.charges) lo = Math.max(lo, c.x + this.chargeR(c) + 2);
    const v = clamp(x, lo, this.w - 8); if (v === this.plate.x) return;
    this.plate.x = v; this.dirty = true; this.probeRead(); this.retrack();
  },
  cursorAt(p) {
    const t = this.p.tool;
    if (t === 'move') return this.hitCharge(p) ? 'grab' : this.hitParticle(p) >= 0 ? 'pointer' : this.hitPlate(p) ? 'ew-resize' : 'default';
    if (t === 'plus' || t === 'minus') return this.hitCharge(p) ? 'pointer' : this.plate && p.x >= this.plate.x ? 'not-allowed' : 'copy';
    return 'crosshair';
  },
  pointerDown(p) {
    const t = this.p.tool;
    if (t === 'erase') { this.brush = { ...p }; this.eraseAt(p); return; }
    if (t === 'probe') { this.probe = { x: p.x, y: p.y }; this.drag = { kind: 'probe' }; this.probeRead(); return; }
    if (t === 'launch') { this.aim = { x0: p.x, y0: p.y, x1: p.x, y1: p.y }; return; }
    if (t === 'path') { this.startPath(p); return; }
    const c = this.hitCharge(p);
    if (t === 'move') {
      if (c) { this.drag = { kind: 'charge', c, dx: c.x - p.x, dy: c.y - p.y, hold3: this.lift3(c.x, c.y) }; canvas.style.cursor = 'grabbing'; return; }
      const i = this.hitParticle(p); if (i >= 0) { this.setTrack(this.pid[i]); this.picked = true; this.pathPicked = false; announce('Charting this particle'); return; }
      if (this.hitPlate(p)) this.drag = { kind: 'plate', dx: this.plate.x - p.x };
      return;
    }
    const dq = t === 'plus' ? 1 : -1;
    if (!c && this.plate && p.x >= this.plate.x) { announce('Behind the grounded plate, in the metal, there is no field: place charges in front of it.'); return; }
    if (c) {
      c.q = clamp(c.q + dq, -5, 5); this.dirty = true;
      if (c.q === 0) { this.charges.splice(this.charges.indexOf(c), 1); announce('Charge removed'); } else announce(`Charge now ${c.q > 0 ? '+' : '−'}${Math.abs(c.q)}`);
      this.probeRead(); this.retrack(); return;
    }
    const nc = this.addCharge(p.x, p.y, dq * this.nextQ()); this.pendQ = null;
    if (nc) { this.drag = { kind: 'charge', c: nc, dx: 0, dy: 0, hold3: this.lift3(p.x, p.y) }; this.probeRead(); this.retrack(); }
  },
  pointerMove(p, e, down) {
    if (!down) return;
    if (this.brush) { this.brush.x = p.x; this.brush.y = p.y; this.eraseAt(p); return; }
    if (this.aim) { this.aim.x1 = p.x; this.aim.y1 = p.y; return; }
    const D = this.drag; if (!D) return;
    if (D.kind === 'probe') { this.probe.x = clamp(p.x, 0, this.w); this.probe.y = clamp(p.y, 0, this.h); this.probeRead(); return; }
    if (D.kind === 'path') { this.extendPath(D, p); return; }
    if (D.kind === 'plate') { this.setPlate(p.x + D.dx); return; }
    D.c.x = clamp(p.x + D.dx, 0, this.plate ? this.plateMax(D.c) : this.w); D.c.y = clamp(p.y + D.dy, 0, this.h); this.dirty = true; this.probeRead(); this.retrack();
  },
  pointerUp() {
    this.brush = null;
    if (this.drag && this.drag.kind === 'path') this.finishPath(this.drag);
    else if (this.drag && this.drag.kind === 'plate') announce(this.plateWords());
    if (this.aim) {
      const A = this.aim, vx = (A.x1 - A.x0) * 2, vy = (A.y1 - A.y0) * 2, s = Math.hypot(vx, vy), k = s > 600 ? 600 / s : 1;
      // Random: a charge-to-mass ratio spread evenly in log from 0.2 to 4, of either sign.
      const qm = this.p.rand ? (Math.random() < 0.5 ? -1 : 1) * Number((0.2 * Math.pow(20, Math.random())).toFixed(2)) : this.p.sign * this.p.qm;
      const i = this.addParticle(A.x0, A.y0, vx * k, vy * k, qm);
      if (i < 0) announce(`Particle limit reached (${FIELD_P_CAP}).`); else this.setTrack(this.pid[i]);
      this.aim = null;
    }
    this.drag = null;
  },
  pointerCancel() { this.aim = null; this.pointerUp(); },

  /* ---------- the Path tool: ∫E·dl along a drawn path, beside V(A) − V(B) ---------- */
  path: null, pathPrev: null, pathLog: [], pathSeq: 0, pathDone: 0, pathKey: '', pathVal: null,
  /* The ends of an open path, A and B. */
  pathEnds(P) { if (!P || P.closed) return []; const n = P.pts.length; return [{ which: 'A', x: P.pts[0], y: P.pts[1] }, { which: 'B', x: P.pts[n - 2], y: P.pts[n - 1] }]; },
  nearEnd(P, p, skip) {
    let best = null, bd = PATH_SNAP;
    for (const e of this.pathEnds(P)) { if (e.which === skip) continue; const d = Math.hypot(e.x - p.x, e.y - p.y); if (d < bd) { bd = d; best = e; } }
    return best;
  },
  /* A press starts a path, exactly on an end of the one there now if it lands near one; the path is laid only once
     the pointer moves, so a click selects the path under it instead. */
  startPath(p) {
    const end = this.nearEnd(this.path, p);
    this.drag = { kind: 'path', x0: end ? end.x : p.x, y0: end ? end.y : p.y, px: p.x, py: p.y, live: false, from: end ? end.which : null };
  },
  extendPath(D, p) {
    const x = clamp(p.x, 0, this.w), y = clamp(p.y, 0, this.h);
    if (!D.live) {
      if (Math.hypot(p.x - D.px, p.y - D.py) < 3) return;
      // The path there now stays in view, faintly, and its ends are targets for the new one's.
      this.pathPrev = this.path;
      this.path = { pts: [D.x0, D.y0, x, y], closed: false, rev: ++this.pathSeq };
      D.live = true; return;
    }
    const pts = this.path.pts, n = pts.length;
    // The last point follows the pointer; once it is PATH_GAP from the one before it stays, and a new one follows.
    if (Math.hypot(pts[n - 2] - pts[n - 4], pts[n - 1] - pts[n - 3]) >= PATH_GAP && n < PATH_MAX * 2) pts.push(x, y);
    else { pts[n - 2] = x; pts[n - 1] = y; }
    this.path.rev = ++this.pathSeq;
  },
  finishPath(D) {
    const P = this.path;
    if (!D.live) { if (this.hitPath({ x: D.px, y: D.py }, 10)) { this.pathPicked = true; this.picked = false; } return; }
    const pts = P.pts, n = pts.length;
    let len = 0; for (let k = 2; k < n; k += 2) len += Math.hypot(pts[k] - pts[k - 2], pts[k + 1] - pts[k - 1]);
    if (len > 4 * PATH_SNAP && n >= 8 && Math.hypot(pts[n - 2] - pts[0], pts[n - 1] - pts[1]) < PATH_SNAP) {
      // Ending where it began closes the loop: the last stretch runs straight back to A.
      pts.length = n - 2; P.closed = true;
    } else {
      // An end of the path before, other than the one this one began on, takes this one's end exactly.
      const end = this.nearEnd(this.pathPrev, { x: pts[n - 2], y: pts[n - 1] }, D.from);
      if (end) { pts[n - 2] = end.x; pts[n - 1] = end.y; }
    }
    this.logPath();
    this.pathPicked = true; this.picked = false;
  },
  /* A finished path goes into the log, which the Story and the experiments read. */
  logPath() {
    const P = this.path; P.rev = ++this.pathSeq;
    const v = this.pathRead(), n = P.pts.length;
    this.pathLog.push({ seq: ++this.pathDone, I: v.I, dV: v.dV, gross: v.gross, len: v.len, closed: P.closed, cross: v.cross, ax: P.pts[0], ay: P.pts[1], bx: P.pts[n - 2], by: P.pts[n - 1], t: this.t });
    if (this.pathLog.length > PATH_LOG) this.pathLog.shift();
    const f = x => fmtField(x, this.Vscale());
    announce(P.closed ? `Closed loop: the field round it adds to ${f(v.I)}` : `Path from A to B: the field along it adds to ${f(v.I)}; V(A) − V(B) is ${f(v.dV)}`);
  },
  closeLoop() { const P = this.path; if (!P || P.closed || P.pts.length < 6) return; P.closed = true; this.logPath(); },
  clearPath() { this.path = null; this.pathPrev = null; this.pathPicked = false; this.pathKey = ''; this.pathVal = null; },
  /* Each stretch of the path in turn, closing back to A on a loop. */
  eachSeg(P, fn) {
    const pts = P.pts, n = pts.length / 2, m = n - 1 + (P.closed ? 1 : 0);
    for (let k = 0; k < m; k++) { const j = (k + 1) % n; fn(pts[k * 2], pts[k * 2 + 1], pts[j * 2], pts[j * 2 + 1]); }
  },
  hitPath(p, reach = 10) {
    const P = this.path; if (!P) return false;
    let hit = false;
    this.eachSeg(P, (ax, ay, bx, by) => {
      if (hit) return;
      const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1, u = clamp(((p.x - ax) * dx + (p.y - ay) * dy) / L2, 0, 1);
      hit = Math.hypot(ax + u * dx - p.x, ay + u * dy - p.y) < reach;
    });
    return hit;
  },
  /* What the field depends on, so a reading is redone only when it changes. */
  sourceKey() {
    let s = `${this.p.k}|${this.p.E0}|${this.plate ? this.plate.x : '-'}|${this.vsel ? `${this.vsel.x0},${this.vsel.x1},${this.vsel.yc},${this.vsel.half}` : '-'}|${this.h}`;
    for (const c of this.charges) s += `|${c.x},${c.y},${c.q}`;
    return s;
  },
  /* The integral of E·dl along the path, stretch by stretch: each stretch is cut where the field jumps (the plate's
     face, the selector's edges) and summed in sub-steps of at most PATH_STEP by three-point Gauss–Legendre, which
     never samples a cut. Beside it, V(A) − V(B); the gross integral of |E·dl|, the scale its error is judged
     against; the length; and whether the path crosses the selector's edge, where the ideal field has no potential. */
  pathRead() {
    const P = this.path; if (!P || P.pts.length < 4) return null;
    const key = `${P.rev}|${P.closed}|${this.sourceKey()}`;
    if (key === this.pathKey) return this.pathVal;
    const e = [0, 0], plate = this.plate, S = this.vsel, top = S ? S.yc - S.half : 0, bot = S ? S.yc + S.half : 0;
    let I = 0, gross = 0, len = 0, cross = false;
    this.eachSeg(P, (ax, ay, bx, by) => {
      const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy); if (L < 1e-9) return;
      len += L;
      const cuts = [0, 1], cut = (a, b, at) => { if ((a - at) * (b - at) < 0) cuts.push((at - a) / (b - a)); };
      if (plate) cut(ax, bx, plate.x);
      if (S) {
        for (const xw of [S.x0, S.x1]) { const n0 = cuts.length; cut(ax, bx, xw); if (cuts.length > n0) { const y = ay + cuts[n0] * dy; if (y >= top && y <= bot) cross = true; } }
        for (const yw of [top, bot]) { const n0 = cuts.length; cut(ay, by, yw); if (cuts.length > n0) { const x = ax + cuts[n0] * dx; if (x >= S.x0 && x <= S.x1) cross = true; } }
      }
      cuts.sort((p, q) => p - q);
      for (let c = 1; c < cuts.length; c++) {
        const t0 = cuts[c - 1], t1 = cuts[c], m = Math.max(1, Math.ceil(L * (t1 - t0) / PATH_STEP)), h = (t1 - t0) / m;
        for (let s = 0; s < m; s++) {
          const mid = t0 + (s + 0.5) * h;
          for (let g = 0; g < 3; g++) {
            const u = mid + GL_X[g] * h / 2; this.E(ax + u * dx, ay + u * dy, e);
            const f = (e[0] * dx + e[1] * dy) * GL_W[g] * h / 2; I += f; gross += Math.abs(f);
          }
        }
      }
    });
    const n = P.pts.length, Va = this.Vat(P.pts[0], P.pts[1]), Vb = P.closed ? Va : this.Vat(P.pts[n - 2], P.pts[n - 1]);
    this.pathKey = key; this.pathVal = { I, dV: Va - Vb, Va, Vb, gross, len, cross, closed: P.closed };
    return this.pathVal;
  },
  /* The path, for the Details card: what the field adds up to along it, and what the potential says it should. */
  pathCard() {
    const v = this.pathRead(), P = this.path, f = x => fmtField(x, this.Vscale()), cl = P.closed;
    const rows = [
      ['∫E·dl along the path', f(v.I), cl ? 'The field\'s push along each step of the loop, added all the way round: the work the field would do on a unit charge carried round it.' : 'The field\'s push along each step from A to B, added up: the work the field would do on a unit charge carried along it.'],
      ['V(A) − V(B)', cl ? '0 (A is B)' : f(v.dV), 'The fall in potential from the start to the end. For an electrostatic field it equals the integral, whatever way the path goes.'],
      ['Integral less the fall', fmtSI(v.I - v.dV), 'Their difference, which only the sum\'s rounding should leave.'],
      ['∫|E·dl|', f(v.gross), 'The same sum with every step counted as positive: how much of the pushing and pulling cancels.'],
      ['Length', fmtQ(this, 'len', v.len), `${P.pts.length / 2} points${cl ? ', closed back to A' : ''}.`],
    ];
    if (!cl) rows.push(['V at A · V at B', `${f(v.Va)} · ${f(v.Vb)}`, 'The potential at each end.']);
    if (v.cross) rows.push(['Crosses the selector\'s edge', 'yes', 'The selector\'s ideal field stops dead at its edges, which no potential can describe, so there the integral and the fall part.']);
    rows.push(['Paths drawn', String(this.pathLog.length), 'Finished paths kept in this scene, for the Story and the experiments.']);
    const actions = [{ label: 'Clear the path', run: () => this.clearPath() }];
    if (!cl && P.pts.length >= 6) actions.unshift({ label: 'Close the loop', run: () => this.closeLoop() });
    return { id: 'path', kicker: 'Instrument', short: 'Path', title: cl ? 'Closed loop' : 'Path from A to B', color: THEME.text, rgb: [226, 232, 240], focus: '∫E·dl along the path', rows, actions };
  },
  /* The plate scene's words: how far the charge stands from the plate, and the image's pull on it. */
  plateWords() {
    const c = this.charges[0]; if (!this.plate || !c) return 'Grounded plate moved';
    return `Grounded plate moved: the charge stands ${fmtQ(this, 'len', this.plate.x - c.x)} in front of it`;
  },

  /* ---------- 3D: relief, picking and the screen overlay ---------- */
  /* Rows of five or more like charges, evenly spaced along an axis: the scene lays a metal plate over each. */
  findRuns() {
    const runs = [], of = new Map();
    for (const [a, b] of [['x', 'y'], ['y', 'x']]) {
      const rows = new Map();
      for (const c of this.charges) {
        if (of.has(c.id)) continue;
        const key = `${Math.sign(c.q)}:${Math.round(c[b] / 3)}`;
        if (!rows.has(key)) rows.set(key, []);
        rows.get(key).push(c);
      }
      for (const row of rows.values()) {
        if (row.length < 5) continue;
        row.sort((p, q) => p[a] - q[a]);
        const gaps = row.slice(1).map((c, i) => c[a] - row[i][a]).sort((p, q) => p - q), gap = gaps[gaps.length >> 1];
        for (let i = 0, j = 0; i < row.length; i = j) {
          j = i + 1;
          while (j < row.length && row[j][a] - row[j - 1][a] < gap * 1.6) j++;
          if (j - i < 5) continue;
          const A = row[i], Z = row[j - 1], run = { ax: A.x, ay: A.y, bx: Z.x, by: Z.y, sign: Math.sign(A.q), n: j - i, h: 0 };
          for (let k = i; k < j; k++) { of.set(row[k].id, run); run.h += this.height3(row[k].x, row[k].y) / run.n; }
          runs.push(run);
        }
      }
    }
    this.runs = runs; this.runOf = of;
  },
  /* The relief at a world point, -1 to 1, by bilinear lookup in the same grid the scene uploads. */
  height3(x, y) {
    const H = this.H3; if (!H) return 0;
    const gw = this.gw, fx = clamp(x / this.w, 0, 1) * (gw - 1), fy = clamp(y / this.h, 0, 1) * (this.gh - 1);
    const i = Math.min(Math.floor(fx), gw - 2), j = Math.min(Math.floor(fy), this.gh - 2), u = fx - i, v = fy - j, o = j * gw + i;
    const a = H[o] + (H[o + 1] - H[o]) * u, b = H[o + gw] + (H[o + gw + 1] - H[o + gw]) * u, h = a + (b - a) * v;
    return h === h ? h : 0;
  },
  reliefNow3() { return this.reliefH * this.relief3; },
  lift3(x, y) { return this.height3(x, y) * this.reliefH * this.relief3; },
  runLift3(run) { return run.h * this.reliefH * this.relief3; },
  orbR3(c, k) { return this.runOf.has(c.id) ? 0.042 : this.chargeR(c) * k * 1.34; },
  /* Lift of an orb's centre: seated on its peak or in its well, or along the top of its plate. */
  seat3(c, r) { const run = this.runOf.get(c.id); return run ? this.runLift3(run) + BAR3 / 2 + r * 0.3 : this.lift3(c.x, c.y) + r * 0.3; },
  probeLift3() { return this.lift3(this.probe.x, this.probe.y) + 0.17; },
  /* The pointer lands on what it is seen over: an orb from any angle, otherwise the relief along the ray.
     A drag that holds a height stays at it, so the peak being dragged cannot push back on the pointer. */
  pick3(s) {
    const hit = this.rayHit(s); if (!hit) return null;
    const { p, P } = hit, e = this.basis3().eye, up = e[1] - p[1];
    const at = q => ({ x: (e[0] + (p[0] - e[0]) * q) / P.k + P.cx, y: (e[2] + (p[2] - e[2]) * q) / P.k + P.cy });
    if (up <= 1e-3) return at(1);
    const hold = this.drag ? this.drag.hold3 : null;
    if (hold != null) return at(1 - hold / up);
    if (!this.drag && !this.aim && !this.brush) {
      let best = null, bd = Infinity;
      for (const c of this.charges) {
        const o = this.orbSpot3(c, P.k); if (!o) continue;
        const d = Math.hypot(s.x - o.x, s.y - o.y);
        if (d < o.r + 3 && d < bd) { bd = d; best = c; }
      }
      if (best) return { x: best.x, y: best.y };
    }
    const top = this.reliefNow3(), q0 = Math.max(0.02, 1 - top / up), q1 = 1 + top / up, n = 36, dq = (q1 - q0) / n;
    if (top <= 0) return at(1);
    const under = q => { const w = at(q); return up * (1 - q) <= this.lift3(w.x, w.y); };
    for (let i = 1; i <= n; i++) {
      let b = q0 + dq * i;
      if (!under(b)) continue;
      let a = b - dq;
      for (let k = 0; k < 6; k++) { const m = (a + b) / 2; if (under(m)) b = m; else a = m; }
      return at(b);
    }
    return at(1);
  },
  /* Where the pointer's ray stands `lift` above the relief's rest level, in world pixels. */
  planeAt3(s, lift) {
    const hit = this.rayHit(s); if (!hit) return null;
    const { p, P } = hit, e = this.basis3().eye, up = e[1] - p[1]; if (up <= 1e-3) return null;
    const q = 1 - lift / up; return { x: (e[0] + (p[0] - e[0]) * q) / P.k + P.cx, y: (e[2] + (p[2] - e[2]) * q) / P.k + P.cy };
  },
  /* In 3D the grounded plate is a wall the pointer can take with any tool: the stage hands a press on it here, and
     the drag slides it along the bench by the pointer's run at the wall's mid-height, from where it was taken. */
  wall3: 0.2, plateHot: false, plateGrip: null,
  grip3(s) {
    let on = false;
    if (s && this.plate) {
      const lo = this.planeAt3(s, 0), hi = this.planeAt3(s, this.wall3), x = this.plate.x, q = lo && this.project3(x, lo.y, this.wall3 / 2);
      const reach = (coarsePointer ? 18 : 9) / (q ? this.scale3(q) : 1);
      if (lo && hi) {
        const a = lo.x - x, b = hi.x - x, f = a === b ? 0.5 : clamp(a / (a - b), 0, 1), y = lo.y + (hi.y - lo.y) * f;
        on = (a * b <= 0 || Math.min(Math.abs(a), Math.abs(b)) < reach) && y >= -reach && y <= this.h + reach;
      }
    }
    this.plateHot = on; return on;
  },
  gripDown3(s) { const w = this.planeAt3(s, this.wall3 / 2); this.plateHot = true; this.plateGrip = w ? { off: this.plate.x - w.x, moved: false } : null; },
  gripMove3(s) { const G = this.plateGrip, w = this.planeAt3(s, this.wall3 / 2); if (!G || !w) return; const was = this.plate.x; this.setPlate(w.x + G.off); if (this.plate.x !== was) G.moved = true; },
  gripUp3() { if (this.plateGrip && this.plateGrip.moved) announce(this.plateWords()); this.plateGrip = null; },
  /* A world-space circle laid on the relief, as a screen path. */
  ringPath3(g, x, y, r, n = 48) {
    let on = false;
    g.beginPath();
    for (let i = 0; i <= n; i++) {
      const a = i / n * TAU, X = x + r * Math.cos(a), Y = y + r * Math.sin(a), s = this.project3(X, Y, this.lift3(X, Y) + 0.035);
      if (!s) continue;
      if (on) g.lineTo(s.x, s.y); else g.moveTo(s.x, s.y);
      on = true;
    }
  },
  orbSpot3(c, k) { const r = this.orbR3(c, k), s = this.project3(c.x, c.y, this.seat3(c, r)); return s && { x: s.x, y: s.y, r: r / k * this.scale3(s) }; },
  /* Stroke the open path with a dark keyline under it, so it holds over bright light. */
  keyed3(g, col, w = 1.5) {
    g.strokeStyle = THEME.ink; g.lineWidth = w + 2.4; g.globalAlpha = 0.6; g.stroke();
    g.strokeStyle = col; g.lineWidth = w; g.globalAlpha = 1; g.stroke();
  },
  label3(g, text, x, y, col) {
    g.strokeStyle = THEME.ink; g.lineWidth = 3; g.globalAlpha = 0.7; g.strokeText(text, x, y);
    g.fillStyle = col; g.globalAlpha = 1; g.fillText(text, x, y);
  },
  disc3(g, x, y, r, col, w) { g.beginPath(); g.arc(x, y, r, 0, TAU); this.keyed3(g, col, w); },
  glyph3(g, x, y, sign, r, col) {
    g.beginPath(); g.moveTo(x - r, y); g.lineTo(x + r, y);
    if (sign > 0) { g.moveTo(x, y - r); g.lineTo(x, y + r); }
    this.keyed3(g, col);
  },
  drawAim3(g) {
    const A = this.aim, len = Math.hypot(A.x1 - A.x0, A.y1 - A.y0), col = this.p.sign > 0 ? THEME.amber : THEME.cyan;
    let a = null, b = null;
    g.setLineDash([6, 4]); g.beginPath();
    for (let i = 0; i <= 24; i++) {
      const X = A.x0 + (A.x1 - A.x0) * i / 24, Y = A.y0 + (A.y1 - A.y0) * i / 24, s = this.project3(X, Y, this.lift3(X, Y) + 0.05);
      if (!s) continue;
      if (b) g.lineTo(s.x, s.y); else g.moveTo(s.x, s.y);
      if (!b || Math.hypot(s.x - b.x, s.y - b.y) > 0.5) { a = b; b = s; }
    }
    this.keyed3(g, col, 2); g.setLineDash([]);
    if (b) {
      if (len > 4 && a) {
        const t = Math.atan2(b.y - a.y, b.x - a.x), L = 10;
        g.beginPath(); g.moveTo(b.x, b.y); g.lineTo(b.x - L * Math.cos(t - 0.45), b.y - L * Math.sin(t - 0.45)); g.moveTo(b.x, b.y); g.lineTo(b.x - L * Math.cos(t + 0.45), b.y - L * Math.sin(t + 0.45)); this.keyed3(g, col, 2);
      }
      g.font = `400 11px ${THEME.mono}`; g.textAlign = 'left'; g.textBaseline = 'middle';
      this.label3(g, fmtQ(this, 'speed', Math.round(Math.min(600, len * 2))), b.x + 12, b.y, col);
    }
    const s0 = this.project3(A.x0, A.y0, this.lift3(A.x0, A.y0) + 0.05);
    if (s0) this.disc3(g, s0.x, s0.y, 4, col, 2);
  },
  drawReadout3(g) {
    const P = this.probe, v = this.probeVal, s = this.project3(P.x, P.y, this.probeLift3()); if (!s) return;
    const text = [`|E| ${fmtField(v.E, this.K() / 1e6)}`, `V ${fmtField(v.V, this.Vscale())}`], tx = s.x + 18, ty = s.y - 34;
    g.strokeStyle = THEME.text; g.globalAlpha = 0.5; g.lineWidth = 1; g.beginPath(); g.moveTo(s.x + 5, s.y - 5); g.lineTo(tx - 4, ty + 32); g.stroke();
    g.font = `400 11px ${THEME.mono}`; g.textAlign = 'left'; g.textBaseline = 'top';
    g.fillStyle = THEME.ink; g.globalAlpha = 0.82; g.fillRect(tx - 4, ty - 3, 92, 34); g.globalAlpha = 1;
    g.fillStyle = THEME.text; text.forEach((t, k) => g.fillText(t, tx, ty + k * 14));
  },
  /* The path's ends and its reading over the relief; the scene lays the path itself as a ribbon. */
  drawPath3(g) {
    const P = this.path, n = P.pts.length, f = x => fmtField(x, this.Vscale()), v = this.pathRead();
    const at = (x, y) => this.project3(x, y, this.lift3(x, y) + 0.06);
    const end = (x, y, label, fill) => {
      const s = at(x, y); if (!s) return null;
      g.beginPath(); g.arc(s.x, s.y, 7, 0, TAU); g.fillStyle = fill ? THEME.text : THEME.ink; g.globalAlpha = 0.9; g.fill(); g.globalAlpha = 1;
      this.disc3(g, s.x, s.y, 7, THEME.text, 1.4);
      g.fillStyle = fill ? THEME.ink : THEME.text; g.fillText(label, s.x, s.y + 0.5);
      return s;
    };
    g.font = `600 11px ${THEME.mono}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    end(P.pts[0], P.pts[1], P.closed ? '∮' : 'A', false);
    const b = P.closed ? at(P.pts[0], P.pts[1]) : end(P.pts[n - 2], P.pts[n - 1], 'B', true);
    if (b && v && !(this.drag && this.drag.kind === 'path')) {
      const text = P.closed ? [`∮E·dl ${f(v.I)}`] : [`∫E·dl ${f(v.I)}`, `V(A)−V(B) ${f(v.dV)}`], tx = b.x + 14, ty = b.y + 10;
      g.font = `400 11px ${THEME.mono}`; g.textAlign = 'left'; g.textBaseline = 'top';
      const bw = Math.max(...text.map(t => g.measureText(t).width)) + 8;
      g.fillStyle = THEME.ink; g.globalAlpha = 0.82; g.fillRect(tx - 4, ty - 3, bw, text.length * 14 + 4); g.globalAlpha = 1;
      g.fillStyle = THEME.text; text.forEach((t, k) => g.fillText(t, tx, ty + k * 14));
    }
  },
  /* Each charge's image behind the plate, dashed on the flat metal, and the plate's name on its top edge. */
  drawPlate3(g) {
    const x = this.plate.x;
    g.setLineDash([4, 4]);
    for (const c of this.charges) {
      const ix = 2 * x - c.x; if (ix > this.w + 30) continue;
      this.ringPath3(g, ix, c.y, this.chargeR(c), 32); this.keyed3(g, c.q > 0 ? THEME.cyan : THEME.amber, 1.4);
    }
    g.setLineDash([]);
    const s = this.project3(x, Math.min(16, this.h * 0.05), this.wall3 + 0.03);
    if (s) { g.font = `500 11px ${THEME.mono}`; g.textAlign = 'left'; g.textBaseline = 'bottom'; this.label3(g, this.plateHot || this.plateGrip ? 'Grounded plate · drag to move' : 'Grounded plate · V = 0', s.x + 6, s.y, THEME.text); }
  },
  /* The selector's name and the speed it passes, and each line of ions on the detector with its charge-to-mass. */
  drawSel3(g) {
    const S = this.vsel, B = this.p.B, E0 = this.p.E0, top = S.yc - S.half;
    g.font = `500 11px ${THEME.mono}`; g.textAlign = 'left'; g.textBaseline = 'bottom';
    const s = this.project3(S.x0, top - 6, 0.12);
    if (s) this.label3(g, B && E0 ? `Velocity selector · passes E/B = ${fmtQ(this, 'speed', Math.abs(E0 / B))}` : 'Velocity selector · needs E₀ and B', s.x, s.y, THEME.text);
    g.textBaseline = 'middle';
    for (const r of this.detLines()) { const q = this.project3(S.x1 + 6, S.yc - r.d, 0.1); if (q) this.label3(g, `q/m ${r.qm} · ${fmtQ(this, 'len', r.d)}`, q.x + 8, q.y, THEME.amber); }
  },
  /* Screen overlay in 3D: what the scene cannot say in light, and what each tool would do under the pointer. */
  overlay3(g) {
    const now = performance.now(), dt = Math.min(0.1, (now - this.clock3) / 1000), want = this.p.map ? 1 : 0;
    this.clock3 = now;
    this.relief3 += (want - this.relief3) * (reduceMotion ? 1 : 1 - Math.exp(-dt * 8));
    if (Math.abs(want - this.relief3) < 0.004) this.relief3 = want;
    const k = this.plane3().k, H = this.hover, tool = this.p.tool, D = this.drag, pen = sign => (sign > 0 ? THEME.amber : THEME.cyan);
    g.save(); g.lineCap = 'round';
    g.font = `500 11px ${THEME.mono}`; g.textAlign = 'left'; g.textBaseline = 'bottom'; g.fillStyle = THEME.text;
    for (const c of this.charges) {
      if (Math.abs(c.q) < 2 || this.runOf.has(c.id)) continue;
      const o = this.orbSpot3(c, k); if (o) this.label3(g, String(Math.abs(c.q)), o.x + o.r * 0.8, o.y - o.r * 0.7, THEME.text);
    }
    for (const run of this.runs) {
      const s = this.project3(run.ax, run.ay, this.runLift3(run) + BAR3); if (!s) continue;
      g.textAlign = 'right'; g.textBaseline = 'middle'; this.label3(g, `${run.sign > 0 ? '+' : '−'}${run.n}`, s.x - 18, s.y, pen(run.sign));
    }
    g.textAlign = 'left'; g.textBaseline = 'bottom';
    const ti = this.indexOf(this.track);
    if (ti >= 0) {
      const s = this.project3(this.x[ti], this.y[ti], this.lift3(this.x[ti], this.y[ti]) + 0.04);
      if (s) this.disc3(g, s.x, s.y, 9, THEME.text, 1.2);
    }
    if (this.plate) this.drawPlate3(g);
    if (this.vsel) this.drawSel3(g);
    if (this.path) this.drawPath3(g);
    if (this.probe && this.probeVal) this.drawReadout3(g);
    if (this.aim) this.drawAim3(g);
    if (tool === 'path' && H && !D) {
      // Where a path would start: on an end of the one there now, if near one.
      const end = this.nearEnd(this.path, H), at = end || H, s = this.project3(at.x, at.y, this.lift3(at.x, at.y) + 0.05);
      if (s) this.disc3(g, s.x, s.y, end ? 10 : 5, THEME.text, end ? 2 : 1.2);
    }
    const onCharge = H && (tool === 'plus' || tool === 'minus' || tool === 'move') ? this.hitCharge(H) : null;
    if (D && D.kind === 'charge') {
      const o = this.orbSpot3(D.c, k);
      if (o) this.disc3(g, o.x, o.y, o.r + 5, pen(D.c.q), 2);
    } else if (onCharge) {
      const o = this.orbSpot3(onCharge, k), add = tool === 'plus' ? 1 : -1;
      if (o) {
        this.disc3(g, o.x, o.y, o.r + 5, tool === 'move' ? THEME.text : pen(add));
        if (tool !== 'move') { g.textBaseline = 'middle'; this.label3(g, add > 0 ? '+1' : '−1', o.x + o.r + 10, o.y, pen(add)); }
      }
    } else if (H && !this.aim && !this.brush) {
      if (tool === 'plus' || tool === 'minus') {
        const add = tool === 'plus' ? 1 : -1, s = this.project3(H.x, H.y, this.lift3(H.x, H.y) + 0.035);
        this.ringPath3(g, H.x, H.y, this.chargeR({ q: add * this.nextQ() })); this.keyed3(g, pen(add));
        if (s) this.glyph3(g, s.x, s.y, add, 5, pen(add));
      } else if (tool === 'move') {
        const i = this.hitParticle(H);
        if (i >= 0) { const s = this.project3(this.x[i], this.y[i], this.lift3(this.x[i], this.y[i]) + 0.04); if (s) this.disc3(g, s.x, s.y, 11, THEME.text); }
      } else if (tool === 'launch') {
        const s = this.project3(H.x, H.y, this.lift3(H.x, H.y) + 0.05);
        if (s) { this.disc3(g, s.x, s.y, 7, pen(this.p.sign)); this.glyph3(g, s.x, s.y, this.p.sign, 3, pen(this.p.sign)); }
      } else if (tool === 'probe' && !D) {
        const s = this.project3(H.x, H.y, this.lift3(H.x, H.y) + 0.035);
        this.ringPath3(g, H.x, H.y, 9, 24); this.keyed3(g, THEME.text, 1.2);
        if (s) { g.beginPath(); g.moveTo(s.x - 13, s.y); g.lineTo(s.x + 13, s.y); g.moveTo(s.x, s.y - 13); g.lineTo(s.x, s.y + 13); this.keyed3(g, THEME.text, 1.2); }
      }
    }
    if (tool === 'erase' && (this.brush || H)) {
      const B = this.brush || H;
      g.setLineDash([4, 4]); this.ringPath3(g, B.x, B.y, 24); this.keyed3(g, THEME.text, this.brush ? 1.8 : 1.2); g.setLineDash([]);
    }
    g.restore();
  },

  /* ---------- drawing ---------- */
  draw(g, w, h) {
    if (this.dirty) this.rebuildGeometry();
    const px = 1 / zoomOf(g), P = this.p;
    g.fillStyle = THEME.ink; g.fillRect(0, 0, w, h);
    if (P.map && this.map) { g.save(); g.globalAlpha = 0.55; g.imageSmoothingEnabled = true; g.drawImage(this.map, 0, 0, w, h); g.restore(); }
    if (P.B !== 0) this.drawB(g, w, h, px);
    if (P.equip && this.contours) {
      g.strokeStyle = THEME.text; g.globalAlpha = 0.22; g.lineWidth = px; g.beginPath();
      const C = this.contours; for (let k = 0; k < C.length; k += 4) { g.moveTo(C[k], C[k + 1]); g.lineTo(C[k + 2], C[k + 3]); }
      g.stroke();
      g.globalAlpha = 0.4; g.setLineDash([4 * px, 4 * px]); g.beginPath();
      const Z = this.zero; for (let k = 0; k < Z.length; k += 4) { g.moveTo(Z[k], Z[k + 1]); g.lineTo(Z[k + 2], Z[k + 3]); }
      g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
    }
    if (P.lines) this.drawLines(g, px);
    if (P.vectors) this.drawVectors(g, w, h, px);
    if (this.plate) this.drawPlate(g, w, h, px);
    if (this.vsel) this.drawSel(g, px);
    g.strokeStyle = THEME.rule; g.lineWidth = 2 * px; g.strokeRect(px, px, w - 2 * px, h - 2 * px);
    if (P.beam) { const b = this.beamAt(); g.fillStyle = P.sign > 0 ? THEME.amber : THEME.cyan; g.globalAlpha = 0.8; g.fillRect(b.x - 6, b.y - 9, 5, 18); g.globalAlpha = 1; }
    this.drawParticles(g, px);
    for (const c of this.charges) this.drawCharge(g, c, px);
    this.drawPath(g, px);
    if (this.probe && this.probeVal) this.drawProbe(g, px);
    if (this.aim) {
      const A = this.aim; g.strokeStyle = P.sign > 0 ? THEME.amber : THEME.cyan; g.lineWidth = 2 * px; g.setLineDash([5 * px, 4 * px]);
      g.beginPath(); g.moveTo(A.x0, A.y0); g.lineTo(A.x1, A.y1); g.stroke(); g.setLineDash([]);
      const a = Math.atan2(A.y1 - A.y0, A.x1 - A.x0), L = 9 * px;
      if (Math.hypot(A.x1 - A.x0, A.y1 - A.y0) > 4) { g.beginPath(); g.moveTo(A.x1, A.y1); g.lineTo(A.x1 - L * Math.cos(a - 0.45), A.y1 - L * Math.sin(a - 0.45)); g.moveTo(A.x1, A.y1); g.lineTo(A.x1 - L * Math.cos(a + 0.45), A.y1 - L * Math.sin(a + 0.45)); g.stroke(); }
    }
    if (this.brush) brushRing(g, this.brush, 24);
  },
  /* The grounded plate: its face, the field-free metal behind it, and each charge's image, dashed, as far behind the
     face as the charge stands in front of it. */
  drawPlate(g, w, h, px) {
    const x = this.plate.x, hot = this.drag && this.drag.kind === 'plate';
    g.save(); g.beginPath(); g.rect(x, 0, w - x, h); g.clip();
    g.fillStyle = THEME.bench; g.globalAlpha = 0.9; g.fillRect(x, 0, w - x, h);
    g.strokeStyle = THEME.muted; g.globalAlpha = 0.25; g.lineWidth = px; g.beginPath();
    for (let y = -w; y < h; y += 16) { g.moveTo(x, y); g.lineTo(x + w, y + w); }
    g.stroke();
    for (const c of this.charges) {
      const ix = 2 * x - c.x, r = this.chargeR(c), col = c.q > 0 ? THEME.cyan : THEME.amber, s = r * 0.45;
      g.globalAlpha = 0.75; g.strokeStyle = col; g.lineWidth = 1.4 * px; g.setLineDash([3 * px, 3 * px]);
      g.beginPath(); g.arc(ix, c.y, r, 0, TAU); g.stroke(); g.setLineDash([]);
      g.beginPath(); g.moveTo(ix - s, c.y); g.lineTo(ix + s, c.y); if (c.q < 0) { g.moveTo(ix, c.y - s); g.lineTo(ix, c.y + s); } g.stroke();
      g.fillStyle = col; g.font = `400 ${10 * px}px ${THEME.mono}`; g.textAlign = 'center'; g.textBaseline = 'top'; g.fillText('image', ix, c.y + r + 4 * px);
    }
    g.restore();
    g.strokeStyle = THEME.text; g.globalAlpha = hot ? 1 : 0.85; g.lineWidth = (hot ? 3.5 : 2.5) * px; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); g.globalAlpha = 1;
    g.fillStyle = THEME.text; g.font = `500 ${11 * px}px ${THEME.mono}`; g.textAlign = 'left'; g.textBaseline = 'top';
    g.fillText('Grounded plate · V = 0', x + 8 * px, 10 * px);
  },
  /* The spectrometer: the selector's plates, signed by the field between them, the wall at its exit with the slit,
     and the detector up from its top plate, ruled from the slit, with each ion that has landed on it. */
  drawSel(g, px) {
    const S = this.vsel, top = S.yc - S.half, bot = S.yc + S.half, th = 5 * px, E0 = this.p.E0, len = S.x1 - S.x0;
    const pen = s => (s > 0 ? THEME.amber : s < 0 ? THEME.cyan : THEME.muted);
    g.fillStyle = pen(E0); g.fillRect(S.x0, top - th, len, th);
    g.fillStyle = pen(-E0); g.fillRect(S.x0, bot, len, th);
    g.fillStyle = THEME.muted; g.fillRect(S.x1, top - th, th, S.half - S.slit + th); g.fillRect(S.x1, S.yc + S.slit, th, S.half - S.slit + th);
    g.globalAlpha = 0.85; g.fillRect(S.x1, 0, th, top - th); g.globalAlpha = 1;
    // The detector's rule: a tick every 20 px from the slit, a figure every 100 px.
    g.strokeStyle = THEME.muted; g.lineWidth = px; g.beginPath();
    g.font = `400 ${10 * px}px ${THEME.mono}`; g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillStyle = THEME.muted;
    for (let d = 20; S.yc - d > 4; d += 20) { const y = S.yc - d, big = d % 100 === 0; g.moveTo(S.x1 - (big ? 8 : 4) * px, y); g.lineTo(S.x1, y); if (big) g.fillText(fmtQ(this, 'len', d), S.x1 - 11 * px, y); }
    g.stroke();
    const key = `${E0}|${this.p.B}`;
    g.fillStyle = THEME.amber;
    for (const L of this.lands) { if (L.key !== key) continue; g.globalAlpha = 0.5; g.fillRect(S.x1 + th, S.yc - L.d - px, 8 * px, 2 * px); }
    g.globalAlpha = 1; g.textAlign = 'left';
    for (const r of this.detLines()) { const y = S.yc - r.d; g.fillStyle = THEME.text; g.fillText(`q/m ${r.qm}`, S.x1 + 12 * px + th, y); }
    g.fillStyle = THEME.text; g.font = `500 ${11 * px}px ${THEME.mono}`; g.textBaseline = 'bottom';
    const B = this.p.B;
    g.fillText(B && E0 ? `Velocity selector · passes E/B = ${fmtQ(this, 'speed', Math.abs(E0 / B))}` : 'Velocity selector · needs E₀ and B', S.x0, top - th - 4 * px);
  },
  /* The path, amber where the field pushes a positive charge along it and cyan where against, with arrows its way,
     its ends A and B, and its reading; the path before it stays faintly in view. */
  drawPath(g, px) {
    const Q = this.pathPrev, P = this.path;
    const line = (R, fn) => { g.beginPath(); this.eachSeg(R, (ax, ay, bx, by) => { g.moveTo(ax, ay); g.lineTo(bx, by); }); fn(); };
    g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
    if (Q) { g.setLineDash([5 * px, 5 * px]); line(Q, () => { g.strokeStyle = THEME.text; g.globalAlpha = 0.35; g.lineWidth = 1.5 * px; g.stroke(); }); g.setLineDash([]); g.globalAlpha = 1; }
    if (!P) { g.restore(); return; }
    const wdt = (this.pathPicked ? 3 : 2.2) * px, e = [0, 0];
    line(P, () => { g.strokeStyle = THEME.ink; g.globalAlpha = 0.6; g.lineWidth = wdt + 2.4 * px; g.stroke(); g.globalAlpha = 1; });
    g.lineWidth = wdt;
    let run = 0;
    this.eachSeg(P, (ax, ay, bx, by) => {
      const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy); if (L < 1e-6) return;
      this.E(ax + dx / 2, ay + dy / 2, e);
      const col = e[0] * dx + e[1] * dy >= 0 ? THEME.amber : THEME.cyan;
      g.strokeStyle = col; g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke();
      // An arrowhead every 90 px of path, pointing along it.
      if (Math.floor((run + L) / 90) > Math.floor(run / 90)) {
        const u = ((Math.floor(run / 90) + 1) * 90 - run) / L, x = ax + dx * u, y = ay + dy * u, a = Math.atan2(dy, dx), s = 6 * px;
        g.fillStyle = col; g.beginPath(); g.moveTo(x + s * Math.cos(a), y + s * Math.sin(a)); g.lineTo(x + s * Math.cos(a + 2.5), y + s * Math.sin(a + 2.5)); g.lineTo(x + s * Math.cos(a - 2.5), y + s * Math.sin(a - 2.5)); g.fill();
      }
      run += L;
    });
    const n = P.pts.length, f = v => fmtField(v, this.Vscale()), v = this.pathRead();
    g.font = `600 ${11 * px}px ${THEME.mono}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    const end = (x, y, label, fill) => { g.beginPath(); g.arc(x, y, 7 * px, 0, TAU); g.fillStyle = fill ? THEME.text : THEME.ink; g.fill(); g.strokeStyle = THEME.text; g.lineWidth = 1.4 * px; g.stroke(); g.fillStyle = fill ? THEME.ink : THEME.text; g.fillText(label, x, y + 0.5 * px); };
    end(P.pts[0], P.pts[1], P.closed ? '∮' : 'A', false);
    if (!P.closed) end(P.pts[n - 2], P.pts[n - 1], 'B', true);
    if (v && !(this.drag && this.drag.kind === 'path')) {
      const text = P.closed ? [`∮E·dl ${f(v.I)}`] : [`∫E·dl ${f(v.I)}`, `V(A)−V(B) ${f(v.dV)}`], tx = P.pts[n - 2] + 12 * px, ty = P.pts[n - 1] + 10 * px;
      g.font = `400 ${11 * px}px ${THEME.mono}`; g.textAlign = 'left'; g.textBaseline = 'top';
      const bw = Math.max(...text.map(t => g.measureText(t).width)) + 8 * px;
      g.fillStyle = THEME.ink; g.globalAlpha = 0.82; g.fillRect(tx - 4 * px, ty - 3 * px, bw, text.length * 14 * px + 4 * px); g.globalAlpha = 1;
      g.fillStyle = THEME.text; text.forEach((t, k) => g.fillText(t, tx, ty + k * 14 * px));
    }
    g.restore();
  },
  drawB(g, w, h, px) {
    const sp = 48, into = this.p.B > 0, Bmax = Math.abs(this.p.B) * (1 + this.p.gradB);
    g.strokeStyle = THEME.muted; g.fillStyle = THEME.muted; g.lineWidth = px;
    for (let y = sp / 2; y < h; y += sp) {
      const r = 3 + 3 * Math.abs(this.Bz(y)) / (Bmax || 1);
      g.globalAlpha = 0.18 + 0.22 * Math.abs(this.Bz(y)) / 3;
      for (let x = sp / 2; x < w; x += sp) {
        g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke();
        if (into) { g.beginPath(); g.moveTo(x - r * 0.7, y - r * 0.7); g.lineTo(x + r * 0.7, y + r * 0.7); g.moveTo(x + r * 0.7, y - r * 0.7); g.lineTo(x - r * 0.7, y + r * 0.7); g.stroke(); }
        else { g.beginPath(); g.arc(x, y, Math.max(1, r * 0.28), 0, TAU); g.fill(); }
      }
    }
    g.globalAlpha = 1;
  },
  drawLines(g, px) {
    g.strokeStyle = THEME.text; g.lineWidth = 1.2 * px; g.globalAlpha = 0.55;
    for (const L of this.flines) {
      g.beginPath(); g.moveTo(L[0], L[1]);
      for (let k = 2; k < L.length; k += 2) g.lineTo(L[k], L[k + 1]);
      g.stroke();
    }
    g.fillStyle = THEME.text; g.globalAlpha = 0.75;
    const e = [0, 0];
    for (const L of this.flines) {
      const m = (Math.floor(L.length / 4) * 2) | 0, x = L[m], y = L[m + 1];
      this.E(x, y, e); const a = Math.atan2(e[1], e[0]), s = 5 * px;
      g.beginPath(); g.moveTo(x + s * Math.cos(a), y + s * Math.sin(a)); g.lineTo(x + s * Math.cos(a + 2.5), y + s * Math.sin(a + 2.5)); g.lineTo(x + s * Math.cos(a - 2.5), y + s * Math.sin(a - 2.5)); g.fill();
    }
    g.globalAlpha = 1;
  },
  drawVectors(g, w, h, px) {
    const sp = 34, e = [0, 0], ref = this.K() / 1600 + Math.abs(this.p.E0) || 1;
    g.strokeStyle = THEME.amber; g.lineWidth = 1.2 * px; g.globalAlpha = 0.8; g.beginPath();
    for (let y = sp / 2; y < h; y += sp) for (let x = sp / 2; x < w; x += sp) {
      this.E(x, y, e); const m = Math.hypot(e[0], e[1]); if (m < 1e-9) continue;
      const L = clamp(10 * Math.log1p(m / ref * 4), 2, 15), ux = e[0] / m, uy = e[1] / m, tx = x + ux * L, ty = y + uy * L;
      g.moveTo(x - ux * L * 0.4, y - uy * L * 0.4); g.lineTo(tx, ty);
      g.lineTo(tx - 4 * (ux * 0.8 - uy * 0.5), ty - 4 * (uy * 0.8 + ux * 0.5)); g.moveTo(tx, ty); g.lineTo(tx - 4 * (ux * 0.8 + uy * 0.5), ty - 4 * (uy * 0.8 - ux * 0.5));
    }
    g.stroke(); g.globalAlpha = 1;
  },
  drawParticles(g, px) {
    const T = this.trail;
    if (this.p.trails) {
      g.lineWidth = 1.3 * px; g.lineJoin = 'round';
      for (let i = 0; i < this.n; i++) {
        const tn = this.tn[i]; if (tn < 2) continue;
        const o = i * TR * 2, h0 = this.th[i];
        g.strokeStyle = this.qm[i] > 0 ? THEME.amber : THEME.cyan; g.globalAlpha = this.pid[i] === this.track ? 0.85 : 0.45;
        g.beginPath();
        for (let k = 0; k < tn; k++) { const j = ((h0 - tn + k + TR) % TR) * 2; k ? g.lineTo(T[o + j], T[o + j + 1]) : g.moveTo(T[o + j], T[o + j + 1]); }
        g.lineTo(this.x[i], this.y[i]); g.stroke();
      }
      g.globalAlpha = 1;
    }
    for (let i = 0; i < this.n; i++) {
      const pos = this.qm[i] > 0, r = 3.2 * Math.max(px, 0.6);
      g.fillStyle = pos ? THEME.amber : THEME.cyan; g.beginPath(); g.arc(this.x[i], this.y[i], r, 0, TAU); g.fill();
      if (this.pid[i] === this.track) { g.strokeStyle = THEME.text; g.lineWidth = 1.2 * px; g.beginPath(); g.arc(this.x[i], this.y[i], r + 4 * px, 0, TAU); g.stroke(); }
    }
  },
  drawCharge(g, c, px) {
    const r = this.chargeR(c), pos = c.q > 0;
    g.save(); g.shadowColor = pos ? THEME.amber : THEME.cyan; g.shadowBlur = 18; drawSphere(g, c.x, c.y, r, pos ? [242, 140, 70] : [60, 170, 210]); g.restore();
    g.strokeStyle = THEME.ink; g.lineWidth = Math.max(1.6, r * 0.18); g.lineCap = 'round';
    const s = r * 0.45; g.beginPath(); g.moveTo(c.x - s, c.y); g.lineTo(c.x + s, c.y);
    if (pos) { g.moveTo(c.x, c.y - s); g.lineTo(c.x, c.y + s); }
    g.stroke(); g.lineCap = 'butt';
    if (Math.abs(c.q) > 1) { g.fillStyle = THEME.text; g.font = `500 ${11 * px}px ${THEME.mono}`; g.textAlign = 'left'; g.textBaseline = 'bottom'; g.fillText(String(Math.abs(c.q)), c.x + r * 0.75, c.y - r * 0.6); }
  },
  drawProbe(g, px) {
    const P = this.probe, v = this.probeVal, s = 7 * px;
    g.strokeStyle = THEME.text; g.lineWidth = 1.3 * px;
    g.beginPath(); g.arc(P.x, P.y, s, 0, TAU); g.moveTo(P.x - s * 1.8, P.y); g.lineTo(P.x - s * 0.5, P.y); g.moveTo(P.x + s * 0.5, P.y); g.lineTo(P.x + s * 1.8, P.y);
    g.moveTo(P.x, P.y - s * 1.8); g.lineTo(P.x, P.y - s * 0.5); g.moveTo(P.x, P.y + s * 0.5); g.lineTo(P.x, P.y + s * 1.8); g.stroke();
    if (v.E > 1e-9) {
      const L = clamp(14 * Math.log1p(v.E / (this.K() / 1600 + 1) * 4), 8, 60) * px, ux = v.ex / v.E, uy = v.ey / v.E, tx = P.x + ux * L, ty = P.y + uy * L;
      g.strokeStyle = THEME.amber; g.lineWidth = 2 * px; g.beginPath(); g.moveTo(P.x, P.y); g.lineTo(tx, ty);
      g.lineTo(tx - 6 * px * (ux * 0.8 - uy * 0.5), ty - 6 * px * (uy * 0.8 + ux * 0.5)); g.moveTo(tx, ty); g.lineTo(tx - 6 * px * (ux * 0.8 + uy * 0.5), ty - 6 * px * (uy * 0.8 - ux * 0.5)); g.stroke();
    }
    g.font = `400 ${11 * px}px ${THEME.mono}`; g.textAlign = 'left'; g.textBaseline = 'top';
    const text = [`|E| ${fmtField(v.E, this.K() / 1e6)}`, `V ${fmtField(v.V, this.Vscale())}`], tx = P.x + 12 * px, ty = P.y + 10 * px, bw = 92 * px, bh = 34 * px;
    g.fillStyle = THEME.ink; g.globalAlpha = 0.82; g.fillRect(tx - 4 * px, ty - 3 * px, bw, bh); g.globalAlpha = 1;
    g.fillStyle = THEME.text; text.forEach((s2, k) => g.fillText(s2, tx, ty + k * 14 * px));
  },
  mini(g, k) {
    for (const c of this.charges) { g.fillStyle = c.q > 0 ? THEME.amber : THEME.cyan; const r = Math.max(this.chargeR(c), 2 / k); g.fillRect(c.x - r, c.y - r, 2 * r, 2 * r); }
    g.fillStyle = THEME.text; g.globalAlpha = 0.7;
    for (let i = 0; i < this.n; i++) { const r = 1.2 / k; g.fillRect(this.x[i] - r, this.y[i] - r, 2 * r, 2 * r); }
    g.globalAlpha = 1;
  },
  unit() { return { name: 'px', k: 1 }; },

  /* ---------- panel: readouts, diagnostics, chart, math ---------- */
  stats() {
    let qnet = 0; for (const c of this.charges) qnet += c.q;
    const B = this.Bz(this.h / 2), qm = this.p.qm, i = this.indexOf(this.track);
    let drift = NaN;
    if (i >= 0 && Number.isFinite(this.E0track)) {
      // Measure drift against the energy being exchanged, never against a total
      // that happens to sit near zero (a particle released where V = 0).
      const en = this.energyOf(i), S = this.series;
      let ref = Math.max(Math.abs(this.E0track), Math.abs(en.ke), Math.abs(en.pe), 0.05 * this.p.qm * this.Vscale());
      for (let k = 0; k < S.ke.n; k++) { const j = S.ke.idx(k); ref = Math.max(ref, S.ke.v[j], Math.abs(S.pe.v[j])); }
      drift = (en.et - this.E0track) / ref;
    }
    return { qnet, B, T: B !== 0 ? TAU / (qm * Math.abs(B)) : Infinity, vd: B !== 0 && this.p.E0 !== 0 ? Math.abs(this.p.E0 / B) : NaN, drift, ti: i };
  },
  // The readings this lab is about lead the deck with larger figures; the rest follow as secondary.
  primary: ['Probe |E|', 'Probe potential V'],
  readouts() {
    const s = this.stats(), pv = this.probeVal, pr = this.pathRead(), f = v => fmtField(v, this.Vscale());
    const out = [
      ['Source charges', `${this.charges.length} · net ${s.qnet > 0 ? '+' : s.qnet < 0 ? '−' : ''}${Math.abs(s.qnet)}`],
      ['Test particles', String(this.n)],
      ['Particles absorbed · escaped', `${this.absorbed} · ${this.escaped}`],
      ['Probe |E|', pv ? fmtField(pv.E, this.K() / 1e6) : '—'],
      ['Probe potential V', pv ? fmtField(pv.V, this.Vscale()) : '—'],
      ['Path ∫E·dl', pr ? f(pr.I) : '—'],
      ['Path V(A) − V(B)', pr ? (pr.closed ? '0 (closed)' : f(pr.dV)) : '—'],
    ];
    const c = this.plate && this.charges[0];
    if (c) out.push(['Charge to plate d', fmtQ(this, 'len', this.plate.x - c.x)], ['Image field at the charge', fmtField(this.imageField(c), this.K() / 1e6)]);
    if (this.vsel) { const L = this.detLines(); out.push(['Ions landed', String(this.landed)], ['Line spacing on the detector', L.length >= 2 ? fmtQ(this, 'len', Math.abs(L[0].d - L[1].d)) : '—']); }
    return out.concat(this.readoutsRest(s));
  },
  readoutsRest(s) {
    return [
      ['Magnetic field at centre', s.B === 0 ? '0' : `${s.B > 0 ? '⊗' : '⊙'} ${Math.abs(s.B).toFixed(2)}${unitSystem() === 'sim' ? '' : ' T'}`],
      ['Cyclotron period 2πm/|q|B', Number.isFinite(s.T) ? `${s.T.toFixed(2)} s` : '—'],
      ['E × B drift speed E/B', Number.isFinite(s.vd) ? fmtQ(this, 'speed', s.vd) : '—'],
      ['Energy drift (charted particle)', Number.isFinite(s.drift) ? pct(s.drift) : '—', Number.isFinite(s.drift) ? (Math.abs(s.drift) < 0.01 ? 'ok' : Math.abs(s.drift) < 0.05 ? 'warn' : 'crit') : null],
    ];
  },
  diagnose() {
    const out = [], s = this.stats();
    if (!this.charges.length && !this.n && this.p.E0 === 0 && this.p.B === 0 && !this.p.beam) {
      out.push({ id: 'f-empty', level: 'info', title: 'Empty space', body: 'Place a charge with <b>Add +</b> or <b>Add −</b>, or turn on a magnetic field and launch a particle.' });
      return out;
    }
    if (Number.isFinite(s.drift) && Math.abs(s.drift) > 0.03) {
      out.push({ id: 'f-drift', level: 'warn', title: 'The charted particle is gaining or losing energy', body: `Its total energy has drifted by <b>${pct(s.drift)}</b>. Static fields cannot do that, so the cause is numerical: a pass very close to a charge, where the field changes faster than one time step can follow.`,
        fixes: [{ label: 'Restart its energy count', run() { fields.setTrack(fields.track); } }] });
    }
    const wdt = Math.abs(this.p.qm * this.p.B) * (1 + this.p.gradB) * this.dt();
    if (wdt > 0.25) out.push({ id: 'f-gyro', level: 'warn', title: 'Gyration is under-resolved', body: `Each time step turns a particle by <b>${(wdt * 180 / Math.PI).toFixed(0)}°</b>. The Boris pusher stays stable but the orbit shape gets coarse.` });
    if (this.n >= FIELD_P_CAP) out.push({ id: 'f-cap', level: 'info', title: 'Particle limit reached', body: `At most ${FIELD_P_CAP} test particles fly at once. Clear some, or turn the beam off.`, fixes: [{ label: 'Clear particles', run() { fields.clearParticles(); } }] });
    if (this.vsel) {
      if (this.p.B === 0 || this.p.E0 === 0) out.push({ id: 'f-sel', level: 'warn', title: 'The selector needs both fields', body: 'Between its plates the electric push and the magnetic push must cancel for one speed: with E₀ or B at zero, nothing goes straight through the slit.' });
      else out.push({ id: 'f-sel', level: 'info', title: 'Velocity selector', body: `Between the plates the electric push and the magnetic push cancel only for ions at <b>${fmtQ(this, 'speed', s.vd)}</b>, whatever their charge or mass; faster and slower ones are bent into the plates. Past the slit B alone turns each ion through half a circle onto the detector, wider for a heavier one.`, math: [['v = E/B', fmtQ(this, 'speed', s.vd), 'the one speed through the slit']] });
    } else if (this.p.B !== 0 && this.p.E0 !== 0) out.push({ id: 'f-exb', level: 'info', title: 'Crossed fields', body: `Every particle, positive or negative, slow or fast, drifts sideways at <b>${fmtQ(this, 'speed', s.vd)}</b>. The drift does not depend on charge or mass.`, math: [['E/B', fmtQ(this, 'speed', s.vd), 'the drift, along E × B']] });
    const pr = this.pathRead();
    if (pr && pr.cross) out.push({ id: 'f-path-edge', level: 'info', title: 'The path crosses the selector\'s edge', body: 'The ideal selector\'s field stops dead at its edges, which no potential can describe, so there ∫E·dl and V(A) − V(B) part. Real plates have a fringe field round their ends that makes the two agree.', fixes: [{ label: 'Clear the path', run() { fields.clearPath(); } }] });
    return out;
  },
  sane() {
    for (let i = 0; i < this.n; i++) if (!Number.isFinite(this.x[i]) || !Number.isFinite(this.vx[i])) return false;
    return this.charges.every(c => Number.isFinite(c.x) && Number.isFinite(c.y));
  },
  chart: {
    title: 'Particle energy', caption: '',
    draw(c) {
      const L = fields, S = L.series;
      fields.chart.caption = 'Kinetic energy ½mv² (amber) and electric potential energy qV (cyan) of the ringed particle, per unit mass. Their sum (white) stays flat: a magnetic force never does work.';
      if (S.et.n < 2) { chartMessage(c.g, c.w, c.h, L.n ? 'Charting the ringed particle…' : 'Launch a particle to chart its energy'); return; }
      const [lo, hi] = seriesRange([S.ke, S.pe, S.et]), box = chartFrame(c.g, c.w, c.h, lo, hi, fmtSI);
      drawSeries(c.g, box, S.ke, lo, hi, THEME.amber, { fill: true });
      drawSeries(c.g, box, S.pe, lo, hi, THEME.cyan);
      drawSeries(c.g, box, S.et, lo, hi, THEME.text, { width: 1.3 });
    },
  },
  /* The Math page's live panels (livemath.js). */
  mathLive: {
    coulomb: {
      params: ['k'],
      vars: L => { const s = L.stats(), pv = L.probeVal; return [['N', String(L.charges.length), 'Source charges.'], ['Σq', String(s.qnet), 'Net charge.'], ['|E|', pv ? fmtField(pv.E, L.K() / 1e6) : '—', 'Field at the probe.'], ['V', pv ? fmtField(pv.V, L.Vscale()) : '—', 'Potential at the probe.']]; },
      check: L => ({ text: L.probeVal ? 'Move the probe with the Probe tool: E points down the slope of V, and the two fall off as 1/r² and 1/r.' : 'Place the field meter with the Probe tool to read E and V.', state: L.probeVal ? 'ok' : 'idle' }),
    },
    lorentz: {
      params: ['B', 'E0'],
      vars: L => [['B', `${L.p.B.toFixed(2)}${unitSystem() === 'sim' ? '' : ' T'}`, 'Magnetic field (into the screen when positive).'], ['E₀', fmtQ(L, 'efield', L.p.E0), 'Uniform field, pointing down.'], ['q/m', `${L.p.qm.toFixed(1)}${unitSystem() === 'sim' ? '' : ' C/kg'}`, 'Charge-to-mass of new particles.']],
    },
    cyclotron: {
      params: ['B', 'qm'],
      vars: L => { const B = Math.abs(L.stats().B), w = L.p.qm * B; return [['ω_c', B ? `${w.toFixed(2)} rad/s` : '—', 'Angular frequency of the circling.'], ['T', B ? `${(TAU / w).toFixed(2)} s` : '—', 'One full circle.'], ['r_L', B ? fmtQ(L, 'len', L.p.v0 / w) : '—', 'Radius for a particle at the beam speed.']]; },
      check: L => ({ text: L.p.B ? 'Every particle with this q/m circles in the same time, whatever its speed: faster ones just draw bigger circles.' : 'Set B above 0 to make particles circle.', state: L.p.B ? 'ok' : 'idle' }),
    },
    exb: {
      params: ['E0', 'B'],
      vars: L => [['E / B', Number.isFinite(L.stats().vd) ? fmtQ(L, 'speed', L.stats().vd) : '—', 'The drift speed this law gives.']],
      /* The drift is measured as it is defined: how far the particles' guiding centres, x + v_y / ω, move over at
         least one cyclotron period, averaged over every particle present at both ends. The guiding centre has no
         circling in it, so particles with other charge-to-mass ratios, as Random particles have, count as well. */
      check: L => {
        if (L.vsel) { L.driftLog = null; return { text: 'In the spectrometer E₀ acts only between the selector\'s plates, where ions at E/B go straight through: load the E × B drift scene to watch the drift.' }; }
        const s = L.stats(); if (!Number.isFinite(s.vd)) { L.driftLog = null; return { text: 'Needs both E₀ and B: load the E × B drift scene.' }; }
        if (L.n < 2) return { text: 'Release a few particles to measure their drift.' };
        const T = TAU / (L.p.qm * Math.abs(s.B)), d = L.driftLog, key = `${L.p.E0}|${L.p.B}`;
        const centres = () => new Map([...Array(L.n).keys()].map(i => [L.pid[i], L.x[i] + L.vy[i] / (L.qm[i] * L.p.B)]));
        if (!d || L.t < d.t || d.key !== key) {
          L.driftLog = { t: L.t, key, x: centres(), v: d && d.key === key ? d.v : NaN };
        } else if (L.t - d.t >= T) {
          const now = centres(); let sum = 0, k = 0;
          for (const [id, x] of now) { const x0 = d.x.get(id); if (x0 != null) { sum += x - x0; k++; } }
          L.driftLog = { t: L.t, key, x: now, v: k ? Math.abs(sum / k / (L.t - d.t)) : d.v };
        }
        return { what: 'Drift speed over one period', theory: s.vd, sim: L.driftLog.v, fmt: v => fmtQ(L, 'speed', v), tol: 0.1, wait: `Drift speed: measuring over one cyclotron period (${T.toFixed(1)} s)…` };
      },
    },
    gradb: {
      params: ['gradB'],
      vars: L => [['∇B', L.p.gradB.toFixed(2), 'How much B grows down the screen, as a share across the bench.']],
      check: L => ({ text: L.p.gradB > 0 ? 'Circles tighten where B is strong, so each loop closes a little sideways: positive and negative charges drift apart.' : 'Raise the B gradient to make charges drift sideways.', state: L.p.gradB > 0 ? 'ok' : 'idle' }),
    },
    /* The Path tool's sum against the potential: equal for any path, zero round any loop. The gap is judged against
       the gross ∫|E·dl|, since a loop's theory is zero and an open path's can be. */
    path: {
      vars: L => { const v = L.pathRead(), f = x => fmtField(x, L.Vscale()); return [['∫E·dl', v ? f(v.I) : '—', 'Summed along the drawn path.'], ['ΔV', v ? (v.closed ? '0' : f(v.dV)) : '—', 'V(A) − V(B), from the potential at the ends.'], ['∫|E·dl|', v ? f(v.gross) : '—', 'Every step counted as positive: the scale the gap is judged against.']]; },
      check: L => {
        const v = L.pathRead(), f = x => fmtField(x, L.Vscale());
        if (!v) return { text: 'Draw a path with the Path tool (A) to set the field\'s sum along it beside the fall in potential.', state: 'idle' };
        if (v.cross) return { text: 'This path crosses the edge of the ideal selector, whose field stops dead there: no potential describes that, so the sum and the fall part. Draw it between the plates or clear of them.', state: 'warn' };
        return { what: v.closed ? '∮E·dl round the loop' : '∫E·dl from A to B', theory: v.closed ? 0 : v.dV, sim: v.I, scale: v.gross, fmt: f, tol: 1e-4 };
      },
    },
    /* The grounded plate: the field at its face opposite the charge, the charge's and its image's together. */
    plate: {
      params: ['k'],
      vars: L => {
        const c = L.charges[0], on = L.plate && c, d = on ? L.plate.x - c.x : NaN;
        return [['d', on ? fmtQ(L, 'len', d) : '—', 'How far the charge stands in front of the plate.'], ['2d', on ? fmtQ(L, 'len', 2 * d) : '—', 'How far from the charge its image stands.'], ['E_img', on ? fmtField(L.imageField(c), L.K() / 1e6) : '—', 'The image\'s field at the charge: the plate\'s pull on it, per unit of its charge.']];
      },
      check: L => {
        if (!L.plate) return { text: 'Load the Grounded plate scene to set the field at the plate beside the image\'s.', state: 'idle' };
        if (L.charges.length !== 1) return { text: 'With one charge in front of the plate the field at the plate opposite it is 2kq/d²; with several, each adds its own.', state: 'idle' };
        const c = L.charges[0], d = L.plate.x - c.x, e = L.E(L.plate.x - 1e-6, c.y, [0, 0]);
        return { what: 'Field at the plate opposite the charge', theory: 2 * L.K() * Math.abs(c.q) / (d * d), sim: Math.hypot(e[0], e[1]), fmt: x => fmtField(x, L.K() / 1e6), tol: 0.02 };
      },
    },
    /* The spectrometer: the distance between the two lines its ions make on the detector, against the formula. */
    spectro: {
      params: ['E0', 'B'],
      vars: L => {
        const B = Math.abs(L.p.B), v = B ? Math.abs(L.p.E0 / B) : NaN, q = L.p.qm;
        return [['E/B', Number.isFinite(v) ? fmtQ(L, 'speed', v) : '—', 'The speed the selector passes.'], ['D₁', Number.isFinite(v) ? fmtQ(L, 'len', 2 * v / (q * B)) : '—', `Where ions of q/m ${q} land, from the slit.`], ['D₂', Number.isFinite(v) ? fmtQ(L, 'len', v / (q * B)) : '—', `Where ions of q/m ${2 * q} land.`]];
      },
      check: L => {
        if (!L.vsel) return { text: 'Load the Mass spectrometer scene to sort ions by charge-to-mass.', state: 'idle' };
        const B = Math.abs(L.p.B); if (!B || !L.p.E0) return { text: 'The selector needs both E₀ and B.', state: 'warn' };
        const R = L.detLines().filter(r => r.n >= 2), v = Math.abs(L.p.E0 / B);
        if (R.length < 2) return { what: 'Spacing of the two lines', theory: NaN, sim: NaN, wait: 'Spacing of the two lines: waiting for two ions of each kind to land…' };
        return { what: 'Spacing of the two lines', theory: 2 * v / B * Math.abs(1 / R[0].qm - 1 / R[1].qm), sim: Math.abs(R[0].d - R[1].d), fmt: x => fmtQ(L, 'len', x), tol: 0.002 };
      },
    },
  },
  math: `
    <p>Each source charge contributes a Coulomb field, and fields add as vectors (superposition). The potential adds as plain numbers:</p>
    <div class="f" data-live="coulomb" data-tex="\\mathbf E(\\mathbf r) = \\sum_i k\\,q_i\\,\\frac{\\mathbf r - \\mathbf r_i}{|\\mathbf r - \\mathbf r_i|^3}, \\qquad V(\\mathbf r) = \\sum_i \\frac{k\\,q_i}{|\\mathbf r - \\mathbf r_i|}"></div>
    <p>The field is minus the gradient of the potential, <span data-tex="\\mathbf E = -\\nabla V" data-inline="true"></span>, so field lines always cross equipotentials at right angles. A softening length ε = 6 px keeps the field finite at a charge.</p>
    <p>A particle of charge <i>q</i> and mass <i>m</i> feels the Lorentz force:</p>
    <div class="f" data-live="lorentz" data-tex="m\\,\\frac{d\\mathbf v}{dt} = q\\,(\\mathbf E + \\mathbf v \\times \\mathbf B)"></div>
    <p>The magnetic part is always perpendicular to <b>v</b>, so it bends the path without changing the speed. In a uniform field a particle circles at the cyclotron frequency, the same for every speed; faster particles just draw bigger circles:</p>
    <div class="f" data-live="cyclotron" data-tex="\\omega_c = \\frac{|q|\\,B}{m}, \\qquad r_L = \\frac{v_\\perp}{\\omega_c}, \\qquad T = \\frac{2\\pi m}{|q|\\,B}"></div>
    <p>Crossed electric and magnetic fields make every particle drift sideways at the same velocity, whatever its charge or mass:</p>
    <div class="f" data-live="exb" data-tex="\\mathbf v_{E} = \\frac{\\mathbf E \\times \\mathbf B}{B^2}"></div>
    <p>A magnetic field that grows across the orbit makes the circle tighter on its strong side, and the guiding centre creeps along the field contours. Positive and negative charges creep in opposite directions:</p>
    <div class="f" data-live="gradb" data-tex="\\mathbf v_{\\nabla B} = \\frac{m\\,v_\\perp^2}{2\\,q\\,B^3}\\;\\mathbf B \\times \\nabla B"></div>
    <p>Particles move with the Boris pusher: half an electric kick, an exact rotation by the magnetic field, then the other half kick. The rotation keeps the speed fixed to rounding error, which is why gyration stays stable for thousands of turns:</p>
    <div class="f" data-tex="\\begin{aligned} \\mathbf v^- &amp;= \\mathbf v_n + \\tfrac{q}{m}\\mathbf E\\,\\tfrac{\\Delta t}{2}, \\quad \\mathbf t = \\tfrac{q}{m}\\mathbf B\\,\\tfrac{\\Delta t}{2}, \\quad \\mathbf s = \\frac{2\\mathbf t}{1 + t^2} \\\\ \\mathbf v^+ &amp;= \\mathbf v^- + (\\mathbf v^- + \\mathbf v^- \\times \\mathbf t) \\times \\mathbf s \\\\ \\mathbf v_{n+1} &amp;= \\mathbf v^+ + \\tfrac{q}{m}\\mathbf E\\,\\tfrac{\\Delta t}{2} \\end{aligned}"></div>
    <p>Because <span data-tex="\\mathbf E = -\\nabla V" data-inline="true"></span>, the field added up along any path is the fall in potential between its ends, whatever way the path goes, and round any closed loop it comes to nothing. The <b>Path</b> tool (A) sums it in steps of at most 1.5 px, three samples to a step, and draws the path amber where the field pushes a positive charge along it and cyan where against:</p>
    <div class="f" data-live="path" data-tex="\\int_A^B \\mathbf E\\cdot d\\mathbf l = V(A) - V(B), \\qquad \\oint \\mathbf E\\cdot d\\mathbf l = 0"></div>
    <p>A grounded metal plate holds itself at V = 0, and the field cannot run along its face. A charge reversed and set as far behind the plate as the charge stands in front, its image, gives exactly that, so in front of the plate the field is the charge's and its image's together. At the plate opposite the charge they add to twice a lone charge's field, and the plate pulls the charge as the image would, from 2d away. Close in, the softening shows: the field at the plate falls short of 2kq/d² by about 1.5ε²/d², 2 % at d = 52 px:</p>
    <div class="f" data-live="plate" data-tex="V(\\mathbf r) = k\\,q\\left(\\frac{1}{|\\mathbf r - \\mathbf r_q|} - \\frac{1}{|\\mathbf r - \\mathbf r_q'|}\\right), \\qquad E_\\perp = \\frac{2kq}{d^2}, \\qquad E_\\text{img} = \\frac{kq}{(2d)^2}"></div>
    <p>A mass spectrometer sorts ions in two stages. Between the selector's plates the electric push qE and the magnetic push qvB cancel only at one speed, whatever the ion's charge or mass; the rest are bent into the plates. Past the slit B alone turns each ion through half a circle onto the detector, at a distance from the slit that grows with its mass:</p>
    <div class="f" data-live="spectro" data-tex="v = \\frac{E}{B}, \\qquad D = 2r = \\frac{2\\,m\\,v}{|q|\\,B}"></div>
    <p>An ion at another speed does not fly straight into a plate: between them it rolls along a cycloid at E/B, swinging 2|v − E/B|/(|q|B/m) to one side. The selector stops it only when that swing is wider than the gap to the plate, so the scene fires its ions 30 % either side of v₀, which every one of them swings wider than. A larger q/m, or a stronger B, narrows the swing, and ions at other speeds start to slip through the slit, landing off the two lines.</p>
    <p>The selector's field is the ideal one, uniform between the plates and nothing beyond them. No potential can stop dead like that, so a path across its edges finds the sum and the fall apart; real plates have a fringe field round their ends that makes them agree.</p>
    <p>Charges here are point charges in three dimensions seen in a plane, so the field falls off as 1/r². The drawn line density is a guide, not an exact flux count, because a flat slice cannot hold all the lines of a 3-D field.</p>`,
};

/* ---------- capture hooks: rewind snapshots, datasets, saved states ---------- */
Object.assign(fields, genericState, {
  histBudget: 8e6, histInterval: 0.2,
  snapshot() {
    const n = this.n, a = new Float64Array(n * 6), { k, B, gradB, E0, qm, sign, v0, beam } = this.p;
    for (let i = 0; i < n; i++) { const o = i * 6; a[o] = this.pid[i]; a[o + 1] = this.x[i]; a[o + 2] = this.y[i]; a[o + 3] = this.vx[i]; a[o + 4] = this.vy[i]; a[o + 5] = this.qm[i]; }
    const pathOf = P => (P ? { pts: P.pts.slice(), closed: P.closed } : null);
    return { n, a, charges: this.charges.map(c => ({ ...c })), probe: this.probe ? { ...this.probe } : null, track: this.track, E0track: this.E0track, absorbed: this.absorbed, escaped: this.escaped, beamClock: this.beamClock, nextPid: this.nextPid, nextId: this.nextId, w: this.w, h: this.h, p: { k, B, gradB, E0, qm, sign, v0, beam },
      plate: this.plate ? { ...this.plate } : null, vsel: this.vsel ? { ...this.vsel } : null, lands: this.lands.map(L => ({ ...L })), landed: this.landed, selStruck: this.selStruck, beamN: this.beamN,
      path: pathOf(this.path), pathPrev: pathOf(this.pathPrev), pathLog: this.pathLog.map(L => ({ ...L })), pathDone: this.pathDone };
  },
  restore(s) {
    Object.assign(this.p, s.p);
    // A save from before 2.30.0 has no plate, selector, landings or paths.
    const pathOf = P => (P ? { pts: P.pts.slice(), closed: !!P.closed, rev: ++this.pathSeq } : null);
    Object.assign(this, { plate: s.plate ? { ...s.plate } : null, vsel: s.vsel ? { ...s.vsel } : null, lands: (s.lands || []).map(L => ({ ...L })), landed: s.landed || 0, selStruck: s.selStruck || 0, beamN: s.beamN || 0,
      path: pathOf(s.path), pathPrev: pathOf(s.pathPrev), pathLog: (s.pathLog || []).map(L => ({ ...L })), pathDone: Math.max(this.pathDone, s.pathDone || 0), pathKey: '' });
    if (!this.path) this.pathPicked = false;
    if (s.w && (Math.abs(s.w - this.w) > 1 || Math.abs(s.h - this.h) > 1)) { const sx = this.w / s.w, sy = this.h / s.h; this.scaleKit(sx, sy); s = { ...s, charges: s.charges.map(c => ({ ...c, x: c.x * sx, y: c.y * sy })), probe: s.probe ? { x: s.probe.x * sx, y: s.probe.y * sy } : null, a: s.a.map((v, k) => (k % 6 === 1 ? v * sx : k % 6 === 2 ? v * sy : v)) }; }
    this.n = 0;
    for (let i = 0; i < s.n; i++) { const o = i * 6, k = this.addParticle(s.a[o + 1], s.a[o + 2], s.a[o + 3], s.a[o + 4], s.a[o + 5]); if (k >= 0) this.pid[k] = s.a[o]; }
    this.charges = s.charges.map(c => ({ ...c }));
    Object.assign(this, { probe: s.probe ? { ...s.probe } : null, track: s.track, E0track: s.E0track, absorbed: s.absorbed, escaped: s.escaped, beamClock: s.beamClock || 0, nextPid: s.nextPid, nextId: s.nextId, drag: null, aim: null, brush: null, dirty: true });
    for (const ser of Object.values(this.series)) ser.truncateAfter(this.t);
    this.probeRead();
    return true;
  },
  dataColumns: ['t_s', 'charges', 'net_charge', 'particles', 'absorbed', 'escaped', 'probe_E', 'probe_V', 'tracked_kinetic', 'tracked_potential', 'tracked_total', 'tracked_drift_pct', 'path_integral', 'path_dV', 'ions_landed'],
  /* What each recorded column means, for a dataset's README and data package: [unit, meaning, SI unit, factor to it]. */
  dataInfo: {
    t_s: ['s', 'Simulated time on the lab clock.', 's', 1],
    charges: ['count', 'Source charges placed.'],
    net_charge: ['sim charge', 'Sum of the source charges, in the lab\'s charge units.'],
    particles: ['count', 'Test particles in flight.'],
    absorbed: ['count', 'Particles that have hit a charge of the opposite sign.'],
    escaped: ['count', 'Particles that have left the world.'],
    probe_E: ['px/s² per C/kg', 'Field strength |E| at the probe, as the acceleration it gives a particle per unit of its charge-to-mass ratio.', 'N/C', PX_M],
    probe_V: ['px²/s² per C/kg', 'Electric potential at the probe, as the energy per unit mass it gives a particle per unit of its charge-to-mass ratio.', 'V', PX_M * PX_M],
    tracked_kinetic: ['px²/s²', 'Kinetic energy of the tracked particle per unit mass, ½v².', 'J/kg', PX_M * PX_M],
    tracked_potential: ['px²/s²', 'Its potential energy in the field per unit mass, (q/m)·V.', 'J/kg', PX_M * PX_M],
    tracked_total: ['px²/s²', 'Their sum per unit mass: constant in a static field, since a magnetic field does no work.', 'J/kg', PX_M * PX_M],
    tracked_drift_pct: ['%', 'How far that total has moved, as a share of the energy being exchanged.'],
    path_integral: ['px²/s² per C/kg', 'The field summed along the drawn path, ∫E·dl from its start A to its end B, or round it when closed: the work per unit charge.', 'V', PX_M * PX_M],
    path_dV: ['px²/s² per C/kg', 'V(A) − V(B), the fall in potential from the path\'s start to its end; 0 for a closed loop.', 'V', PX_M * PX_M],
    ions_landed: ['count', 'Ions that have struck the spectrometer\'s detector.'],
    particle_id: ['id', 'The particle\'s number: unique in this run.'],
    charge_to_mass: ['C/kg', 'Its charge-to-mass ratio q/m, which sets how the field moves it.', 'C/kg', 1],
    x: ['px', 'Position, x.', 'm', PX_M],
    y: ['px', 'Position, y (downward).', 'm', PX_M],
    vx: ['px/s', 'Velocity, x.', 'm/s', PX_M],
    vy: ['px/s', 'Velocity, y (downward).', 'm/s', PX_M],
  },
  dataNote: 'Positions are in the stage\'s world: x to the right and y downward, from the world\'s top-left corner. One pixel is 1.09 cm. The tracks follow at most the first 64 particles at each sample.',
  /* The field's sources and the probe when a recording starts: the tracks and probe readings mean nothing without them. */
  dataContext() {
    return {
      facts: [['World', `${this.w.toFixed(0)} × ${this.h.toFixed(0)} px (${(this.w * PX_M).toFixed(2)} × ${(this.h * PX_M).toFixed(2)} m)`], ['Coulomb strength k', this.p.k],
        ['Magnetic field Bz', this.p.B ? `${this.p.B}${this.p.gradB ? `, changing by ${this.p.gradB} of itself from the middle to the top or bottom edge` : ', uniform'}` : 'off'],
        ['Uniform field E₀', this.plate ? 'off (grounded plate)' : this.p.E0 ? `${this.p.E0}${this.vsel ? ', between the selector\'s plates only' : ''}` : 'off'], ['Probe', this.probe ? `x ${this.probe.x.toFixed(1)} px, y ${this.probe.y.toFixed(1)} px` : 'none'], ['Particles in flight', this.n],
        ...(this.plate ? [['Grounded plate', `the line x = ${this.plate.x.toFixed(1)} px, at V = 0; each charge has an image reversed as far behind it`]] : []),
        ...(this.vsel ? [['Velocity selector', `plates at y = ${(this.vsel.yc - this.vsel.half).toFixed(1)} and ${(this.vsel.yc + this.vsel.half).toFixed(1)} px from x = ${this.vsel.x0.toFixed(1)} to ${this.vsel.x1.toFixed(1)} px, slit ±${this.vsel.slit} px; the detector runs up from the top plate along x = ${this.vsel.x1.toFixed(1)} px`]] : []),
        ...(this.path ? [['Path', `${this.path.pts.length / 2} points from (${this.path.pts[0].toFixed(1)}, ${this.path.pts[1].toFixed(1)}) px${this.path.closed ? ', closed' : ''}`]] : [])],
      tables: [{ title: 'Charges at the start', note: 'The source charges, which the Move tool can shift during a run; q is in the lab\'s charge units.', head: ['charge_id', 'x (px)', 'y (px)', 'q'], rows: this.charges.map(c => [c.id, c.x, c.y, c.q]) }],
    };
  },
  dataRow() {
    const s = this.stats(), pv = this.probeVal, en = s.ti >= 0 ? this.energyOf(s.ti) : null;
    const pr = this.pathRead();
    return [this.t, this.charges.length, s.qnet, this.n, this.absorbed, this.escaped, pv ? pv.E : NaN, pv ? pv.V : NaN, en ? en.ke : NaN, en ? en.pe : NaN, en ? en.et : NaN, Number.isFinite(s.drift) ? s.drift * 100 : NaN, pr ? pr.I : NaN, pr ? pr.dV : NaN, this.vsel ? this.landed : NaN];
  },
  trackLabel: 'Particle tracks',
  trackColumns: ['t_s', 'particle_id', 'charge_to_mass', 'x', 'y', 'vx', 'vy'],
  trackRows(out) { for (let i = 0; i < Math.min(this.n, 64); i++) out.push([this.t, this.pid[i], this.qm[i], this.x[i], this.y[i], this.vx[i], this.vy[i]]); },
});
