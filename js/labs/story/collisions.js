/*
✒ Metadata
    - Title: Collisions Narrator (digiSpace Edition - v2.27)
    - File Name: collisions.js
    - Relative Path: js/labs/story/collisions.js
    - Artifact Type: javascript
    - Version: 2.27.0
    - Date: 12/04/2026
    - Update: Friday, December 4, 2026
    - Author: Dennis 'dendogg' Smaltz
    - A.I. Acknowledgement: Anthropic - Claude Opus 5.5
    - Signature: ︻デ═─── ✦ ✦ ✦ | Aim Twice, Shoot Once!

✒ Changelog:
    - 2.27.0 (12/04/2026) [dendogg + Anthropic - Claude Fable 5.2] — On
      Dennis's call for math that is easier to scan: the kurtosis, kT,
      Haff's fit, the gas law against Henderson, the walk's ⟨r²⟩ and
      Landauer's bill leave the prose for math rows.
    - 2.26.0 (12/04/2026) [dendogg + Anthropic - Claude Opus 5.5] — For
      wrapped edges: the tracer's walk measured on its unwrapped path, the
      gas law with no walls under Wrap all, and Falling at terminal speed
      for a gas with drag that falls through the floor for ever.
    - 2.22.0 (12/03/2026) [dendogg + Anthropic - Claude Opus 5.5] — On
      Dennis's call to beef up Collisions: four new moments, One in, one out
      for Newton's cradle, the two sides sharing one temperature, the two
      gases mixed and the demon's sorting against Landauer's bill.
    Earlier entries: see CHANGELOG.md

✒ Description:
    Mixed into the Collisions lab by the registry: narrate(N) looks at the
    discs four times a second and tells the Story what the gas is doing,
    measured against the law it should follow.

✒ Key Features:
    - Relaxation: ⟨v⁴⟩/⟨v²⟩² climbing from 1 (one shared speed) to 2, the
      2-D Maxwell–Boltzmann value, with the collisions per ball it took.
    - Cooling: the halving of kinetic energy, then a tenth, with Haff's law
      fitted at the half and tested at the tenth.
    - A pile at rest and its packing fraction; the pressure against
      Henderson's equation, from the walls or, with every edge wrapped, the
      collisions; the break; the tracer's random walk, measured on its
      unwrapped path.
    - With every edge wrapped, a gas with drag falling through the floor for
      ever at its terminal speed.
    - Newton's cradle: one ball in, one ball out, and why momentum alone
      does not choose it.
    - The divider: heat crossing the opening until the sides agree, the two
      starting sides mixing, and Maxwell's demon sorting the gas against
      Landauer's bill for its memory.

✒ Other Important Information:
    - Dependencies: none beyond the modules it imports
    - Compatible platforms: Evergreen browsers with ES modules, import maps
      and container queries (Chrome and Edge 105+, Firefox 110+, Safari
      16.4+)
---------
*/
import { fmtSI } from '../../core/util.js';
import { fmtQ, sig } from '../../core/units.js';
import { henderson } from '../collisions.js';

let S = null;
const pc = x => `${sig(x * 100, 2)} %`;
const len = (L, px) => fmtQ(L, 'len', px, { prefix: true });
const secs = t => `${sig(t, 2)} s`;
const listed = a => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);

function start(L, t) {
  S = { t0: t, t, hits: 0, ref: 0, refT: t, refK: L.KE0, half: NaN, tau: NaN, tenth: false, R0: NaN, relaxN: 0, pileN: 0, zN: 0, broke: false, p0: 0, still: false,
    wx: 0, wy: 0, path: 0, tracer: -1, lx: 0, ly: 0, ux: 0, uy: 0, walked: false, heat0: NaN, eqN: 0, mix0: NaN, mixN: 0, v0: 0, fallN: 0 };
  const s = L.stats();
  S.ref = s.etot; S.p0 = s.p;
  if (L.tracer >= 0) { S.tracer = L.uid[L.tracer]; S.wx = S.lx = S.ux = L.x[L.tracer]; S.wy = S.ly = S.uy = L.y[L.tracer]; }
  // The cradle's striker speed, from the energy it brings: the row stands still at the start.
  if (L.presetId === 'cradle' && L.n) S.v0 = Math.sqrt(2 * s.etot / (L.r[0] * L.r[0]));
}
/* The spread of speeds as one number, ⟨v⁴⟩/⟨v²⟩² over the balls of the gas (not the tracer, not one in hand), and
   whether they all share one size, without which Maxwell–Boltzmann's single curve does not apply. */
