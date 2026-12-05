/*
✒ Metadata
    - Title: Collisions Lab (digiSpace Edition - v2.27)
    - File Name: collisions.js
    - Relative Path: js/labs/collisions.js
    - Artifact Type: javascript
    - Version: 2.27.0
    - Date: 12/04/2026
    - Update: Friday, December 4, 2026
    - Author: Dennis 'dendogg' Smaltz
    - A.I. Acknowledgement: Anthropic - Claude Opus 5.5
    - Signature: ︻デ═─── ✦ ✦ ✦ | Aim Twice, Shoot Once!

✒ Changelog:
    - 2.27.0 (12/04/2026) [dendogg + Anthropic - Claude Fable 5.2] — On
      Dennis's call for math that is easier to scan: the cooling and gas-law
      cards carry math rows. On his call that the table looked off-centre
      from the side: rig3 names the trunnions as the line the right and left
      views look level down (xLine), and the camera may come down to level
      (pitchMin 0).
    - 2.26.0 (12/04/2026) [dendogg + Anthropic - Claude Opus 5.5] — On
      Dennis's call for balls that leave one edge and come back in at the
      other: Table edges (Bounce, Wrap sides, Wrap all), folding at a
      wrapped edge, in a step and on a resize, pairs met at their nearest
      copies across a seam, the virial pressure where no wall is left,
      picking and drawing at every copy, and diagnostics for a divider
      gone round and a fall with no drag.
    - 2.25.0 (12/04/2026) [dendogg + Anthropic - Claude Opus 5.5] — On
      Dennis's call for a lever to tilt the 3D table: grip3 and its drag set
      Gravity through gravityFor, the inverse of tiltFor, the curve the table
      follows. On Dennis's report of a path off the table: a smaller box sets
      its balls back inside and keeps only the tracer's path that lies inside.
    Earlier entries: see CHANGELOG.md

✒ Description:
    Hard discs with impulse-based collisions, restitution and Coulomb
    contact friction, in a box with optional gravity and drag whose edges
    bounce or wrap round, and an optional wall across the middle with a gap
    or Maxwell's demon at its door.

✒ Key Features:
    - Sweep-and-prune broad phase for up to 1500 discs.
    - Bounces timed to the moment of contact: a ball that flew into a wall
      is sent back out by e times its overshoot, and two balls that met
      within the step are run back to the moment they touched, bounce there
      and run on, so no hit costs a ball distance or makes its motion hitch.
    - Two contact passes a step for older contacts, up to four while one
      still meets an overlap deeper than half a pixel, with the walls in
      every pass, so a deep pile stands on the floor.
    - Maxwell–Boltzmann speed histogram and an ideal-gas pressure check.
    - Grab, heat, cool and erase tools; a Brownian tracer with its path. A
      smaller window sets the balls back inside the box and keeps only the
      part of the path that lies inside it.
    - In 3D, the lever on the table's trunnion: dragging it tilts the table
      and sets Gravity through gravityFor, the inverse of tiltFor, the curve
      the table follows, so the lever and the control always agree.
    - Random new balls: a random size, and so a random mass, for each ball
      added.
    - The divider: a wall across the middle with an opening of any size;
      each ball remembers its side, so even a ball too fast for one step to
      catch at the wall is put back, and only one that passes through the
      opening changes sides.
    - Maxwell's demon: the door opens only for a fast ball heading right or a
      slow one heading left, judged against the mean energy; it does no work,
      and the readouts set the gas's entropy change against the demon's
      Landauer bill of ln 2 per decision.
    - Two temperatures and Two gases mixing: each side's kT, and the mixing
      of the starting sides as entropy over its maximum; colour by Side.
    - Newton's cradle: five equal balls in a row, struck by a sixth; with
      e = 1 the speed passes down the row and only the last ball leaves.
    - The mean free path, from the collision rate, against Enskog's dense-gas
      formula with the Henderson contact value.
    - Wrapped edges (Wrap sides, Wrap all): a ball out through one edge comes
      back in at the other; pairs meet at their nearest copies across a seam;
      with no wall left, the pressure is read from the collisions, the virial.

✒ Usage Instructions:
    The registry loads it as the Collisions lab. Scenes set the divider:
    lab.p.divider is 'none', 'gap' or 'demon', and lab.p.gap the opening in
    pixels; fence() returns the wall's geometry and sides() each half's
    counts, kT, mixing and the demon's entropy change. tiltFor(g) and
    gravityFor(a) convert between Gravity and the 3D table's tilt; the stage
    hands the lever's drag to grip3, gripDown3, gripMove3 and gripUp3.

✒ Examples:
    > applyPreset(lab, 'demon')                  // lifecycle.js: the demon's door
    > lab.sides()                                // { nL, nR, kTL, kTR, mix, dS }
    > lab.dec                                    // the demon's decisions
    > freePath(400, 6, 800 * 500)                // 24.4 px: Enskog's mean free path
    > gravityFor(tiltFor(900))                   // 900: the lever and the control agree

✒ Other Important Information:
    - Dependencies: none beyond the modules it imports
    - Compatible platforms: Evergreen browsers with ES modules, import maps
      and container queries (Chrome and Edge 105+, Firefox 110+, Safari
      16.4+)
---------
*/
import { chartFrame, chartMessage, velocityTracker } from '../core/chart.js';
import { genericState } from '../core/codec.js';
import { RAMP_HEAT, THEME } from '../core/color.js';
import { brushRing, drawSphere, rampRgb, rrect, sphereSprite } from '../core/draw.js';
import { densest } from '../core/interest.js';

import { FOV3 } from '../core/math3d.js';
import { TAU, clamp, coarsePointer, fmtSI, pct, rand, reduceMotion } from '../core/util.js';
import { PX_M, fmtQ, sig, unitOf } from '../core/units.js';
import { view } from '../core/view.js';

import { camOf, camXf, toScreen } from '../shell/camera.js';

import { setParam } from '../shell/lifecycle.js';


import { PICK_PX, pickFrame } from '../shell/stage.js';
import { announce, canvas } from '../shell/state.js';
import { stage3d } from './stage3d.js';

/* ================================================================== */
/*  Lab 2 · Collisions                                                 */
/* ================================================================== */
export const COLL_CAP = 1500;
/* Henderson's equation of state for hard discs, PA / NkT at packing fraction φ: 1 + 2φ + 3.125φ² + … at low density,
   and within about 1 % of this box's measured pressure up to φ = 0.2 and 4 % up to 0.5, mixed sizes included, where
   1 + 2φ, its first terms, is already 4 % short at φ = 0.12 and 20 % short at φ = 0.26. */
export const henderson = phi => (1 + phi * phi / 8) / ((1 - phi) * (1 - phi));
export const COLL_RGB = Array.from({ length: 24 }, (_, b) => rampRgb(RAMP_HEAT, Math.round(40 + 215 * b / 23)));
/* Colour by side: where each ball started, left of the box's middle warm and right of it cool, in sRGB. */
export const SIDE_RGB = [[236, 128, 92], [95, 208, 223]];
/* The divider: a steel rail DIV_T pixels either side of the box's middle, x = w/2, with an opening of p.gap pixels
   centred on the box's height, between two rounded ends; Maxwell's demon works a door across that opening. */
export const DIV_T = 3;
/* The mean free path of hard discs of one radius r, N of them in area A: λ = 1 / (2√2 n σ g(σ)), with σ = 2r and
   n = N/A. A disc moving through the others meets every one whose centre passes within σ of its own, a strip 2σ wide;
   the relative speed is √2 times the mean speed in a Maxwell–Boltzmann gas; and g(σ) = (1 − 7φ/16)/(1 − φ)², the
   contact value Henderson's equation implies (Z = 1 + 2φ g), counts how crowding makes meetings more frequent.
   Measured in this box it agrees to about 2 % at φ = 0.04. */
export const freePath = (N, r, A) => {
  const n = N / A, phi = n * Math.PI * r * r, g = (1 - 7 * phi / 16) / ((1 - phi) * (1 - phi));
  return 1 / (2 * Math.SQRT2 * n * 2 * r * g);
};
/* The 3D table leans like a bagatelle board as gravity rises, toward 0.6 rad (34°): tiltFor(g) is its angle in
   radians, and gravityFor(a) the gravity an angle stands for, on the Gravity control's own steps of 10, so the lever
   and the control always agree. The + 0 turns level's −0 (−420 · ln 1) into 0. */
