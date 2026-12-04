/*
✒ Metadata
    - Title: Chaos Lab (digiSpace Edition - v2.28)
    - File Name: chaos.js
    - Relative Path: js/labs/chaos.js
    - Artifact Type: javascript
    - Version: 2.28.0
    - Date: 12/04/2026
    - Update: Friday, December 4, 2026
    - Author: Dennis 'dendogg' Smaltz
    - A.I. Acknowledgement: Anthropic - Claude Opus 5.5
    - Signature: ︻デ═─── ✦ ✦ ✦ | Aim Twice, Shoot Once!

✒ Changelog:
    - 2.28.0 (12/04/2026) [dendogg + Anthropic - Claude Opus 5.5] — The
      light gate and its Gate tool, the Poincaré section view with a fan of
      copies and their twins, the flip map with its hover reading, the
      gate's 3D grip, and the Math checks for each. Steady passes that run
      long are named a larger swing, not a beat; the potential check's
      share of the climb to the top is measured from hanging still.
    - 2.27.0 (12/04/2026) [dendogg + Anthropic - Claude Fable 5.2] — On
      Dennis's call for math that is easier to scan: the prediction-horizon
      card carries math rows.
    - 2.21.1 (12/03/2026) [dendogg + Anthropic - Claude Opus 5.5] — On
      Dennis's call for shorter tooltips: the Math page's potential energy
      reads in one short line.
    Earlier entries: see CHANGELOG.md

✒ Description:
    Several double pendulums started a hair apart; their separation grows
    exponentially and gives a Lyapunov estimate.

✒ Key Features:
    - RK4 integration of the full double-pendulum equations.
    - Views: Pendulum, Phase map (the map with the torus beside it), Both
      (the pendulum beside its map) and Section (the pendulum beside its
      Poincaré section).
    - The map is the (θ₁, θ₂) projection of the 4-D state, and says so; paths
      may cross on it.
    - The map's background is the potential energy; the curve V = E bounds
      where the front pendulum can go, computed by marching squares.
    - Pointing at the map previews a start: a ghost pose, its own energy curve
      and the angles; a click or drag starts every copy there.
    - A click on a dot or a pendulum selects that copy in every view; Inspect
      shows its angles, spins, energy and distance from the front copy.
    - Separation chart on a log scale, with the moment the copies diverge.
    - A light gate at φ on the upper arm's swing times the front pendulum and
      lays each copy's (θ₂, ω₂) on the section at every pass, found on the
      copy's own path so the dot keeps its energy; a click there starts
      every copy through the gate.
    - A fan spreads the copies across the section at one energy, each beside
      a twin 10⁻⁸ rad off, and counts the chaotic ones.
    - The flip map shades every start at rest by its time to flip, coarse to
      fine, against the energy bar no barred start crosses.
    - The gate is an object, 'gate', with its own Inspect card; in 3D it is a
      photogate the pointer can drag round the dial.

✒ Other Important Information:
    - Dependencies: none beyond the modules it imports
    - Compatible platforms: Evergreen browsers with ES modules, import maps
      and container queries (Chrome and Edge 105+, Firefox 110+, Safari
      16.4+)
---------
*/
import { chartFrame, chartMessage, drawSeries } from '../core/chart.js';
import { genericState } from '../core/codec.js';
import { RAMP_GLOW, RAMP_HEAT, THEME } from '../core/color.js';
import { drawSphere, mixRgb, rampRgb, rrect } from '../core/draw.js';

import { Series } from '../core/series.js';
import { fmtPos, fmtQ, sig, unitOf } from '../core/units.js';
import { TAU, clamp, coarsePointer, reduceMotion, wrapAngle } from '../core/util.js';

import { camOf, is3D, navFrame, toScreen } from '../shell/camera.js';
import { rebuild, setParam } from '../shell/lifecycle.js';


import { syncControl } from '../shell/panel.js';
import { PICK_PX, pickFrame } from '../shell/stage.js';
import { announce, canvas } from '../shell/state.js';