function spread(L) {
  let s2 = 0, s4 = 0, n = 0, r0 = -1, same = true;
  for (let i = 0; i < L.n; i++) {
    if (i === L.tracer || (L.grab && L.grab.i === i)) continue;
    const v2 = L.vx[i] * L.vx[i] + L.vy[i] * L.vy[i]; s2 += v2; s4 += v2 * v2; n++;
    if (r0 < 0) r0 = L.r[i]; else if (Math.abs(L.r[i] - r0) > 1e-6) same = false;
  }
  return n > 0 && s2 > 0 ? (same ? s4 * n / (s2 * s2) : -1) : NaN;
}
/* A ball's speed against the speed that would lift it a fifth of its radius: below it, it is at rest in the pile. */
function resting(L) {
  const g = L.p.gravity; let k = 0;
  for (let i = 0; i < L.n; i++) if (L.vx[i] * L.vx[i] + L.vy[i] * L.vy[i] < 0.1 * g * L.r[i]) k++;
  return L.n ? k / L.n : 0;
}
/* Show me selects a ball by its own number, which outlasts its slot in the arrays. */
function select(L, i) { const id = L.uid[i]; return { label: i === L.tracer ? 'Select the tracer' : 'Select it', can: () => L.slot(id) >= 0, run() { L.select(id); } }; }