export const GRAVITY_MAX = 2000;
export const tiltFor = g => 0.6 * (1 - Math.exp(-Math.max(0, g) / 420));
export const gravityFor = a => clamp(Math.round(-420 * Math.log(1 - clamp(a, 0, 0.5999) / 0.6) / 10) * 10, 0, GRAVITY_MAX) + 0;
export const collisions = {
  id: 'collisions', name: 'Collisions', title: 'Elastic and inelastic collisions',
  zoomRange: [0.5, 16],
  // The table turns on its trunnions, the line along x through the plane's origin: the right and left views look
  // level down it, so the lever's hub sits on its bearing and the far leg hides behind the near one.
  rig3: { plane: 'floor', yaw: 0.42, pitch: 0.64, fit: 1.26, height: 2.7, target: [0, -0.7, 0.3], xLine: [0, 0], pitchMin: 0 },
  eq: 'J = −(1 + e) μ v<sub>n</sub>',
  eqTex: 'J = -(1 + e)\\,\\mu\\, v_n',
  aria: 'Collision simulation: discs bouncing in a box',
  blurb: 'Hard discs resolved by impulses along the contact normal, each with mass growing as its area. With e = 1 and no gravity the gas keeps its energy, relaxes into the Maxwell–Boltzmann distribution, and presses on its walls the way the ideal-gas law predicts. Give the contacts friction and every ball also spins. Raise the divider and open a gap in it to watch heat flow and two gases mix, or hand its door to Maxwell\'s demon and watch the gas sort itself, at a price the second law sets. Or wrap the table\'s edges, so a ball that leaves one side comes back in at the other.',
  interact: [
    '<b>Grab</b>: drag a ball to throw it, or click empty space to add one and keep dragging to throw it.',
    '<b>Heat</b> and <b>Cool</b> brushes speed up or slow down every ball under them; watch the energy spread out.',
    '<b>Erase</b> removes balls under the brush. Lower restitution <i>e</i> to watch kinetic energy drain away; raise friction μ to make balls roll and spin, marked by the dot on each one.',
    '<b>Random</b>, under the tools, gives each ball you add a random size, and so a random mass.',
    '<b>Divider</b> raises a wall across the middle. <b>Gap</b> leaves an opening you can widen or close; <b>Demon</b> puts a door in it that opens only for fast balls heading right and slow balls heading left. Colour balls by <b>Side</b> to see where each one started.',
    'In <b>3D</b>, drag the brass <b>lever</b> on the right-hand trunnion to tilt the table: the tilt sets <b>Gravity</b>, and the lever shows the angle and the gravity while you hold it.',
    '<b>Table edges</b>, under Physics: <b>Bounce</b> keeps the four walls. <b>Wrap sides</b> sends a ball that leaves the left or right edge back in at the other, while the top and bottom still bounce. <b>Wrap all</b> takes every wall away, so the table has no edge at all, like the surface of a doughnut; with gravity on, the balls then fall for ever, until drag holds them at a steady speed.',
  ],
  hint3: 'drag the lever to tilt the table',
  dock: { key: 'tool', label: 'Pointer tool', options: [
    { id: 'grab', label: 'Grab', key: 'g', icon: 'grab', hint: 'Drag a ball to throw it · click empty space to add one' },
    { id: 'heat', label: 'Heat', key: 'h', icon: 'heat', hint: 'Hold over the gas to speed balls up and watch the heat spread' },
    { id: 'cool', label: 'Cool', key: 'c', icon: 'cool', hint: 'Hold over the gas to slow balls down' },
    { id: 'erase', label: 'Erase', key: 'x', icon: 'erase', hint: 'Brush over balls to remove them' },
  ] },
  p: { tool: 'grab', colorBy: 'speed', count: 260, gravity: 0, e: 1, drag: 0, radius: 9, mu: 0, rand: false, divider: 'none', gap: 60, edges: 'bounce' },
  random: { key: 'rand', label: 'Random new balls', tip: 'Random new balls: a random size and mass each' },
  presetId: 'gas',
  presets: [
    // Every scene names its divider, its edges and its colouring, so each opens on what it is about whatever came before.
    { id: 'gas', label: 'Ideal gas', params: { gravity: 0, e: 1, drag: 0, count: 260, mu: 0, divider: 'none', edges: 'bounce', colorBy: 'speed' } },
    { id: 'pile', label: 'Gravity pile', params: { gravity: 900, e: 0.5, drag: 0.02, count: 200, mu: 0.5, divider: 'none', edges: 'bounce', colorBy: 'speed' } },
    { id: 'pool', label: 'Billiard break', params: { gravity: 0, e: 0.96, drag: 0.35, mu: 0.15, divider: 'none', edges: 'bounce', colorBy: 'speed' } },
    { id: 'brownian', label: 'Brownian motion', params: { gravity: 0, e: 1, drag: 0, count: 420, mu: 0, divider: 'none', edges: 'bounce', colorBy: 'speed' } },
    { id: 'cradle', label: 'Newton\'s cradle', params: { gravity: 0, e: 1, drag: 0, mu: 0, divider: 'none', edges: 'bounce', colorBy: 'speed' } },
    { id: 'heat', label: 'Two temperatures', params: { gravity: 0, e: 1, drag: 0, count: 300, mu: 0, divider: 'gap', gap: 160, edges: 'bounce', colorBy: 'speed' } },
    { id: 'mix', label: 'Two gases mixing', params: { gravity: 0, e: 1, drag: 0, count: 300, mu: 0, divider: 'gap', gap: 110, edges: 'bounce', colorBy: 'side' } },
    { id: 'demon', label: 'Maxwell\'s demon', params: { gravity: 0, e: 1, drag: 0, count: 300, mu: 0, divider: 'demon', gap: 80, edges: 'bounce', colorBy: 'speed' } },
  ],
  groups: [
    { id: 'setup', label: 'Setup', icon: 'flag' },
    { id: 'physics', label: 'Physics', icon: 'balance' },
    { id: 'divider', label: 'Divider', icon: 'vertical_split' },
    { id: 'spawn', label: 'New balls', icon: 'add_circle' },
    { id: 'display', label: 'Display', icon: 'visibility' },
  ],
  controls: [
    { type: 'seg', key: 'colorBy', label: 'Colour balls by', options: [['speed', 'Speed'], ['mass', 'Mass'], ['spin', 'Spin'], ['side', 'Side']], group: 'display' },
    { type: 'range', key: 'count', label: 'Number of balls', min: 20, max: 1200, step: 10, rebuild: true, group: 'setup' },
    { type: 'range', key: 'gravity', label: 'Gravity', min: 0, max: GRAVITY_MAX, step: 10, qty: 'acc', group: 'physics' },
    { type: 'range', key: 'e', label: 'Restitution e', min: 0, max: 1, step: 0.01, group: 'physics' },
    { type: 'range', key: 'mu', label: 'Contact friction μ', min: 0, max: 1, step: 0.01, note: 'Friction at contacts and walls turns sliding into spin.', group: 'physics' },
    { type: 'range', key: 'drag', label: 'Air drag', min: 0, max: 2, step: 0.01, unit: '/s', group: 'physics' },
    { type: 'seg', key: 'edges', label: 'Table edges', options: [['bounce', 'Bounce'], ['sides', 'Wrap sides'], ['all', 'Wrap all']], note: 'A wrapped edge sends a ball out one side and back in at the other.', group: 'physics' },
    { type: 'seg', key: 'divider', label: 'Wall across the middle', options: [['none', 'None'], ['gap', 'Gap'], ['demon', 'Demon']], group: 'divider' },
    { type: 'range', key: 'gap', label: 'Opening in the divider', min: 0, max: 240, step: 2, qty: 'len', note: 'With Demon, the door lets fast balls go right and slow ones go left.', group: 'divider' },
    { type: 'range', key: 'radius', label: 'Radius of new balls', min: 3, max: 30, step: 1, qty: 'len', group: 'spawn' },
    { type: 'toggle', key: 'rand', label: 'Random new balls: a random size, and so mass, for each one added', short: 'Random sizes', group: 'spawn' },
  ],
  actions: [
    { label: 'Shake the box', run() { const c = collisions; for (let i = 0; i < c.n; i++) { const a = rand(0, TAU), s = rand(150, 400); c.vx[i] += s * Math.cos(a); c.vy[i] += s * Math.sin(a); } c.KE0 = c.stats().etot; } },
    { label: 'Freeze all balls', run() { collisions.vx.fill(0); collisions.vy.fill(0); collisions.om.fill(0); collisions.KE0 = 0; } },
  ],
  x: new Float64Array(COLL_CAP), y: new Float64Array(COLL_CAP), vx: new Float64Array(COLL_CAP), vy: new Float64Array(COLL_CAP),
  r: new Float64Array(COLL_CAP), im: new Float64Array(COLL_CAP), order: new Int32Array(COLL_CAP), bin: new Uint8Array(COLL_CAP),
  ang: new Float64Array(COLL_CAP), om: new Float64Array(COLL_CAP), sprites: null, spinning: false,
  // kind: the side a ball started on (0 left of the middle, 1 right), for Colour by side and the mixing count.
  // gate: the demon's call on a ball at its door, held until the ball is clear of it: 0 none yet, 1 let through, 2 refused.
  // side: which side of the middle a ball was on after the last step (-1 left, 1 right), so one that crosses the
  // divider's rail or shut door within a step, too fast to be caught touching it, is sent back to the side it left.
  kind: new Uint8Array(COLL_CAP), gate: new Uint8Array(COLL_CAP), side: new Int8Array(COLL_CAP), fnx: 0, fny: 0,
  // A ball's identity travels with it when slots move (removal swaps the last ball in), so Inspect keeps the same ball.
  uid: new Int32Array(COLL_CAP), nextUid: 0,
  // One pixel is PX_M metres, as in every mechanical lab: the Gravity pile's 900 px/s² is 9.81 m/s².
  units: { len: 'px', m: PX_M }, scaleNote: 'In Collisions one pixel is 1.09 cm, as in Fluid and Cloth: 900 px/s² of gravity is 9.81 m/s². Masses and energies stay in simulation units, with a disc of radius r weighing r².',
  n: 0, w: 800, h: 600, tracer: -1, trail: new Float32Array(1800), tn: 0, th: 0, trailClock: 0,
  grab: null, brush: null, hits: 0, hitTime: 0, hitRate: 0, vel: velocityTracker(),
  // The pressure's tallies: momentum handed to the walls, and with no walls (Wrap all) the collisions' virial, Σ dJ.
  wallImp: 0, vir: 0, wallTime: 0, Z: NaN, KE0: 0,
  // The demon's decisions since the divider last changed, and the lab time its door last opened; collisions counted
  // for the mean free path, over the time they took, and the smoothed free path itself.
  dec: 0, gateT: -1, mfpHits: 0, mfpT: 0, mfp: NaN,
  dt() { return 1 / 240; }, maxSteps: 48,
  // The 3D table's angle now, the lever's shape from the scene, the lever while held, and whether the pointer is on it.
  tiltNow: 0, lever3: null, lever: null, leverHot: false,

  add(x, y, vx, vy, r) {
    if (this.n >= COLL_CAP) return -1;
    const i = this.n++;
    this.x[i] = x; this.y[i] = y; this.vx[i] = vx; this.vy[i] = vy; this.r[i] = r; this.im[i] = 1 / (r * r); this.order[i] = i;
    this.ang[i] = Math.random() * TAU; this.om[i] = 0; this.uid[i] = ++this.nextUid; this.kind[i] = x < this.w / 2 ? 0 : 1; this.gate[i] = 0; this.side[i] = x < this.w / 2 ? -1 : 1;
    return i;
  },
  remove(i) {
    const last = this.n - 1;
    if (this.grab && this.grab.i === i) this.grab = null;
    // The selection is the ball's own number, so it needs no care here: a removed ball is simply gone from the list.
    if (i !== last) {
      this.x[i] = this.x[last]; this.y[i] = this.y[last]; this.vx[i] = this.vx[last]; this.vy[i] = this.vy[last]; this.r[i] = this.r[last]; this.im[i] = this.im[last];
      this.ang[i] = this.ang[last]; this.om[i] = this.om[last]; this.uid[i] = this.uid[last]; this.kind[i] = this.kind[last]; this.gate[i] = this.gate[last]; this.side[i] = this.side[last];
      if (this.tracer === last) this.tracer = i; else if (this.tracer === i) this.tracer = -1;
      if (this.grab && this.grab.i === last) this.grab.i = i;
    } else if (this.tracer === i) this.tracer = -1;
    this.n--;
    for (let k = 0; k < this.n; k++) this.order[k] = k;
  },
  overlaps(x, y, r) {
    for (let i = 0; i < this.n; i++) { const rr = r + this.r[i]; if ((this.x[i] - x) ** 2 + (this.y[i] - y) ** 2 < rr * rr) return true; }
    return false;
  },
  jitterGrid(count, r, speed, skip) {
    const w = this.w, h = this.h, cell = Math.sqrt(w * h / count);
    const cols = Math.max(1, Math.floor(w / cell)), rows = Math.max(1, Math.ceil(count / cols));
    const cw = w / cols, ch = h / rows, rr = Math.min(r, cw / 2 - 1, ch / 2 - 1), jx = Math.max(0, (cw - 2 * rr) / 2 - 0.5), jy = Math.max(0, (ch - 2 * rr) / 2 - 0.5);
    let placed = 0;
    for (let row = 0; row < rows && placed < count; row++) for (let col = 0; col < cols && placed < count; col++) {
      const x = (col + 0.5) * cw + rand(-jx, jx), y = (row + 0.5) * ch + rand(-jy, jy);
      if (skip && skip(x, y, rr)) continue;
      const a = rand(0, TAU);
      this.add(x, y, speed * Math.cos(a), speed * Math.sin(a), rr); placed++;
    }
  },
  build(preset, w, h) {
    Object.assign(this, { w, h, n: 0, tracer: -1, tn: 0, th: 0, grab: null, brush: null, hits: 0, hitTime: 0, hitRate: 0, wallImp: 0, vir: 0, wallTime: 0, Z: NaN, sel: null, nextUid: 0, dec: 0, gateT: -1, mfpHits: 0, mfpT: 0, mfp: NaN });
    const N = Math.round(this.p.count);
    if (preset === 'gas') this.jitterGrid(N, 5, 170);
    else if (preset === 'pile') {
      for (let k = 0; k < N; k++) {
        const r = rand(5, 14);
        for (let t = 0; t < 40; t++) { const x = rand(r, w - r), y = rand(r, h * 0.62); if (!this.overlaps(x, y, r)) { this.add(x, y, rand(-40, 40), rand(-20, 20), r); break; } }
      }
    } else if (preset === 'pool') {
      const r = clamp(Math.min(w, h) / 40, 8, 14), dx = 2 * r * Math.cos(Math.PI / 6) * 1.004, dy = 2 * r * 1.004, x0 = w * 0.64, cy = h / 2;
      for (let row = 0; row < 5; row++) for (let k = 0; k <= row; k++) this.add(x0 + row * dx, cy + (k - row / 2) * dy, 0, 0, r);
      this.add(w * 0.2, cy + rand(-1.5, 1.5), 950, 0, r);
    } else if (preset === 'brownian') {
      const R = clamp(Math.min(w, h) / 22, 18, 30);
      this.tracer = this.add(w / 2, h / 2, 0, 0, R);
      this.jitterGrid(N, 3, 230, (x, y, r) => Math.hypot(x - w / 2, y - h / 2) < R + r + 2);
    } else if (preset === 'cradle') {
      // Five equal balls in a row a hair apart, and a sixth sent along the row's line: a Newton's cradle laid flat,
      // with the walls swinging the end balls back the way a cradle's strings do.
      const r = clamp(Math.min(w, h) / 32, 10, 18), cy = h / 2, pitch = 2 * r * 1.002;
      for (let k = -2; k <= 2; k++) this.add(w / 2 + k * pitch, cy, 0, 0, r);
      this.add(w * 0.16, cy, 700, 0, r);
    } else if (preset === 'heat' || preset === 'mix' || preset === 'demon') {
      // One gas filling both halves, set clear of the divider. Two temperatures starts the left hot and the right
      // cold, one speed each, about ten times apart in kT; the others start one temperature throughout.
      this.jitterGrid(N, 5, 170);
      const xm = w / 2;
      for (let i = 0; i < this.n; i++) {
        const r = this.r[i], room = r + DIV_T + 0.5;
        if (Math.abs(this.x[i] - xm) < room) this.x[i] = this.x[i] < xm ? xm - room : xm + room;
        this.kind[i] = this.x[i] < xm ? 0 : 1; this.side[i] = this.x[i] < xm ? -1 : 1;
        if (preset === 'heat') { const a = rand(0, TAU), s = this.kind[i] ? 85 : 270; this.vx[i] = s * Math.cos(a); this.vy[i] = s * Math.sin(a); }
      }
    }
    this.KE0 = this.stats().etot;
  },
  // The middle moves with the box, so each ball's side is read afresh rather than held against the old middle. A
  // smaller box sets back inside it the balls it left out, which a paused gas would otherwise leave off the table until
  // its next step, and keeps only the newest run of the tracer's path that lies inside it, so none is drawn off the
  // table. Across a wrapped edge a ball may rightly stand partway through, so there it is folded back into the box, as
  // a step would fold it, rather than pushed off the seam.
  onResize(w, h) {
    this.w = w; this.h = h;
    const X = this.x, Y = this.y, R = this.r, T = this.trail, wx = this.wrapX(), wy = this.wrapY();
    const fold = (v, s) => { v %= s; if (v < 0) v += s; return v >= s ? 0 : v; };
    for (let i = 0; i < this.n; i++) {
      const r = R[i];
      X[i] = wx ? fold(X[i], w) : clamp(X[i], r, Math.max(r, w - r));
      Y[i] = wy ? fold(Y[i], h) : clamp(Y[i], r, Math.max(r, h - r));
      this.side[i] = X[i] < w / 2 ? -1 : 1;
    }
    for (let c = 0; c < this.tn; c++) {
      const k = (this.th - 1 - c + 900) % 900, x = T[k * 2], y = T[k * 2 + 1];
      if (x < 0 || x > w || y < 0 || y > h) { this.tn = c; break; }
    }
  },
  worldRect() { return { w: this.w, h: this.h }; },
  /* Which edges wrap: Wrap sides joins the left edge to the right, the top and bottom still bouncing; Wrap all joins
     the top to the bottom as well, so the table has no walls at all and is, in effect, the surface of a doughnut. */
  wrapX() { return this.p.edges === 'sides' || this.p.edges === 'all'; },
  wrapY() { return this.p.edges === 'all'; },
  /* Where ball i shows: f(x, y) at its centre, and with wrapped edges again for a copy across each edge it overlaps,
     so a ball half out through the right edge shows its other half at the left. The 2D and 3D tables draw these. */
  images(i, f) {
    const x = this.x[i], y = this.y[i], r = this.r[i], w = this.w, h = this.h;
    const ox = this.wrapX() ? (x < r ? w : x > w - r ? -w : 0) : 0, oy = this.wrapY() ? (y < r ? h : y > h - r ? -h : 0) : 0;
    f(x, y);
    if (ox) f(x + ox, y);
    if (oy) f(x, y + oy);
    if (ox && oy) f(x + ox, y + oy);
  },
  onParam(key) {
    if (key === 'e' || key === 'gravity' || key === 'drag' || key === 'mu') { this.KE0 = this.stats().etot; this.wallImp = 0; this.vir = 0; this.wallTime = 0; this.Z = NaN; this.mfpHits = 0; this.mfpT = 0; this.mfp = NaN; }
    // A new divider or opening starts the demon's count afresh, and every ball's call at the door with it.
    if (key === 'divider' || key === 'gap') { this.dec = 0; this.gateT = -1; this.gate.fill(0); this.wallImp = 0; this.vir = 0; this.wallTime = 0; this.Z = NaN; }
    // New edges measure the pressure afresh: at other walls, or from the collisions once no walls are left.
    if (key === 'edges') { this.wallImp = 0; this.vir = 0; this.wallTime = 0; this.Z = NaN; }
  },
  enabled(key) {
    if (key === 'count' && this.presetId === 'pool') return 'Fixed by the 15-ball rack in this scene.';
    if (key === 'count' && this.presetId === 'cradle') return 'Fixed by the five-ball row in this scene.';
    if (key === 'gap' && this.p.divider === 'none') return 'Choose Gap or Demon to raise the divider.';
    if (key === 'radius' && this.p.rand) return 'Random new balls picks each size.';
    return true;
  },
  step(dt) {
    const n = this.n, g = this.p.gravity, damp = Math.max(0, 1 - this.p.drag * dt), X = this.x, Y = this.y, VX = this.vx, VY = this.vy, R = this.r, IM = this.im;
    const G = this.grab, ANG = this.ang, OM = this.om, mu = this.p.mu, w = this.w, h = this.h, wx = this.wrapX(), wy = this.wrapY();
    for (let i = 0; i < n; i++) {
      ANG[i] += OM[i] * dt; OM[i] *= damp;
      if (G && G.i === i) continue;
      VY[i] += g * dt; VX[i] *= damp; VY[i] *= damp; X[i] += VX[i] * dt; Y[i] += VY[i] * dt;
    }
    if (G) {
      // Across a wrapped edge a held ball takes the short way to the pointer, through the edge rather than back across the table.
      const i = G.i, k = Math.min(1, dt * 30);
      let gx = G.tx - X[i], gy = G.ty - Y[i];
      if (wx) gx -= w * Math.round(gx / w);
      if (wy) gy -= h * Math.round(gy / h);
      const nx = X[i] + gx * k, ny = Y[i] + gy * k;
      VX[i] = (nx - X[i]) / dt; VY[i] = (ny - Y[i]) / dt; X[i] = nx; Y[i] = ny;
    }
    const B = this.brush;
    if (B && (this.p.tool === 'heat' || this.p.tool === 'cool')) {
      const f = Math.exp((this.p.tool === 'heat' ? 1.6 : -2.2) * dt), r2 = 70 * 70;
      for (let i = 0; i < n; i++) if ((X[i] - B.x) ** 2 + (Y[i] - B.y) ** 2 < r2) {
        VX[i] *= f; VY[i] *= f;
        if (this.p.tool === 'heat' && VX[i] * VX[i] + VY[i] * VY[i] < 400) { const a = rand(0, TAU); VX[i] += 30 * Math.cos(a); VY[i] += 30 * Math.sin(a); }
      }
      this.KE0 = 0;
    }
    const F = this.fence(), GA = this.gate, SD = this.side, xm = F ? F.x : w / 2;
    /* A ball out past a wrapped edge comes back in at the other. One that crossed the left and right seam is on the
       other side of the middle without having passed the divider, so the side it is held to is read afresh. */
    const foldX = i => {
      let x = X[i] % w; if (x < 0) x += w; if (x >= w) x = 0;
      X[i] = x; SD[i] = x < xm ? -1 : 1;
    };
    const foldY = i => { let y = Y[i] % h; if (y < 0) y += h; if (y >= h) y = 0; Y[i] = y; };
    if (F && F.demon) {
      // The demon's door: a ball arriving at it is let through if it carries more than the mean energy heading right,
      // or less heading left, and that call holds until the ball is clear of the door. Each call is one decision.
      let es = 0;
      for (let i = 0; i < n; i++) es += 0.5 * R[i] * R[i] * (VX[i] * VX[i] + VY[i] * VY[i]);
      es /= Math.max(1, n);
      for (let i = 0; i < n; i++) {
        const dx = X[i] - F.x, near = R[i] + DIV_T + Math.abs(VX[i]) * dt + 1;
        if (Y[i] <= F.y1 || Y[i] >= F.y2 || dx >= near || dx <= -near) { GA[i] = 0; continue; }
        if (GA[i] || (dx < 0 ? VX[i] <= 0 : VX[i] >= 0)) continue;
        const fast = 0.5 * R[i] * R[i] * (VX[i] * VX[i] + VY[i] * VY[i]) > es;
        GA[i] = (dx < 0 ? fast : !fast) ? 1 : 2; this.dec++;
        if (GA[i] === 1) this.gateT = this.t;
      }
    }
    /* Balls that flew into a wall or the divider this step bounce off it at the moment they touched it: each is sent
       back out by what it would have travelled since, e times how far it overshot, so a bounce costs it no distance
       and its path runs on unbroken. Setting it back on the wall instead, as the contact passes below still do for a
       ball pushed there by others, lost up to a step's travel at every bounce, a hitch in its motion each time. */
    const e = this.p.e, rest = g > 0 ? g * dt * 3 : 0;
    let imp = 0, vir = 0;
    for (let i = 0; i < n; i++) {
      if (wx && (X[i] < 0 || X[i] >= w)) foldX(i);
      if (wy && (Y[i] < 0 || Y[i] >= h)) foldY(i);
      if (G && G.i === i) continue;
      const r = R[i], m = IM[i] ? 1 / IM[i] : 0;
      let jx = 0, jy = 0, nx = 0, ny = 0;
      if (!wx && X[i] < r && VX[i] < 0) { jx = m * (1 + e) * -VX[i]; X[i] = r + (r - X[i]) * e; VX[i] = -VX[i] * e; nx = -1; }
      else if (!wx && X[i] > w - r && VX[i] > 0) { jx = m * (1 + e) * VX[i]; X[i] = w - r - (X[i] - w + r) * e; VX[i] = -VX[i] * e; nx = 1; }
      if (!wy && Y[i] < r && VY[i] < 0) { jy = m * (1 + e) * -VY[i]; Y[i] = r + (r - Y[i]) * e; VY[i] = -VY[i] * e; ny = -1; }
      else if (!wy && Y[i] > h - r && VY[i] > 0) { const ee = VY[i] < rest ? 0 : e; jy = m * (1 + ee) * VY[i]; Y[i] = h - r - (Y[i] - h + r) * ee; VY[i] = -VY[i] * ee; ny = 1; }
      imp += jx + jy;
      if (mu > 0 && IM[i]) { if (nx) this.wallSpin(i, nx, 0, mu * jx); if (ny) this.wallSpin(i, 0, ny, mu * jy); }
      if (F) {
        const o = this.fenceHit(i, F);
        if (o > 0) {
          const fx = this.fnx, fy = this.fny, vn = VX[i] * fx + VY[i] * fy;
          if (vn < 0) {
            X[i] += fx * o * (1 + e); Y[i] += fy * o * (1 + e); VX[i] -= (1 + e) * vn * fx; VY[i] -= (1 + e) * vn * fy;
            if (mu > 0 && IM[i]) this.wallSpin(i, -fx, -fy, mu * m * (1 + e) * -vn);
          }
        }
      }
    }
    const O = this.order;
    for (let a = 1; a < n; a++) {
      const id = O[a], key = X[id] - R[id];
      let b = a - 1;
      while (b >= 0 && X[O[b]] - R[O[b]] > key) { O[b + 1] = O[b]; b--; }
      O[b + 1] = id;
    }
    // Two passes always, and up to four while a pass still meets an overlap deeper than half a pixel: a sparse gas
    // stops at two, a deep pile under gravity takes the extra passes it needs to stand on the floor without sinking.
    /* With the sides wrapped, the sweep runs on past the right edge into the row again, shifted a table's width (sx),
       so a ball at the right edge meets those just in at the left; with the top and bottom wrapped, each pair is
       measured the short way round in y. Positions stay on the table; only the separation is taken across the seam. */
    const hh = h / 2;
    for (let it = 0; it < 4; it++) {
      let deep = 0;
      for (let a = 0; a < n; a++) {
        const i = O[a], right = X[i] + R[i];
        for (let b = a + 1, sx = 0; ; b++) {
          if (b === n) { if (!wx || sx) break; b = 0; sx = w; }
          const j = O[b];
          if (X[j] - R[j] + sx > right) { if (!wx || sx) break; b = -1; sx = w; continue; }
          if (j === i) continue;
          let dy = Y[j] - Y[i];
          if (wy) { if (dy > hh) dy -= h; else if (dy < -hh) dy += h; }
          const dx = X[j] + sx - X[i], rr = R[i] + R[j], d2 = dx * dx + dy * dy;
          if (d2 >= rr * rr || d2 < 1e-12) continue;
          const wi = IM[i], wj = IM[j], ws = wi + wj;
          if (ws === 0) continue;
          let d = Math.sqrt(d2), nx = dx / d, ny = dy / d, vn = (VX[j] - VX[i]) * nx + (VY[j] - VY[i]) * ny;
          /* A pair that met during this step, in the first pass: τ, the time since they touched, from running both
             back along their velocities until they are a radius sum apart. They are set back to that moment, bounce
             there, and run on with their new velocities for τ, so the bounce happens where the two met and neither
             loses ground. A pair whose overlap is older than the step (a resting contact in a pile, or balls added
             overlapping) is pushed apart along the line of centres instead. */
          let tau = -1;
          if (it === 0 && vn < 0) {
            const ux = VX[j] - VX[i], uy = VY[j] - VY[i], uu = ux * ux + uy * uy, ud = ux * dx + uy * dy, q = ud * ud - uu * (d2 - rr * rr);
            if (uu > 1e-12 && q >= 0) tau = (ud + Math.sqrt(q)) / uu;
            if (tau > dt * 1.001) tau = -1;
          }
          if (tau > 0) {
            X[i] -= VX[i] * tau; Y[i] -= VY[i] * tau; X[j] -= VX[j] * tau; Y[j] -= VY[j] * tau;
            const cx = X[j] + sx - X[i];
            let cy = Y[j] - Y[i];
            if (wy) { if (cy > hh) cy -= h; else if (cy < -hh) cy += h; }
            d = Math.hypot(cx, cy) || rr; nx = cx / d; ny = cy / d; vn = (VX[j] - VX[i]) * nx + (VY[j] - VY[i]) * ny;
          } else {
            const corr = (rr - d) / ws * 0.9;
            if (rr - d > deep) deep = rr - d;
            X[i] -= nx * corr * wi; Y[i] -= ny * corr * wi; X[j] += nx * corr * wj; Y[j] += ny * corr * wj;
          }
          if (vn < 0) {
            const ee = -vn < rest ? 0 : e, J = -(1 + ee) * vn / ws;
            VX[i] -= J * nx * wi; VY[i] -= J * ny * wi; VX[j] += J * nx * wj; VY[j] += J * ny * wj;
            // The pair's virial: the impulse times the distance it acts across, for the pressure with no walls.
            vir += J * d;
            if (mu > 0) {
              // Coulomb friction: stop the surfaces sliding, never beyond μ times the normal impulse.
              const vt = -(VX[j] - VX[i]) * ny + (VY[j] - VY[i]) * nx - OM[j] * R[j] - OM[i] * R[i], lim = mu * J;
              const Jt = clamp(-vt / (3 * ws), -lim, lim);
              VX[i] += Jt * ny * wi; VY[i] -= Jt * nx * wi; VX[j] -= Jt * ny * wj; VY[j] += Jt * nx * wj;
              OM[i] -= 2 * Jt * wi / R[i]; OM[j] -= 2 * Jt * wj / R[j];
            }
            if (it === 0) { this.hits++; this.mfpHits++; }
          }
          if (tau > 0) { X[i] += VX[i] * tau; Y[i] += VY[i] * tau; X[j] += VX[j] * tau; Y[j] += VY[j] * tau; }
        }
      }
      // The walls take part in every pass, as positions only: a ball the pass pushed into the floor is set back on it
      // before the next pass, so the floor's push carries up through a deep pile instead of being undone after the
      // last pass, which left the pile's bottom layer overlapping by up to a third of a radius.
      for (let i = 0; i < n; i++) {
        const r = R[i];
        if (wx) { if (X[i] < 0 || X[i] >= w) foldX(i); } else if (X[i] < r) X[i] = r; else if (X[i] > w - r) X[i] = w - r;
        if (wy) { if (Y[i] < 0 || Y[i] >= h) foldY(i); } else if (Y[i] < r) Y[i] = r; else if (Y[i] > h - r) Y[i] = h - r;
      }
      if (F) for (let i = 0; i < n; i++) { const p = this.fenceHit(i, F); if (p > 0) { X[i] += this.fnx * p; Y[i] += this.fny * p; } }
      if (it >= 1 && deep < 0.5) break;
    }
    // Bounces and the pressure count, for a ball the passes left touching a wall while moving into it.
    for (let i = 0; i < n; i++) {
      const r = R[i], m = IM[i] ? 1 / IM[i] : 0;
      let jx = 0, jy = 0, nx = 0, ny = 0;
      if (wx) { if (X[i] < 0 || X[i] >= w) foldX(i); }
      else if (X[i] <= r) { X[i] = r; if (VX[i] < 0) { jx = m * (1 + e) * -VX[i]; VX[i] = -VX[i] * e; nx = -1; } }
      else if (X[i] >= w - r) { X[i] = w - r; if (VX[i] > 0) { jx = m * (1 + e) * VX[i]; VX[i] = -VX[i] * e; nx = 1; } }
      if (wy) { if (Y[i] < 0 || Y[i] >= h) foldY(i); }
      else if (Y[i] <= r) { Y[i] = r; if (VY[i] < 0) { jy = m * (1 + e) * -VY[i]; VY[i] = -VY[i] * e; ny = -1; } }
      else if (Y[i] >= h - r) { Y[i] = h - r; if (VY[i] > 0) { const ee = VY[i] < rest ? 0 : e; jy = m * (1 + ee) * VY[i]; VY[i] = -VY[i] * ee; ny = 1; } }
      imp += jx + jy;
      if (mu > 0 && IM[i]) { if (nx) this.wallSpin(i, nx, 0, mu * jx); if (ny) this.wallSpin(i, 0, ny, mu * jy); }
      // The divider bounces a ball like the walls, but its push is left out of the pressure count, which reads the
      // box's own four walls.
      if (F && this.fenceHit(i, F, 1e-6) > -1e-6) {
        const fx = this.fnx, fy = this.fny, vn = VX[i] * fx + VY[i] * fy;
        if (vn < 0) {
          VX[i] -= (1 + e) * vn * fx; VY[i] -= (1 + e) * vn * fy;
          if (mu > 0 && IM[i]) this.wallSpin(i, -fx, -fy, mu * m * (1 + e) * -vn);
        }
      }
    }
    this.wallImp += imp; this.vir += vir; this.wallTime += dt; this.mfpT += dt;
    for (let i = 0; i < n; i++) SD[i] = X[i] < xm ? -1 : 1;
    this.hitTime += dt;
    if (this.hitTime >= 0.5) { this.hitRate = this.hits / this.hitTime; this.hits = 0; this.hitTime = 0; }
    if (this.tracer >= 0 && (this.trailClock += dt) >= 1 / 30) {
      this.trailClock = 0; const t = this.tracer;
      this.trail[this.th * 2] = X[t]; this.trail[this.th * 2 + 1] = Y[t]; this.th = (this.th + 1) % 900; if (this.tn < 900) this.tn++;
    }
  },
  /* The divider now, in stage pixels: its middle x, the centres of the rounded ends either side of the opening
     (y1 above, y2 below, so the clear opening is p.gap), and whether the demon keeps the door; null with no divider. */
  fence() {
    if (this.p.divider === 'none') return null;
    const g = clamp(this.p.gap, 0, this.h);
    return { x: this.w / 2, y1: (this.h - g) / 2 - DIV_T, y2: (this.h + g) / 2 + DIV_T, demon: this.p.divider === 'demon' };
  },
  /* How far ball i reaches into the divider F: its rail, the rounded ends of the opening, and the door wherever the
     demon has not let this ball through. Positive is overlap; the unit normal from the divider to the ball is left in
     fnx, fny. Beyond reach + slack it returns -Infinity and leaves the normal alone. */
  fenceHit(i, F, slack = 0) {
    const X = this.x[i], Y = this.y[i], reach = this.r[i] + DIV_T, dx = X - F.x, lim = reach + slack, s = this.side[i];
    if (s && dx * s < 0) {
      // On the far side of the middle from where it was: fine if it crossed the middle (traced back along its
      // velocity) clear of both rounded ends, and the demon, if there is one, let it through; otherwise it went
      // through the rail, the seam of a shut opening, or the door.
      const vx = this.vx[i], yc = Math.abs(vx) > 1e-9 ? Y - this.vy[i] * dx / vx : Y;
      if (yc < F.y1 + reach || yc > F.y2 - reach || (F.demon && this.gate[i] !== 1)) { this.fnx = s; this.fny = 0; return reach - dx * s; }
    }
    if (dx >= lim || dx <= -lim) return -Infinity;
    const cy = Y <= F.y1 || Y >= F.y2 || (F.demon && this.gate[i] !== 1) ? Y : Y - F.y1 < F.y2 - Y ? F.y1 : F.y2, dy = Y - cy, d2 = dx * dx + dy * dy;
    if (d2 >= lim * lim) return -Infinity;
    const d = Math.sqrt(d2);
    if (d > 1e-9) { this.fnx = dx / d; this.fny = dy / d; } else { this.fnx = dx < 0 ? -1 : 1; this.fny = 0; }
    return reach - d;
  },
  /* The two halves of the box, either side of its middle where the divider stands: balls on each side, their mean
     energy kT = ⟨½mv²⟩ (a disc on a table has two ways to move, each holding ½kT), how far the balls that started on
     each side have mixed, and the gas's entropy against the same balls and energy spread evenly. */
  sides() {
    const n = this.n, xm = this.w / 2;
    let nL = 0, nR = 0, eL = 0, eR = 0, a0 = 0, a1 = 0, b0 = 0, b1 = 0;
    for (let i = 0; i < n; i++) {
      const en = 0.5 * this.r[i] * this.r[i] * (this.vx[i] * this.vx[i] + this.vy[i] * this.vy[i]), k = this.kind[i];
      if (this.x[i] < xm) { nL++; eL += en; if (k) a1++; else a0++; } else { nR++; eR += en; if (k) b1++; else b0++; }
    }
    // Mixing: the entropy of the two kinds over the two halves, as a share of its most, each half holding the overall mix.
    const xl = (a, b) => (a > 0 ? a * Math.log(a / b) : 0), S = -(xl(a0, nL) + xl(a1, nL) + xl(b0, nR) + xl(b1, nR)), Smax = -(xl(a0 + b0, n) + xl(a1 + b1, n));
    const kTL = nL ? eL / nL : NaN, kTR = nR ? eR / nR : NaN, T0 = n ? (eL + eR) / n : NaN;
    // A 2-D ideal gas has S/k = Σ N_s [ln(A_s/N_s) + ln kT_s] + const, so against an even gas with A_s = A/2 and kT₀:
    // ΔS/k = Σ N_s [ln(N / 2N_s) + ln(kT_s / kT₀)], zero when even and negative for any split.
    const part = (Ns, Ts) => (Ns > 0 && Ts > 0 && T0 > 0 ? Ns * (Math.log(n / (2 * Ns)) + Math.log(Ts / T0)) : 0);
    return { nL, nR, kTL, kTR, mix: Smax > 0 ? S / Smax : NaN, dS: part(nL, kTL) + part(nR, kTR) };
  },
  /* Wall friction for ball i against a wall whose outward normal is (Nx, Ny). */
  wallSpin(i, Nx, Ny, lim) {
    const wi = this.im[i], r = this.r[i], Tx = -Ny, Ty = Nx;
    const vt = this.vx[i] * Tx + this.vy[i] * Ty + this.om[i] * r, Jt = clamp(-vt / (3 * wi), -lim, lim);
    this.vx[i] += Jt * Tx * wi; this.vy[i] += Jt * Ty * wi; this.om[i] += 2 * wi * Jt / r;
  },
  after() {
    if (this.wallTime >= 1) {
      /* PA from the momentum handed to the walls per length of wall and second: all four walls, or with the sides
         wrapped the top and bottom alone. With every edge wrapped no wall is left, and PA comes from the collisions
         themselves, the virial: PA = NkT + Σ dJ / 2t over every impulse J the balls trade, d apart (in two dimensions
         NkT is the kinetic energy). Both read the same pressure, the one the gas law and Henderson's equation give. */
      const ke = this.stats().ke, ed = this.p.edges, t = this.wallTime;
      const PA = ed === 'all' ? ke + this.vir / (2 * t) : this.wallImp / ((ed === 'sides' ? 2 * this.w : 2 * (this.w + this.h)) * t) * this.w * this.h;
      const Z = ke > 0 ? PA / ke : NaN;
      // Each second's reading is blended in at a fifth, about five seconds of wall impacts, so a few hundred balls read steady to a few per cent.
      this.Z = Number.isFinite(this.Z) && Number.isFinite(Z) ? this.Z + (Z - this.Z) * 0.2 : Z;
      this.wallImp = 0; this.vir = 0; this.wallTime = 0;
    }
    if (this.mfpT >= 1) {
      // The mean free path: the mean speed over the collision rate per ball, 2 × (collisions per second) / N, each
      // collision taking two balls; blended in at a fifth a second, as the pressure is.
      let s = 0, c = 0;
      for (let i = 0; i < this.n; i++) if (i !== this.tracer) { s += Math.hypot(this.vx[i], this.vy[i]); c++; }
      const rate = this.mfpHits / this.mfpT, L = rate > 0 && c ? s / c * this.n / (2 * rate) : NaN;
      this.mfp = Number.isFinite(this.mfp) && Number.isFinite(L) ? this.mfp + (L - this.mfp) * 0.2 : L;
      this.mfpHits = 0; this.mfpT = 0;
    }
  },
  hit(p, reach = 6 / camOf(this).z) {
    // On the table, a ball is measured the short way round any wrapped edge, so its half showing past the seam takes a click too.
    const w = this.w, h = this.h, wx = this.wrapX() && p.x >= 0 && p.x <= w, wy = this.wrapY() && p.y >= 0 && p.y <= h;
    let best = -1, bd = Infinity;
    for (let i = 0; i < this.n; i++) {
      let dx = this.x[i] - p.x, dy = this.y[i] - p.y;
      if (wx) dx -= w * Math.round(dx / w);
      if (wy) dy -= h * Math.round(dy / h);
      const d = Math.hypot(dx, dy) - this.r[i];
      if (d < bd) { bd = d; best = i; }
    }
    return bd < reach ? best : -1;
  },
  eraseAt(p) { for (let i = this.n - 1; i >= 0; i--) if (Math.hypot(this.x[i] - p.x, this.y[i] - p.y) < 26 + this.r[i] * 0.5) this.remove(i); },
  /* ---------- the selection contract (ARCHITECTURE.md): a ball by its own number, which outlasts its slot ---------- */
  sel: null, slotHint: 0,
  /* The slot a ball's number is in now, or -1: removal moves the last ball into the gap, and a rewind reorders. */
  slot(id) {
    if (id == null) return -1;
    if (this.uid[this.slotHint] === id && this.slotHint < this.n) return this.slotHint;
    for (let i = 0; i < this.n; i++) if (this.uid[i] === id) { this.slotHint = i; return i; }
    return -1;
  },
  selectedId() { return this.slot(this.sel) >= 0 ? this.sel : null; },
  select(id) { if (id == null) { this.sel = null; return true; } if (this.slot(id) < 0) return false; this.sel = id; return true; },
  pick(s) { const f = pickFrame(this, s), i = f ? this.hit(f.p, PICK_PX * f.k) : -1; return i >= 0 ? this.uid[i] : null; },
  objectsName: 'Balls',
  objectsEmpty: 'The table is empty. Click it with Grab to add a ball.',
  objectCols: [
    { label: 'Speed', unit: () => unitOf(collisions, 'speed')[1], text: v => sig(v * unitOf(collisions, 'speed')[0]) },
    { label: 'Radius', unit: () => unitOf(collisions, 'len')[1], text: v => sig(v * unitOf(collisions, 'len')[0]) },
    { label: 'Spin', unit: () => 'rad/s', text: v => v.toFixed(2) },
  ],
  objects() {
    const out = [];
    for (let i = 0; i < this.n; i++) out.push({ id: this.uid[i], name: `Ball ${this.uid[i]}`, kind: i === this.tracer ? 'Tracer' : 'Ball', v: [Math.hypot(this.vx[i], this.vy[i]), this.r[i], this.om[i]] });
    return out.sort((a, b) => a.id - b.id);
  },
  /* The selected ball, for the Details card. A disc's mass is r² and its spin energy ¼m²ω² here. */
  inspect() {
    const i = this.slot(this.sel); if (i < 0) return null;
    const r = this.r[i], m = r * r, v = Math.hypot(this.vx[i], this.vy[i]), w = this.om[i];
    return { id: `ball-${this.uid[i]}`, kicker: i === this.tracer ? 'Tracer' : `Ball ${this.uid[i]}`, title: 'Resin ball', color: '#5fd0df', focus: 'Speed across the table', rows: [['Mass of this ball', fmtSI(m), 'A disc of radius r has mass r² here.'], ['Radius of this ball', fmtQ(this, 'len', r), 'The drawn and collision radius.'], ['Speed across the table', fmtQ(this, 'speed', v), 'How fast it moves over the table.'], ['Spin rate', `${w.toFixed(2)} rad/s`, 'How fast it turns about its own centre.'], ['Energy of motion', fmtSI(0.5 * m * v * v), 'Kinetic energy, ½mv².'], ['Energy of spin', fmtSI(0.25 * m * m * w * w), 'Rotational energy, ¼m²ω².'], ['Started on', this.kind[i] ? 'The right side' : 'The left side', 'The side of the box\'s middle it began on, which Colour by side shows.']], actions: [] };
  },
  /* The director's areas of interest (js/shell/director.js), in stage pixels: the Brownian tracer, the densest
     cluster (the pile, a jam) and the fastest ball, each weighted by how far it stands out from the rest. keep is the
     ball being filmed, reported while it lasts. */
  interest(keep) {
    const out = [], n = this.n, X = this.x, Y = this.y, VX = this.vx, VY = this.vy;
    if (!n) return out;
    if (this.tracer >= 0) { const t = this.tracer; out.push({ x: X[t], y: Y[t], r: this.r[t] * 4, w: 0.75, key: 'tracer', label: 'The tracer' }); }
    const d = densest(X, Y, n, this.w, this.h);
    out.push({ x: d.x, y: d.y, r: d.r, w: clamp((d.ratio - 1.4) / 2.5, 0.05, 0.7), key: 'dense', label: 'The densest cluster' });
    let f = 0, fv = 0, sum = 0;
    for (let i = 0; i < n; i++) { const v = Math.hypot(VX[i], VY[i]); sum += v; if (v > fv) { fv = v; f = i; } }
    const ball = (i, w, key, label) => out.push({ x: X[i], y: Y[i], r: this.r[i] * 5 + Math.hypot(VX[i], VY[i]) * 0.35, w, key, label });
    if (fv > 0 && f !== this.tracer) ball(f, clamp((fv / (sum / n) - 2) / 4, 0.05, 0.7), `ball:${this.uid[f]}`, 'The fastest ball');
    const F = this.fence();
    if (F && F.demon) out.push({ x: F.x, y: this.h / 2, r: Math.max(60, this.p.gap), w: 0.55, key: 'door', label: 'The demon\'s door' });
    const k = keep && keep.startsWith('ball:') ? +keep.slice(5) : 0;
    if (k && !out.some(p => p.key === keep)) for (let i = 0; i < n; i++) if (this.uid[i] === k) { ball(i, 0.2, keep, 'A ball'); break; }
    return out;
  },
  /* The head-up display: its readings, and a ball in stage pixels, its centre lifted as the table draws it. */
  hud: [['Balls', 'BALLS'], ['Total kinetic energy', 'KINETIC E'], ['RMS speed', 'RMS SPEED'], ['Pressure check PA / NkT', 'PA / NkT']],
  spot(id, three) {
    const i = this.slot(id); if (i < 0) return null;
    const x = this.x[i], y = this.y[i], r = this.r[i];
    if (three) { const s = this.project3(x, y, r * this.plane3().k); return s && { x: s.x, y: s.y, r: r * this.scale3(s) }; }
    const s = toScreen(this, x, y); return { x: s.x, y: s.y, r: r * s.z };
  },
  inspectHint: 'Click a ball with Grab or with Select (Q) to inspect it here.',
  cursorAt(p) { return this.p.tool === 'grab' ? (this.hit(p) >= 0 ? 'grab' : 'copy') : 'crosshair'; },
  pointerDown(p) {
    const tool = this.p.tool;
    if (tool === 'erase') { this.brush = { ...p }; this.eraseAt(p); return; }
    if (tool === 'heat' || tool === 'cool') { this.brush = { ...p }; return; }
    let i = this.hit(p);
    // A ball pressed is selected; a press on empty table adds a ball and leaves the selection as it was, so adding
    // and throwing in turn does not flip the instruments between Inspect and the pane in use.
    if (i >= 0) this.sel = this.uid[i];
    if (i < 0) {
      // Random sizes spread evenly in log from 4 to 24 px, so small and large balls come up about as often.
      const r = this.p.rand ? Math.round(4 * Math.pow(6, Math.random())) : this.p.radius;
      i = this.add(clamp(p.x, r, this.w - r), clamp(p.y, r, this.h - r), 0, 0, r);
      if (i < 0) { announce(`Ball limit reached (${COLL_CAP}).`); return; }
    }
    this.grab = { i, tx: p.x, ty: p.y, im: this.im[i] };
    this.im[i] = 0; this.vel.reset(p); canvas.style.cursor = 'grabbing';
  },
  pointerMove(p, e, down) {
    if (!down) return;
    if (this.brush) { this.brush.x = p.x; this.brush.y = p.y; if (this.p.tool === 'erase') this.eraseAt(p); return; }
    if (this.grab) { this.grab.tx = p.x; this.grab.ty = p.y; this.vel.update(p); }
  },
  pointerUp() {
    this.brush = null;
    const G = this.grab; if (!G) return;
    this.im[G.i] = G.im;
    const s = Math.hypot(this.vel.vx, this.vel.vy), k = s > 2500 ? 2500 / s : 1;
    this.vx[G.i] = this.vel.vx * k; this.vy[G.i] = this.vel.vy * k;
    this.grab = null; this.KE0 = this.stats().etot;
  },
  pointerCancel() { this.vel.vx = 0; this.vel.vy = 0; this.pointerUp(); },
  stats() {
    let ke = 0, kr = 0, px = 0, py = 0, v2 = 0, cnt = 0, vmax = 0, area = 0, rmin = Infinity;
    for (let i = 0; i < this.n; i++) {
      const m = this.r[i] * this.r[i], s2 = this.vx[i] ** 2 + this.vy[i] ** 2;
      ke += 0.5 * m * s2; kr += 0.25 * m * m * this.om[i] * this.om[i]; px += m * this.vx[i]; py += m * this.vy[i]; area += Math.PI * m;
      if (s2 > vmax) vmax = s2; if (this.r[i] < rmin) rmin = this.r[i];
      if (i !== this.tracer) { v2 += s2; cnt++; }
    }
    return { ke, kr, etot: ke + kr, p: Math.hypot(px, py), vrms: cnt ? Math.sqrt(v2 / cnt) : 0, vmax: Math.sqrt(vmax), phi: area / (this.w * this.h), rmin };
  },
  draw(g, w, h) {
    const xf = camXf(this), z = xf.z, px = 1 / z;
    g.fillStyle = THEME.ink; g.fillRect(0, 0, w, h);
    // The walls as solid rules; a wrapped edge as a dashed cyan seam, open for balls to pass through.
    const wx = this.wrapX(), wy = this.wrapY(), edge = (x0, y0, x1, y1, open) => {
      g.strokeStyle = open ? THEME.cyan : THEME.rule; g.globalAlpha = open ? 0.55 : 1; g.setLineDash(open ? [6 * px, 5 * px] : []);
      g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    };
    g.lineWidth = 2 * px; g.lineCap = 'square';
    edge(px, px, w - px, px, wy); edge(px, h - px, w - px, h - px, wy); edge(px, px, px, h - px, wx); edge(w - px, px, w - px, h - px, wx);
    g.setLineDash([]); g.globalAlpha = 1; g.lineCap = 'butt';
    const n = this.n, R = this.r, OM = this.om;
    if (this.tracer >= 0 && this.tn > 1) {
      // The path breaks where the tracer went out through a wrapped edge and came back in at the other.
      g.strokeStyle = THEME.amber; g.globalAlpha = 0.7; g.lineWidth = 1.3 * px; g.beginPath();
      let lx = 0, ly = 0;
      for (let k = 0; k < this.tn; k++) {
        const i = (this.th - this.tn + k + 900) % 900, x = this.trail[i * 2], y = this.trail[i * 2 + 1];
        if (k && Math.abs(x - lx) < w / 2 && Math.abs(y - ly) < h / 2) g.lineTo(x, y); else g.moveTo(x, y);
        lx = x; ly = y;
      }
      g.stroke(); g.globalAlpha = 1;
    }
    const F = this.fence();
    if (F) {
      // The rail in two lengths with rounded ends; the demon's door across the opening, lit amber while it stands open.
      g.fillStyle = THEME.muted; g.globalAlpha = 0.85;
      g.beginPath(); g.moveTo(F.x - DIV_T, 0); g.lineTo(F.x - DIV_T, F.y1); g.arc(F.x, F.y1, DIV_T, Math.PI, 0, true); g.lineTo(F.x + DIV_T, 0); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(F.x - DIV_T, this.h); g.lineTo(F.x - DIV_T, F.y2); g.arc(F.x, F.y2, DIV_T, Math.PI, 0, false); g.lineTo(F.x + DIV_T, this.h); g.closePath(); g.fill();
      if (F.demon) {
        const open = this.gateT >= 0 && this.t - this.gateT < 0.12;
        g.strokeStyle = open ? THEME.amber : THEME.muted; g.globalAlpha = open ? 0.95 : 0.6; g.lineWidth = (open ? 1.2 : 2) * px;
        g.setLineDash(open ? [3 * px, 4 * px] : []); g.beginPath(); g.moveTo(F.x, F.y1 + DIV_T); g.lineTo(F.x, F.y2 - DIV_T); g.stroke(); g.setLineDash([]);
      }
      g.globalAlpha = 1;
    }
    const BINS = COLL_RGB.length, bin = this.bin, mode = this.p.colorBy;
    let rmin = Infinity, rmax = 0, v2 = 0, s2 = 0;
    for (let i = 0; i < n; i++) { if (R[i] < rmin) rmin = R[i]; if (R[i] > rmax) rmax = R[i]; v2 += this.vx[i] ** 2 + this.vy[i] ** 2; s2 += (OM[i] * R[i]) ** 2; }
    const vref = 2.2 * Math.sqrt(v2 / Math.max(1, n)) || 1, sref = 2.2 * Math.sqrt(s2 / Math.max(1, n)) || 1;
    this.spinning = s2 / Math.max(1, n) > 4;
    for (let i = 0; i < n; i++) {
      const t = mode === 'speed' ? Math.hypot(this.vx[i], this.vy[i]) / vref : mode === 'spin' ? Math.abs(OM[i] * R[i]) / sref : (rmax > rmin ? (R[i] - rmin) / (rmax - rmin) : 0.5);
      bin[i] = Math.min(BINS - 1, (t * BINS) | 0);
    }
    const sprites = this.sprites || (this.sprites = COLL_RGB.map(sphereSprite)), tracerRgb = [242, 165, 65], bySide = mode === 'side', K = this.kind;
    const x0 = -xf.ox / z, y0 = -xf.oy / z, x1 = x0 + view.w / z, y1 = y0 + view.h / z;
    const seen = (x, y, r) => x + r >= x0 && x - r <= x1 && y + r >= y0 && y - r <= y1;
    // With wrapped edges a ball half through one shows its other half at the opposite edge, and both are cut at the table's edge.
    const wrapped = wx || wy;
    if (wrapped) { g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); }
    for (let i = 0; i < n; i++) {
      const r = R[i];
      const c = i === this.tracer ? tracerRgb : bySide ? SIDE_RGB[K[i]] : COLL_RGB[bin[i]];
      const sprite = r * z > 44 ? null : i === this.tracer || bySide ? sphereSprite(c) : sprites[bin[i]];
      this.images(i, (x, y) => {
        if (!seen(x, y, r)) return;
        if (sprite) g.drawImage(sprite, x - r, y - r, 2 * r, 2 * r); else drawSphere(g, x, y, r, c);
      });
    }
    if (this.p.mu > 0 || this.spinning) {
      g.fillStyle = 'rgba(10,14,20,0.5)'; g.beginPath();
      for (let i = 0; i < n; i++) {
        const r = R[i];
        if (r * z < 4) continue;
        const a = this.ang[i], ox = Math.cos(a) * r * 0.52, oy = Math.sin(a) * r * 0.52, mr = r * 0.2;
        this.images(i, (x, y) => { if (seen(x, y, r)) { g.moveTo(x + ox + mr, y + oy); g.arc(x + ox, y + oy, mr, 0, TAU); } });
      }
      g.fill();
    }
    const ring = (i, extra, col, lw) => { g.strokeStyle = col; g.lineWidth = lw * px; g.beginPath(); this.images(i, (x, y) => { g.moveTo(x + R[i] + extra, y); g.arc(x, y, R[i] + extra, 0, TAU); }); g.stroke(); };
    if (this.tracer >= 0) ring(this.tracer, 0, THEME.ink, 2);
    if (this.grab) ring(this.grab.i, 4 * px, THEME.text, 1.5);
    if (wrapped) g.restore();
    const tool = this.p.tool, hv = this.brush || this.hover;
    if (tool === 'heat') brushRing(g, hv, 70, THEME.amber);
    else if (tool === 'cool') brushRing(g, hv, 70, THEME.cyan);
    else if (tool === 'erase') brushRing(g, hv, 26, THEME.crit);
  },
  /* Frame the table with its rails and trunnions, which the plane alone does not reach. */
  dist0() {
    const P = this.plane3(), t = Math.tan(FOV3 / 2), a = view.w / Math.max(1, view.h);
    return Math.max((P.hh + 1.2) / t, (P.hw + 1.4) / (t * a)) * this.rig3.fit;
  },
  /* The table's angle: tilted up like a bagatelle board, so the lab's +y gravity runs downhill. */
  tilt3() { return this.tiltNow; },
  /* How far the table can lean before its raised end would meet the floor, from the trunnions' height and its reach. */
  tiltRoom() {
    const reach = this.h * 5 / Math.max(this.w, this.h) + 0.72;
    return Math.asin(Math.min(1, (this.rig3.height - 0.32) / reach));
  },
  /* Cosmetic easing toward the angle the gravity setting asks for, called from the scene's sync; never saved. A held
     lever carries the table with it, and the gravity it sets follows. */
  ease3(dt) {
    if (this.lever && this.lever.moved) { this.tiltNow = this.lever.a; return; }
    const goal = Math.min(this.tiltRoom(), tiltFor(this.p.gravity));
    this.tiltNow = reduceMotion ? goal : this.tiltNow + (goal - this.tiltNow) * (1 - Math.exp(-dt * 3));
  },
  /* The tilt lever, in 3D. The stage hands a press here when grip3 says it is on the lever, and the scene hands over
     the lever's own shape as lever3 (hit, angle, knob). grip3 also marks the lever hot, for the scene to light. The
     drag sets Gravity through gravityFor, so the slider, the readouts and the run all follow the lever. */
  grip3(s) { const L = this.lever3, on = !!(s && L && L.hit(s, coarsePointer ? 26 : 14)); this.leverHot = on; return on; },
  gripDown3(s) {
    const L = this.lever3;
    this.leverHot = true;
    this.lever = L ? { off: this.tiltNow - L.angle(s), a: this.tiltNow, a0: this.tiltNow, moved: false } : null;
  },
  gripMove3(s) {
    const H = this.lever, L = this.lever3;
    if (!H || !L) return;
    const a = clamp(L.angle(s) + H.off, 0, Math.min(this.tiltRoom(), tiltFor(GRAVITY_MAX)));
    // A press that barely moves leaves Gravity alone: a gravity past the table's room would otherwise drop to it.
    if (!H.moved && Math.abs(a - H.a0) < 0.006) return;
    H.moved = true; H.a = a;
    const g = gravityFor(a);
    if (g !== this.p.gravity) setParam(this, 'gravity', g);
  },
  gripUp3() {
    const H = this.lever;
    this.lever = null;
    if (H && H.moved) announce(`Table tilted to ${(H.a * 180 / Math.PI).toFixed(1)}°, gravity ${fmtQ(this, 'acc', this.p.gravity)}`);
  },
  /* Balls stand on the plane, so the pointer meets a sphere above its disc: a ray that strikes one
     lands on it, and a held ball follows the pointer at its own height. */
  pick3(s) {
    if (this.p.tool !== 'grab') return stage3d.pick3.call(this, s);
    const V = this.basis3(), P = this.plane3(), t = Math.tan(FOV3 / 2), a = V.w / Math.max(1, V.h), nx = (2 * s.x / V.w - 1) * t * a, ny = (1 - 2 * s.y / V.h) * t;
    const d = [0, 1, 2].map(i => V.f[i] + V.r[i] * nx + V.u[i] * ny), e = [0, 1, 2].map(i => V.eye[i] - P.o[i]);
    const dot = (A, B) => A[0] * B[0] + A[1] * B[1] + A[2] * B[2];
    const ex = dot(e, P.u) / P.k + P.cx, ey = dot(e, P.v) / P.k + P.cy, ez = dot(e, P.n) / P.k, dx = dot(d, P.u), dy = dot(d, P.v), dz = dot(d, P.n);
    if (this.grab) {
      const q = (this.r[this.grab.i] - ez) / dz;
      return q > 0 ? { x: ex + dx * q, y: ey + dy * q } : stage3d.pick3.call(this, s);
    }
    const dd = dx * dx + dy * dy + dz * dz, W = this.w, H = this.h, wx = this.wrapX(), wy = this.wrapY();
    let best = Infinity;
    // Each image of a ball across a wrapped edge, and only where it shows: the table cuts every ball at its edge.
    for (let i = 0; i < this.n; i++) {
      const r = this.r[i];
      this.images(i, (x, y) => {
        const ox = ex - x, oy = ey - y, oz = ez - r, b = ox * dx + oy * dy + oz * dz, c = ox * ox + oy * oy + oz * oz - r * r, h = b * b - dd * c;
        if (h < 0) return;
        const q = (-b - Math.sqrt(h)) / dd, px = ex + dx * q, py = ey + dy * q;
        if (q > 0 && q < best && !(wx && (px < 0 || px > W)) && !(wy && (py < 0 || py > H))) best = q;
      });
    }
    return best < Infinity ? { x: ex + dx * best, y: ey + dy * best } : stage3d.pick3.call(this, s);
  },
  /* Screen overlay in 3D: every tool's preview, laid on the table so it leans with the tilt. */
  overlay3(g) {
    const P = this.plane3(), tool = this.p.tool, B = this.brush || this.hover, G = this.grab, k = P.k;
    const at = (x, y, lift) => { const q = this.to3(x, y, lift, P); return this.projectScene(q[0], q[1], q[2]); };
    const circle = (x, y, r, lift) => {
      g.beginPath();
      for (let a = 0; a < 64; a++) { const s = at(x + r * Math.cos(a / 64 * TAU), y + r * Math.sin(a / 64 * TAU), lift); if (s) g.lineTo(s.x, s.y); }
      g.closePath();
    };
    g.save(); g.lineCap = 'round';
    if (tool === 'grab' && G) {
      const i = G.i, x = this.x[i], y = this.y[i], r = this.r[i], lift = r * k, c = at(x, y, lift);
      g.strokeStyle = THEME.text; g.lineWidth = 1.5; g.globalAlpha = 0.9; circle(x, y, r + 3, lift); g.stroke();
      // The spring: a coil from the ball to where the pointer is pulling it, the short way round any wrapped edge, as the ball is pulled.
      let dx = G.tx - x, dy = G.ty - y;
      if (this.wrapX()) dx -= this.w * Math.round(dx / this.w);
      if (this.wrapY()) dy -= this.h * Math.round(dy / this.h);
      const L = Math.hypot(dx, dy);
      const m = at(x + dx, y + dy, lift);
      if (L > 2 && c && m) {
        const turns = Math.max(3, Math.min(10, Math.round(L / 14))), ux = dx / L, uy = dy / L, A = Math.min(5, L / 6);
        g.strokeStyle = THEME.cyan; g.lineWidth = 1.4; g.globalAlpha = 0.85; g.beginPath(); g.moveTo(c.x, c.y);
        for (let q = 1; q < turns * 12; q++) { const f = q / (turns * 12), w = Math.sin(f * turns * TAU) * A, s = at(x + dx * f - uy * w, y + dy * f + ux * w, lift); if (s) g.lineTo(s.x, s.y); }
        g.lineTo(m.x, m.y); g.stroke();
        g.fillStyle = THEME.cyan; g.beginPath(); g.arc(m.x, m.y, 3, 0, TAU); g.fill();
      }
      // The throw: where the ball would go in the next quarter second if released now.
      const v = Math.hypot(this.vel.vx, this.vel.vy), cap = v > 2500 ? 2500 / v : 1;
      if (v > 20 && c) {
        const vx = this.vel.vx * cap, vy = this.vel.vy * cap, e = at(x + vx * 0.25, y + vy * 0.25, lift), b = at(x + vx * 0.25 - (vx - vy * 0.5) * 0.03, y + vy * 0.25 - (vy + vx * 0.5) * 0.03, lift), d = at(x + vx * 0.25 - (vx + vy * 0.5) * 0.03, y + vy * 0.25 - (vy - vx * 0.5) * 0.03, lift);
        if (e && b && d) {
          g.strokeStyle = g.fillStyle = THEME.amber; g.lineWidth = 2; g.globalAlpha = 0.95; g.beginPath(); g.moveTo(c.x, c.y); g.lineTo(e.x, e.y); g.stroke();
          g.beginPath(); g.moveTo(e.x, e.y); g.lineTo(b.x, b.y); g.lineTo(d.x, d.y); g.closePath(); g.fill();
          g.font = `400 11px ${THEME.mono}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(fmtQ(this, 'speed', v * cap), e.x + 9, e.y);
        }
      }
    } else if (tool === 'grab' && B) {
      const i = this.hit(B);
      if (i >= 0) { g.strokeStyle = THEME.amber; g.lineWidth = 1.5; g.globalAlpha = 0.9; circle(this.x[i], this.y[i], this.r[i] + 3, this.r[i] * k); g.stroke(); }
      else if (B.x >= 0 && B.x <= this.w && B.y >= 0 && B.y <= this.h) {
        const r = this.p.radius;
        g.strokeStyle = THEME.amber; g.lineWidth = 1.5; g.globalAlpha = 0.6; g.setLineDash([4, 4]); circle(clamp(B.x, r, this.w - r), clamp(B.y, r, this.h - r), r, 0.01); g.stroke(); g.setLineDash([]);
      }
    } else if (B) {
      const R = tool === 'erase' ? 26 : 70, col = tool === 'heat' ? THEME.amber : tool === 'cool' ? THEME.cyan : THEME.crit;
      g.strokeStyle = col; g.lineWidth = this.brush ? 2 : 1.5; g.globalAlpha = this.brush ? 0.95 : 0.65; g.setLineDash(this.brush ? [] : [5, 5]); circle(B.x, B.y, R, 0.015); g.stroke(); g.setLineDash([]);
    }
    // The lever's reading while it is under the pointer or held: the table's angle and the gravity it stands for.
    const q = (this.lever || this.leverHot) && this.lever3 ? this.lever3.knob() : null;
    if (q) {
      const txt = `${(this.tiltNow * 180 / Math.PI).toFixed(1)}° · ${fmtQ(this, 'acc', this.p.gravity)}`;
      g.font = `400 11px ${THEME.mono}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.globalAlpha = 0.95;
      const w = g.measureText(txt).width + 14, x = q.x + 18 + w > view.w ? q.x - 18 - w : q.x + 18;
      g.fillStyle = 'rgba(7,10,15,0.8)'; g.beginPath(); rrect(g, x, q.y - 10, w, 20, 4); g.fill();
      g.fillStyle = THEME.amber; g.fillText(txt, x + 7, q.y);
    }
    g.restore();
  },
  mini(g, k) {
    const F = this.fence();
    if (F) { g.fillStyle = THEME.muted; g.globalAlpha = 0.9; const t = Math.max(DIV_T, 1.2 / k); g.fillRect(F.x - t, 0, 2 * t, F.y1); g.fillRect(F.x - t, F.y2, 2 * t, this.h - F.y2); }
    g.fillStyle = THEME.cyan; g.globalAlpha = 0.8;
    for (let i = 0; i < this.n; i++) { const r = Math.max(this.r[i], 1.1 / k); g.fillRect(this.x[i] - r, this.y[i] - r, 2 * r, 2 * r); }
    g.globalAlpha = 1;
  },
  // The readings this lab is about lead the deck with larger figures; the rest follow as secondary.
  primary: ['Total kinetic energy', 'RMS speed'],
  readouts() {
    const s = this.stats(), div = this.p.divider, sd = div !== 'none' || this.p.colorBy === 'side' ? this.sides() : null;
    return [
      ['Balls', String(this.n)],
      ['Total kinetic energy', fmtSI(s.etot)],
      ...(s.kr > 0 ? [['Share of energy in spin', pct(s.kr / s.etot)]] : []),
      ['Total momentum |p|', fmtSI(s.p)],
      ['RMS speed', fmtQ(this, 'speed', s.vrms)],
      ['Packing fraction φ', pct(s.phi)],
      ['Pressure check PA / NkT', this.p.gravity === 0 && div === 'none' && Number.isFinite(this.Z) ? this.Z.toFixed(2) : '—', undefined, 'derived'],
      ['Collisions per second', fmtSI(this.hitRate)],
      ['Mean free path', this.p.gravity === 0 && Number.isFinite(this.mfp) ? fmtQ(this, 'len', this.mfp) : '—', undefined, 'derived'],
      ...(div !== 'none' ? [['kT, left side', fmtSI(sd.kTL)], ['kT, right side', fmtSI(sd.kTR)]] : []),
      ...(sd ? [['Mixing of the two sides', Number.isFinite(sd.mix) ? pct(sd.mix) : '—', undefined, 'derived']] : []),
      ...(div === 'demon' ? [['Demon\'s decisions', String(this.dec)], ['Entropy change ΔS / k', sd.dS.toFixed(1), undefined, 'derived']] : []),
    ];
  },
  diagnose() {
    const out = [], s = this.stats(), dt = this.dt();
    if (!this.n) { out.push({ id: 'c-empty', level: 'info', title: 'Empty box', body: 'Click anywhere with the Grab tool to add a ball.' }); return out; }
    const stepMove = s.vmax * dt;
    if (stepMove > s.rmin) {
      const cap = s.rmin / dt * 0.8;
      out.push({ id: 'c-tunnel', level: 'warn', title: 'Fast balls can tunnel', body: `The fastest ball moves <b>${fmtQ(this, 'len', stepMove)} per step</b>, more than the smallest radius (${fmtQ(this, 'len', s.rmin)}), so it can skip through another ball between checks.`,
        fixes: [{ label: `Cap speeds at ${fmtQ(this, 'speed', cap)}`, run() { const c = collisions; for (let i = 0; i < c.n; i++) { const v = Math.hypot(c.vx[i], c.vy[i]); if (v > cap) { c.vx[i] *= cap / v; c.vy[i] *= cap / v; } } c.KE0 = c.stats().etot; } }] });
    }
    if (s.phi > 0.78) {
      out.push({ id: 'c-jam', level: 'warn', title: 'The box is jammed', body: `Discs cover <b>${pct(s.phi)}</b> of the box. Past about 78% they lock into a crystal and can only rattle in place.`,
        fixes: this.presetId === 'pool' ? [] : [{ label: `Restart with ${Math.round(this.p.count * 0.6)} balls`, run() { setParam(collisions, 'count', Math.round(collisions.p.count * 0.6 / 10) * 10); } }] });
    }
    if (this.p.gravity > 0) {
      let worst = 0; const O = this.order, X = this.x, Y = this.y, R = this.r;
      for (let a = 0; a < this.n; a++) {
        const i = O[a], right = X[i] + R[i];
        for (let b = a + 1; b < this.n; b++) { const j = O[b]; if (X[j] - R[j] > right) break; const d = Math.hypot(X[j] - X[i], Y[j] - Y[i]); worst = Math.max(worst, (R[i] + R[j] - d) / Math.min(R[i], R[j])); }
      }
      if (worst > 0.5) out.push({ id: 'c-squash', level: 'warn', title: 'The pile is over-compressed', body: `Neighbours overlap by up to <b>${pct(worst)}</b> of a radius. Gravity of ${fmtQ(this, 'acc', this.p.gravity)} squeezes the pile faster than the solver's four passes per step can push it apart.`,
        fixes: [{ label: 'Halve gravity', run() { setParam(collisions, 'gravity', Math.round(collisions.p.gravity / 20) * 10); } }] });
    }
    if (this.p.e < 1 && this.p.gravity === 0 && this.KE0 > 0) {
      const ratio = s.etot / this.KE0;
      out.push({ id: 'c-cool', level: 'info', title: 'The gas is cooling', body: `A head-on impact keeps only part of its energy along the normal. Kinetic energy is now <b>${pct(ratio)}</b> of where it started.${this.p.e < 0.6 ? ' Slow balls clump together: inelastic collapse.' : ''}`,
        math: [['e', this.p.e.toFixed(2), 'restitution'], ['e²', (this.p.e ** 2).toFixed(2), 'of the energy along the normal, kept at each impact']] });
    }
    const F = this.fence();
    if (F && this.p.gap < 2 * s.rmin) out.push({ id: 'c-sealed', level: 'info', title: 'The divider is sealed', body: `The opening, ${fmtQ(this, 'len', this.p.gap)}, is narrower than the smallest ball (${fmtQ(this, 'len', 2 * s.rmin)} across), so the two sides cannot trade balls or energy.`,
      fixes: [{ label: 'Open it to 80 px', run() { setParam(collisions, 'gap', 80); } }] });
    else if (F) {
      const sd = this.sides(), ratio = sd.kTR / sd.kTL;
      if (F.demon) out.push({ id: 'c-demon', level: 'info', title: 'The demon is sorting the gas', body: `In <b>${this.dec}</b> decisions at its door it has made the right side <b>${Number.isFinite(ratio) ? ratio.toFixed(2) : '—'}×</b> as hot as the left, without doing any work: every ball keeps its speed. The gas's entropy is ${(-sd.dS).toFixed(1)} k below an even gas, but the demon has to forget each decision to keep going, and erasing a bit costs at least k ln 2 (Landauer): ${(this.dec * Math.LN2).toFixed(0)} k so far, far more than it saved.` });
      else if (Number.isFinite(ratio) && Math.abs(Math.log(ratio)) > 0.1) out.push({ id: 'c-heat', level: 'info', title: 'Heat is flowing through the gap', body: `kT is <b>${fmtSI(sd.kTL)}</b> on the left and <b>${fmtSI(sd.kTR)}</b> on the right. Balls crossing the opening carry energy both ways, but more from the hot side, so the two converge; a wider opening shares it faster.` });
    }
    if (this.p.gravity === 0 && this.p.divider === 'none' && Number.isFinite(this.Z) && this.n > 30) {
      out.push({ id: 'c-z', level: 'info', title: 'Ideal-gas check', body: `The pressure${this.p.edges === 'all' ? ', read from the collisions with no walls left to push on,' : ''} stands above an ideal gas's: hard discs covering ${pct(s.phi)} of the box add excluded-area pressure, which Henderson's hard-disc equation counts.`,
        math: [['PA/NkT', this.Z.toFixed(2), this.p.edges === 'all' ? 'measured from the collisions' : 'measured at the walls'], ['(1 + φ²/8)/(1 − φ)²', henderson(s.phi).toFixed(2), `Henderson, at packing φ = ${pct(s.phi)}`], ['', '1', 'an ideal gas of points']] });
    }
    if (this.p.mu > 0 && s.kr > 0 && s.etot > 0) out.push({ id: 'c-spin', level: 'info', title: 'Friction is spinning the balls', body: `<b>${pct(s.kr / s.etot)}</b> of the kinetic energy is now rotation. Friction trades sliding for spin at every contact, and it also dissipates energy while surfaces slide, so even with e = 1 the total slowly falls.` });
    // Wrapped top and bottom: nothing stops a fall, so only drag sets the speed the balls end at.
    if (this.wrapY() && this.p.gravity > 0) {
      const d = this.p.drag;
      out.push({ id: 'c-fall', level: 'info', title: 'The balls fall for ever', body: d > 0
        ? `With every edge wrapped there is no floor: a ball falls out of the bottom and back in at the top. Drag of ${d}/s holds it at the terminal speed g / drag = <b>${fmtQ(this, 'speed', this.p.gravity / d)}</b>, where drag takes speed away as fast as gravity adds it.`
        : 'With every edge wrapped there is no floor, and with no drag nothing stops the balls speeding up: soon each one passes through others between steps. Add drag and they settle at the terminal speed g / drag.',
      fixes: d > 0 ? [] : [{ label: 'Add drag of 1/s', run() { setParam(collisions, 'drag', 1); } }] });
    }
    if (F && this.wrapX()) out.push({ id: 'c-seam', level: 'info', title: 'The seam joins the two sides', body: 'With the sides wrapped, a ball that leaves the right edge comes back in at the left, so the two halves meet around the back as well as through the divider\'s opening: the divider no longer keeps them apart.',
      fixes: [{ label: 'Bounce at the edges', run() { setParam(collisions, 'edges', 'bounce'); } }] });
    if (this.n > 1000) out.push({ id: 'c-many', level: 'info', title: 'Large population', body: `${this.n} balls: sort-and-sweep keeps contact search near linear, but every extra ball still costs work four times per frame.` });
    return out;
  },
  perfFixes() { return this.n > 400 && this.presetId !== 'pool' ? [{ label: `Restart with ${Math.round(this.n * 0.6)} balls`, run() { setParam(collisions, 'count', clamp(Math.round(collisions.n * 0.06) * 10, 20, 1200)); } }] : []; },
  sane() { for (let i = 0; i < this.n; i++) if (!Number.isFinite(this.x[i]) || !Number.isFinite(this.vx[i])) return false; return true; },
  chart: {
    title: 'Speed distribution', caption: '',
    draw(c) {
      const L = collisions, n = L.n, tr = L.tracer, split = L.p.divider !== 'none', xm = L.w / 2;
      // With the divider up the two sides can hold different temperatures, so each gets its own bars and curve.
      const v2 = [0, 0], cnt = [0, 0];
      let m0 = -1, equal = true;
      for (let i = 0; i < n; i++) {
        if (i === tr || (L.grab && L.grab.i === i)) continue;
        const k = split && L.x[i] >= xm ? 1 : 0;
        v2[k] += L.vx[i] ** 2 + L.vy[i] ** 2; cnt[k]++;
        if (m0 < 0) m0 = L.r[i]; else if (Math.abs(L.r[i] - m0) > 1e-6) equal = false;
      }
      const all = cnt[0] + cnt[1];
      collisions.chart.caption = split
        ? `Bars: share of each side's balls in each speed band, left in coral and right in cyan.${equal ? ' Lines: each side\'s 2-D Maxwell–Boltzmann curve for its own mean energy.' : ' Curves are drawn only when every ball has the same mass.'}`
        : equal
          ? `Bars: share of ${all} balls in each speed band. Line: the 2-D Maxwell–Boltzmann curve for the same mean energy, f(v) = (v/σ²) e^(−v²/2σ²).`
          : `Bars: share of ${all} balls in each speed band. The Maxwell–Boltzmann curve is drawn only when every ball has the same mass.`;
      if (all < 5) { chartMessage(c.g, c.w, c.h, 'Add more balls'); return; }
      const sides = split ? [0, 1] : [0], rms = sides.map(k => (cnt[k] ? Math.sqrt(v2[k] / cnt[k]) : 0));
      const vmax = Math.max(1, 3 * Math.max(...rms)), B = 28, bw = vmax / B, hist = sides.map(() => new Float64Array(B));
      for (let i = 0; i < n; i++) {
        if (i === tr || (L.grab && L.grab.i === i)) continue;
        const k = split && L.x[i] >= xm ? 1 : 0, sp = Math.hypot(L.vx[i], L.vy[i]);
        hist[k][Math.min(B - 1, (sp / bw) | 0)] += 1 / cnt[k];
      }
      const f = (v, vr) => { const s2 = vr * vr / 2; return s2 > 0 ? bw * v / s2 * Math.exp(-v * v / (2 * s2)) : 0; };
      let ymax = 0;
      for (const k of sides) { for (const v of hist[k]) ymax = Math.max(ymax, v); if (equal && cnt[k]) ymax = Math.max(ymax, f(rms[k] / Math.SQRT2, rms[k])); }
      ymax *= 1.15;
      const box = chartFrame(c.g, c.w, c.h, 0, ymax, v => (v * 100).toFixed(v * 100 >= 10 ? 0 : 1) + '%'), g = c.g, sx = v => box.x0 + v / vmax * (box.x1 - box.x0);
      const col = k => (split ? `rgb(${SIDE_RGB[k].join(',')})` : THEME.cyan);
      for (const k of sides) {
        if (!cnt[k]) continue;
        g.fillStyle = col(k); g.globalAlpha = split ? 0.42 : 0.55;
        for (let b = 0; b < B; b++) { const x0 = sx(b * bw) + 0.5, x1 = sx((b + 1) * bw) - 0.5, y = box.sy(hist[k][b]); g.fillRect(x0, y, Math.max(0.5, x1 - x0), box.y1 - y); }
      }
      g.globalAlpha = 1;
      if (equal) for (const k of sides) {
        if (!cnt[k]) continue;
        g.strokeStyle = split ? col(k) : THEME.amber; g.lineWidth = 1.8; g.beginPath();
        for (let q = 0; q <= 80; q++) { const v = vmax * q / 80, X = sx(v), Y = box.sy(f(v, rms[k])); q ? g.lineTo(X, Y) : g.moveTo(X, Y); }
        g.stroke();
      }
      g.fillStyle = THEME.muted; g.font = `400 10px ${THEME.mono}`; g.textBaseline = 'alphabetic';
      g.textAlign = 'left'; g.fillText('0', box.x0, c.h - 5);
      g.textAlign = 'right'; g.fillText(fmtQ(L, 'speed', vmax), box.x1, c.h - 5);
      g.textAlign = 'center'; g.fillText('speed →', (box.x0 + box.x1) / 2, c.h - 5);
    },
  },
  /* The Math page's live panels: what each formula is doing in the run right now (livemath.js). */
  mathLive: {
    impulse: {
      params: ['e'],
      vars: L => { const s = L.stats(); return [
        ['e', L.p.e.toFixed(2), 'Restitution: the share of the approach speed each contact gives back.'],
        ['e²', L.p.e ** 2 < 0.995 ? `${(L.p.e ** 2 * 100).toFixed(0)} %` : '100 %', 'The share of the relative-motion energy along the normal a contact keeps.'],
        ['contacts', `${fmtSI(L.hitRate)} /s`, 'Contacts resolved per simulated second.'],
        ['energy now', L.KE0 > 0 ? `${(s.etot / L.KE0 * 100).toFixed(1)} %` : '—', 'Total kinetic energy, against its value at the last scene or setting change.'],
      ]; },
      check: L => (L.p.gravity === 0 && L.p.drag === 0 && L.p.e === 1 && L.KE0 > 0
        ? { what: 'Energy kept with e = 1', theory: 1, sim: L.stats().etot / L.KE0, fmt: v => `${(v * 100).toFixed(1)} %`, tol: 0.01 }
        : { text: L.p.e < 1 ? `With e = ${L.p.e.toFixed(2)} every head-on contact keeps ${(L.p.e ** 2 * 100).toFixed(0)} % of its relative-motion energy, so the total drains away.` : 'Gravity or drag adds or removes energy, so the total is not conserved here.' }),
    },
    mb: {
      vars: L => {
        let v2 = 0, v1 = 0, n = 0;
        for (let i = 0; i < L.n; i++) { if (i === L.tracer) continue; const s2 = L.vx[i] ** 2 + L.vy[i] ** 2; v2 += s2; v1 += Math.sqrt(s2); n++; }
        const sig = n ? Math.sqrt(v2 / n / 2) : NaN;
        return [['σ', fmtQ(L, 'speed', sig), 'From σ² = ½⟨v²⟩: the most likely speed.'], ['⟨v⟩', fmtQ(L, 'speed', n ? v1 / n : NaN), 'The mean speed of the balls now.'], ['N', String(n), 'Balls counted (the Brownian tracer is left out).']];
      },
      check: L => {
        let v2 = 0, v1 = 0, n = 0, m0 = -1, equal = true;
        for (let i = 0; i < L.n; i++) { if (i === L.tracer) continue; const s2 = L.vx[i] ** 2 + L.vy[i] ** 2; v2 += s2; v1 += Math.sqrt(s2); n++; if (m0 < 0) m0 = L.r[i]; else if (Math.abs(L.r[i] - m0) > 1e-6) equal = false; }
        if (n < 20) return { text: 'Needs twenty or more balls to compare.' };
        if (!equal) return { text: 'The balls differ in mass, so the Rayleigh curve does not apply.' };
        if (L.p.divider !== 'none') { const sd = L.sides(); if (Math.abs(Math.log(sd.kTR / sd.kTL)) > 0.1) return { text: 'The two sides hold different temperatures, so the speeds follow two curves, not one: the chart draws each side\'s.' }; }
        return { what: 'Mean speed σ√(π/2)', theory: Math.sqrt(v2 / n / 2) * Math.sqrt(Math.PI / 2), sim: v1 / n, fmt: v => fmtQ(L, 'speed', v), tol: 0.03 };
      },
      plot: (c, L) => L.chart.draw(c),
      plotLabel: 'Histogram of ball speeds against the Maxwell–Boltzmann curve for the same mean energy',
    },
    gas: {
      vars: L => { const s = L.stats(); return [['N', String(L.n), 'Balls in the box.'], ['φ', `${(s.phi * 100).toFixed(1)} %`, 'Packing fraction: the share of the box the balls cover.'], ['PA / NkT', Number.isFinite(L.Z) ? L.Z.toFixed(3) : '—', L.p.edges === 'all' ? 'With no walls left, measured from the collisions themselves: the virial.' : 'Measured from the momentum the balls deliver to the walls.']]; },
      check: L => (L.p.gravity !== 0 ? { text: 'Set gravity to 0: the law describes a gas at rest in an empty box.' } : L.p.divider !== 'none' ? { text: 'Set Divider to None: the law describes one gas filling the whole box.' }
        : { what: 'PA / NkT against hard discs', theory: henderson(L.stats().phi), sim: L.Z, fmt: v => v.toFixed(3), tol: 0.06, wait: L.p.edges === 'all' ? 'PA / NkT: collecting collisions…' : 'PA / NkT: collecting wall impacts…' }),
    },
    mfp: {
      vars: L => {
        const s = L.stats(), r = L.n ? L.r[L.tracer === 0 ? 1 : 0] : NaN, phi = s.phi, g = (1 - 7 * phi / 16) / ((1 - phi) * (1 - phi));
        return [['N', String(L.n), 'Balls in the box.'], ['σ', fmtQ(L, 'len', 2 * r), 'The ball diameter: centres closer than σ are touching.'], ['g(σ)', g.toFixed(3), 'How much more often crowded discs meet than a thin gas would (Henderson).'],
          ['collisions', `${fmtSI(L.hitRate)} /s`, 'Ball-on-ball collisions per second.'], ['λ measured', Number.isFinite(L.mfp) ? fmtQ(L, 'len', L.mfp) : '—', 'Mean speed over collisions per ball per second, smoothed over about 5 s.']];
      },
      check: L => {
        let r0 = -1, same = true;
        for (let i = 0; i < L.n; i++) { if (r0 < 0) r0 = L.r[i]; else if (Math.abs(L.r[i] - r0) > 1e-6) { same = false; break; } }
        if (L.p.gravity !== 0) return { text: 'Set gravity to 0: the formula is for a gas filling its box evenly.' };
        if (L.p.divider !== 'none') return { text: 'Set Divider to None: the formula is for one gas filling the whole box.' };
        if (!same || L.n < 30) return { text: L.n < 30 ? 'Needs thirty or more balls.' : 'The balls differ in size; the formula here is for one size.' };
        return { what: 'Mean free path against Enskog', theory: freePath(L.n, r0, L.w * L.h), sim: L.mfp, fmt: v => fmtQ(L, 'len', v), tol: 0.08, wait: 'Mean free path: counting collisions…' };
      },
    },
    sides: {
      params: [['gap', 'gap']],
      vars: L => { const sd = L.sides(); return [['kT left', fmtSI(sd.kTL), 'The mean energy of the balls left of the middle.'], ['kT right', fmtSI(sd.kTR), 'The mean energy of the balls right of the middle.'], ['N left / right', `${sd.nL} / ${sd.nR}`, 'Balls on each side.'], ['mixing', Number.isFinite(sd.mix) ? `${(sd.mix * 100).toFixed(1)} %` : '—', 'Entropy of mixing over its most: 0 when each side holds only its own balls.']]; },
      check: L => {
        if (L.p.divider !== 'gap') return { text: 'Set Divider to Gap to watch heat and balls cross between the sides.' };
        const sd = L.sides(), r = sd.kTR / sd.kTL;
        return { text: Math.abs(Math.log(r)) > 0.05 ? `The sides are ${Math.abs(r - 1) > 1 ? `${Math.max(r, 1 / r).toFixed(1)} times` : `${(Math.abs(r - 1) * 100).toFixed(0)} %`} apart in kT; energy flows from the hotter until they agree.` : 'The two sides hold one temperature: no net heat flows, though balls still cross both ways.' };
      },
    },
    demon: {
      params: [['gap', 'door']],
      vars: L => { const sd = L.sides(); return [['kT left', fmtSI(sd.kTL), 'Cooled by the demon.'], ['kT right', fmtSI(sd.kTR), 'Warmed by the demon.'], ['decisions', String(L.dec), 'Balls the demon has measured at its door and let through or turned away.'], ['−ΔS / k', (-sd.dS).toFixed(1), 'The entropy taken from the gas, against the same balls and energy spread evenly.'], ['decisions · ln 2', (L.dec * Math.LN2).toFixed(0), 'The least entropy that erasing the demon\'s record makes, in units of k.']]; },
      check: L => {
        if (L.p.divider !== 'demon') return { text: 'Set Divider to Demon, or load Maxwell\'s demon, to watch the sorting and its bill.' };
        const sd = L.sides(), bill = L.dec * Math.LN2, took = -sd.dS;
        return { text: took > 0 && bill > 0 ? `The demon has taken ${took.toFixed(1)} k of entropy from the gas, and erasing its record costs at least ${bill.toFixed(0)} k: ${(bill / took).toFixed(0)} times as much, so the second law holds.` : 'The demon has not sorted anything yet: let the run go on.' };
      },
    },
    friction: {
      params: ['mu'],
      vars: L => { const s = L.stats(); return [['μ', L.p.mu.toFixed(2), 'Contact friction: the largest tangential impulse, as a share of the normal.'], ['spin share', s.etot > 0 ? `${(s.kr / s.etot * 100).toFixed(1)} %` : '—', 'The share of the energy in spin rather than motion.']]; },
      check: L => ({ text: L.p.mu > 0 ? 'Friction turns sliding into spin: watch the spin share climb toward its steady value.' : 'With μ = 0 contacts cannot spin the balls; raise μ to see the spin share grow.' }),
    },
  },
  math: `
    <p>Each contact gets an impulse along its normal <i>n</i>, set by the restitution <i>e</i> and the reduced mass μ:</p>
    <div class="f" data-live="impulse" data-tex="\\begin{aligned} J &amp;= -(1 + e)\\,\\mu\\,(\\mathbf v_2 - \\mathbf v_1)\\cdot\\hat{\\mathbf n} \\\\ \\mu &amp;= \\frac{m_1 m_2}{m_1 + m_2} \\end{aligned}"></div>
    <div class="f" data-tex="\\mathbf v_1 \\leftarrow \\mathbf v_1 - \\frac{J}{m_1}\\,\\hat{\\mathbf n}, \\qquad \\mathbf v_2 \\leftarrow \\mathbf v_2 + \\frac{J}{m_2}\\,\\hat{\\mathbf n}"></div>
    <p><i>e</i> = 1 is perfectly elastic; <i>e</i> = 0 removes all relative speed along the normal. Disc mass grows with area, m ∝ r².</p>
    <p>With equal masses, speeds settle into the two-dimensional Maxwell–Boltzmann (Rayleigh) distribution:</p>
    <div class="f" data-live="mb" data-tex="f(v) = \\frac{v}{\\sigma^2}\\, e^{-v^2/2\\sigma^2}, \\qquad \\sigma^2 = \\tfrac12 \\langle v^2 \\rangle"></div>
    <p>Pressure is the momentum delivered to the walls per unit length per second. In two dimensions the ideal-gas law reads:</p>
    <div class="f" data-tex="P A = N k T, \\qquad k T = \\langle \\tfrac12 m v^2 \\rangle"></div>
    <p>Hard discs cover part of the box, φ, the packing fraction, and push harder than points would. Henderson’s equation of state for hard discs starts as 1 + 2φ at low density and matches the pressure measured in this box to about 1 % up to a fifth full and 4 % up to half full, mixed sizes included; the panel sets it beside the pressure measured at the walls:</p>
    <div class="f" data-live="gas" data-tex="\\frac{P A}{N k T} = \\frac{1 + \\varphi^2 / 8}{(1 - \\varphi)^2} = 1 + 2\\varphi + 3.125\\,\\varphi^2 + \\dots"></div>
    <p>Wrap every edge and no wall is left to push on, yet the gas still has its pressure. The virial theorem reads it from the collisions themselves: each impulse <i>J</i> two balls trade, acting across the distance <i>d</i> between their centres, adds to it, and in two dimensions, over a time <i>t</i>:</p>
    <div class="f" data-tex="P A = N k T + \\frac{1}{2t} \\sum_{\\text{collisions}} d\\,J"></div>
    <p>This is how simulations of bulk matter measure pressure: their boxes wrap at every edge, so no wall disturbs the gas beside it.</p>
    <p>In the Brownian scene the heavy disc’s mean-squared displacement grows linearly with time, ⟨Δr<sup>2</sup>⟩ ∝ t.</p>
    <p>With contact friction μ, a tangential impulse stops the two surfaces sliding past each other, but never more than μ times the normal impulse (Coulomb’s law). Each ball is a uniform disc, I = ½ m r², so the impulse also spins it:</p>
    <div class="f" data-live="friction" data-tex="\\begin{aligned} J_t &amp;= -\\frac{v_t}{3\\,(1/m_1 + 1/m_2)}, \\quad |J_t| \\le \\mu J \\\\ \\Delta\\omega_k &amp;= -\\frac{J_t\\, r_k}{I_k} \\end{aligned}"></div>
    <p>Here v<sub>t</sub> is the sliding speed of the touching surfaces, including ω r from each spin. Walls work the same way with an infinitely heavy partner.</p>
    <p>Between collisions a ball runs a mean free path λ. A disc of diameter σ = 2r meets every disc whose centre passes within σ of its own, so it sweeps a strip 2σ wide through a gas of number density n, at the relative speed, √2 times the mean speed in a Maxwell–Boltzmann gas. Crowding raises the rate by Henderson’s contact value g(σ), the same factor that lifts the pressure above (PA/NkT = 1 + 2φ g):</p>
    <div class="f" data-live="mfp" data-tex="\\lambda = \\frac{1}{2\\sqrt{2}\\, n\\, \\sigma\\, g(\\sigma)}, \\qquad g(\\sigma) = \\frac{1 - 7\\varphi/16}{(1 - \\varphi)^2}"></div>
    <p>In Newton’s cradle five equal balls stand in a row and a sixth runs into the end. Momentum and energy must both be kept, and with equal masses and e = 1 the only way to do that is for the struck ball and the one behind it to swap velocities, all along the row: one ball in, one ball out.</p>
    <div class="f" data-tex="m_1 = m_2,\\; e = 1: \\qquad v_1' = v_2, \\qquad v_2' = v_1"></div>
    <p>Raise the divider and the two halves of the box become two gases. On a table each disc has two ways to move, so each side’s temperature is its mean energy, kT = ⟨½mv²⟩. Open a gap and balls cross both ways: more energy crosses from the hot side, so heat flows until the two agree. Balls that started on either side spread through both, and the entropy of mixing climbs from zero to its most, N k ln 2 for two equal halves:</p>
    <div class="f" data-live="sides" data-tex="\\Delta S_{\\text{mix}} = -k \\sum_{\\text{halves}} \\sum_{\\text{kinds}} N_{hk} \\ln \\frac{N_{hk}}{N_h}"></div>
    <p>Maxwell’s demon keeps a door in the divider and opens it only for a ball faster than average heading right, or slower than average heading left. Each ball keeps its speed, so the demon does no work, yet the right side warms and the left cools. For a gas on a table the entropy then falls below that of the same balls and energy spread evenly:</p>
    <div class="f" data-live="demon" data-tex="\\begin{aligned} \\frac{\\Delta S}{k} &amp;= \\sum_{s = L, R} N_s \\left[ \\ln \\frac{N}{2 N_s} + \\ln \\frac{T_s}{T_0} \\right] \\le 0 \\\\ \\text{bill} &amp;\\ge (\\text{decisions}) \\cdot k \\ln 2 \\end{aligned}"></div>
    <p>The second law survives because the demon must remember each decision, and to keep working it must forget them. Landauer showed that erasing one bit of memory makes at least k ln 2 of entropy, which outruns what the sorting saves.</p>`,
};


/* ---------- capture hooks: rewind snapshots, datasets, saved states ---------- */
Object.assign(collisions, genericState, {
  histBudget: 16e6, histInterval: 0.25,
  snapshot() {
    const n = this.n, a = new Float64Array(n * 8), { gravity, e, drag, mu, divider, gap, edges } = this.p;
    for (let i = 0; i < n; i++) { const o = i * 8; a[o] = this.x[i]; a[o + 1] = this.y[i]; a[o + 2] = this.vx[i]; a[o + 3] = this.vy[i]; a[o + 4] = this.r[i]; a[o + 5] = this.ang[i]; a[o + 6] = this.om[i]; a[o + 7] = this.kind[i]; }
    return { n, a, stride: 8, uid: this.uid.slice(0, n), tracer: this.tracer, KE0: this.KE0, dec: this.dec, p: { gravity, e, drag, mu, divider, gap, edges } };
  },
  restore(s) {
    Object.assign(this.p, s.p);
    this.n = 0;
    const st = s.stride || 5;
    for (let i = 0; i < s.n; i++) {
      const o = i * st, k = this.add(s.a[o], s.a[o + 1], s.a[o + 2], s.a[o + 3], s.a[o + 4]);
      if (st >= 7 && k >= 0) { this.ang[k] = s.a[o + 5]; this.om[k] = s.a[o + 6]; }
      // Older saves carry no starting side; add() has already given each ball the side it is on now.
      if (st >= 8 && k >= 0) this.kind[k] = s.a[o + 7] ? 1 : 0;
    }
    if (s.uid) { this.uid.set(s.uid.subarray(0, this.n)); for (let k = 0; k < this.n; k++) if (this.uid[k] > this.nextUid) this.nextUid = this.uid[k]; }
    if (!s.p.divider) Object.assign(this.p, { divider: 'none' });
    // Saves from before the edges could wrap had four walls.
    if (!s.p.edges) Object.assign(this.p, { edges: 'bounce' });
    Object.assign(this, { tracer: s.tracer, KE0: s.KE0, dec: s.dec || 0, gateT: -1, grab: null, brush: null, tn: 0, th: 0, wallImp: 0, vir: 0, wallTime: 0, mfpHits: 0, mfpT: 0 });
    return true;
  },
  dataColumns: ['t_s', 'balls', 'kinetic_energy', 'momentum', 'rms_speed', 'max_speed', 'packing_fraction', 'pressure_ratio_PA_over_NkT', 'collisions_per_s', 'spin_energy', 'mean_free_path', 'kT_left', 'kT_right', 'mixing', 'demon_decisions'],
  /* What each recorded column means, for a dataset's README and data package: [unit, meaning, SI unit, factor to it]. */
  dataInfo: {
    t_s: ['s', 'Simulated time on the lab clock.', 's', 1],
    balls: ['count', 'Balls in the box.'],
    kinetic_energy: ['sim energy', 'Total kinetic energy: ½Σmv² for the motion plus spin_energy, with each disc weighing its radius squared (r² in px²).'],
    momentum: ['sim momentum', 'Size of the total momentum |Σmv|, with masses as above.'],
    rms_speed: ['px/s', 'Root-mean-square speed of the balls.', 'm/s', PX_M],
    max_speed: ['px/s', 'Speed of the fastest ball.', 'm/s', PX_M],
    packing_fraction: ['1', 'Share of the box\'s area the discs cover.'],
    pressure_ratio_PA_over_NkT: ['1', 'Measured pressure times area, over N·kT with kT the mean kinetic energy per ball: 1 for an ideal 2D gas, more as the discs crowd. Read at the walls, the top and bottom alone with the sides wrapped, and with every edge wrapped from the collisions themselves (the virial). Empty while gravity is on, when the walls feel weight too, and while the divider stands.'],
    collisions_per_s: ['1/s', 'Ball-on-ball collisions per second of simulated time, counted over half-second windows.', '1/s', 1],
    spin_energy: ['sim energy', 'Rotational kinetic energy, ¼m²ω² for each disc: zero without contact friction.'],
    mean_free_path: ['px', 'Mean distance a ball runs between collisions: the mean speed over the collisions per ball per second, smoothed over about five seconds. Empty while gravity is on.', 'm', PX_M],
    kT_left: ['sim energy', 'Temperature of the balls left of the box\'s middle, as their mean kinetic energy ⟨½mv²⟩ (two ways to move, ½kT each).'],
    kT_right: ['sim energy', 'The same for the balls right of the middle.'],
    mixing: ['1', 'How far the balls that started on each side have mixed across the two halves: the entropy of mixing as a share of its most, 0 unmixed and 1 fully mixed.'],
    demon_decisions: ['count', 'Balls Maxwell\'s demon has measured at its door and let through or turned away, since the divider last changed; 0 without the demon.'],
    side: ['flag', 'The side of the box\'s middle the ball started on: 0 left, 1 right.'],
    ball_id: ['id', 'The ball\'s number: unique in this run, never reused.'],
    radius: ['px', 'Radius.', 'm', PX_M],
    mass: ['sim mass', 'Mass: the radius squared (px²), so a disc weighs in proportion to its area.'],
    x: ['px', 'Position, x.', 'm', PX_M],
    y: ['px', 'Position, y (downward).', 'm', PX_M],
    vx: ['px/s', 'Velocity, x.', 'm/s', PX_M],
    vy: ['px/s', 'Velocity, y (downward).', 'm/s', PX_M],
    spin: ['rad/s', 'Angular velocity of the ball\'s spin, with the sign of the stage\'s axes (x right, y down). Zero without contact friction.', 'rad/s', 1],
    tracer: ['flag', '1 for the Brownian scene\'s large tracer ball, 0 for every other ball.'],
  },
  dataNote: 'Positions are in the stage\'s world: x to the right and y downward, from the box\'s top-left corner. One pixel is 1.09 cm, set so the 900 px/s² of gravity is 9.81 m/s². The tracks follow every ball, so speed distributions, mean free paths and the tracer\'s random walk can all be read from them. With wrapped edges a ball that leaves one side comes back in at the other, and its position jumps by the box\'s width or height there: add those back before measuring how far a ball has wandered.',
  /* The box and the balls when a recording starts. */
  dataContext() {
    let lo = Infinity, hi = 0;
    for (let i = 0; i < this.n; i++) { lo = Math.min(lo, this.r[i]); hi = Math.max(hi, this.r[i]); }
    return { facts: [['Box', `${this.w.toFixed(0)} × ${this.h.toFixed(0)} px (${(this.w * PX_M).toFixed(2)} × ${(this.h * PX_M).toFixed(2)} m)`], ['Balls', this.n],
      ['Radii', this.n ? `${lo.toFixed(1)} to ${hi.toFixed(1)} px` : 'none'], ['Tracer', this.tracer >= 0 ? `ball ${this.uid[this.tracer]}` : 'none'],
      ['Gravity', this.p.gravity ? `${this.p.gravity} px/s² downward` : 'off'], ['Restitution e', this.p.e], ['Contact friction μ', this.p.mu],
      ['Divider', this.p.divider === 'none' ? 'none' : `${this.p.divider === 'demon' ? 'Maxwell\'s demon at a door' : 'an opening'} ${this.p.gap} px wide at x = ${(this.w / 2).toFixed(0)} px`],
      ['Edges', { sides: 'left and right wrap, top and bottom bounce', all: 'all four wrap: no walls' }[this.p.edges] || 'four walls that bounce']] };
  },
  dataRow() {
    const s = this.stats(), sd = this.sides();
    return [this.t, this.n, s.etot, s.p, s.vrms, s.vmax, s.phi, this.p.gravity === 0 && this.p.divider === 'none' ? this.Z : NaN, this.hitRate, s.kr, this.p.gravity === 0 ? this.mfp : NaN, sd.kTL, sd.kTR, sd.mix, this.dec];
  },
  // Every ball, where the tracks had followed only the Brownian scene's tracer: a gas left no per-ball record at all.
  trackLabel: 'Per-ball tracks',
  trackColumns: ['t_s', 'ball_id', 'radius', 'mass', 'x', 'y', 'vx', 'vy', 'spin', 'tracer', 'side'],
  trackRows(out) { for (let i = 0; i < this.n; i++) out.push([this.t, this.uid[i], this.r[i], this.r[i] * this.r[i], this.x[i], this.y[i], this.vx[i], this.vy[i], this.om[i], i === this.tracer ? 1 : 0, this.kind[i]]); },
});