/* ================================================================== */
/*  Lab 5 · Chaos (double pendulums)                                   */
/* ================================================================== */
export const PEND_TRAIL = 900;
// The phase map's landscape: grid nodes for contours, pixels for its picture.
const LAND_N = 97, LAND_PX = 160;
// The Poincaré section keeps this many crossings a copy. In a fan each copy has a twin this far off, to time its own chaos.
export const SEC_MAX = 3000;
const TWIN = 1e-8, TWIN_PARTED = 1e-3;
// The flip map: grids from coarse to fine, its horizon in seconds and the step it integrates at.
export const FLIP_LEVELS = [32, 64, 128], FLIP_T = 10;
const FLIP_DT = 1 / 240;
export const pendulum = {
  id: 'chaos', name: 'Chaos', title: 'Chaotic double pendulum',
  rig3: { plane: 'wall', yaw: 0.36, pitch: 0.17, fit: 1.3 },
  eq: 'δ(t) ≈ δ<sub>0</sub> e<sup>λt</sup>',
  eqTex: '\\delta(t) \\approx \\delta_0\\, e^{\\lambda t}',
  aria: 'Chaos simulation: several double pendulums starting almost identically',
  blurb: 'A double pendulum is fully deterministic and still unpredictable. Several copies start a hair apart; the gap between them grows exponentially until they share nothing but their energy. The front pendulum is drawn as solid steel, its bobs sized by mass.',
  interact: [
    'Three views of the same run, under <b>View</b> on the stage rail (or V): <b>Pendulum</b>, <b>Phase map</b> and <b>Both</b>. Switching never restarts the run or clears its trails.',
    '<b>Pendulum</b>: drag either bob of the front pendulum to set new starting angles; every copy restarts from there.',
    '<b>Phase map</b>: each copy is a dot at its two angles, θ₁ of the upper arm (amber) and θ₂ of the lower (cyan). That is a projection: the full state also has the two spin rates, so the map shows four numbers as two and paths may cross on it. Opposite edges join, as the matching arrows show, so the square is really a torus, drawn beside it with the same paths. <b>Both</b> puts the pendulum beside its map, so a dot reads as a pose.',
    'The shading behind the map is the potential energy. The bright curve is as far as the front pendulum\'s energy can reach: regular motion traces a tidy figure inside it, chaos fills it. Point at the map to preview a start (its pose and its own curve), then click or drag to start every copy there.',
    'Click a dot on the map, or a pendulum on the stage, to inspect that copy: its angles, spins, energy and how far it has drifted from the front one. The same copy is ringed in every view.',
    'Shrink <b>Perturbation</b> to see how little a smaller error buys you: each factor of ten adds the same few seconds.',
    'The <b>Gate</b> tool (G) moves a light gate round the pivot. Each time the upper arm passes it the positive way, the gate times the front pendulum and marks every copy\'s lower arm, its angle θ₂ and spin ω₂, on the <b>Section</b> view: a Poincaré section. Regular motion leaves its dots on a curve; chaos scatters them over an area. Click the section to start every copy from that point, at the same energy.',
    'Under Display, <b>Map shading</b> can paint the map by <b>Time to flip</b>: for every start at rest, how long until either arm first swings over the top. Inside the dashed curve the energy is too low for a flip at all.',
  ],
  // Views change only what is drawn: the run, its history and its trails are the same in all four.
  views: { key: 'view', label: 'View', options: [
    { id: 'pend', label: 'Pendulum', icon: 'pend', tip: 'Pendulum only', hint: 'Drag a bob of the front pendulum to set the starting angles · click a pendulum to inspect it' },
    { id: 'phase', label: 'Phase map', icon: 'phase', tip: 'The angle map alone, with the torus it wraps onto', hint: 'Point at the map to preview a start · click a dot to inspect that copy · click anywhere else on the map to start every copy there' },
    { id: 'both', label: 'Both', icon: 'both', tip: 'The pendulum beside its angle map', hint: 'Point at the map to preview a start · click a dot or a pendulum to inspect it · click elsewhere on the map to start there' },
    { id: 'section', label: 'Section', icon: 'section', tip: 'The pendulum beside its Poincaré section at the gate', hint: 'Click the section to start every copy there, at the same energy · the Gate tool (G) moves the gate' },
  ] },
  dock: { key: 'tool', label: 'Pointer tool', options: [
    { id: 'start', label: 'Start', key: 's', icon: 'start', hint: 'Drag a bob of the front pendulum, or click the map or the section, to start every copy there' },
    { id: 'gate', label: 'Gate', key: 'g', icon: 'gate', hint: 'Click or drag round the pivot, or across the map, to move the light gate on the upper arm\'s swing' },
  ] },
  hint3: 'drag the light gate round the dial',
  p: { tool: 'start', view: 'pend', theta1: 120, theta2: -20, w1: 0, w2: 0, spinAt: null, copies: 24, delta: 1e-4, fan: false, gate: 0, mass: 1, len: 1, g: 9.81, damp: 0, mapBg: 'potential', trails: true, trailLen: 300 },
  presetId: 'chaos',
  // Every scene sets the start's spins, the fan, the gate and the map's shading, so it starts right whatever ran before.
  presets: [
    { id: 'chaos', label: 'Sensitive start', params: { theta1: 120, theta2: -20, w1: 0, w2: 0, copies: 24, delta: 1e-4, fan: false, gate: 0, mass: 1, len: 1, damp: 0, mapBg: 'potential' } },
    { id: 'flip', label: 'Near inverted', params: { theta1: 175, theta2: 170, w1: 0, w2: 0, copies: 30, delta: 1e-6, fan: false, gate: 0, mass: 1, len: 1, damp: 0, mapBg: 'potential' } },
    { id: 'calm', label: 'Small swing', params: { theta1: 14, theta2: -9, w1: 0, w2: 0, copies: 12, delta: 1e-3, fan: false, gate: 0, mass: 1, len: 1, damp: 0, mapBg: 'potential' } },
    { id: 'mode', label: 'Normal mode', params: { theta1: 10, theta2: 14.1421, w1: 0, w2: 0, copies: 1, delta: 1e-4, fan: false, gate: 0, mass: 1, len: 1, damp: 0, mapBg: 'potential' } },
    // A release from rest at 70°, 70° has −10.1 J/kg, where islands and a chaotic sea share the section.
    { id: 'section', label: 'Poincaré section', params: { view: 'section', theta1: 70, theta2: 70, w1: 0, w2: 0, copies: 24, delta: 1e-4, fan: true, gate: 0, mass: 1, len: 1, damp: 0, mapBg: 'potential' } },
    { id: 'flipmap', label: 'Flip map', params: { view: 'phase', theta1: 130, theta2: 40, w1: 0, w2: 0, copies: 1, delta: 1e-4, fan: false, gate: 0, mass: 1, len: 1, damp: 0, mapBg: 'flip' } },
  ],
  groups: [
    { id: 'start', label: 'Starting conditions', icon: 'flag' },
    { id: 'gate', label: 'Gate and section', icon: 'sensors' },
    { id: 'physics', label: 'Physics', icon: 'balance' },
    { id: 'display', label: 'Display', icon: 'visibility' },
  ],
  controls: [
    { type: 'range', key: 'theta1', label: 'Start angle θ₁', min: -180, max: 180, step: 1, unit: '°', rebuild: 'input', group: 'start' },
    { type: 'range', key: 'theta2', label: 'Start angle θ₂', min: -180, max: 180, step: 0.1, unit: '°', rebuild: 'input', group: 'start' },
    { type: 'range', key: 'copies', label: 'Copies', min: 1, max: 60, step: 1, rebuild: true, group: 'start' },
    { type: 'range', key: 'delta', label: 'Perturbation δ₀ between copies', min: 1e-9, max: 1e-1, log: true, rebuild: true, fmt: v => v.toExponential(0) + ' rad', group: 'start' },
    { type: 'toggle', key: 'fan', label: 'Fan the copies across the section', short: 'Fan across the section', rebuild: true, group: 'start' },
    { type: 'range', key: 'gate', label: 'Gate angle φ', min: -180, max: 180, step: 1, unit: '°', note: 'Where the light gate stands on the upper arm\'s swing, from straight down. Moving it clears the section; the run goes on.', group: 'gate' },
    { type: 'range', key: 'mass', label: 'Mass ratio m₂ / m₁', min: 0.1, max: 5, log: true, fmt: v => v.toFixed(2), group: 'physics' },
    { type: 'range', key: 'len', label: 'Length ratio L₂ / L₁', min: 0.3, max: 2, step: 0.05, fmt: v => v.toFixed(2), group: 'physics' },
    { type: 'range', key: 'g', label: 'Gravity g', min: 1, max: 30, step: 0.01, qty: 'acc', group: 'physics' },
    { type: 'range', key: 'damp', label: 'Damping', min: 0, max: 0.5, step: 0.01, unit: '/s', group: 'physics' },
    { type: 'seg', key: 'mapBg', label: 'Map shading', options: [['potential', 'Potential energy'], ['flip', 'Time to flip']], group: 'display' },
    { type: 'range', key: 'trailLen', label: 'Trail length', min: 20, max: PEND_TRAIL, step: 10, fmt: v => (v / 60).toFixed(1) + ' s', group: 'display' },
    { type: 'toggle', key: 'trails', label: 'Show trails', group: 'display', short: 'Trails' },
  ],
  N: 0, s: new Float64Array(240), trails: null, phist: null, tn: 0, th: 0, trailClock: 0, E0: 0, holding: false, drag: null, wmax: 0,
  sep: new Series(1800), sepClock: 0, lyap: NaN, divergeAt: NaN, fit: { n: 0, t: 0, y: 0, tt: 0, ty: 0 }, predAt: NaN, predFrom: NaN,
  k1: new Float64Array(4), k2: new Float64Array(4), k3: new Float64Array(4), k4: new Float64Array(4), tmp: new Float64Array(4),
  st: new Float64Array(4), was: new Float64Array(4), at: new Float64Array(4), fst: new Float64Array(4),
  // The gate's record: each copy's section dots (θ₂, ω₂), how many it has, every copy's start energy, the front
  // pendulum's last pass times; in a fan, each copy's twin and the time it parted from its twin.
  sec: null, secN: null, secAll: 0, secWorst: 0, Ei: null, Eref: 1, gateT: [], gatePasses: 0, gateFlash: -1, flipAt: NaN, turns0: [0, 0],
  tw: null, twAt: null, fanFail: false, flip: null, secF: null, gate3: null, gateHot: false, gateGrip: null,
  // The pendulum is computed in metres and seconds already (L₁ = 1 m), so Simulation units are metric here too.
  units: { len: 'm', m: 1 }, scaleNote: 'Chaos computes in metres and seconds already: the upper arm is 1 m long and the upper bob 1 kg, so Simulation units read the same as Metric.',
  pivot: { x: 0, y: 0 }, scale: 100, sq: { x0: 0, y0: 0, S: 1 }, tor: null, sel: -1, pressAt: null,
  dt() { return 1 / 600; }, maxSteps: 64,

  build() {
    const N = this.N = Math.round(this.p.copies), d2r = Math.PI / 180, p = this.p;
    // A start from the section carries spins, kept only while the start angles are the ones it set: a dial, a drag
    // or a click on the map since then starts from rest.
    if (!(p.spinAt && p.spinAt[0] === p.theta1 && p.spinAt[1] === p.theta2)) { p.w1 = 0; p.w2 = 0; p.spinAt = null; }
    const t1 = p.theta1 * d2r, t2 = p.theta2 * d2r, w1 = p.w1 || 0, w2 = p.w2 || 0;
    this.s = new Float64Array(N * 4);
    this.fanFail = false;
    if (!p.fan || !this.fanOut(t1, t2, w1, w2)) {
      this.fanFail = !!p.fan;
      for (let i = 0; i < N; i++) { const o = i * 4; this.s[o] = t1; this.s[o + 1] = t2 + i * p.delta; this.s[o + 2] = w1; this.s[o + 3] = w2; }
    }
    // In a fan, each copy runs beside a twin started 10⁻⁸ rad off: the twin parting marks that copy as chaotic.
    this.tw = p.fan && !this.fanFail ? this.s.slice() : null;
    if (this.tw) for (let i = 0; i < N; i++) this.tw[i * 4 + 1] += TWIN;
    this.twAt = new Float64Array(N).fill(NaN);
    this.trails = new Float32Array(N * PEND_TRAIL * 2); this.phist = new Float32Array(N * PEND_TRAIL * 2); this.tn = 0; this.th = 0;
    this.sep.clear(); this.sepClock = 0; this.lyap = NaN; this.divergeAt = NaN; this.wmax = 0;
    this.fit = { n: 0, t: 0, y: 0, tt: 0, ty: 0 }; this.predAt = NaN; this.predFrom = NaN;
    this.E0 = this.energy(0);
    this.flipAt = NaN; this.turns0 = N ? [Math.floor((this.s[0] + Math.PI) / TAU), Math.floor((this.s[1] + Math.PI) / TAU)] : [0, 0];
    this.resetGate();
  },
  /* The copies fanned across the section at one energy, the energy of the start the dials give: each crosses the
     gate (θ₁ = φ) with the lower arm still (ω₂ = 0) and its own θ₂, spread evenly over the θ₂ that energy reaches
     there, and with ω₁ > 0 from the energy left over. False when the swing never reaches the gate. */
  fanOut(t1, t2, w1, w2) {
    const N = this.N, M = this.p.mass, L = this.p.len, g = this.p.g, phi = this.p.gate * Math.PI / 180;
    const E = this.stateEnergy(t1, t2, w1, w2), c = (-(1 + M) * g * Math.cos(phi) - E) / (M * g * L);
    if (!N || c >= 1 - 1e-9) return false;
    const Th = (c <= -1 ? Math.PI : Math.acos(c)) * 0.995;
    for (let i = 0; i < N; i++) {
      const o = i * 4, b = N === 1 ? 0 : -Th + 2 * Th * (i + 0.5) / N, K = E - this.potential(phi, b);
      this.s[o] = phi; this.s[o + 1] = b; this.s[o + 2] = Math.sqrt(Math.max(0, 2 * K / (1 + M))); this.s[o + 3] = 0;
    }
    return true;
  },
  /* The gate's record starts again: when the run does, when the gate moves, and when m, L or g change its energies. */
  resetGate() {
    const N = this.N, M = this.p.mass, g = this.p.g;
    if (!this.sec || this.sec.length < N * SEC_MAX * 2) this.sec = new Float32Array(Math.max(1, N) * SEC_MAX * 2);
    this.secN = new Int32Array(N); this.secAll = 0; this.secWorst = 0; this.gateT = []; this.gatePasses = 0; this.gateFlash = -1;
    this.Ei = new Float64Array(N); for (let i = 0; i < N; i++) this.Ei[i] = this.energy(i);
    // Errors are read against the energy above hanging still, as the drift is: the zero at the pivot is arbitrary.
    this.Eref = Math.max(1e-9, (N ? this.Ei[0] : 0) + (1 + M) * g + M * g * this.p.len);
  },
  stateEnergy(t1, t2, w1, w2) {
    const M = this.p.mass, L = this.p.len, g = this.p.g;
    return 0.5 * (1 + M) * w1 * w1 + 0.5 * M * L * L * w2 * w2 + M * L * w1 * w2 * Math.cos(t1 - t2) - (1 + M) * g * Math.cos(t1) - M * g * L * Math.cos(t2);
  },
  /* One fourth-order Runge–Kutta step of h for one state (θ₁, θ₂, ω₁, ω₂), in place. */
  rk4(st, h) {
    const { k1, k2, k3, k4, tmp } = this;
    this.deriv(st[0], st[1], st[2], st[3], k1);
    for (let j = 0; j < 4; j++) tmp[j] = st[j] + k1[j] * h / 2;
    this.deriv(tmp[0], tmp[1], tmp[2], tmp[3], k2);
    for (let j = 0; j < 4; j++) tmp[j] = st[j] + k2[j] * h / 2;
    this.deriv(tmp[0], tmp[1], tmp[2], tmp[3], k3);
    for (let j = 0; j < 4; j++) tmp[j] = st[j] + k3[j] * h;
    this.deriv(tmp[0], tmp[1], tmp[2], tmp[3], k4);
    for (let j = 0; j < 4; j++) st[j] += h / 6 * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j]);
  },
  /* Copy i passed the gate during the step that started from `was`, a fraction f of the way through by a straight
     line. The crossing is found on the trajectory itself: a partial step of f·dt from `was`, with f corrected twice
     by Newton on θ₁ − φ, so the dot keeps the run's energy to the integrator's own accuracy. */
  pass(i, was, dt, f, phi) {
    const a = this.at;
    for (let it = 0; it < 2; it++) { a.set(was); this.rk4(a, f * dt); if (Math.abs(a[2]) > 1e-9) f = clamp(f - wrapAngle(a[0] - phi) / (a[2] * dt), 0, 1); }
    a.set(was); this.rk4(a, f * dt);
    if (this.secN[i] < SEC_MAX) { const k = (i * SEC_MAX + this.secN[i]) * 2; this.sec[k] = wrapAngle(a[1]); this.sec[k + 1] = a[3]; this.secN[i]++; }
    this.secAll++;
    if (!(this.p.damp > 0)) { const e = Math.abs(this.stateEnergy(a[0], a[1], a[2], a[3]) - this.Ei[i]) / this.Eref; if (e > this.secWorst) this.secWorst = e; }
    if (i === 0) { this.gateT.push(this.t + f * dt); if (this.gateT.length > 9) this.gateT.shift(); this.gatePasses++; this.gateFlash = this.t + f * dt; }
  },
  /* The front pendulum's widest angle, either arm, over its last 5 s of trail. */
  swing() { let a = 0; for (let k = 0; k < Math.min(this.tn, 300); k++) { const j = ((this.th - 1 - k + PEND_TRAIL) % PEND_TRAIL) * 2; a = Math.max(a, Math.abs(this.phist[j]), Math.abs(this.phist[j + 1])); } return a; },
  /* The front pendulum's time between passes: the last, the mean of the last four and their spread. */
  gatePeriod() {
    const T = this.gateT, n = T.length - 1;
    if (n < 1) return null;
    const iv = []; for (let k = Math.max(1, T.length - 4); k < T.length; k++) iv.push(T[k] - T[k - 1]);
    const mean = iv.reduce((a, b) => a + b, 0) / iv.length;
    return { last: T[T.length - 1] - T[T.length - 2], mean, n: iv.length, spread: Math.max(...iv) - Math.min(...iv) };
  },
  /* The small-swing normal modes for any mass and length ratio (upper arm 1 m and 1 kg, lower L and M):
     ω² = g/2L [(1+M)(1+L) ∓ √((1+M)²(1+L)² − 4(1+M)L)]. [ω₋, ω₊]. */
  modes() {
    const M = this.p.mass, l = this.p.len, g = this.p.g, a = (1 + M) * (1 + l), r = Math.sqrt(a * a - 4 * (1 + M) * l);
    return [Math.sqrt(g / (2 * l) * (a - r)), Math.sqrt(g / (2 * l) * (a + r))];
  },
  /* The least energy a flip needs: the lower arm over its elbow with the upper hanging, or the upper over the pivot
     with the lower hanging, whichever is lower. Below it neither arm can ever go over the top. */
  flipBar() { const M = this.p.mass, L = this.p.len, g = this.p.g; return Math.min(-(1 + M) * g + M * g * L, (1 + M) * g - M * g * L); },
  deriv(t1, t2, w1, w2, out) {
    const M = this.p.mass, L = this.p.len, g = this.p.g, b = this.p.damp;
    const d = t1 - t2, sd = Math.sin(d), cd = Math.cos(d), den = 2 + M - M * Math.cos(2 * d);
    out[0] = w1; out[1] = w2;
    out[2] = (-g * (2 + M) * Math.sin(t1) - M * g * Math.sin(t1 - 2 * t2) - 2 * sd * M * (w2 * w2 * L + w1 * w1 * cd)) / den - b * w1;
    out[3] = (2 * sd * (w1 * w1 * (1 + M) + g * (1 + M) * Math.cos(t1) + w2 * w2 * L * M * cd)) / (L * den) - b * w2;
  },
  energy(i) {
    const M = this.p.mass, L = this.p.len, g = this.p.g, s = this.s, o = i * 4;
    const t1 = s[o], t2 = s[o + 1], w1 = s[o + 2], w2 = s[o + 3];
    return 0.5 * (1 + M) * w1 * w1 + 0.5 * M * L * L * w2 * w2 + M * L * w1 * w2 * Math.cos(t1 - t2) - (1 + M) * g * Math.cos(t1) - M * g * L * Math.cos(t2);
  },
  step(dt) {
    const s = this.s, { st, was } = this, phi = this.p.gate * Math.PI / 180, tw = this.tw;
    for (let i = 0; i < this.N; i++) {
      const o = i * 4;
      for (let j = 0; j < 4; j++) was[j] = st[j] = s[o + j];
      this.rk4(st, dt);
      for (let j = 0; j < 4; j++) s[o + j] = st[j];
      // The gate: the upper arm passing φ the positive way, not wrapping round the far side.
      const a = wrapAngle(was[0] - phi), b = wrapAngle(st[0] - phi);
      if (a < 0 && b >= 0 && b - a < Math.PI) this.pass(i, was, dt, -a / (b - a), phi);
      // A fan copy's twin, until it parts.
      if (tw && !Number.isFinite(this.twAt[i])) { for (let j = 0; j < 4; j++) st[j] = tw[o + j]; this.rk4(st, dt); for (let j = 0; j < 4; j++) tw[o + j] = st[j]; }
    }
    if ((this.trailClock += dt) >= 1 / 60) {
      this.trailClock = 0;
      const L = this.p.len;
      for (let i = 0; i < this.N; i++) {
        const o = i * 4, k = (i * PEND_TRAIL + this.th) * 2;
        this.trails[k] = Math.sin(s[o]) + L * Math.sin(s[o + 1]); this.trails[k + 1] = Math.cos(s[o]) + L * Math.cos(s[o + 1]);
        this.phist[k] = wrapAngle(s[o]); this.phist[k + 1] = wrapAngle(s[o + 1]);
        const wm = Math.max(Math.abs(s[o + 2]), Math.abs(s[o + 3])); if (wm > this.wmax) this.wmax = wm;
      }
      this.th = (this.th + 1) % PEND_TRAIL; if (this.tn < PEND_TRAIL) this.tn++;
    }
  },
  separation() {
    if (this.N < 2) return NaN;
    const s = this.s, tau = Math.sqrt(1 / this.p.g);
    const a = wrapAngle(s[4] - s[0]), b = wrapAngle(s[5] - s[1]), c = (s[6] - s[2]) * tau, d = (s[7] - s[3]) * tau;
    return Math.sqrt(a * a + b * b + c * c + d * d);
  },
  /* The state-space distance between copy i and its twin, as separation() measures two copies. */
  twinGap(i) {
    const s = this.s, w = this.tw, o = i * 4, tau = Math.sqrt(1 / this.p.g);
    const a = wrapAngle(w[o] - s[o]), b = wrapAngle(w[o + 1] - s[o + 1]), c = (w[o + 2] - s[o + 2]) * tau, d = (w[o + 3] - s[o + 3]) * tau;
    return Math.sqrt(a * a + b * b + c * c + d * d);
  },
  /* Fan copies whose twins have parted: in the chaotic sea. */
  chaotic() { let k = 0; if (this.twAt) for (let i = 0; i < this.N; i++) if (Number.isFinite(this.twAt[i])) k++; return k; },
  after() {
    // The front pendulum's first flip over the top, of either arm.
    if (this.N && !Number.isFinite(this.flipAt) && (Math.floor((this.s[0] + Math.PI) / TAU) !== this.turns0[0] || Math.floor((this.s[1] + Math.PI) / TAU) !== this.turns0[1])) this.flipAt = this.t;
    if (this.tw) { for (let i = 0; i < this.N; i++) if (!Number.isFinite(this.twAt[i]) && this.twinGap(i) > TWIN_PARTED) this.twAt[i] = this.t; }
    // A fan spreads the copies on purpose: they are not neighbours, so there is no gap between them to follow.
    if (this.N < 2 || this.tw) return;
    if (this.t - this.sepClock >= 1 / 30 || this.sep.n === 0) {
      this.sepClock = this.t;
      const d = this.separation();
      this.sep.push(this.t, Math.log10(Math.max(d, 1e-14)));
      if (!Number.isFinite(this.divergeAt)) {
        if (this.t > 0.3 && d > 0) {
          // λ is the least-squares slope of ln δ against t, steadier than ln(δ/δ₀)/t through the first wobbles.
          const F = this.fit, y = Math.log(d); F.n++; F.t += this.t; F.y += y; F.tt += this.t * this.t; F.ty += this.t * y;
          const den = F.n * F.tt - F.t * F.t;
          this.lyap = F.n >= 10 && den > 0 ? (F.n * F.ty - F.t * F.y) / den : Math.log(d / this.p.delta) / this.t;
          // Halfway to parting on a log scale, the horizon is forecast from the growth so far and kept, so the Math
          // page sets a real forecast beside the moment the copies part, not one fitted to that moment.
          if (!Number.isFinite(this.predAt) && d >= Math.sqrt(this.p.delta * 0.1) && this.lyap > 0.2) { this.predAt = Math.log(0.1 / this.p.delta) / this.lyap; this.predFrom = this.t; }
        }
        if (d >= 0.1) this.divergeAt = this.t;
      }
    }
  },
  onParam(key) {
    if (key === 'mass' || key === 'len' || key === 'g') { this.E0 = this.energy(0); this.resetGate(); }
    // A gate in a new place records a new section.
    if (key === 'gate') this.resetGate();
    // Each view has its own composition, so a view change brings the camera home to frame it.
    if (key === 'view') {
      // Lay out at once, so hit tests and the 3D scene see the new view before the next frame is drawn.
      if (this.size && this.size.w) this.layout(this.size.w, this.size.h);
      if (is3D(this)) this.frame3(); else if (!camOf(this).fit) navFrame();
    }
  },
  /* Drift in percent of the energy above the hanging rest state: E's zero sits at the pivot, an arbitrary height, so |E0| can be almost nothing. */
  driftPct(E) { const M = this.p.mass, g = this.p.g, ref = this.E0 + (1 + M) * g + M * g * this.p.len; return ref > 0 ? (E - this.E0) / ref * 100 : 0; },
  /* Three ways to look at one run. Pendulum: the pendulum fills the stage. Both: the pendulum beside its map, so a
     dot on the map reads as a pose. Phase map: the map alone and large, with the torus it wraps onto beside it. The
     pendulum keeps its centred geometry while hidden, so the 3D dial, the units and the bobs never jump. */
  layout(w, h) {
    const L = this.p.len, v = this.p.view;
    this.tor = null;
    this.scale = 0.9 * Math.min(w / 2, h / 2) / (1 + L);
    this.pivot = { x: w / 2, y: h / 2 };
    if (v === 'pend') { const S = Math.min(w, h) * 0.78; this.sq = { x0: (w - S) / 2, y0: (h - S) / 2, S }; return; }
    // The rail sits on the right edge of a wide stage and along the bottom of one 720 px or narrower (stage.css),
    // the title and readout chips cover the top left and the hint the bottom left: everything keeps clear of them.
    // The rail is 124 px wide, 14 px in from the edge (stage.css), so beside it the layout keeps 152 px clear; the
    // title row and its readout chips end about 92 px down.
    const bar = w <= 720, right = bar ? 0 : 152, bottom = bar ? 74 : 0, top = Math.max(0.16 * h, 92);
    let hh = h - bottom;
    if (v === 'phase') {
      // Room for the axis labels: θ₂ and its ticks on the left, θ₁ and its ticks below, the caption above; the hint
      // sits under the θ₁ label. The map and the torus panel are centred together in what is left.
      const aw = w - right, padL = 66, padB = bar ? 50 : 88, padT = 22, uh = hh - top;
      if (aw >= uh * 1.45) {
        const S = Math.max(60, Math.min(uh - padT - padB, (aw - padL) * 0.58)), R = Math.min((aw - padL - S - 40) / 3.4, S * 0.3);
        const span = padL + S + (R >= 34 ? 32 + R * 3.24 : 0), x0 = Math.max(0, (aw - span) / 2) + padL, y0 = top + padT + (uh - padT - padB - S) / 2;
        this.sq = { x0, y0, S };
        if (R >= 34) this.tor = { x: x0 + S + 32 + R * 1.62, y: y0 + S / 2 - 25, R };
      } else {
        const S = Math.max(60, Math.min(aw - padL - 24, (uh - padT - padB) * (uh > aw * 1.25 ? 0.68 : 1))), x0 = padL + (aw - padL - 24 - S) / 2, y0 = top + padT;
        this.sq = { x0, y0, S };
        const room = uh - padT - S - padB, R = Math.min(aw * 0.2, (room - 50) / 2.8);
        if (R >= 30) this.tor = { x: x0 + S / 2, y: y0 + S + padB - 30 + R * 1.3, R };
      }
      return;
    }
    // Both: the hint bar sits along the bottom left of a wide stage, under the map's θ₁ label, so it keeps 44 px.
    if (!bar) { hh -= 44; }
    if (w - right >= hh * 1.15) {
      const pw = (w - right) * 0.46, aw = w - right - pw, S = Math.min(aw * 0.84, hh * 0.72);
      this.scale = 0.86 * Math.min(pw / 2, hh / 2) / (1 + L);
      this.pivot = { x: pw / 2 + 0.02 * w, y: hh / 2 };
      this.sq = { x0: pw + (aw - S) / 2 + 0.02 * w, y0: (hh - S) / 2 - 0.035 * h, S };
    } else {
      const uh = hh - top, ph = uh * 0.4, S = Math.min((w - right) * 0.72, (uh - ph) * 0.7);
      this.scale = 0.86 * Math.min(w / 2, ph / 2) / (1 + L);
      this.pivot = { x: (w - right) / 2, y: top + ph / 2 };
      this.sq = { x0: (w - right - S) / 2 + 0.05 * w, y0: top + ph + (uh - ph - S) / 2 - 0.03 * h, S };
    }
  },
  bobs(i) {
    const s = this.s, o = i * 4, S = this.scale, P = this.pivot, L = this.p.len;
    const x1 = P.x + S * Math.sin(s[o]), y1 = P.y + S * Math.cos(s[o]);
    return { x1, y1, x2: x1 + S * L * Math.sin(s[o + 1]), y2: y1 + S * L * Math.cos(s[o + 1]) };
  },
  pose(t1, t2) {
    const S = this.scale, P = this.pivot, L = this.p.len, x1 = P.x + S * Math.sin(t1), y1 = P.y + S * Math.cos(t1);
    return { x1, y1, x2: x1 + S * L * Math.sin(t2), y2: y1 + S * L * Math.cos(t2) };
  },
  bobR() { return [10, clamp(10 * Math.cbrt(this.p.mass), 5, 22)]; },
  unit() { return { name: 'm', k: 1 / this.scale }; },
  hitBob(p) {
    if (!this.N || this.p.view === 'phase') return null;
    const b = this.bobs(0), [r1, r2] = this.bobR(), sl = 12 / camOf(this).z;
    if (Math.hypot(p.x - b.x2, p.y - b.y2) < r2 + sl) return 2;
    if (Math.hypot(p.x - b.x1, p.y - b.y1) < r1 + sl) return 1;
    return null;
  },
  inSquare(p) { const q = this.sq; return this.p.view !== 'pend' && p.x >= q.x0 && p.x <= q.x0 + q.S && p.y >= q.y0 && p.y <= q.y0 + q.S; },
  anglesAt(p) { const q = this.sq; return [clamp((p.x - q.x0) / q.S, 0, 1) * TAU - Math.PI, Math.PI - clamp((p.y - q.y0) / q.S, 0, 1) * TAU]; },
  dotAt(i) { const q = this.sq, o = i * 4; return { x: q.x0 + (wrapAngle(this.s[o]) + Math.PI) / TAU * q.S, y: q.y0 + (Math.PI - wrapAngle(this.s[o + 1])) / TAU * q.S }; },

  /* ---------- the light gate and its Poincaré section ---------- */
  /* The gate stands on the upper bob's circle at φ: its eye there, its arm running out past the pendulum's reach. */
  gateGeom() {
    const P = this.pivot, S = this.scale, a = this.p.gate * Math.PI / 180, ux = Math.sin(a), uy = Math.cos(a), out = S * (1 + this.p.len) + 16;
    return { a, ux, uy, x: P.x + S * ux, y: P.y + S * uy, mx: P.x + out * ux, my: P.y + out * uy };
  },
  hitGate(p, sl = 10 / camOf(this).z) {
    if (this.p.view === 'phase') return false;
    const G = this.gateGeom(), dx = G.mx - G.x, dy = G.my - G.y, L2 = dx * dx + dy * dy || 1, u = clamp(((p.x - G.x) * dx + (p.y - G.y) * dy) / L2, 0, 1);
    return Math.hypot(p.x - G.x - u * dx, p.y - G.y - u * dy) < sl;
  },
  setGate(deg) {
    let v = Math.round(deg); if (v > 180) v -= 360; if (v < -180) v += 360;
    if (v !== this.p.gate) setParam(this, 'gate', v);
  },
  /* In 3D the gate stands off the dial: its head over the upper bob's circle, its arm out to a post, its beam down to
     the emitter. The scene hands over where (gate3: the head's height and the post's distance from the pivot, in
     stage pixels). The stage hands a press on any of them here, whichever tool is out, and the drag turns the gate
     round the pivot, kept at the angle it was taken at so it never jumps. */
  grip3(s) { const T = this.gate3, on = !!(s && T && this.p.view !== 'phase' && this.gateNear3(s, T, coarsePointer ? 26 : 14)); this.gateHot = on; return on; },
  gateNear3(s, T, reach) {
    const G = this.gateGeom(), P = this.pivot, mx = P.x + T.out * G.ux, my = P.y + T.out * G.uy;
    for (const [ax, ay, az, bx, by, bz] of [[G.x, G.y, T.top, mx, my, T.top], [mx, my, 0, mx, my, T.top], [G.x, G.y, 0, G.x, G.y, T.top]]) {
      const A = this.project3(ax, ay, az), B = this.project3(bx, by, bz); if (!A || !B) continue;
      const dx = B.x - A.x, dy = B.y - A.y, L2 = dx * dx + dy * dy || 1, u = clamp(((s.x - A.x) * dx + (s.y - A.y) * dy) / L2, 0, 1);
      if (Math.hypot(s.x - A.x - u * dx, s.y - A.y - u * dy) < reach) return true;
    }
    return false;
  },
  gateAngle3(s) { const p = this.pick3(s); return p ? Math.atan2(p.x - this.pivot.x, p.y - this.pivot.y) * 180 / Math.PI : null; },
  gripDown3(s) { const a = this.gateAngle3(s); this.gateHot = true; this.sel = -2; this.gateGrip = a == null ? null : { off: wrapAngle((this.p.gate - a) * Math.PI / 180) * 180 / Math.PI, moved: false }; },
  gripMove3(s) { const H = this.gateGrip, a = this.gateAngle3(s); if (!H || a == null) return; const was = this.p.gate; this.setGate(a + H.off); if (this.p.gate !== was) H.moved = true; },
  gripUp3() { if (this.gateGrip && this.gateGrip.moved) announce(`Light gate moved to ${this.p.gate}°`); this.gateGrip = null; },
  /* The section's frame for the run's energy at the gate: θ₂ within ±Th, ω₂ within ±W, and the band of ω₂ that energy
     allows at each θ₂ with ω₁ > 0. With the lower arm's spin ω₂ given, ω₁ > 0 can carry the rest of the energy up to
     the wide bound where ω₂ cos(φ − θ₂) ≤ 0, and only up to the narrow one on the other side. Cached. */
  secFrame() {
    const M = this.p.mass, L = this.p.len, g = this.p.g, phi = this.p.gate * Math.PI / 180, E = this.N && this.Ei ? this.Ei[0] : this.E0;
    const key = `${M}|${L}|${g}|${phi}|${E.toFixed(7)}`;
    if (this.secF && this.secF.key === key) return this.secF;
    const c = (-(1 + M) * g * Math.cos(phi) - E) / (M * g * L), reach = c < 1, Th = c <= -1 ? Math.PI : reach ? Math.acos(c) : 0;
    const K = 160, lo = new Float32Array(K + 1), hi = new Float32Array(K + 1);
    let W = 0;
    for (let k = 0; k <= K; k++) {
      const b = -Th + 2 * Th * k / K, e = Math.max(0, E - this.potential(phi, b)), sn = Math.sin(phi - b), kap = (1 + M * sn * sn) / (1 + M);
      const wide = Math.sqrt(2 * e / (M * L * L * kap)), narrow = Math.sqrt(2 * e / (M * L * L));
      if (Math.cos(phi - b) >= 0) { lo[k] = -wide; hi[k] = narrow; } else { lo[k] = -narrow; hi[k] = wide; }
      W = Math.max(W, wide);
    }
    return (this.secF = { key, phi, E, reach, Th: Math.max(Th, 1e-3), W: Math.max(W * 1.08, 1e-3), lo, hi, K });
  },
  secXY(t2, w2, F = this.secFrame()) { const q = this.sq; return { x: q.x0 + (t2 + F.Th) / (2 * F.Th) * q.S, y: q.y0 + (F.W - w2) / (2 * F.W) * q.S }; },
  secAt(p, F = this.secFrame()) { const q = this.sq; return [-F.Th + clamp((p.x - q.x0) / q.S, 0, 1) * 2 * F.Th, F.W - clamp((p.y - q.y0) / q.S, 0, 1) * 2 * F.W]; },
  /* ω₁ for a start through the gate at (θ₂, ω₂) with the run's energy, from ½(1+M)ω₁² + M L cos(φ − θ₂) ω₂ ω₁ +
     ½ M L² ω₂² = E − V; NaN where that energy cannot pass the gate the positive way. */
  spinFor(t2, w2, F = this.secFrame()) {
    const M = this.p.mass, L = this.p.len, e = F.E - this.potential(F.phi, t2), a = 0.5 * (1 + M), b = M * L * w2 * Math.cos(F.phi - t2), c = 0.5 * M * L * L * w2 * w2 - e, D = b * b - 4 * a * c;
    if (D < 0) return NaN;
    const w1 = (-b + Math.sqrt(D)) / (2 * a); return w1 > 1e-6 ? w1 : NaN;
  },
  /* A press on the section starts every copy through the gate at that point, with the run's energy. */
  startFromSection(p) {
    const F = this.secFrame(); if (!F.reach) return false;
    const [b, w] = this.secAt(p, F), r2d = 180 / Math.PI, t2 = Math.round(b * r2d * 10) / 10, w2 = Math.round(w * 100) / 100, w1 = this.spinFor(t2 / r2d, w2, F);
    if (!Number.isFinite(w1)) return false;
    Object.assign(this.p, { theta1: Math.round(F.phi * r2d), theta2: t2, w1, w2, fan: false });
    this.p.spinAt = [this.p.theta1, this.p.theta2];
    rebuild(this); for (const k of ['theta1', 'theta2', 'fan']) syncControl(k);
    return true;
  },
  /* The copy whose dot on the map is under the pointer, nearest first; -1 for none. */
  hitDot(p) {
    if (this.p.view === 'section' || !this.inSquare(p)) return -1;
    let best = -1, bd = 10 / camOf(this).z;
    for (let i = 0; i < this.N; i++) { const d = this.dotAt(i), r = Math.hypot(d.x - p.x, d.y - p.y); if (r < bd) { bd = r; best = i; } }
    return best;
  },
  /* A copy behind the front pendulum, by either of its bobs; -1 for none. */
  hitCopy(p, sl = 7 / camOf(this).z) {
    if (this.p.view === 'phase') return -1;
    const [r1, r2] = this.bobR();
    let best = -1, bd = Infinity;
    for (let i = 1; i < this.N; i++) {
      const b = this.bobs(i), d = Math.min(Math.hypot(p.x - b.x2, p.y - b.y2) - r2 * 0.7, Math.hypot(p.x - b.x1, p.y - b.y1) - r1 * 0.7);
      if (d < sl && d < bd) { bd = d; best = i; }
    }
    return best;
  },
  cursorAt(p) {
    if (this.p.view === 'section' && this.inSquare(p)) return Number.isFinite(this.spinFor(...this.secAt(p))) ? 'crosshair' : 'not-allowed';
    if (this.p.tool === 'gate') return this.hitGate(p) ? 'grab' : this.inSquare(p) || this.p.view !== 'phase' ? 'crosshair' : 'default';
    return this.hitDot(p) >= 0 ? 'pointer' : this.inSquare(p) ? 'crosshair' : this.hitBob(p) ? 'grab' : this.hitCopy(p) >= 0 || this.hitGate(p) ? 'pointer' : 'default';
  },
  setFromSquare(p) {
    const [t1, t2] = this.anglesAt(p), r2d = 180 / Math.PI;
    this.p.theta1 = Math.round(t1 * r2d);
    this.p.theta2 = Math.round(t2 * r2d * 10) / 10;
    rebuild(this); syncControl('theta1'); syncControl('theta2');
  },
  /* A click on a dot or a pendulum selects that copy; a press elsewhere on the map starts there; a front bob drags
     the start, and a front bob clicked without moving selects the front pendulum. Empty stage clears the selection. */
  pointerDown(p) {
    const v = this.p.view;
    // The section starts a run through the gate, whichever tool is out.
    if (v === 'section' && this.inSquare(p)) { this.drag = 'sec'; this.holding = true; this.startFromSection(p); return; }
    // The Gate tool moves the gate: round the pivot on the pendulum, or to a column of the map, θ₁ = φ. The run goes on.
    if (this.p.tool === 'gate') {
      if (this.inSquare(p)) { this.drag = 'gateMap'; this.setGate(this.anglesAt(p)[0] * 180 / Math.PI); }
      else if (v !== 'phase') { this.drag = 'gate'; this.setGate(Math.atan2(p.x - this.pivot.x, p.y - this.pivot.y) * 180 / Math.PI); this.sel = -2; }
      canvas.style.cursor = 'grabbing';
      return;
    }
    const dot = this.hitDot(p);
    if (dot >= 0) { this.sel = dot; return; }
    if (this.inSquare(p)) { this.drag = 'sq'; this.holding = true; this.setFromSquare(p); return; }
    const k = this.hitBob(p);
    if (k) { this.drag = k; this.pressAt = { ...p }; this.holding = true; canvas.style.cursor = 'grabbing'; return; }
    // A copy, else the gate's eye or arm, else nothing: the gate is inspected with any tool, and moved with its own.
    const c = this.hitCopy(p);
    this.sel = c >= 0 ? c : this.hitGate(p) ? -2 : -1;
  },
  pointerMove(p, e, down) {
    if (!down || !this.drag) return;
    if (this.drag === 'sec') { if (this.inSquare(p)) this.startFromSection(p); return; }
    if (this.drag === 'gate') { this.setGate(Math.atan2(p.x - this.pivot.x, p.y - this.pivot.y) * 180 / Math.PI); return; }
    if (this.drag === 'gateMap') { if (this.inSquare(p)) this.setGate(this.anglesAt(p)[0] * 180 / Math.PI); return; }
    if (this.drag === 'sq') { this.setFromSquare(p); return; }
    if (this.pressAt) { if (Math.hypot(p.x - this.pressAt.x, p.y - this.pressAt.y) < 3 / camOf(this).z) return; this.pressAt = null; }
    const r2d = 180 / Math.PI;
    if (this.drag === 1) this.p.theta1 = Math.round(Math.atan2(p.x - this.pivot.x, p.y - this.pivot.y) * r2d);
    else { const b = this.bobs(0); this.p.theta2 = Math.round(Math.atan2(p.x - b.x1, p.y - b.y1) * r2d * 10) / 10; }
    rebuild(this); syncControl('theta1'); syncControl('theta2');
  },
  pointerUp() { if (this.pressAt && (this.drag === 1 || this.drag === 2)) this.sel = 0; this.drag = null; this.pressAt = null; this.holding = false; },
  /* The selected copy, for the Details card: read-only figures, plus one action that reuses its pose as a start. */
  inspect() {
    if (this.sel === -2) return this.gateCard();
    const i = this.sel; if (i < 0 || i >= this.N) return null;
    const s = this.s, o = i * 4, L = this.p.len, deg = t => `${(wrapAngle(t) * 180 / Math.PI).toFixed(1)}°`, r2d = 180 / Math.PI;
    const a = wrapAngle(s[o] - s[0]), b = wrapAngle(s[o + 1] - s[1]), tau = Math.sqrt(1 / this.p.g), c = (s[o + 2] - s[2]) * tau, d = (s[o + 3] - s[3]) * tau, gap = Math.sqrt(a * a + b * b + c * c + d * d);
    const x = Math.sin(s[o]) + L * Math.sin(s[o + 1]), y = -(Math.cos(s[o]) + L * Math.cos(s[o + 1]));
    const rows = [
      ['Upper angle θ₁', deg(s[o]), 'The upper arm, measured from straight down, wrapped to ±180°. The map\'s horizontal axis.'],
      ['Lower angle θ₂', deg(s[o + 1]), 'The lower arm, measured from straight down, wrapped to ±180°. The map\'s vertical axis.'],
      ['Upper spin ω₁', `${s[o + 2].toFixed(2)} rad/s`, 'How fast the upper arm turns. Not on the map: it is one of the two hidden coordinates of the 4-D state.'],
      ['Lower spin ω₂', `${s[o + 3].toFixed(2)} rad/s`, 'How fast the lower arm turns. Not on the map: the other hidden coordinate.'],
      ['Energy E', fmtQ(this, 'spec', this.energy(i), { digits: 4 }), 'Kinetic plus potential, per kilogram of the upper bob, with the zero at the pivot.'],
      ['Lower bob position', fmtPos(this, x, y), 'Across and up from the pivot, with the upper arm 1 m long.'],
      ['Gate passes', `${this.secN ? this.secN[i] : 0}`, 'How often this copy\'s upper arm has passed the gate the positive way: its dots on the section.'],
    ];
    if (this.tw) rows.push(['Its twin', Number.isFinite(this.twAt[i]) ? `parted at t = ${this.twAt[i].toFixed(1)} s` : `${this.twinGap(i).toExponential(1)} away`, `This copy runs beside a twin started ${TWIN.toExponential(0)} rad off. A twin that drifts ${TWIN_PARTED.toExponential(0)} away marks the copy as chaotic; one that stays near marks it regular so far.`]);
    if (i > 0) rows.push(['Started apart by', `${(i * this.p.delta).toExponential(1)} rad`, 'This copy began with θ₂ larger than the front one\'s by this much, and nothing else different.'],
      ['Distance from the front copy', gap < 1e-3 ? gap.toExponential(2) : gap.toFixed(3), 'The distance between the two states in all four coordinates (spins in units of √(L/g)), as the separation chart measures it.']);
    return { id: `copy-${i}`, kicker: i === 0 ? `Front pendulum · 1 of ${this.N}` : `Copy ${i + 1} of ${this.N}`, short: i === 0 ? 'Front copy' : `Copy ${i + 1}`, focus: 'Lower angle θ₂', title: 'Double pendulum', rgb: this.rgbOf(i), color: this.colorOf(i), rows,
      actions: [{ label: 'Start every copy from this pose', run: () => { this.p.theta1 = Math.round(wrapAngle(s[o]) * r2d); this.p.theta2 = Math.round(wrapAngle(s[o + 1]) * r2d * 10) / 10; rebuild(this); syncControl('theta1'); syncControl('theta2'); } }] };
  },
  /* The gate, for the Details card: where it stands, what it timed and what it recorded. */
  gateCard() {
    const G = this.gatePeriod(), F = this.secFrame(), damped = this.p.damp > 0;
    const rows = [
      ['Gate angle φ', `${this.p.gate}°`, 'Where the gate stands on the upper arm\'s swing, from straight down. The upper bob breaks its beam as it passes.'],
      ['Passes', `${this.gatePasses}`, 'How often the front pendulum\'s upper arm has passed the gate the positive way, counter-clockwise.'],
      ['Last interval', G ? `${G.last.toFixed(3)} s` : '—', 'The time between the front pendulum\'s last two passes.'],
      ['Mean of the last four', G ? `${G.mean.toFixed(3)} s` : '—', 'Steady for a periodic swing such as a normal mode; wandering for chaos.'],
      ['Section dots', `${this.secAll}`, 'Every copy leaves a dot at its (θ₂, ω₂) each time it passes the gate: the Poincaré section.'],
      ['Energy of the dots', damped ? 'damped' : this.secAll ? `${this.secWorst.toExponential(1)} off at worst` : '—', 'Each dot is found on its copy\'s own path, so it keeps that copy\'s start energy to the integrator\'s accuracy. The share is of the energy above hanging still.'],
      ['θ₂ reached at the gate', F.reach ? `±${(F.Th * 180 / Math.PI).toFixed(0)}°` : 'none', 'With the front pendulum\'s energy, the lower arm can be anywhere in this range as the upper passes the gate.'],
    ];
    if (this.tw) rows.push(['Chaotic copies', `${this.chaotic()} of ${this.N}`, `Each copy runs beside a twin started ${TWIN.toExponential(0)} rad off; a copy is chaotic once its twin is ${TWIN_PARTED.toExponential(0)} away.`]);
    return { id: 'gate', kicker: 'Instrument', short: 'Gate', title: 'Light gate', color: THEME.amber, rgb: [242, 165, 65], focus: 'Last interval', rows,
      actions: [{ label: 'Clear the section', run: () => this.resetGate() }, { label: 'Gate straight down', run: () => this.setGate(0) }] };
  },
  /* ---------- the selection contract (ARCHITECTURE.md): a copy by its place in the row, 0 the front pendulum ---------- */
  // The gate is 'gate', held as sel −2, so every test for a copy (sel ≥ 0) passes it by.
  selectedId() { return this.sel === -2 ? 'gate' : this.sel >= 0 && this.sel < this.N ? this.sel : null; },
  select(id) { if (id == null) { this.sel = -1; return true; } if (id === 'gate') { this.sel = -2; return true; } if (!(id >= 0 && id < this.N)) return false; this.sel = id; return true; },
  /* Its dot on the map, the front pendulum's bobs, then any copy's, then the gate, within the Select tool's reach. */
  pick(s) {
    const f = pickFrame(this, s); if (!f) return null;
    const d = this.hitDot(f.p); if (d >= 0) return d;
    if (this.hitBob(f.p)) return 0;
    const c = this.hitCopy(f.p, PICK_PX * f.k); if (c >= 0) return c;
    return this.hitGate(f.p, PICK_PX * f.k) ? 'gate' : null;
  },
  objectsName: 'Copies',
  objectCols: [
    { label: 'Energy', unit: () => unitOf(pendulum, 'spec')[1], text: v => (Number.isFinite(v) ? sig(v * unitOf(pendulum, 'spec')[0], 4) : '—') },
    { label: 'From front', unit: () => '', text: v => (!Number.isFinite(v) ? '—' : v < 1e-3 ? v.toExponential(1) : v.toFixed(3)) },
    { label: 'θ₂', unit: () => '°', text: v => (Number.isFinite(v) ? v.toFixed(1) : '—') },
  ],
  objects() {
    const out = [], s = this.s, tau = Math.sqrt(1 / this.p.g);
    for (let i = 0; i < this.N; i++) {
      const o = i * 4, a = wrapAngle(s[o] - s[0]), b = wrapAngle(s[o + 1] - s[1]), c = (s[o + 2] - s[2]) * tau, d = (s[o + 3] - s[3]) * tau;
      out.push({ id: i, name: i === 0 ? 'Front copy' : `Copy ${i + 1}`, kind: i === 0 ? 'Front pendulum' : 'Double pendulum', v: [this.energy(i), Math.sqrt(a * a + b * b + c * c + d * d), wrapAngle(s[o + 1]) * 180 / Math.PI] });
    }
    // The gate is an object too, with no energy or angle of its own.
    out.push({ id: 'gate', name: 'Light gate', kind: `Gate at ${this.p.gate}°`, v: [NaN, NaN, NaN] });
    return out;
  },
  /* The director's areas of interest (js/shell/director.js), in stage pixels: the front pendulum's tip, where every
     copy's tip is (strong once the copies have parted), and in the views with the map, the copies' dots on it. */
  interest() {
    const out = [], N = this.N, s = this.s, v = this.p.view, S = this.scale;
    if (!N) return out;
    const spread = (xs, ys) => { let x = 0, y = 0, r = 0; for (let i = 0; i < N; i++) { x += xs[i] / N; y += ys[i] / N; } for (let i = 0; i < N; i++) r = Math.max(r, Math.hypot(xs[i] - x, ys[i] - y)); return { x, y, r }; };
    const xs = new Float64Array(N), ys = new Float64Array(N);
    if (v !== 'phase') {
      for (let i = 0; i < N; i++) { const b = this.bobs(i); xs[i] = b.x2; ys[i] = b.y2; }
      out.push({ x: xs[0], y: ys[0], r: S * (0.35 + 0.5 * this.p.len), w: 0.4, key: 'tip', label: 'The pendulum tips' });
      if (N > 1) { const c = spread(xs, ys); out.push({ x: c.x, y: c.y, r: Math.max(c.r * 1.25, S * 0.3), w: Number.isFinite(this.divergeAt) ? 0.7 : 0.25, key: 'spread', label: 'Where the copies part' }); }
    }
    if (v === 'section') { const q = this.sq; out.push({ x: q.x0 + q.S / 2, y: q.y0 + q.S / 2, r: q.S * 0.5, w: 0.45, key: 'section', label: 'The Poincaré section' }); }
    else if (v !== 'pend') {
      const q = this.sq;
      for (let i = 0; i < N; i++) { xs[i] = q.x0 + (wrapAngle(s[i * 4]) + Math.PI) / TAU * q.S; ys[i] = q.y0 + (Math.PI - wrapAngle(s[i * 4 + 1])) / TAU * q.S; }
      const c = spread(xs, ys);
      out.push({ x: c.x, y: c.y, r: Math.max(c.r * 1.3, q.S * 0.15), w: v === 'phase' ? 0.55 : 0.45, key: 'map', label: 'The copies on the phase map' });
    }
    return out;
  },
  /* The head-up display: its readings, and the selected copy in stage pixels: its lower bob where the pendulums
     show, its dot on the map in the Phase map view. */
  hud: [['Energy E (front pendulum)', 'ENERGY E'], ['Energy drift', 'E DRIFT'], ['Lyapunov estimate λ', 'LYAPUNOV λ'], ['Copies diverged (δ ≥ 0.1)', 'DIVERGED']],
  spot(id, three) {
    if (id === 'gate') {
      if (this.p.view === 'phase') return null;
      const G = this.gateGeom();
      if (three) { const s = this.project3(G.x, G.y, 0.2); return s && { x: s.x, y: s.y, r: 12 }; }
      const s = toScreen(this, G.x, G.y); return { x: s.x, y: s.y, r: 10 * s.z };
    }
    const i = id == null ? -1 : id; if (i < 0 || i >= this.N) return null;
    if (this.p.view === 'phase') { if (three) return null; const d = this.dotAt(i), s = toScreen(this, d.x, d.y); return { x: s.x, y: s.y, r: 7 }; }
    const b = this.bobs(i), r = this.bobR()[1];
    if (three) { const s = this.project3(b.x2, b.y2, 0.2); return s && { x: s.x, y: s.y, r: 12 }; }
    const s = toScreen(this, b.x2, b.y2); return { x: s.x, y: s.y, r: r * s.z };
  },
  inspectHint: 'Click a pendulum on the stage, or a dot on the phase map, to inspect that copy here. Select (Q) picks the front pendulum without dragging it, or the light gate.',
  colorOf(i) { return this.N === 1 ? THEME.text : RAMP_HEAT.css[Math.round(70 + 185 * i / Math.max(1, this.N - 1))]; },
  rgbOf(i) { return this.N === 1 ? [222, 228, 236] : rampRgb(RAMP_HEAT, Math.round(70 + 185 * i / Math.max(1, this.N - 1))); },

  /* ---------- phase map: the energy landscape the copies move on ---------- */
  /* Potential energy per unit m₁ with L₁ = 1, zero at the pivot; E = kinetic + this, as in energy(). */
  potential(t1, t2) { const M = this.p.mass, g = this.p.g; return -(1 + M) * g * Math.cos(t1) - M * g * this.p.len * Math.cos(t2); },
  /* V on a grid over the square (row 0 is θ₂ = +π, the top edge), and a small shaded picture of it with contour
     bands: the hanging basin dark in the middle, the inverted corners lighter. Rebuilt when m, L or g change. */
  landscape() {
    const M = this.p.mass, L = this.p.len, g = this.p.g, key = `${M}|${L}|${g}`;
    if (this.land && this.land.key === key) return this.land;
    const n = LAND_N, V = new Float32Array(n * n), hi = (1 + M) * g + M * g * L, lo = -hi;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) V[j * n + i] = this.potential(-Math.PI + TAU * i / (n - 1), Math.PI - TAU * j / (n - 1));
    const R = LAND_PX, c = document.createElement('canvas'); c.width = c.height = R;
    const ctx = c.getContext('2d'), img = ctx.createImageData(R, R), d = img.data;
    for (let y = 0; y < R; y++) for (let x = 0; x < R; x++) {
      const v = (this.potential(-Math.PI + TAU * (x + 0.5) / R, Math.PI - TAU * (y + 0.5) / R) - lo) / (hi - lo);
      const band = 0.5 * Math.pow(0.5 + 0.5 * Math.cos(v * TAU * 7), 24), o = (y * R + x) * 4;
      d[o] = 10 + 24 * v + 26 * band; d[o + 1] = 15 + 32 * v + 36 * band; d[o + 2] = 24 + 44 * v + 46 * band; d[o + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    this.land = { key, n, V, lo, hi, step: (hi - lo) / 300, img: c };
    return this.land;
  },
  /* Marching squares on the landscape grid: the curve V(θ₁, θ₂) = level as segments in square units (0 to 1). */
  contour(level) {
    const { n, V } = this.landscape(), seg = [], s = 1 / (n - 1);
    for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) {
      const a = V[j * n + i], b = V[j * n + i + 1], c = V[(j + 1) * n + i + 1], d = V[(j + 1) * n + i];
      const k = (a > level ? 8 : 0) | (b > level ? 4 : 0) | (c > level ? 2 : 0) | (d > level ? 1 : 0);
      if (k === 0 || k === 15) continue;
      const u = i * s, w = j * s;
      const T = () => [u + s * (level - a) / (b - a), w], R = () => [u + s, w + s * (level - b) / (c - b)];
      const B = () => [u + s * (level - d) / (c - d), w + s], Lf = () => [u, w + s * (level - a) / (d - a)];
      const add = (p, q) => { p = p(); q = q(); seg.push(p[0], p[1], q[0], q[1]); };
      switch (k) {
        case 1: case 14: add(Lf, B); break;
        case 2: case 13: add(B, R); break;
        case 3: case 12: add(Lf, R); break;
        case 4: case 11: add(T, R); break;
        case 6: case 9: add(T, B); break;
        case 7: case 8: add(Lf, T); break;
        case 5: add(Lf, T); add(B, R); break; // saddle: the two low corners each get cut off
        case 10: add(T, R); add(Lf, B); break;
      }
    }
    return seg;
  },
  edgeOf(level, slot) {
    const key = this.landscape().key + '@' + level.toFixed(4);
    if (!this[slot] || this[slot].key !== key) this[slot] = { key, seg: this.contour(level) };
    return this[slot].seg;
  },
  /* Where energy E cannot reach (V > E), darkened and hatched, at the landscape's resolution. Cached per level. */
  forbidden(E) {
    const key = this.landscape().key + '@' + E.toFixed(4);
    if (this.dark && this.dark.key === key) return this.dark.img;
    const R = LAND_PX, c = (this.dark && this.dark.img) || document.createElement('canvas'); c.width = c.height = R;
    const ctx = c.getContext('2d'), img = ctx.createImageData(R, R), d = img.data;
    for (let y = 0; y < R; y++) for (let x = 0; x < R; x++) {
      if (this.potential(-Math.PI + TAU * (x + 0.5) / R, Math.PI - TAU * (y + 0.5) / R) <= E) continue;
      const o = (y * R + x) * 4, stripe = (x + y) % 6 < 1;
      d[o] = stripe ? 40 : 4; d[o + 1] = stripe ? 48 : 6; d[o + 2] = stripe ? 60 : 10; d[o + 3] = stripe ? 150 : 178;
    }
    ctx.putImageData(img, 0, 0);
    this.dark = { key, img: c };
    return c;
  },
  strokeSeg(g, seg, q, color, width, dash, glow) {
    g.save(); g.strokeStyle = color; g.setLineDash(dash); g.lineCap = 'round';
    for (const [lw, a] of glow ? [[width * 4, 0.16], [width, 1]] : [[width, 0.9]]) {
      g.lineWidth = lw; g.globalAlpha = a; g.beginPath();
      for (let i = 0; i < seg.length; i += 4) { g.moveTo(q.x0 + seg[i] * q.S, q.y0 + seg[i + 1] * q.S); g.lineTo(q.x0 + seg[i + 2] * q.S, q.y0 + seg[i + 3] * q.S); }
      g.stroke();
    }
    g.restore();
  },
  /* The map: landscape, reach, trails, copies, the hover preview and labelled axes. o.px sets the line scale (the
     3D plate paints at 1), o.hover overrides the pointer. */
  drawPhase(g, o = {}) {
    const q = this.sq, N = this.N, px = o.px || 1 / camOf(this).z, land = this.landscape(), deg = t => Math.round(t * 180 / Math.PI);
    const mx = th => q.x0 + (th + Math.PI) / TAU * q.S, my = th => q.y0 + (Math.PI - th) / TAU * q.S, font = THEME.mono;
    g.save();
    g.imageSmoothingEnabled = true; g.drawImage(land.img, q.x0, q.y0, q.S, q.S);
    const E = N ? Math.round(this.energy(0) / land.step) * land.step : NaN, open = !(E < land.hi - land.step), flip = this.p.mapBg === 'flip';
    // Shaded by time to flip, the map computes a little more each frame, coarse first, and darkens nothing: the
    // dashed curve is where the energy runs out for any flip at all.
    const FM = flip ? this.flipWork(o.budget ?? 6) : null;
    if (FM) {
      g.drawImage(FM.img, q.x0, q.y0, q.S, q.S);
      this.strokeSeg(g, this.edgeOf(this.flipBar(), 'edgeF'), q, '#bdf2f8', 1.5 * px, [6 * px, 4 * px], false);
    }
    if (N && !open) {
      if (!flip) g.drawImage(this.forbidden(E), q.x0, q.y0, q.S, q.S);
      this.strokeSeg(g, this.edgeOf(E, 'edgeE'), q, THEME.cyan, 1.6 * px, [], true);
    }
    // Quarter grid, the frame, and the torus marks: opposite edges with the same arrows are one edge.
    g.strokeStyle = THEME.text; g.globalAlpha = 0.09; g.lineWidth = px; g.beginPath();
    for (const f of [0.25, 0.5, 0.75]) { g.moveTo(q.x0 + q.S * f, q.y0); g.lineTo(q.x0 + q.S * f, q.y0 + q.S); g.moveTo(q.x0, q.y0 + q.S * f); g.lineTo(q.x0 + q.S, q.y0 + q.S * f); }
    g.stroke(); g.globalAlpha = 1;
    g.strokeStyle = 'rgba(214,184,130,0.55)'; g.lineWidth = 1.5 * px; g.strokeRect(q.x0, q.y0, q.S, q.S);
    const chev = (x, y, dx, dy) => { const a = 5 * px; g.beginPath(); g.moveTo(x - dx * a - dy * a, y - dy * a + dx * a); g.lineTo(x, y); g.lineTo(x - dx * a + dy * a, y - dy * a - dx * a); g.stroke(); };
    g.strokeStyle = 'rgba(214,184,130,0.9)'; g.lineWidth = 1.6 * px;
    for (const x of [q.x0, q.x0 + q.S]) chev(x, q.y0 + q.S / 2 - 3 * px, 0, -1);
    for (const y of [q.y0, q.y0 + q.S]) { chev(q.x0 + q.S / 2 - 4 * px, y, 1, 0); chev(q.x0 + q.S / 2 + 4 * px, y, 1, 0); }
    // The gate is the column θ₁ = φ: a path crossing it rightward is a pass, and leaves a dot on the section.
    const gx = mx(this.p.gate * Math.PI / 180), lit = this.gateFlash >= 0 && this.t - this.gateFlash < 0.15;
    g.strokeStyle = THEME.amber; g.globalAlpha = lit ? 0.9 : 0.5; g.lineWidth = (lit ? 1.8 : 1.2) * px; g.setLineDash([2 * px, 4 * px]);
    g.beginPath(); g.moveTo(gx, q.y0); g.lineTo(gx, q.y0 + q.S); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
    g.font = `500 ${9.5 * px}px ${font}`; g.fillStyle = THEME.amber; g.textAlign = gx > q.x0 + q.S - 40 * px ? 'right' : 'left'; g.textBaseline = 'top';
    g.fillText('gate', gx + (g.textAlign === 'right' ? -4 : 4) * px, q.y0 + 4 * px);
    // Trails as lines that fade with age and break where a path wraps across an edge.
    if (this.p.trails && this.tn > 1) {
      const len = Math.min(this.tn, Math.round(this.p.trailLen)), C = 6, sel = this.sel < N ? this.sel : -1, dim = sel >= 0 ? 0.55 : 1;
      g.lineJoin = 'round';
      // The selected copy's path goes last and brightest, over the others, which step back a little.
      for (const i of [...Array(N).keys()].reverse().filter(k => k !== sel).concat(sel >= 0 ? [sel] : [])) {
        const base = i === sel ? 1 : (N > 8 ? 0.5 : 0.85) * dim;
        g.strokeStyle = this.colorOf(i); g.lineWidth = (i === sel ? 2 : 1.3) * px;
        for (let c = 0; c < C; c++) {
          const k0 = Math.floor(c * len / C), k1 = Math.min(len - 1, Math.floor((c + 1) * len / C));
          g.globalAlpha = base * (0.1 + 0.9 * Math.pow((c + 1) / C, 1.6));
          g.beginPath();
          let pa = 0, pb = 0;
          for (let k = k0; k <= k1; k++) {
            const idx = (this.th - len + k + PEND_TRAIL) % PEND_TRAIL, oo = (i * PEND_TRAIL + idx) * 2, a = this.phist[oo], b = this.phist[oo + 1];
            if (k === k0 || Math.abs(a - pa) > Math.PI || Math.abs(b - pb) > Math.PI) g.moveTo(mx(a), my(b)); else g.lineTo(mx(a), my(b));
            pa = a; pb = b;
          }
          g.stroke();
        }
      }
      g.globalAlpha = 1;
    }
    for (let i = N - 1; i >= 1; i--) { g.fillStyle = this.colorOf(i); g.beginPath(); g.arc(mx(wrapAngle(this.s[i * 4])), my(wrapAngle(this.s[i * 4 + 1])), 3.4, 0, TAU); g.fill(); }
    if (N) {
      const x = mx(wrapAngle(this.s[0])), y = my(wrapAngle(this.s[1]));
      g.shadowColor = this.colorOf(0); g.shadowBlur = 14; g.fillStyle = this.colorOf(0);
      g.beginPath(); g.arc(x, y, 6, 0, TAU); g.fill(); g.shadowBlur = 0;
      g.strokeStyle = THEME.text; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, 8.5, 0, TAU); g.stroke();
    }
    // The selected copy: a dashed ring and its number, the same mark it carries on the pendulum and the torus.
    if (this.sel >= 0 && this.sel < N) {
      const d = this.dotAt(this.sel), r = (this.sel ? 9 : 13) * px;
      g.strokeStyle = THEME.amber; g.lineWidth = 1.6 * px; g.setLineDash([3 * px, 2.5 * px]);
      g.beginPath(); g.arc(d.x, d.y, r, 0, TAU); g.stroke(); g.setLineDash([]);
      g.font = `600 ${10.5 * px}px ${font}`; g.fillStyle = THEME.amber; g.textAlign = 'left'; g.textBaseline = 'middle';
      g.fillText(this.sel ? `#${this.sel + 1}` : 'front', d.x + r + 4 * px, d.y);
    }
    // Pointing at the map previews that start: crosshair, its own reach (dashed) and the angles.
    const hv = o.hover !== undefined ? o.hover : this.hover;
    if (hv && this.inSquare(hv) && this.drag !== 'sq') {
      const [t1, t2] = this.anglesAt(hv), Eh = Math.round(this.potential(t1, t2) / land.step) * land.step;
      if (Eh < land.hi - land.step) this.strokeSeg(g, this.edgeOf(Eh, 'edgeH'), q, THEME.amber, 1.3 * px, [5 * px, 4 * px], false);
      g.strokeStyle = THEME.amber; g.globalAlpha = 0.55; g.lineWidth = px; g.setLineDash([3 * px, 4 * px]);
      g.beginPath(); g.moveTo(hv.x, q.y0); g.lineTo(hv.x, q.y0 + q.S); g.moveTo(q.x0, hv.y); g.lineTo(q.x0 + q.S, hv.y); g.stroke();
      g.setLineDash([]); g.globalAlpha = 1;
      // Shaded by time to flip, the box also reads the start's own time from the finest grid finished.
      const ft = flip ? this.flipSay(t1, t2) : null, glyph = this.p.view === 'phase' && !o.noGlyph;
      const lines = [`θ₁ ${deg(t1)}°   θ₂ ${deg(t2)}°`, ...(ft ? [ft] : []), 'click to start here'];
      g.font = `500 ${11 * px}px ${font}`;
      const bw = Math.max(...lines.map(l => g.measureText(l).width)) + (glyph ? 54 : 16) * px, bh = ((glyph ? 44 : 38) + 14 * (lines.length - 2)) * px;
      const bx = hv.x + 14 * px + bw > q.x0 + q.S ? hv.x - 14 * px - bw : hv.x + 14 * px, by = hv.y + 12 * px + bh > q.y0 + q.S ? hv.y - 12 * px - bh : hv.y + 12 * px;
      g.fillStyle = 'rgba(8,11,17,0.88)'; g.strokeStyle = 'rgba(242,165,65,0.6)'; g.lineWidth = px;
      g.beginPath(); rrect(g, bx, by, bw, bh, 6 * px); g.fill(); g.stroke();
      g.textAlign = 'left'; g.textBaseline = 'top';
      g.fillStyle = THEME.text; g.fillText(lines[0], bx + 8 * px, by + 6 * px);
      g.font = `400 ${10 * px}px ${font}`;
      for (let k = 1; k < lines.length; k++) { g.fillStyle = k < lines.length - 1 ? THEME.amber : THEME.muted; g.fillText(lines[k], bx + 8 * px, by + (21 + 14 * (k - 1)) * px); }
      // With no pendulum on the stage, the box shows the pose itself: a small pendulum hanging from its pivot.
      if (glyph) {
        const k = 18 * px / (1 + this.p.len), cx = bx + bw - 25 * px, cy = by + bh / 2, x1 = cx + k * Math.sin(t1), y1 = cy + k * Math.cos(t1);
        const x2 = x1 + k * this.p.len * Math.sin(t2), y2 = y1 + k * this.p.len * Math.cos(t2);
        g.strokeStyle = THEME.amber; g.lineWidth = 1.6 * px; g.lineCap = 'round';
        g.beginPath(); g.moveTo(cx, cy); g.lineTo(x1, y1); g.lineTo(x2, y2); g.stroke(); g.lineCap = 'butt';
        g.fillStyle = THEME.text; for (const [x, y, r] of [[cx, cy, 1.8], [x1, y1, 2.6], [x2, y2, 2.6]]) { g.beginPath(); g.arc(x, y, r * px, 0, TAU); g.fill(); }
      }
    }
    if (o.labels !== false) {
      g.font = `400 ${10 * px}px ${font}`; g.fillStyle = THEME.muted;
      g.textAlign = 'center'; g.textBaseline = 'top';
      for (const t of [-180, -90, 0, 90, 180]) g.fillText(`${t}°`.replace('-', '−'), mx(t * Math.PI / 180), q.y0 + q.S + 7 * px);
      g.textAlign = 'right'; g.textBaseline = 'middle';
      for (const t of [-180, -90, 0, 90, 180]) g.fillText(`${t}°`.replace('-', '−'), q.x0 - 8 * px, my(t * Math.PI / 180));
      const display = getComputedStyle(document.documentElement).getPropertyValue('--font-display');
      g.font = `600 ${13 * px}px ${display}`; g.textAlign = 'center'; g.textBaseline = 'top';
      g.fillStyle = THEME.amber; g.fillText('θ₁  upper arm', q.x0 + q.S / 2, q.y0 + q.S + 24 * px);
      g.save(); g.translate(q.x0 - 46 * px, q.y0 + q.S / 2); g.rotate(-Math.PI / 2); g.fillStyle = THEME.cyan; g.fillText('θ₂  lower arm', 0, 0); g.restore();
      if (N) {
        // Where the front pendulum is now, on each axis.
        const tri = (x, y, dx, dy, c) => { const a = 5 * px; g.fillStyle = c; g.beginPath(); g.moveTo(x, y); g.lineTo(x + dx * a - dy * a, y + dy * a + dx * a); g.lineTo(x + dx * a + dy * a, y + dy * a - dx * a); g.fill(); };
        tri(mx(wrapAngle(this.s[0])), q.y0 + q.S + 1, 0, 1, THEME.amber); tri(q.x0 - 1, my(wrapAngle(this.s[1])), -1, 0, THEME.cyan);
      }
      // What the map is: two of the state's four coordinates, so it is a projection and paths may cross on it.
      g.font = `400 ${10.5 * px}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'bottom';
      if (FM) {
        const say = [`time for either arm to flip, from rest: bright soon, dim late, dark not in ${FLIP_T} s${FM.done ? '' : ` · ${FM.n} × ${FM.n}…`}`, `time to flip from rest${FM.done ? '' : ` · ${FM.n} × ${FM.n}…`}`].find(t => g.measureText(t).width <= q.S + 30 * px);
        if (say) { g.fillStyle = THEME.amber; g.fillText(say, q.x0 + q.S / 2, q.y0 - 6 * px); }
      } else if (open && N) { g.fillStyle = THEME.cyan; g.fillText('enough energy to flip both arms: the whole map is open', q.x0 + q.S / 2, q.y0 - 6 * px); }
      else {
        const say = ['angles (θ₁, θ₂) of the 4-D state (θ₁, θ₂, ω₁, ω₂): a projection, so paths may cross', 'θ₁, θ₂ of the 4-D state: a projection, so paths may cross', 'a projection of the 4-D state'].find(t => g.measureText(t).width <= q.S + 30 * px);
        if (say) { g.fillStyle = THEME.muted; g.fillText(say, q.x0 + q.S / 2, q.y0 - 6 * px); }
      }
    }
    g.restore();
  },
  /* ---------- the flip map: for each start at rest, how long until either arm first goes over the top ---------- */
  flipState() {
    const key = `${this.p.mass}|${this.p.len}|${this.p.g}|${this.p.damp}`;
    if (!this.flip || this.flip.key !== key) { this.flip = { key, lvl: 0, idx: 0, n: 0, T: null, prev: null, pn: 0, img: document.createElement('canvas'), done: false, stats: null, last: null }; this.flipLevel(this.flip); }
    return this.flip;
  },
  flipLevel(F) { const n = F.n = FLIP_LEVELS[F.lvl]; F.T = new Float32Array(n * n).fill(NaN); F.idx = 0; F.img.width = F.img.height = n; },
  /* The time a start at rest (θ₁, θ₂) takes until either arm passes straight up, at 1/240 s; Infinity if not in the horizon. */
  flipTime(t1, t2) {
    const s = this.fst; s[0] = t1; s[1] = t2; s[2] = 0; s[3] = 0;
    for (let k = 1, K = Math.round(FLIP_T / FLIP_DT); k <= K; k++) { this.rk4(s, FLIP_DT); if (Math.abs(s[0]) > Math.PI || Math.abs(s[1]) > Math.PI) return k * FLIP_DT; }
    return Infinity;
  },
  /* Up to ms of work on the current grid. The map is symmetric under (θ₁, θ₂) → (−θ₁, −θ₂), so half the starts are
     run and mirrored. Each finished grid is kept with its tally while the next, twice as fine, fills in over it. */
  flipWork(ms) {
    const F = this.flipState(); if (F.done) return F;
    const t0 = performance.now(), n = F.n, half = n * n / 2;
    while (F.idx < half) {
      const j = Math.floor(F.idx / n), i = F.idx % n, T = this.flipTime(-Math.PI + TAU * (i + 0.5) / n, Math.PI - TAU * (j + 0.5) / n);
      F.T[j * n + i] = T; F.T[(n - 1 - j) * n + (n - 1 - i)] = T; F.idx++;
      if (!(F.idx & 3) && performance.now() - t0 > ms) break;
    }
    if (F.idx >= half) {
      F.stats = this.flipStats(F); F.last = { n, T: F.T, stats: F.stats };
      if (F.lvl + 1 < FLIP_LEVELS.length) { F.prev = F.T; F.pn = n; F.lvl++; this.flipLevel(F); } else F.done = true;
    }
    this.flipPaint(F);
    return F;
  },
  /* The flip map's reading for a start at rest, from the finest grid finished: its cell's time in words, or null
     before the first grid is done. */
  flipSay(t1, t2) {
    const L = this.flipState().last; if (!L) return null;
    const n = L.n, i = clamp(Math.floor((t1 + Math.PI) / TAU * n), 0, n - 1), j = clamp(Math.floor((Math.PI - t2) / TAU * n), 0, n - 1), T = L.T[j * n + i];
    if (T !== Infinity) return `flips after ${T.toFixed(1)} s`;
    return this.potential(t1, t2) < this.flipBar() ? 'too little energy to flip' : `no flip in ${FLIP_T} s`;
  },
  /* Every grid up to n done at once, for scripts and tests; its tally. */
  flipAll(n = FLIP_LEVELS[FLIP_LEVELS.length - 1]) {
    let F = this.flipState();
    while (!(F.last && F.last.n >= n) && !F.done) F = this.flipWork(1e9);
    return F.last && F.last.stats;
  },
  /* How the grid's starts fared against energy: those that cannot flip because V(θ₁, θ₂) is below the least a flip
     needs, how many of those flipped anyway (none should), and how many never flipped in the horizon at all. */
  flipStats(F) {
    const n = F.n, bar = this.flipBar();
    let barred = 0, barredFlipped = 0, never = 0, soon = 0;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const T = F.T[j * n + i], inBar = this.potential(-Math.PI + TAU * (i + 0.5) / n, Math.PI - TAU * (j + 0.5) / n) < bar;
      if (inBar) { barred++; if (T !== Infinity) barredFlipped++; }
      if (T === Infinity) never++; else if (T < 2) soon++;
    }
    return { n, total: n * n, barred, barredFlipped, never, soon };
  },
  flipPaint(F) {
    const n = F.n, ctx = F.img.getContext('2d'), img = ctx.createImageData(n, n), d = img.data, lt = Math.log(FLIP_T / 0.25);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      let T = F.T[j * n + i];
      // Not yet run on this grid: the coarser grid's value, so the picture sharpens rather than fills in.
      if (Number.isNaN(T) && F.prev) { const k = F.pn / n; T = F.prev[Math.floor(j * k) * F.pn + Math.floor(i * k)]; }
      const o = (j * n + i) * 4;
      if (Number.isNaN(T)) { d[o + 3] = 0; continue; }
      if (T === Infinity) { d[o] = 8; d[o + 1] = 12; d[o + 2] = 22; d[o + 3] = 240; continue; }
      const [r, gg, b] = rampRgb(RAMP_GLOW, Math.round(255 - 205 * clamp(Math.log(Math.max(T, 0.25) / 0.25) / lt, 0, 1)));
      d[o] = r; d[o + 1] = gg; d[o + 2] = b; d[o + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  },

  /* ---------- drawing the gate and the section ---------- */
  /* The gate on the pendulum: its eye on the upper bob's circle, lit for a moment as the front pendulum passes, and
     its arm out to a mount past the reach. In 3D the beam runs along the eye toward the viewer. */
  drawGate(g, px) {
    const G = this.gateGeom(), lit = this.gateFlash >= 0 && this.t - this.gateFlash < 0.15, nx = -G.uy, ny = G.ux;
    g.save(); g.lineCap = 'round';
    g.strokeStyle = '#2b3542'; g.lineWidth = 6 * px; g.beginPath(); g.moveTo(G.mx, G.my); g.lineTo(G.x, G.y); g.stroke();
    g.strokeStyle = 'rgba(214,184,130,0.7)'; g.lineWidth = 1.5 * px; g.stroke();
    g.fillStyle = '#2b3542'; g.strokeStyle = 'rgba(214,184,130,0.7)'; g.lineWidth = px;
    g.beginPath(); g.moveTo(G.mx + nx * 7 * px, G.my + ny * 7 * px); g.lineTo(G.mx + G.ux * 8 * px + nx * 7 * px, G.my + G.uy * 8 * px + ny * 7 * px);
    g.lineTo(G.mx + G.ux * 8 * px - nx * 7 * px, G.my + G.uy * 8 * px - ny * 7 * px); g.lineTo(G.mx - nx * 7 * px, G.my - ny * 7 * px); g.closePath(); g.fill(); g.stroke();
    if (lit) { g.shadowColor = THEME.amber; g.shadowBlur = 18; }
    g.fillStyle = lit ? '#ffe2a8' : 'rgba(242,165,65,0.9)'; g.beginPath(); g.arc(G.x, G.y, 4.2 * px, 0, TAU); g.fill(); g.shadowBlur = 0;
    g.strokeStyle = THEME.amber; g.lineWidth = 1.3 * px; g.beginPath(); g.arc(G.x, G.y, 7 * px, 0, TAU); g.stroke();
    g.font = `500 ${10 * px}px ${THEME.mono}`; g.fillStyle = THEME.amber; g.textBaseline = 'middle';
    g.textAlign = G.ux >= 0 ? 'left' : 'right'; g.fillText(`gate ${this.p.gate}°`, G.mx + G.ux * 14 * px, G.my + G.uy * 14 * px);
    if (this.sel === -2) { g.strokeStyle = THEME.amber; g.lineWidth = 1.6 * px; g.setLineDash([3 * px, 2.5 * px]); g.beginPath(); g.arc(G.x, G.y, 13 * px, 0, TAU); g.stroke(); g.setLineDash([]); }
    g.restore();
  },
  /* The section's dots go onto a layer of their own as they arrive, so thousands cost nothing a frame. */
  secLayer(F) {
    const N = this.N, key = `${F.key}|${N}|${this.secN && this.secN.length}`;
    let Lr = this.secLay;
    if (!Lr || Lr.key !== key) { Lr = this.secLay = { key, c: Lr ? Lr.c : document.createElement('canvas'), drawn: new Int32Array(N) }; Lr.c.width = Lr.c.height = 900; }
    const g = Lr.c.getContext('2d'), R = 900;
    for (let i = N - 1; i >= 0; i--) {
      const n = this.secN[i]; if (n < Lr.drawn[i]) { Lr.drawn.fill(0); g.clearRect(0, 0, R, R); return this.secLayer(F); }
      if (n === Lr.drawn[i]) continue;
      g.fillStyle = this.colorOf(i); g.globalAlpha = N > 8 ? 0.75 : 0.95;
      const r = i === 0 ? 2.6 : 2.1;
      for (let k = Lr.drawn[i]; k < n; k++) { const j = (i * SEC_MAX + k) * 2, x = (this.sec[j] + F.Th) / (2 * F.Th) * R, y = (F.W - this.sec[j + 1]) / (2 * F.W) * R; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
      Lr.drawn[i] = n;
    }
    g.globalAlpha = 1;
    return Lr.c;
  },
  /* The Poincaré section: (θ₂, ω₂) at each pass of the gate, inside the band the run's energy allows there. o.px sets
     the line scale (the 3D screen paints at 1), o.hover overrides the pointer. */
  drawSection(g, o = {}) {
    const q = this.sq, N = this.N, px = o.px || 1 / camOf(this).z, F = this.secFrame(), font = THEME.mono, r2d = 180 / Math.PI;
    g.save();
    g.fillStyle = '#0b1019'; g.fillRect(q.x0, q.y0, q.S, q.S);
    if (F.reach) {
      g.beginPath();
      for (let k = 0; k <= F.K; k++) { const P = this.secXY(-F.Th + 2 * F.Th * k / F.K, F.hi[k], F); k ? g.lineTo(P.x, P.y) : g.moveTo(P.x, P.y); }
      for (let k = F.K; k >= 0; k--) { const P = this.secXY(-F.Th + 2 * F.Th * k / F.K, F.lo[k], F); g.lineTo(P.x, P.y); }
      g.closePath(); g.fillStyle = 'rgba(95,208,223,0.07)'; g.fill();
      g.strokeStyle = THEME.cyan; g.globalAlpha = 0.85; g.lineWidth = 1.5 * px; g.stroke(); g.globalAlpha = 1;
      const z = this.secXY(0, 0, F);
      g.strokeStyle = THEME.text; g.globalAlpha = 0.1; g.lineWidth = px; g.beginPath(); g.moveTo(z.x, q.y0); g.lineTo(z.x, q.y0 + q.S); g.moveTo(q.x0, z.y); g.lineTo(q.x0 + q.S, z.y); g.stroke(); g.globalAlpha = 1;
      if (N && this.secN) {
        g.imageSmoothingEnabled = true; g.drawImage(this.secLayer(F), q.x0, q.y0, q.S, q.S);
        // The selected copy's dots over the rest, and the front pendulum's newest ringed.
        const sel = this.sel >= 0 && this.sel < N ? this.sel : -1;
        if (sel >= 0) { g.fillStyle = THEME.amber; for (let k = 0; k < this.secN[sel]; k++) { const j = (sel * SEC_MAX + k) * 2, P = this.secXY(this.sec[j], this.sec[j + 1], F); g.fillRect(P.x - 1.6 * px, P.y - 1.6 * px, 3.2 * px, 3.2 * px); } }
        if (this.secN[0]) { const j = (this.secN[0] - 1) * 2, P = this.secXY(this.sec[j], this.sec[j + 1], F); g.strokeStyle = THEME.text; g.lineWidth = 1.4 * px; g.beginPath(); g.arc(P.x, P.y, 5 * px, 0, TAU); g.stroke(); }
      }
    } else {
      g.font = `500 ${12 * px}px ${font}`; g.fillStyle = THEME.muted; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(`The swing never reaches the gate at ${this.p.gate}°`, q.x0 + q.S / 2, q.y0 + q.S / 2 - 9 * px);
      g.fillText('move the gate lower, or start higher', q.x0 + q.S / 2, q.y0 + q.S / 2 + 9 * px);
    }
    g.strokeStyle = 'rgba(214,184,130,0.55)'; g.lineWidth = 1.5 * px; g.strokeRect(q.x0, q.y0, q.S, q.S);
    // Pointing at the section previews a start through the gate there, or says the energy cannot reach it.
    const hv = o.hover !== undefined ? o.hover : this.hover;
    if (hv && F.reach && this.inSquare(hv) && this.drag !== 'sec') {
      const [b, w] = this.secAt(hv, F), w1 = this.spinFor(b, w, F), ok = Number.isFinite(w1);
      g.strokeStyle = ok ? THEME.amber : THEME.muted; g.globalAlpha = 0.55; g.lineWidth = px; g.setLineDash([3 * px, 4 * px]);
      g.beginPath(); g.moveTo(hv.x, q.y0); g.lineTo(hv.x, q.y0 + q.S); g.moveTo(q.x0, hv.y); g.lineTo(q.x0 + q.S, hv.y); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
      const lines = [`θ₂ ${(b * r2d).toFixed(0)}°   ω₂ ${w.toFixed(2)} rad/s`, ok ? `ω₁ ${w1.toFixed(2)} rad/s · click to start here` : 'the energy cannot pass the gate here'];
      g.font = `500 ${11 * px}px ${font}`;
      const bw = Math.max(...lines.map(l => g.measureText(l).width)) + 16 * px, bh = 38 * px;
      const bx = hv.x + 14 * px + bw > q.x0 + q.S ? hv.x - 14 * px - bw : hv.x + 14 * px, by = hv.y + 12 * px + bh > q.y0 + q.S ? hv.y - 12 * px - bh : hv.y + 12 * px;
      g.fillStyle = 'rgba(8,11,17,0.88)'; g.strokeStyle = ok ? 'rgba(242,165,65,0.6)' : 'rgba(150,160,175,0.5)'; g.lineWidth = px;
      g.beginPath(); rrect(g, bx, by, bw, bh, 6 * px); g.fill(); g.stroke();
      g.textAlign = 'left'; g.textBaseline = 'top'; g.fillStyle = THEME.text; g.fillText(lines[0], bx + 8 * px, by + 6 * px);
      g.fillStyle = THEME.muted; g.font = `400 ${10 * px}px ${font}`; g.fillText(lines[1], bx + 8 * px, by + 21 * px);
    }
    if (o.labels !== false) {
      g.font = `400 ${10 * px}px ${font}`; g.fillStyle = THEME.muted; g.textAlign = 'center'; g.textBaseline = 'top';
      for (const f of [-1, 0, 1]) g.fillText(`${(f * F.Th * r2d).toFixed(0)}°`.replace('-', '−'), this.secXY(f * F.Th, 0, F).x, q.y0 + q.S + 7 * px);
      g.textAlign = 'right'; g.textBaseline = 'middle';
      for (const f of [-1, 0, 1]) g.fillText(`${(f * F.W).toFixed(1)}`.replace('-', '−'), q.x0 - 8 * px, this.secXY(0, f * F.W, F).y);
      const display = getComputedStyle(document.documentElement).getPropertyValue('--font-display');
      g.font = `600 ${13 * px}px ${display}`; g.textAlign = 'center'; g.textBaseline = 'top';
      g.fillStyle = THEME.cyan; g.fillText('θ₂  lower arm', q.x0 + q.S / 2, q.y0 + q.S + 24 * px);
      g.save(); g.translate(q.x0 - 46 * px, q.y0 + q.S / 2); g.rotate(-Math.PI / 2); g.fillStyle = THEME.cyan; g.fillText('ω₂  rad/s', 0, 0); g.restore();
      g.font = `400 ${10.5 * px}px ${font}`; g.textBaseline = 'bottom';
      const fan = this.tw ? ` · ${this.chaotic()} of ${N} chaotic` : '';
      const say = [`Poincaré section: each pass of the gate at θ₁ = ${this.p.gate}°, ${this.secAll} dots${fan}`, `section at θ₁ = ${this.p.gate}°, ${this.secAll} dots${fan}`, `${this.secAll} dots`].find(t => g.measureText(t).width <= q.S + 30 * px);
      if (say) { g.fillStyle = THEME.muted; g.fillText(say, q.x0 + q.S / 2, q.y0 - 6 * px); }
    }
    g.restore();
  },
  /* What the screen beside the pendulum shows: the map, or in the Section view the section. */
  paintScreen(g, o) { if (this.p.view === 'section') this.drawSection(g, o); else this.drawPhase(g, o); },
  drawPendulum(g, phase) {
    const P = this.pivot, S = this.scale, L = this.p.len, N = this.N, px = 1 / camOf(this).z;
    g.strokeStyle = THEME.rule; g.lineWidth = px; g.setLineDash([2 * px, 6 * px]);
    g.beginPath(); g.arc(P.x, P.y, S * (1 + L), 0, TAU); g.stroke(); g.setLineDash([]);
    if (this.p.trails && this.tn > 1) {
      const len = Math.min(this.tn, Math.round(this.p.trailLen));
      g.lineWidth = px; g.globalAlpha = N > 8 ? 0.35 : 0.55;
      for (let i = N - 1; i >= 0; i--) {
        g.strokeStyle = this.colorOf(i); g.beginPath();
        for (let k = 0; k < len; k++) {
          const idx = (this.th - len + k + PEND_TRAIL) % PEND_TRAIL, o = (i * PEND_TRAIL + idx) * 2, X = P.x + S * this.trails[o], Y = P.y + S * this.trails[o + 1];
          k ? g.lineTo(X, Y) : g.moveTo(X, Y);
        }
        g.stroke();
      }
      g.globalAlpha = 1;
    }
    this.drawGate(g, px);
    const [r1, r2] = this.bobR(), sel = this.sel < N ? this.sel : -1;
    for (let i = N - 1; i >= 1; i--) {
      const b = this.bobs(i), c = this.colorOf(i);
      g.strokeStyle = c; g.globalAlpha = i === sel ? 1 : 0.7; g.lineWidth = i === sel ? 2.6 : 1.6;
      g.beginPath(); g.moveTo(P.x, P.y); g.lineTo(b.x1, b.y1); g.lineTo(b.x2, b.y2); g.stroke();
      g.fillStyle = c;
      g.beginPath(); g.arc(b.x1, b.y1, r1 * 0.7, 0, TAU); g.fill();
      g.beginPath(); g.arc(b.x2, b.y2, r2 * 0.7, 0, TAU); g.fill();
    }
    g.globalAlpha = 1;
    // ceiling mount
    g.fillStyle = '#222b37'; g.fillRect(P.x - 22, P.y - 15, 44, 7);
    g.fillStyle = '#2f3a48'; g.fillRect(P.x - 4, P.y - 9, 8, 9);
    if (N) {
      const b = this.bobs(0), c = N === 1 ? [222, 228, 236] : rampRgb(RAMP_HEAT, 70);
      if (phase) this.drawAngles(g, b, px);
      g.lineCap = 'round';
      for (const [w, col] of [[7, '#1d252f'], [5, '#5d6b7d'], [1.6, 'rgba(232,237,243,0.55)']]) {
        g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(P.x, P.y); g.lineTo(b.x1, b.y1); g.lineTo(b.x2, b.y2); g.stroke();
      }
      g.lineCap = 'butt';
      drawSphere(g, b.x1, b.y1, r1, mixRgb(c, [150, 160, 175], 0.35));
      drawSphere(g, b.x2, b.y2, r2, mixRgb(c, [150, 160, 175], 0.35));
      g.fillStyle = '#1d252f'; g.beginPath(); g.arc(b.x1, b.y1, 2.4, 0, TAU); g.fill();
    }
    drawSphere(g, P.x, P.y, 6.5, [242, 165, 65]);
    g.fillStyle = '#1d252f'; g.beginPath(); g.arc(P.x, P.y, 2.2, 0, TAU); g.fill();
    // The selected copy carries the same dashed ring and number as its dot on the map.
    if (sel >= 0) {
      const b = this.bobs(sel), r = (sel ? r2 * 0.7 : r2) + 6 * px;
      g.strokeStyle = THEME.amber; g.lineWidth = 1.6 * px; g.setLineDash([3 * px, 2.5 * px]);
      g.beginPath(); g.arc(b.x2, b.y2, r, 0, TAU); g.stroke(); g.setLineDash([]);
      g.font = `600 ${10.5 * px}px ${THEME.mono}`; g.fillStyle = THEME.amber; g.textAlign = 'left'; g.textBaseline = 'middle';
      g.fillText(sel ? `#${sel + 1}` : 'front', b.x2 + r + 4 * px, b.y2);
    }
  },
  /* The torus the square wraps onto, with the same paths: θ₁ runs around the ring and θ₂ around the tube, so a path
     that leaves the map at one edge simply carries on here. The map's left and right edges are one circle around the
     tube (amber, where θ₁ wraps); its top and bottom edges are the ring's inner circle (cyan, where θ₂ wraps). Far
     sides are drawn faint first, near sides over them, so the shape reads without lighting. o.spin fixes the turn. */
  drawTorus(g, o = {}) {
    const T = o.tor || this.tor; if (!T) return;
    const N = this.N, px = o.px || 1 / camOf(this).z, r = 0.42, tilt = 0.52, ct = Math.cos(tilt), st = Math.sin(tilt);
    const spin = o.spin ?? (reduceMotion ? 0.7 : 0.7 + (performance.now() / 1000) * 0.15);
    // Screen position and depth (positive toward the viewer) of the point at angles (a, b).
    const at = (a, b) => {
      const A = a + spin, R = 1 + r * Math.cos(b), x = R * Math.cos(A), y = r * Math.sin(b), z = R * Math.sin(A);
      return [T.x + T.R * x, T.y - T.R * (y * ct - z * st), z * ct + y * st];
    };
    const curve = (n, f, front) => { // one polyline, only the segments on the asked side
      let prev = f(0), open = false;
      for (let k = 1; k <= n; k++) {
        const cur = f(k / n), near = prev[2] + cur[2] > 0;
        if (near === front) { if (!open) g.moveTo(prev[0], prev[1]); g.lineTo(cur[0], cur[1]); open = true; } else open = false;
        prev = cur;
      }
    };
    g.save();
    g.fillStyle = 'rgba(8,11,17,0.55)'; g.strokeStyle = 'rgba(214,184,130,0.28)'; g.lineWidth = px;
    g.beginPath(); rrect(g, T.x - T.R * 1.62, T.y - T.R * 1.3, T.R * 3.24, T.R * 2.6 + 50 * px, 12 * px); g.fill(); g.stroke();
    const len = this.p.trails ? Math.min(this.tn, Math.round(this.p.trailLen)) : 0, step = Math.max(1, Math.ceil(N * len / 7000)), sel = this.sel < N ? this.sel : -1;
    for (const front of [false, true]) {
      // The surface: meridians around the tube, and four circles around the ring.
      g.strokeStyle = THEME.text; g.globalAlpha = front ? 0.16 : 0.06; g.lineWidth = px; g.beginPath();
      for (let m = 0; m < 18; m++) { const a = m * TAU / 18; curve(40, t => at(a, t * TAU), front); }
      for (const b of [0, Math.PI / 2, -Math.PI / 2]) curve(90, t => at(t * TAU, b), front);
      g.stroke();
      // The seams: where the map's edges were glued.
      g.lineWidth = 1.5 * px; g.setLineDash([4 * px, 3 * px]);
      g.globalAlpha = front ? 0.85 : 0.3; g.strokeStyle = THEME.amber; g.beginPath(); curve(48, t => at(Math.PI, t * TAU), front); g.stroke();
      g.strokeStyle = THEME.cyan; g.beginPath(); curve(96, t => at(t * TAU, Math.PI), front); g.stroke();
      g.setLineDash([]);
      // The paths, oldest faintest; on the torus they never break.
      if (len > 1) {
        g.lineWidth = 1.2 * px; g.lineJoin = 'round';
        for (const i of [...Array(N).keys()].reverse().filter(k => k !== sel).concat(sel >= 0 ? [sel] : [])) {
          g.strokeStyle = this.colorOf(i);
          for (const [c0, c1, a] of [[0, 0.5, 0.35], [0.5, 1, 1]]) {
            const k0 = Math.floor(c0 * (len - 1)), k1 = Math.floor(c1 * (len - 1)), base = i === sel ? 1 : N > 8 ? 0.5 : 0.8;
            g.globalAlpha = base * a * (front ? 0.9 : 0.25); g.beginPath();
            const pt = k => { const idx = (this.th - len + k + PEND_TRAIL) % PEND_TRAIL, oo = (i * PEND_TRAIL + idx) * 2; return at(this.phist[oo], this.phist[oo + 1]); };
            const n = Math.max(1, Math.floor((k1 - k0) / step));
            curve(n, t => pt(Math.round(k0 + t * (k1 - k0))), front);
            g.stroke();
          }
        }
      }
      // Where every copy is now.
      for (let i = N - 1; i >= 0; i--) {
        const q = at(wrapAngle(this.s[i * 4]), wrapAngle(this.s[i * 4 + 1])); if ((q[2] > 0) !== front) continue;
        g.globalAlpha = front ? 1 : 0.35; g.fillStyle = this.colorOf(i);
        g.beginPath(); g.arc(q[0], q[1], (i ? 2.6 : 4.5) * px, 0, TAU); g.fill();
        if (i === sel) { g.strokeStyle = THEME.amber; g.lineWidth = 1.4 * px; g.beginPath(); g.arc(q[0], q[1], 7 * px, 0, TAU); g.stroke(); }
      }
    }
    g.globalAlpha = 1;
    // Caption and the seam key.
    const yc = T.y + T.R * 1.3 + 6 * px, display = getComputedStyle(document.documentElement).getPropertyValue('--font-display');
    g.textAlign = 'center'; g.textBaseline = 'top';
    g.font = `600 ${12 * px}px ${display}`; g.fillStyle = THEME.text; g.fillText('The same paths on the torus', T.x, yc);
    g.font = `400 ${10 * px}px ${THEME.mono}`; g.fillStyle = THEME.muted; g.fillText('θ₁ around the ring · θ₂ around the tube', T.x, yc + 17 * px);
    const key = [[THEME.amber, 'θ₁ = ±180°'], [THEME.cyan, 'θ₂ = ±180°']], kw = key.map(([, t]) => g.measureText(t).width + 26 * px), total = kw[0] + kw[1] + 10 * px;
    let kx = T.x - total / 2;
    g.textAlign = 'left'; g.lineWidth = 1.5 * px; g.setLineDash([4 * px, 3 * px]);
    key.forEach(([c, t], j) => { g.strokeStyle = c; g.beginPath(); g.moveTo(kx, yc + 37 * px); g.lineTo(kx + 18 * px, yc + 37 * px); g.stroke(); g.fillStyle = c; g.fillText(t, kx + 23 * px, yc + 31 * px); kx += kw[j] + 10 * px; });
    g.restore();
  },
  /* The two angles the map plots, drawn where they live: θ₁ at the pivot, θ₂ at the elbow, each from straight down. */
  drawAngles(g, b, px) {
    const P = this.pivot, S = this.scale, t1 = wrapAngle(this.s[0]), t2 = wrapAngle(this.s[1]);
    for (const [x, y, t, r, c, name] of [[P.x, P.y, t1, S * 0.34, THEME.amber, 'θ₁'], [b.x1, b.y1, t2, S * this.p.len * 0.3, THEME.cyan, 'θ₂']]) {
      g.strokeStyle = c; g.lineWidth = px; g.globalAlpha = 0.45; g.setLineDash([3 * px, 3 * px]);
      g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + r * 1.25); g.stroke(); g.setLineDash([]);
      g.globalAlpha = 0.9; g.lineWidth = 2 * px;
      g.beginPath(); g.arc(x, y, r, Math.PI / 2, Math.PI / 2 - t, t > 0); g.stroke();
      const m = Math.PI / 2 - t / 2;
      g.globalAlpha = 1; g.fillStyle = c; g.font = `600 ${12 * px}px ${THEME.mono}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(name, x + Math.cos(m) * (r + 13 * px), y + Math.sin(m) * (r + 13 * px));
    }
  },
  /* A dashed pendulum at the pose the pointer is previewing on the map. */
  drawGhost(g) {
    const hv = this.hover;
    if (!hv || !this.inSquare(hv) || this.drag === 'sq') return;
    const [t1, t2] = this.anglesAt(hv), b = this.pose(t1, t2), P = this.pivot, px = 1 / camOf(this).z, [r1, r2] = this.bobR();
    g.strokeStyle = THEME.amber; g.lineWidth = 1.6 * px; g.globalAlpha = 0.85; g.setLineDash([5 * px, 4 * px]);
    g.beginPath(); g.moveTo(P.x, P.y); g.lineTo(b.x1, b.y1); g.lineTo(b.x2, b.y2); g.stroke(); g.setLineDash([]);
    for (const [x, y, r] of [[b.x1, b.y1, r1], [b.x2, b.y2, r2]]) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); }
    g.globalAlpha = 1;
  },
  draw(g, w, h) {
    this.layout(w, h);
    g.fillStyle = THEME.ink; g.fillRect(0, 0, w, h);
    const v = this.p.view;
    if (v !== 'phase') this.drawPendulum(g, v === 'both');
    if (v === 'section') this.drawSection(g);
    else if (v !== 'pend') this.drawPhase(g);
    if (v === 'both') this.drawGhost(g);
    if (v === 'phase') this.drawTorus(g);
  },
  /* Screen overlays in 3D: the handle a bob offers under the pointer, and the previewed pose while the pointer is on the map. */
  overlay3(g) {
    if (!this.N) return;
    // The selected copy's ring, where the pendulum is on the stage; the map paints its own ring into the screen.
    const sel = this.sel;
    if (sel >= 0 && sel < this.N && this.p.view !== 'phase') {
      const b = this.bobs(sel), s = this.project3(b.x2, b.y2, 0.2);
      if (s) { g.strokeStyle = THEME.amber; g.lineWidth = 1.6; g.setLineDash([4, 3]); g.beginPath(); g.arc(s.x, s.y, 14, 0, TAU); g.stroke(); g.setLineDash([]); }
    }
    if (!this.hover) return;
    if (this.inSquare(this.hover) && this.drag !== 'sq') {
      if (this.p.view !== 'both') return;
      const [t1, t2] = this.anglesAt(this.hover), b = this.pose(t1, t2), P = this.pivot;
      const pts = [[P.x, P.y], [b.x1, b.y1], [b.x2, b.y2]].map(([x, y]) => this.project3(x, y, 0.2));
      if (pts.every(Boolean)) {
        g.strokeStyle = THEME.amber; g.lineWidth = 2; g.globalAlpha = 0.9; g.setLineDash([6, 5]);
        g.beginPath(); pts.forEach((s, i) => (i ? g.lineTo(s.x, s.y) : g.moveTo(s.x, s.y))); g.stroke(); g.setLineDash([]);
        for (const s of pts.slice(1)) { g.beginPath(); g.arc(s.x, s.y, 9, 0, TAU); g.stroke(); }
        g.globalAlpha = 1;
      }
      return;
    }
    const k = this.drag === 1 || this.drag === 2 ? this.drag : this.hitBob(this.hover); if (!k) return;
    const b = this.bobs(0), s = k === 1 ? this.project3(b.x1, b.y1, 0.2) : this.project3(b.x2, b.y2, 0.2); if (!s) return;
    g.strokeStyle = THEME.amber; g.lineWidth = 1.5; g.globalAlpha = 0.9;
    g.beginPath(); g.arc(s.x, s.y, 16, 0, TAU); g.stroke(); g.globalAlpha = 1;
  },
  mini(g, k) {
    if (!this.N) return;
    const b = this.bobs(0), P = this.pivot;
    g.strokeStyle = THEME.amber; g.lineWidth = 1.5 / k; g.beginPath(); g.moveTo(P.x, P.y); g.lineTo(b.x1, b.y1); g.lineTo(b.x2, b.y2); g.stroke();
    g.fillStyle = THEME.text; for (const [x, y] of [[b.x1, b.y1], [b.x2, b.y2]]) { g.beginPath(); g.arc(x, y, 3 / k, 0, TAU); g.fill(); }
  },
  readouts() {
    const E = this.N ? this.energy(0) : 0, drift = this.N ? this.driftPct(E) : 0, ad = Math.abs(drift);
    let spread = 0;
    for (let i = 1; i < this.N; i++) spread = Math.max(spread, Math.abs(wrapAngle(this.s[i * 4 + 1] - this.s[1])));
    const damped = this.p.damp > 0, fan = !!this.tw, G = this.gatePeriod();
    return [
      ['Energy E (front pendulum)', fmtQ(this, 'spec', E, { digits: 4 })],
      ['Energy drift', damped ? 'damped' : `${drift >= 0 ? '+' : ''}${drift.toExponential(1)} %`, damped ? 'idle' : ad < 1e-3 ? 'ok' : ad < 1e-1 ? 'warn' : 'crit'],
      ['Spread of θ₂ across copies', this.N > 1 ? `${(spread * 180 / Math.PI).toFixed(spread < 0.01 ? 4 : 1)}°` : '—'],
      ['Lyapunov estimate λ', fan ? 'fanned: see twins' : this.N < 2 ? 'needs 2+ copies' : Number.isFinite(this.lyap) ? `${this.lyap.toFixed(2)} s⁻¹` : 'measuring…', undefined, 'derived'],
      ['Copies diverged (δ ≥ 0.1)', fan ? `${this.chaotic()} of ${this.N} chaotic` : this.N < 2 ? '—' : Number.isFinite(this.divergeAt) ? `at t = ${this.divergeAt.toFixed(2)} s` : 'not yet'],
      ['Fastest spin so far', `${this.wmax.toFixed(1)} rad/s`],
      ['Gate passes', `${this.gatePasses}`],
      ['Time between gate passes', G ? `${G.last.toFixed(3)} s` : '—'],
      ['Section dots', `${this.secAll}`],
    ];
  },
  diagnose() {
    const out = [], damped = this.p.damp > 0;
    if (!damped && this.N) {
      const drift = Math.abs(this.driftPct(this.energy(0)));
      if (drift > 0.01) out.push({ id: 'p-drift', level: drift > 0.5 ? 'crit' : 'warn', title: 'Integrator error is growing', body: `Energy has drifted <b>${drift.toFixed(3)}%</b>. Spins up to ${this.wmax.toFixed(0)} rad/s cover a large angle per 1/600 s step, which RK4 follows less exactly.`,
        fixes: this.p.g > 12 ? [{ label: `Gravity ${fmtQ(pendulum, 'acc', 9.81, { digits: 2 })}`, run() { setParam(pendulum, 'g', 9.81); rebuild(pendulum); } }] : [] });
    }
    if (this.fanFail) out.push({ id: 'p-fan', level: 'warn', title: 'The fan has nowhere to go', body: `The start's energy never carries the upper arm to the gate at ${this.p.gate}°, so the copies start ${this.p.delta.toExponential(0)} rad apart instead.`, fixes: [{ label: 'Gate straight down', run() { setParam(pendulum, 'gate', 0); rebuild(pendulum); } }] });
    if (this.N >= 2 && Number.isFinite(this.lyap) && this.lyap > 0.2) {
      out.push({ id: 'p-horizon', level: 'info', title: 'Predictability horizon', body: `Each tenfold cut in the starting error buys only <b>${(Math.LN10 / this.lyap).toFixed(1)} s</b> more agreement between copies.`,
        math: [['λ', `≈ ${this.lyap.toFixed(2)} s⁻¹`, 'the growth rate of the gap'], ['ln 10 / λ', `≈ ${(Math.LN10 / this.lyap).toFixed(1)} s`, 'bought by a start ten times finer']] });
    }
    if (this.N >= 2 && !this.tw && this.t > 15 && !Number.isFinite(this.divergeAt) && (!Number.isFinite(this.lyap) || this.lyap < 0.2)) {
      out.push({ id: 'p-regular', level: 'info', title: 'Regular motion', body: 'After 15 s the copies are still together and the separation is growing slowly, not exponentially. This start sits on a quasi-periodic island rather than in the chaotic sea.' });
    }
    if (damped) out.push({ id: 'p-damped', level: 'info', title: 'Transient chaos', body: `With damping ${this.p.damp}/s energy drains away, so the chaos cannot last: every copy ends hanging straight down.` });
    if (this.N === 1 && this.presetId !== 'mode' && this.presetId !== 'flipmap') out.push({ id: 'p-one', level: 'info', title: 'One copy', body: 'Divergence needs a second copy to compare against. Raise Copies to 2 or more.', fixes: [{ label: 'Use 12 copies', run() { setParam(pendulum, 'copies', 12); } }] });
    return out;
  },
  sane() { for (let i = 0; i < this.s.length; i++) if (!Number.isFinite(this.s[i])) return false; return true; },
  chart: {
    title: 'Separation of the first two copies',
    caption: 'log₁₀ of the state-space distance between copy 1 and copy 2. A straight climb is exponential growth, and its slope is the Lyapunov exponent; the flat top is saturation.',
    draw(c) {
      const P = pendulum, s = P.sep;
      if (P.N < 2) { chartMessage(c.g, c.w, c.h, 'Set Copies to 2 or more'); return; }
      if (P.tw) { chartMessage(c.g, c.w, c.h, `Fanned across the section: ${P.chaotic()} of ${P.N} copies have parted from their twins`); return; }
      if (s.n < 2) { chartMessage(c.g, c.w, c.h, 'Collecting samples…'); return; }
      const hi = 1;
      let lo = Math.floor(Math.log10(P.p.delta)) - 1;
      if ((hi - lo) % 2) lo -= 1;
      const box = chartFrame(c.g, c.w, c.h, lo, hi, v => '1e' + Math.round(v));
      drawSeries(c.g, box, s, lo, hi, THEME.amber, { fill: true });
      const g = c.g; g.fillStyle = THEME.muted; g.font = `400 10px ${THEME.mono}`; g.textBaseline = 'alphabetic';
      g.textAlign = 'left'; g.fillText(`t = ${s.t[s.idx(0)].toFixed(1)} s`, box.x0, c.h - 5);
      g.textAlign = 'right'; g.fillText(`${s.t[s.idx(s.n - 1)].toFixed(1)} s`, box.x1, c.h - 5);
    },
  },
  /* The Math page's live panels (livemath.js). */
  mathLive: {
    eom: {
      params: [['mass', 'm₂/m₁'], ['len', 'L₂/L₁'], 'g', ['damp', 'b']],
      vars: L => { const s = L.s, d = t => `${(wrapAngle(t) * 180 / Math.PI).toFixed(1)}°`; return L.N ? [['θ₁', d(s[0]), 'Upper arm, from straight down.'], ['θ₂', d(s[1]), 'Lower arm, from straight down.'], ['ω₁', `${s[2].toFixed(2)} rad/s`, 'Upper arm spin.'], ['ω₂', `${s[3].toFixed(2)} rad/s`, 'Lower arm spin.']] : []; },
      note: 'the front pendulum, now',
    },
    horizon: {
      vars: L => [['δ₀', L.p.delta.toExponential(0), 'Starting gap between neighbouring copies.'], ['λ', Number.isFinite(L.lyap) ? `${L.lyap.toFixed(2)} s⁻¹` : '—', 'Lyapunov estimate: the growth rate of ln δ fitted so far.'], ['t', Number.isFinite(L.predAt) ? `${L.predAt.toFixed(1)} s` : Number.isFinite(L.lyap) && L.lyap > 0 ? `${(Math.log(0.1 / L.p.delta) / L.lyap).toFixed(1)} s` : '—', Number.isFinite(L.predAt) ? `Forecast at t = ${L.predFrom.toFixed(1)} s for the gap to reach 0.1.` : 'Time for the gap to reach 0.1 at the rate so far.']],
      // The forecast is made halfway and kept; the copies then part when they will, so the two can disagree.
      check: L => {
        if (L.N < 2) return { text: 'Needs two or more copies.' };
        if (L.tw) return { text: 'The copies are fanned across the section, not started a hair apart, so there is no gap between them to time. Each has a twin instead: see the section below.' };
        if (!Number.isFinite(L.predAt)) {
          if (Number.isFinite(L.divergeAt)) return { text: `The copies parted at t = ${L.divergeAt.toFixed(1)} s, before the growth could be measured: lower δ₀ to watch it.` };
          return { text: L.t > 3 && !(L.lyap > 0.2) ? `λ ≈ ${Number.isFinite(L.lyap) ? L.lyap.toFixed(2) : '0'} s⁻¹ is too small to forecast a horizon: the copies drift apart slowly, as in regular motion.` : `Measuring how fast the copies separate; the forecast is made halfway, at δ = ${Math.sqrt(L.p.delta * 0.1).toExponential(0)}…` };
        }
        if (!Number.isFinite(L.divergeAt) && L.t > L.predAt * 2) return { text: `Forecast at t = ${L.predFrom.toFixed(1)} s for t ≈ ${L.predAt.toFixed(1)} s, and the copies are still together at t = ${L.t.toFixed(1)} s: their gap stopped growing exponentially.`, state: 'warn' };
        // The growth rate itself wanders in a chaotic system, so a forecast holds to a few tens of per cent.
        return { what: `Copies part, forecast at t = ${L.predFrom.toFixed(1)} s`, theory: L.predAt, sim: L.divergeAt, fmt: v => `${v.toFixed(1)} s`, tol: 0.35, wait: `Forecast made at t = ${L.predFrom.toFixed(1)} s: the copies part at t ≈ ${L.predAt.toFixed(1)} s; waiting for them…` };
      },
      plot: (c, L) => L.chart.draw(c),
      plotLabel: 'Separation of the first two copies on a log scale',
    },
    potential: {
      params: ['g'],
      vars: L => { if (!L.N) return []; const V = L.potential(L.s[0], L.s[1]), E = L.energy(0), M = L.p.mass, top = (1 + M) * L.p.g + M * L.p.g * L.p.len; return [['V', fmtQ(L, 'spec', V, { digits: 3 }), 'Potential energy of the front pendulum, per kilogram of the upper bob.'], ['E', fmtQ(L, 'spec', E, { digits: 3 }), 'Its total energy, per kilogram of the upper bob.'], ['V max', fmtQ(L, 'spec', top, { digits: 3 }), 'Both arms straight up: the top of the landscape.']]; },
      check: L => { if (!L.N) return null; const E = L.energy(0), M = L.p.mass, top = (1 + M) * L.p.g + M * L.p.g * L.p.len; return { text: E >= top ? 'E is above the top of the landscape: both arms can flip, and the whole map is open.' : `E stands ${((E + top) / (2 * top) * 100).toFixed(0)} % of the way from hanging still to the top: the curve V = E fences the motion in.`, state: 'ok' }; },
    },
    modes: {
      params: [['mass', 'M'], ['len', 'L'], 'g'],
      vars: L => { const [wm, wp] = L.modes(); return [['ω₋', `${wm.toFixed(3)} rad/s`, 'The slow mode, arms swinging together.'], ['ω₊', `${wp.toFixed(3)} rad/s`, 'The fast mode, arms opposed.'], ['T₋', `${(TAU / wm).toFixed(3)} s`, 'Period of the slow mode.'], ['T₊', `${(TAU / wp).toFixed(3)} s`, 'Period of the fast mode.']]; },
      check: L => ({ text: L.p.mass === 1 && L.p.len === 1 ? 'Equal masses and lengths: ω² = (2 ∓ √2) g / L, and the slow mode swings with θ₂ / θ₁ = √2, as the Normal mode scene starts.' : `M = ${L.p.mass.toFixed(2)} and L = ${L.p.len.toFixed(2)}: the general formula above.`, state: 'ok' }),
    },
    // The gate times the swing; for a small swing in one mode the passes come once a period.
    gate: {
      vars: L => { const G = L.gatePeriod(), [wm, wp] = L.modes(); return [['T₋', `${(TAU / wm).toFixed(3)} s`, 'The slow mode\'s period.'], ['T₊', `${(TAU / wp).toFixed(3)} s`, 'The fast mode\'s period.'], ['T', G ? `${G.mean.toFixed(3)} s` : '—', 'The mean time between the front pendulum\'s last few passes of the gate.'], ['passes', `${L.gatePasses}`, 'Passes of the gate so far.']]; },
      check: L => {
        if (!L.N) return null;
        const G = L.gatePeriod(), [wm, wp] = L.modes(), amp = L.swing();
        if (L.p.damp > 0) return { text: 'Damping slows nothing here but shrinks the swing: switch it off to time a mode.' };
        if (amp > 0.45) return { text: `A swing of ${(amp * 180 / Math.PI).toFixed(0)}° is too large for the modes, which hold for small angles: the passes come irregularly.` };
        if (!G || G.n < 2) return { text: L.gatePasses ? 'Timing the swing: one more pass…' : `Waiting for the upper arm to pass the gate at ${L.p.gate}°…` };
        // A swing that mixes both modes beats: its passes come unevenly and no single period fits.
        if (G.spread > 0.02 * G.mean) return { text: `The passes come every ${G.mean.toFixed(2)} s but unevenly (${(G.spread * 1000).toFixed(0)} ms apart): this swing mixes both modes, so it beats.`, state: 'idle' };
        const near = Math.abs(G.mean * wm / TAU - 1) < Math.abs(G.mean * wp / TAU - 1) ? wm : wp, off = G.mean * near / TAU - 1;
        // Steady passes off the period: the modes hold only for small swings and lengthen as the swing grows,
        // the opposed mode about twenty times as fast as the one in step.
        if (off > 0.01) return { text: `The passes come steadily every ${G.mean.toFixed(3)} s, ${(off * 100).toFixed(1)} % longer than the ${near === wm ? 'slow' : 'fast'} mode's ${(TAU / near).toFixed(3)} s. The modes' periods hold only as the swing shrinks and lengthen as it grows, the fast mode, its arms bent against each other, about twenty times as fast as the slow one. Start smaller to close the gap.`, state: 'idle' };
        return { what: `Period at the gate, against the ${near === wm ? 'slow' : 'fast'} mode`, theory: TAU / near, sim: G.mean, fmt: v => `${v.toFixed(3)} s`, tol: 0.01 };
      },
    },
    section: {
      vars: L => { const F = L.secFrame(); return [['φ', `${L.p.gate}°`, 'The gate: dots are laid as the upper arm passes θ₁ = φ the positive way.'], ['E₀', fmtQ(L, 'spec', F.E, { digits: 4 }), 'The run\'s energy, which fixes the band the dots can fall in.'], ['dots', `${L.secAll}`, 'Passes recorded, over every copy.'], L.tw ? ['chaotic', `${L.chaotic()} of ${L.N}`, 'Copies whose twins have parted.'] : ['θ₂ reach', F.reach ? `±${(F.Th * 180 / Math.PI).toFixed(0)}°` : 'none', 'How far the lower arm can lean as the upper passes the gate.']]; },
      // Every dot is found on its copy's own path, so the section is only as exact as the energy it keeps.
      check: L => {
        if (!L.N) return null;
        if (L.p.damp > 0) return { text: 'With damping the energy drains, so each pass falls further inside the band: the section of a damped run spirals in.' };
        if (!L.secFrame().reach) return { text: `The swing never reaches the gate at ${L.p.gate}°: move the gate lower, or start higher.`, state: 'warn' };
        if (L.secAll < 3) return { text: 'Waiting for passes of the gate…' };
        return { what: `Energy of the worst of ${L.secAll} dots, as a share above hanging still`, theory: 0, sim: L.secWorst, scale: 1, fmt: v => v.toExponential(1), tol: 1e-5 };
      },
    },
    flip: {
      vars: L => { const F = L.flip && L.flip.last, st = F && F.stats; return [['grid', st ? `${st.n} × ${st.n}` : '—', 'Starts at rest across the whole map, run for ' + FLIP_T + ' s each.'], ['never', st ? `${st.never}` : '—', 'Starts that never flipped in the horizon.'], ['barred', st ? `${st.barred}` : '—', 'Starts whose energy is below the least a flip needs.'], ['flipped', st ? `${st.barredFlipped}` : '—', 'Barred starts that flipped anyway: none can.']]; },
      check: L => {
        if (L.p.mapBg !== 'flip') return { text: 'Shade the map by Time to flip, under Display, to compute it.' };
        const F = L.flip && L.flip.last;
        if (!F) return { text: 'Computing the first grid of starts…' };
        const st = F.stats;
        if (st.barredFlipped) return { what: `Barred starts that flipped, of ${st.barred}`, theory: 0, sim: st.barredFlipped, scale: 1, fmt: v => v.toFixed(0), tol: 0.5 };
        return { text: `${st.n} × ${st.n}: none of the ${st.barred} starts the energy bars flipped, as none can. They are ${Math.round(st.barred / Math.max(1, st.never) * 100)} % of the ${st.never} that never flipped in ${FLIP_T} s; the rest are held by the motion itself, or flip later.`, state: 'ok' };
      },
    },
  },
  math: `
    <p>The equations of motion come from the Lagrangian of two point masses on light rods (m<sub>1</sub> = 1 kg, L<sub>1</sub> = 1 m), integrated with fourth-order Runge–Kutta at Δt = 1/600 s. For the first arm, with ω = dθ/dt and Δ = θ<sub>1</sub> − θ<sub>2</sub>:</p>
    <div class="f" data-live="eom" data-tex="\\alpha_1 = \\frac{\\begin{array}{c} -g\\,(2m_1 + m_2)\\sin\\theta_1 - m_2 g\\sin(\\theta_1 - 2\\theta_2) \\\\ -\\,2m_2 \\sin\\Delta\\,(\\omega_2^2 L_2 + \\omega_1^2 L_1\\cos\\Delta) \\end{array}}{L_1\\,(2m_1 + m_2 - m_2\\cos 2\\Delta)}"></div>
    <p>Copy <i>k</i> starts with θ<sub>2</sub> shifted by kδ<sub>0</sub>. The gap between copies grows as δ(t) ≈ δ<sub>0</sub>e<sup>λt</sup> until it reaches the size of the motion itself, so predictability lasts only about the time below. The panel fits λ to the growth of ln δ and, halfway there on a log scale, forecasts the horizon from it, then sets that forecast beside the moment the copies actually part. The rate of separation itself wanders in a chaotic system, so the forecast holds to a few tens of per cent:</p>
    <div class="f" data-live="horizon" data-tex="t \\approx \\frac{1}{\\lambda}\\,\\ln\\frac{0.1}{\\delta_0}"></div>
    <p>The phase map plots (θ<sub>1</sub>, θ<sub>2</sub>) wrapped to (−π, π]. Strictly, that is the configuration space: the full phase space has four coordinates, (θ<sub>1</sub>, θ<sub>2</sub>, ω<sub>1</sub>, ω<sub>2</sub>), and the map is its projection onto the two angles. Two states with the same angles and different spins land on the same point, so paths may cross on the map although they never cross in the full space. The map's opposite edges join, so the square is really a torus, drawn beside the map in the Phase map view with the same paths. Behind the paths lies the potential energy:</p>
    <div class="f" data-live="potential" data-tex="V(\\theta_1, \\theta_2) = -(m_1 + m_2)\\,g L_1 \\cos\\theta_1 - m_2\\, g L_2 \\cos\\theta_2"></div>
    <p>Kinetic energy is never negative, so a pendulum with total energy E can only visit angles where V ≤ E. The bright curve V = E fences in every path the front pendulum can take; start it higher on the landscape and the fence opens, until with E above the inverted maximum both arms can flip and the whole torus is open.</p>
    <p>Small swings with equal masses and lengths have two normal modes, θ<sub>2</sub> / θ<sub>1</sub> = ±√2, with frequencies:</p>
    <div class="f" data-live="modes" data-tex="\\omega^2 = \\left(2 \\mp \\sqrt2\\right)\\frac{g}{L}"></div>
    <p>For other mass and length ratios (m<sub>1</sub> = 1 kg, L<sub>1</sub> = 1 m, so M = m<sub>2</sub> and L = L<sub>2</sub>), the same two modes have</p>
    <div class="f" data-tex="\\omega_\\mp^2 = \\frac{g}{2L}\\left[(1+M)(1+L) \\mp \\sqrt{(1+M)^2(1+L)^2 - 4(1+M)L}\\right]"></div>
    <p>The Normal mode scene starts on the slower, in-phase one. The light gate times it: the upper arm passes the gate once a period, so the time between passes is the mode's period.</p>
    <div class="f" data-live="gate" data-tex="T_\\mp = \\frac{2\\pi}{\\omega_\\mp}"></div>
    <p>The gate also takes a <b>Poincaré section</b>. Each time the upper arm passes θ<sub>1</sub> = φ the positive way, it marks the lower arm's angle and spin, (θ<sub>2</sub>, ω<sub>2</sub>). The fourth coordinate, ω<sub>1</sub>, needs no mark, since the energy fixes it, so the section shows the whole state at that moment. A regular motion comes back to a closed curve, and chaos scatters over an area. Each pass is found on the copy's own path, so every dot keeps the start's energy, and the energy bounds where any dot can fall:</p>
    <div class="f" data-live="section" data-tex="\\tfrac{1}{2}(1+M)\\,\\omega_1^2 + M L\\cos(\\varphi - \\theta_2)\\,\\omega_1\\omega_2 + \\tfrac{1}{2} M L^2\\omega_2^2 = E_0 - V(\\varphi, \\theta_2)"></div>
    <p>With the copies fanned across the section at one energy, each runs beside a twin started 10<sup>−8</sup> rad off. A twin that drifts 10<sup>−3</sup> away marks its copy as chaotic, so the section shows the chaotic sea and the regular islands together.</p>
    <p>An arm flips when it passes straight up. From rest, E = V(θ<sub>1</sub>, θ<sub>2</sub>), and either flip needs at least the lower of two energies: the lower arm over its elbow with the upper hanging, or the upper over the pivot with the lower hanging. No start with less can ever flip. For equal masses and lengths that region is 2 cos θ<sub>1</sub> + cos θ<sub>2</sub> &gt; 1. The flip map runs every start at rest and checks it:</p>
    <div class="f" data-live="flip" data-tex="V(\\theta_1, \\theta_2) < \\min\\big(-(1+M)g + MgL,\\ (1+M)g - MgL\\big)"></div>
    <p>The bobs are drawn with volume proportional to mass (radius ∝ m<sup>1/3</sup>, equal density), but the equations still treat them as point masses on massless rods.</p>`,
};