export const collisionsStory = {
  storyHint: 'Let the gas run, or change restitution, gravity, friction or the table\'s edges: relaxation to Maxwell–Boltzmann, cooling, piling, the pressure at the walls or with none, the tracer\'s random walk, the cradle, heat crossing the divider, two gases mixing, the demon\'s sorting and a fall with no floor are told here as they happen.',
  narrate(N) {
    const L = this, t = N.t;
    if (N.fresh || !S) start(L, t);
    const dt = t - S.t; S.t = t;
    if (!L.n) return;
    const s = L.stats(), e = L.p.e, g = L.p.gravity;
    S.hits += L.hitRate * dt;
    // The lab moves its energy baseline when restitution, gravity, drag or friction change, or a brush heats or cools.
    if (L.KE0 !== S.refK) { S.refK = L.KE0; S.ref = s.etot; S.refT = t; S.half = NaN; S.tau = NaN; S.tenth = false; S.still = false; }

    // 1. Relaxation: from one shared speed to the Maxwell–Boltzmann spread.
    const R = g === 0 && e >= 0.98 && L.n >= 30 ? spread(L) : NaN;
    if (!Number.isFinite(S.R0) && R > 0) S.R0 = R;
    if (S.R0 < 1.6 && R >= 1.9) S.relaxN++; else S.relaxN = 0;
    if (S.relaxN >= 2 && !N.said('relax')) {
      const per = 2 * S.hits / L.n;
      N.add({ kind: 'relax', key: 'relax', tone: 'key', title: 'Speeds have relaxed to Maxwell–Boltzmann',
        body: `In ${secs(t - S.t0)}, about <b>${Math.round(per)} collisions per ball</b>, the gas has gone from one shared speed to the 2-D Maxwell–Boltzmann spread. Collisions only trade energy between balls, so the total holds while the shares spread: this is the sharing with by far the most ways to happen. The speed chart in Telemetry sets the bars beside the curve.`,
        math: [['⟨v⁴⟩/⟨v²⟩²', R.toFixed(2), 'the spread of speeds now'], ['', '2', 'for the Maxwell–Boltzmann law'], ['', S.R0.toFixed(2), 'at the start']] });
    }

    // 2. Energy bleeding away: the half, fitted to Haff's law in a free gas, and the tenth, tested against it.
    if (S.ref > 0 && t > S.refT) {
      const k = s.etot / S.ref, free = g === 0 && L.p.drag === 0 && L.p.mu === 0 && e < 1;
      const why = [e < 1 ? 'each impact gives up part of the energy along the line of centres' : '', L.p.drag > 0 ? 'rolling drag takes a steady share of the energy every second' : '', L.p.mu > 0 ? 'friction at contacts heats as surfaces slide' : ''].filter(Boolean);
      const lost = [e < 1 && ['e²', (e * e).toFixed(2), 'of the energy along the line of centres, kept at each impact'], L.p.drag > 0 && ['2·drag', `${sig(2 * L.p.drag, 2)}/s`, 'the share of the energy rolling drag takes']];
      if (!Number.isFinite(S.half) && k <= 0.5 && why.length) {
        S.half = t - S.refT;
        // Haff's law, T = T₀ / (1 + t/τ)², fixed by the half: τ = t½ / (√2 − 1).
        if (free) S.tau = S.half / (Math.SQRT2 - 1);
        N.add({ kind: 'cooling', group: 'energy losses', title: 'Half the kinetic energy is gone',
          body: `It took <b>${secs(S.half)}</b>: ${listed(why)}.${free ? ` A freely cooling granular gas follows Haff's law, which this halving fixes, and so predicts when the energy reaches a tenth: at ${secs(S.tau * (Math.sqrt(10) - 1))}.` : ''}${L.p.drag > 0 && e > 0.95 ? ` Drag alone halves it in ${secs(Math.LN2 / (2 * L.p.drag))}.` : ''}`,
          math: [...lost, free && ['T = T₀/(1 + t/τ)²', null, 'Haff\'s law'], free && ['τ = t½/(√2 − 1)', secs(S.tau), 'fixed by this halving'], free && ['τ(√10 − 1)', secs(S.tau * (Math.sqrt(10) - 1)), 'when the law says a tenth is left'],
            L.p.drag > 0 && e > 0.95 && ['ln 2 / (2·drag)', secs(Math.LN2 / (2 * L.p.drag)), 'the halving by drag alone']] });
      }
      if (Number.isFinite(S.half) && !S.tenth && k <= 0.1) {
        S.tenth = true;
        const tt = t - S.refT, pred = S.tau * (Math.sqrt(10) - 1);
        N.add({ kind: 'cooling', group: 'energy losses', title: 'Nine-tenths of the energy is gone',
          body: `After <b>${secs(tt)}</b> the balls keep a tenth of their kinetic energy.${L.p.drag > 0 ? ` Drag alone would take ${secs(Math.log(10) / (2 * L.p.drag))}; the impacts took the rest.` : ''}${Number.isFinite(pred) ? ` Haff's law, fitted at the half, predicted ${secs(pred)}: ${Math.abs(tt / pred - 1) < 0.15 ? `within ${pc(Math.abs(tt / pred - 1))}` : `${pc(Math.abs(tt / pred - 1))} off, as slow balls start to clump and collide less often than the law assumes (inelastic clustering)`}.` : ''}`,
          math: [L.p.drag > 0 && ['ln 10 / (2·drag)', secs(Math.log(10) / (2 * L.p.drag)), 'drag alone, down to a tenth'], Number.isFinite(pred) && ['τ(√10 − 1)', secs(pred), 'Haff\'s law, with τ fitted at the half'], Number.isFinite(pred) && ['', secs(tt), 'what the gas took']] });
      }
    }

    // 3. A pile at rest under gravity, and how tightly it packs.
    if (g > 0 && L.n >= 20) {
      const k = resting(L);
      S.pileN = k >= 0.85 ? S.pileN + 1 : 0;
      if (S.pileN >= 3 && !N.said('pile')) {
        let top = Infinity, area = 0;
        for (let i = 0; i < L.n; i++) { top = Math.min(top, L.y[i] - L.r[i]); area += Math.PI * L.r[i] * L.r[i]; }
        const H = Math.max(1, L.h - top), phi = area / (L.w * H);
        N.add({ kind: 'pile', key: 'pile', tone: 'key', title: 'A pile has formed',
          body: `${pc(k)} of the balls have come to rest in a heap <b>${len(L, H)}</b> deep, ${secs(t - S.t0)} in. Every bounce gave up part of its energy along the impact, so gravity's pull wins and the gas collapses. Discs fill about <b>${pc(Math.min(phi, 0.95))}</b> of the box up to the heap's top, near random close packing for discs; the top is ragged, so the figure deep inside is higher.`,
          math: [['e²', (e * e).toFixed(2), 'of its energy along the impact, kept at every bounce'], ['φ', pc(Math.min(phi, 0.95)), 'of the box filled, up to the heap\'s top'], ['', '82 to 84 %', 'random close packing for discs, more with mixed sizes']] });
      }
    }

    // 4. The wall pressure, once it has settled, set beside Henderson's hard-disc equation of state.
    if (g === 0 && L.n > 30 && Number.isFinite(L.Z) && t - S.t0 > 6) {
      const th = henderson(s.phi), off = Math.abs(L.Z / th - 1);
      S.zN = off < 0.06 ? S.zN + 1 : 0;
      const open = L.p.edges === 'all';
      if (S.zN >= 4 && !N.said('pressure')) N.add({ kind: 'pressure', key: 'pressure', title: open ? 'The gas law with no walls' : 'The walls feel the gas law',
        body: `${open ? 'With every edge wrapped there is no wall to push on, so the pressure comes from the collisions themselves, the virial' : 'The pressure is read from the momentum the balls hand to the walls'}, and it lands within <b>${pc(off)}</b> of Henderson's equation of state for hard discs. Discs push harder than an ideal gas of points because each one blocks space the others cannot use.`,
        math: [['PA/NkT', L.Z.toFixed(3), open ? 'measured from the collisions' : 'measured at the walls'], ['(1 + φ²/8)/(1 − φ)²', th.toFixed(3), `Henderson, at packing φ = ${pc(s.phi)}`], ['', '1', 'an ideal gas of points']] });
    }

    // 5. The break: the cue ball's momentum shared across the rack, and the table falling still.
    if (L.presetId === 'pool') {
      let moving = 0; for (let i = 0; i < L.n; i++) if (L.vx[i] * L.vx[i] + L.vy[i] * L.vy[i] > 400) moving++;
      if (!S.broke && moving >= Math.min(10, L.n - 1)) {
        S.broke = true;
        N.add({ kind: 'break', key: 'break', tone: 'key', title: 'The break',
          body: `${moving} balls are rolling ${secs(t - S.t0)} after the cue ball struck. Momentum passed along the rack in a chain of near-elastic impacts (e = ${e}): the balls together now carry <b>${pc(s.p / S.p0)}</b> of the cue ball's momentum, the rest taken by drag so far. Equal masses meeting head-on swap velocities, which is why the cue ball nearly stops.` });
      }
      if (S.broke && !S.still && s.etot < 0.01 * S.ref) {
        S.still = true;
        N.add({ kind: 'still', key: 'still', title: 'The table is still',
          body: `After ${secs(t - S.t0)} the balls keep under 1 % of the break's energy. Rolling drag of ${L.p.drag}/s alone would take ${secs(Math.log(100) / (2 * L.p.drag))} to do that; each impact (e = ${e}) took its share too.`,
          math: [['ln 100 / (2·drag)', secs(Math.log(100) / (2 * L.p.drag)), 'drag alone, down to 1 %']] });
      }
    }

    // 6. The tracer's random walk: far less net distance than path, the signature of diffusion.
    const ti = L.tracer;
    if (ti >= 0 && S.tracer === L.uid[ti]) {
      // Each move taken the short way round a wrapped edge, so a pass through the seam counts as the step it was.
      let dx = L.x[ti] - S.lx, dy = L.y[ti] - S.ly;
      if (L.wrapX()) dx -= L.w * Math.round(dx / L.w);
      if (L.wrapY()) dy -= L.h * Math.round(dy / L.h);
      S.path += Math.hypot(dx, dy); S.ux += dx; S.uy += dy; S.lx = L.x[ti]; S.ly = L.y[ti];
      if (!S.walked && t - S.t0 >= 10 && S.path > 0) {
        S.walked = true;
        const net = Math.hypot(S.ux - S.wx, S.uy - S.wy);
        N.add({ kind: 'walk', key: 'walk', show: select(L, ti), title: 'The tracer is on a random walk',
          body: `In ${secs(t - S.t0)} the heavy tracer has wandered <b>${len(L, net)}</b> from where it started, though its path is ${len(L, S.path)} long: kicks from the small balls come from every side and mostly cancel, so its distance grows only as √t, not t. That is Brownian motion, which Einstein explained in 1905 as just these molecular kicks.` });
      }
    }

    // 6b. No floor: with every edge wrapped the gas falls for ever, and drag sets the speed it falls at.
    if (L.wrapY() && g > 0 && L.p.drag > 0 && L.n >= 10 && !N.said('terminal')) {
      let m = 0, p = 0;
      for (let i = 0; i < L.n; i++) { const mi = L.r[i] * L.r[i]; m += mi; p += mi * L.vy[i]; }
      const v = p / m, vt = g / L.p.drag;
      S.fallN = Math.abs(v / vt - 1) < 0.03 ? S.fallN + 1 : 0;
      if (S.fallN >= 3) N.add({ kind: 'terminal', key: 'terminal', title: 'Falling at terminal speed',
        body: `With every edge wrapped there is no floor: each ball falls out through the bottom and back in at the top. The gas as a whole now falls at its terminal speed, <b>${fmtQ(L, 'speed', v)}</b>: drag takes speed away as fast as gravity adds it. Collisions cannot change that, since every one keeps the total momentum; they only trade it between balls.`,
        math: [['v', fmtQ(L, 'speed', v), 'the fall of the gas as a whole'], ['g / drag', fmtQ(L, 'speed', vt), 'the terminal speed']] });
    }

    // 7. Newton's cradle: the striker stops and the far end of the row leaves at its speed.
    if (L.presetId === 'cradle' && S.v0 > 0 && !N.said('cradle') && L.n >= 6) {
      let far = -1, fv = 0, rest = 0;
      for (let i = 0; i < L.n; i++) { const v = Math.hypot(L.vx[i], L.vy[i]); if (v > fv) { rest = Math.max(rest, fv); fv = v; far = i; } else rest = Math.max(rest, v); }
      if (fv > 0.9 * S.v0 && rest < 0.1 * S.v0 && L.uid[far] !== 6) N.add({ kind: 'cradle', key: 'cradle', show: select(L, far), title: 'One in, one out',
        body: `The striker stopped dead and the far end of the row left at <b>${pc(fv / S.v0)}</b> of its speed, ${secs(t - S.t0)} in, while the balls between hardly moved. Momentum alone would let two balls leave at half the speed, but that keeps only half the energy: with equal masses and e = ${e}, one ball out at full speed is the only way to keep both.` });
    }

    // 8. Two temperatures: heat flowing through the opening until the two sides agree.
    if (L.p.divider === 'gap' && L.n >= 30) {
      const sd = L.sides(), d = Math.log(sd.kTL / sd.kTR);
      if (!Number.isFinite(S.heat0) && Number.isFinite(d)) S.heat0 = d;
      S.eqN = Math.abs(d) < 0.12 ? S.eqN + 1 : 0;
      if (Math.abs(S.heat0) > Math.log(1.5) && S.eqN >= 4 && !N.said('equal')) N.add({ kind: 'equal', key: 'equal', tone: 'key', title: 'The two sides share one temperature',
        body: `In ${secs(t - S.t0)} heat has crossed the ${len(L, L.p.gap)} opening until the two sides are as hot as each other, from ${Math.exp(Math.abs(S.heat0)).toFixed(1)} times apart. The total energy has not changed: fast balls carried it across and collisions shared it out. Every collision runs as well backwards, yet the two sides never part again: of all the ways to share the energy, nearly all look even.`,
        math: [['kT', fmtSI(sd.kTL), 'on the left'], ['', fmtSI(sd.kTR), 'on the right']] });
    }

    // 9. Two gases mixing: the balls from each side spread through both halves.
    if ((L.p.divider === 'gap' || L.p.colorBy === 'side') && L.n >= 30) {
      const m = L.sides().mix;
      if (!Number.isFinite(S.mix0) && Number.isFinite(m)) S.mix0 = m;
      S.mixN = m >= 0.9 ? S.mixN + 1 : 0;
      if (S.mix0 < 0.3 && S.mixN >= 3 && !N.said('mixed')) N.add({ kind: 'mixed', key: 'mixed', tone: 'key', title: 'The two gases have mixed',
        body: `${secs(t - S.t0)} in, the balls that started on each side are spread through both halves: the entropy of mixing is <b>${pc(m)}</b> of the most it can be. Nothing pushes the balls to mix; mixed arrangements simply outnumber sorted ones so hugely that the gas never finds its way back.`,
        math: [['N k ln 2', `${(L.n * Math.LN2).toFixed(0)} k`, `the most the entropy of mixing can be, for ${L.n} balls in two equal halves`]] });
    }

    // 10. Maxwell's demon: one side warmed and the other cooled, with no work done, and the bill for it.
    if (L.p.divider === 'demon' && L.n >= 30 && !N.said('sorted')) {
      const sd = L.sides(), r = sd.kTR / sd.kTL, bill = L.dec * Math.LN2;
      if (r >= 1.5) N.add({ kind: 'sorted', key: 'sorted', tone: 'key', title: 'The demon has sorted the gas',
        body: `After <b>${L.dec}</b> decisions at its door, the demon has made the right side ${r.toFixed(2)} times as hot as the left without doing any work: every ball still has the speed it had. The catch is the demon's memory: to keep sorting it must forget its decisions, and erasing each one makes entropy (Landauer), in all <b>${(bill / Math.max(1e-9, -sd.dS)).toFixed(0)} times</b> what the sorting saved.`,
        math: [['ΔS', `−${(-sd.dS).toFixed(1)} k`, 'the gas\'s entropy, sorted'], ['k ln 2', null, 'the least entropy that erasing one bit makes'], [`${L.dec} × k ln 2`, `${bill.toFixed(0)} k`, 'the bill for these decisions']] });
    }
  },
};