/* ---------- capture hooks: rewind snapshots, datasets, saved states ---------- */
Object.assign(pendulum, genericState, {
  histBudget: 8e6, histInterval: 0.1,
  // The gate keeps its place and its counts. The dots stay on the page: they are only ever appended, so a rewind drops
  // those made after the moment it goes back to, and a saved state loads with an empty section.
  snapshot() {
    const { mass, len, g, damp, gate } = this.p;
    return { N: this.N, s: this.s.slice(), lyap: this.lyap, divergeAt: this.divergeAt, fit: { ...this.fit }, predAt: this.predAt, predFrom: this.predFrom, wmax: this.wmax, E0: this.E0, p: { mass, len, g, damp, gate },
      secN: this.secN ? this.secN.slice() : null, secAll: this.secAll, secWorst: this.secWorst, gateT: this.gateT.slice(), gatePasses: this.gatePasses, flipAt: this.flipAt,
      tw: this.tw ? this.tw.slice() : null, twAt: this.twAt ? this.twAt.slice() : null };
  },
  restore(o) {
    if (o.N !== this.N) return false;
    const moved = o.p.gate !== undefined && o.p.gate !== this.p.gate;
    Object.assign(this.p, o.p);
    this.s.set(o.s); this.lyap = o.lyap ?? NaN; this.divergeAt = o.divergeAt ?? NaN; this.wmax = o.wmax || 0; this.E0 = o.E0 ?? this.E0;
    this.fit = o.fit ? { ...o.fit } : { n: 0, t: 0, y: 0, tt: 0, ty: 0 }; this.predAt = o.predAt ?? NaN; this.predFrom = o.predFrom ?? NaN;
    this.sep.truncateAfter(this.t); this.sepClock = this.t; this.tn = 0; this.th = 0;
    if (moved || !this.secN) this.resetGate();
    let kept = 0;
    if (o.secN && o.secN.length === this.N) for (let i = 0; i < this.N; i++) { this.secN[i] = Math.min(this.secN[i], o.secN[i]); kept += this.secN[i]; }
    else this.secN.fill(0);
    // Passes past a copy's cap were counted but not kept, so the count is the snapshot's less the dots now missing.
    this.secAll = Math.max(kept, (o.secAll ?? 0) - ((o.secN ? o.secN.reduce((a, b) => a + b, 0) : 0) - kept));
    this.secWorst = o.secWorst ?? 0; this.gateT = o.gateT ? Array.from(o.gateT) : []; this.gatePasses = o.gatePasses ?? 0; this.gateFlash = -1; this.flipAt = o.flipAt ?? NaN;
    if (this.tw && o.tw && o.tw.length === this.tw.length) { this.tw.set(o.tw); if (o.twAt) this.twAt.set(o.twAt); }
    return true;
  },
  dataColumns: ['t_s', 'copies', 'energy', 'energy_drift_pct', 'log10_separation', 'lyapunov_estimate', 'theta1', 'theta2', 'omega1', 'omega2', 'gate_passes', 'gate_interval_s', 'section_dots'],
  /* What each recorded column means, for a dataset's README and data package: [unit, meaning, SI unit, factor to it]. */
  dataInfo: {
    t_s: ['s', 'Simulated time on the lab clock.', 's', 1],
    copies: ['count', 'Pendulums released together, each from a slightly different start.'],
    energy: ['J/kg', 'Energy of the front pendulum, per kilogram of the upper bob (1 kg, on a 1 m arm), with g in m/s².', 'J/kg', 1],
    energy_drift_pct: ['%', 'How far that energy has moved since the start, as a share of its size: the integrator\'s error.'],
    log10_separation: ['log10', 'Base-10 logarithm of the distance in phase space between the first two copies: angles in radians, angular velocities scaled by √(1 m / g). It climbs at the Lyapunov rate.'],
    lyapunov_estimate: ['1/s', 'Running estimate of the largest Lyapunov exponent: how fast nearby starts part.', '1/s', 1],
    theta1: ['rad', 'Upper arm angle from straight down, front pendulum, counter-clockwise positive.'],
    theta2: ['rad', 'Lower arm angle from straight down.'],
    omega1: ['rad/s', 'Upper arm angular velocity.', 'rad/s', 1],
    omega2: ['rad/s', 'Lower arm angular velocity.', 'rad/s', 1],
    gate_passes: ['count', 'How often the front pendulum\'s upper arm has passed the light gate the positive way.'],
    gate_interval_s: ['s', 'Time between the front pendulum\'s last two passes of the gate: the period of a steady swing.', 's', 1],
    section_dots: ['count', 'Dots on the Poincaré section so far: every copy\'s passes of the gate, each marking the lower arm\'s angle and spin.'],
    copy: ['index', 'Which pendulum: 0 is the front one, in the scene\'s order.'],
    bob2_x_m: ['m', 'Lower bob\'s position, to the right of the pivot.', 'm', 1],
    bob2_y_m: ['m', 'Lower bob\'s height relative to the pivot: negative below it.', 'm', 1],
  },
  dataNote: 'Chaos computes in metres, kilograms and seconds: the upper arm is 1 m long and the upper bob weighs 1 kg; the lower arm\'s length and bob\'s mass are the scene\'s parameters.',
  /* Every copy's starting state when a recording starts, so a reader knows how far apart they began. */
  dataContext() {
    const rows = [];
    for (let i = 0; i < this.N; i++) { const o = i * 4; rows.push([i, this.s[o], this.s[o + 1], this.s[o + 2], this.s[o + 3]]); }
    return {
      facts: [['Copies', this.N], ['Upper arm and bob', '1 m, 1 kg'], ['Lower arm', `${this.p.len} m`], ['Lower bob', `${this.p.mass} kg`], ['Gravity g', `${this.p.g} m/s²`],
        this.tw ? ['Spread at release', 'fanned across the Poincaré section at one energy: each copy passes the gate with its own lower angle and the lower arm still'] : ['Spread at release', `each copy\'s lower angle starts δ₀ = ${this.p.delta} rad beyond the last\'s`], ['Damping', this.p.damp],
        ['Light gate', `${this.p.gate}° from straight down; it times the front pendulum and marks every copy\'s passes on the Poincaré section`]],
      tables: [{ title: 'Copies at the start', note: 'Each pendulum\'s state when the recording started: angles from straight down in radians, angular velocities in rad/s.', head: ['copy', 'theta1', 'theta2', 'omega1', 'omega2'], rows }],
    };
  },
  dataRow() {
    const E = this.N ? this.energy(0) : NaN, d = this.separation();
    const G = this.gatePeriod();
    return [this.t, this.N, E, this.N ? this.driftPct(E) : 0, Number.isFinite(d) && !this.tw ? Math.log10(Math.max(d, 1e-14)) : NaN, this.lyap, this.s[0], this.s[1], this.s[2], this.s[3], this.gatePasses, G ? G.last : NaN, this.secAll];
  },
  trackLabel: 'Per-copy tracks',
  trackColumns: ['t_s', 'copy', 'theta1', 'theta2', 'omega1', 'omega2', 'bob2_x_m', 'bob2_y_m'],
  trackRows(out) {
    const L = this.p.len;
    for (let i = 0; i < this.N; i++) { const o = i * 4, s = this.s; out.push([this.t, i, s[o], s[o + 1], s[o + 2], s[o + 3], Math.sin(s[o]) + L * Math.sin(s[o + 1]), -(Math.cos(s[o]) + L * Math.cos(s[o + 1]))]); }
  },
});
