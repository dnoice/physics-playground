/*
✒ Metadata
    - Title: Guided Experiments (digiSpace Edition - v2.30)
    - File Name: experiments.js
    - Relative Path: js/labs/experiments.js
    - Artifact Type: javascript
    - Version: 2.30.0
    - Date: 12/04/2026
    - Update: Friday, December 4, 2026
    - Author: Dennis 'dendogg' Smaltz
    - A.I. Acknowledgement: Anthropic - Claude Opus 5.5
    - Signature: ︻デ═─── ✦ ✦ ✦ | Aim Twice, Shoot Once!

✒ Changelog:
    - 2.30.0 (12/04/2026) [dendogg + Anthropic - Claude Opus 5.5] — Fields:
      Two roads, one answer, on the dipole, and Halve the gap to the plate.
    - 2.29.0 (12/04/2026) [dendogg + Anthropic - Claude Opus 5.5] — Cloth:
      Weigh a weight by its pins, in Hanging chain.
    - 2.28.0 (12/04/2026) [dendogg + Anthropic - Claude Opus 5.5] — Chaos:
      Land on an island of the Poincaré section, at its centre, and Time
      the fast mode with the light gate, from 3°.
    Earlier entries: see CHANGELOG.md

✒ Description:
    The curriculum: two to five guided experiments per lab, each with a
    scene, a goal, steps and a live check against the lab's own state.

✒ Key Features:
    - 26 experiments across the seven labs, from the virial theorem,
      climbing out of a gravity well, Maxwell's demon, Archimedes' principle,
      a cavity's resonances and an island in a Poincaré section to E × B
      drift.
    - Checks read lab state (energy, peaks, counts), never formatted
      readouts.
    - Each check returns progress and a one-line reading for the banner and
      card.

✒ Usage Instructions:
    Add an entry under the lab id: { id, title, scene, goal, steps,
    init(lab), check(lab, ctx, dt) → { p, note } }.

✒ Other Important Information:
    - Dependencies: none beyond the modules it imports
    - Compatible platforms: Evergreen browsers with ES modules, import maps
      and container queries (Chrome and Edge 105+, Firefox 110+, Safari
      16.4+)
---------
*/
import { fmtQ } from '../core/units.js';
import { TAU, fmtSI } from '../core/util.js';

/* ================================================================== */
/*  Guided experiments: the curriculum for every lab                   */
/* ================================================================== */
/* Each experiment names the scene it starts from, a goal, the steps, and
   a check the shell runs four times a second while the experiment is
   active. init(lab) returns the per-run memory; check(lab, ctx, dt) gets
   the simulated seconds since the last check and returns { p, note }:
   progress from 0 to 1 and a one-line reading. Checks read the lab's own
   state, never its formatted readouts. */
const clamp01 = v => (v < 0 ? 0 : v > 1 ? 1 : v);
const secs = v => `${v.toFixed(1)} s`;
/* The field settings a charged orbit depends on; a change starts its measurement over. */
const fieldKey = lab => [lab.p.B, lab.p.gradB, lab.p.E0, lab.p.k].join();

export const EXPERIMENTS = {
  gravity: [
    {
      id: 'virial', title: 'Check the virial theorem', scene: 'solar',
      goal: 'For a bound system of orbits, the time average of twice the kinetic energy equals minus the potential energy: ⟨2K⟩ = −⟨U⟩.',
      steps: ['Let the star system run for 20 simulated seconds.', 'Watch the virial ratio 2K / |U| in the readouts swing around 1.'],
      // K and U are averaged separately, as the theorem states, rather than averaging their ratio at each instant; K is
      // the centre-of-mass frame's, so a throw that sets the whole system drifting does not count as motion it balances.
      init: () => ({ k: 0, u: 0, time: 0 }),
      check(lab, c, dt) {
        if (lab.PE) { c.k += dt * 2 * lab.Kint; c.u += dt * Math.abs(lab.PE); c.time += dt; }
        const avg = c.u ? c.k / c.u : NaN, ok = Math.abs(avg - 1) < 0.15;
        return { p: clamp01(c.time / 20) * (c.time >= 20 && !ok ? 0.95 : 1), note: c.time ? `2⟨K⟩ / |⟨U⟩| = ${avg.toFixed(3)} over ${secs(c.time)}` : 'Press play to start averaging' };
      },
    },
    {
      id: 'escape', title: 'Reach escape velocity', scene: 'solar',
      goal: 'A body escapes when its kinetic energy beats its binding energy, at speeds above √2 times the circular orbit speed.',
      steps: ['Pick the Throw tool.', 'Fling a body fast, away from the star.', 'Keep play running until it leaves the system.'],
      init: lab => ({ base: lab.escaped }),
      check(lab, c) { const k = lab.escaped - c.base; return { p: k > 0 ? 1 : 0, note: k > 0 ? 'A body escaped' : 'No escapes yet' }; },
    },
    {
      id: 'climb', title: 'Climb out of the well', scene: 'well',
      goal: 'The well\'s depth under a body is the energy per unit mass it needs to leave: it escapes when ½v² is more than GM/r, so a throw from deep in the throat must be faster than one from the rim.',
      steps: ['Switch to 3D and keep Well on under Display.', 'With the Throw tool, drag a long throw out from the sheet near the star.', 'Watch it climb the walls and leave the sheet.'],
      init: lab => ({ base: lab.escaped }),
      check(lab, c) { const k = lab.escaped - c.base; return { p: k > 0 ? 1 : 0, note: k > 0 ? 'A body climbed out of the well' : 'Nothing has left the well yet' }; },
    },
  ],
  collisions: [
    {
      id: 'thermal', title: 'Elastic gas keeps its energy', scene: 'gas',
      goal: 'With restitution e = 1 and no drag, collisions only trade energy between balls; the total stays fixed while speeds settle into the Maxwell–Boltzmann curve.',
      steps: ['Leave restitution at 1 and air drag at 0.', 'Run for 15 simulated seconds and watch the speed histogram fill in the curve.'],
      init: lab => ({ k0: lab.stats().etot, time: 0 }),
      check(lab, c, dt) {
        c.time += dt; const k = lab.stats().etot, d = c.k0 ? Math.abs(k / c.k0 - 1) : 0;
        if (d > 0.02) { c.k0 = k; c.time = 0; return { p: 0, note: 'Energy changed (a tool or setting); restarting the count' }; }
        return { p: clamp01(c.time / 15), note: `Energy within ${(d * 100).toFixed(2)}% for ${secs(c.time)}` };
      },
    },
    {
      id: 'drain', title: 'Drain the energy away', scene: 'gas',
      goal: 'Inelastic collisions (e < 1) turn kinetic energy into heat the simulation does not track, so the gas cools down.',
      steps: ['Lower restitution e to 0.6 or below.', 'Watch the kinetic energy fall until it is a quarter of where it started.'],
      init: lab => ({ k0: lab.stats().etot, KE0: lab.KE0, n: lab.n }),
      check(lab, c) {
        const k = lab.stats().etot, e = lab.p.e;
        // Freeze, Shake, a throw, the brushes and every physics setting reset KE0, and Erase changes the count: none of that is inelastic cooling.
        if (e > 0.6 || lab.p.drag > 0 || lab.KE0 !== c.KE0 || lab.n !== c.n || lab.grab || lab.brush) {
          Object.assign(c, { k0: k, KE0: lab.KE0, n: lab.n });
          return { p: 0, note: e > 0.6 ? `Lower restitution e to 0.6 or below; it is ${e.toFixed(2)}` : lab.p.drag > 0 ? 'Set air drag back to 0: only collisions may take the energy' : 'Energy changed by hand; restarting the count' };
        }
        if (!c.k0) return { p: 0, note: 'Nothing is moving; shake the box or Reset' };
        const f = k / c.k0;
        return { p: clamp01((1 - f) / 0.75), note: `${(f * 100).toFixed(0)}% of the starting energy left` };
      },
    },
    {
      id: 'equalize', title: 'Let heat flow until the sides agree', scene: 'heat',
      goal: 'Through an opening in the divider, balls carry energy both ways, but more of it from the hot side, so the two temperatures meet while the total stays fixed.',
      steps: ['Keep Divider on Gap with the opening wide.', 'Run until the two sides are within 10 % of each other in kT.'],
      init: () => ({ d0: NaN }),
      check(lab, c) {
        if (lab.p.divider !== 'gap') return { p: 0, note: 'Set Divider to Gap' };
        const sd = lab.sides(), d = Math.abs(Math.log(sd.kTL / sd.kTR));
        if (!Number.isFinite(d)) return { p: 0, note: 'Both sides need balls' };
        if (!Number.isFinite(c.d0)) c.d0 = Math.max(d, 0.2);
        return { p: d < 0.1 ? 1 : clamp01(1 - (d - 0.1) / (c.d0 - 0.1)) * 0.95, note: `kT left ÷ right = ${(sd.kTL / sd.kTR).toFixed(2)}` };
      },
    },
    {
      id: 'demon', title: 'Sort the gas with a demon', scene: 'demon',
      goal: 'Maxwell\'s demon opens its door only for fast balls heading right and slow balls heading left. Without doing any work it heats one side and cools the other; the second law is saved by the cost of forgetting its decisions.',
      steps: ['Keep Divider on Demon and leave the balls alone.', 'Run until the right side is half as hot again as the left.'],
      init: () => ({}),
      check(lab) {
        if (lab.p.divider !== 'demon') return { p: 0, note: 'Set Divider to Demon' };
        const sd = lab.sides(), r = sd.kTR / sd.kTL;
        if (!Number.isFinite(r)) return { p: 0, note: 'Both sides need balls' };
        return { p: clamp01((r - 1) / 0.5), note: `Right side ${r.toFixed(2)}× as hot as the left, after ${lab.dec} decisions` };
      },
    },
  ],
  fluid: [
    {
      id: 'dam', title: 'Keep the water incompressible', scene: 'dam',
      goal: 'Real water barely compresses. The solver pushes particles apart wherever density rises above its rest value.',
      steps: ['Let the dam break and run for 8 simulated seconds.', 'Keep peak compression under 1.5×; stir gently if you stir at all.'],
      init: () => ({ time: 0 }),
      check(lab, c, dt) {
        if (lab.peak >= 1.5) { c.time = 0; return { p: 0, note: `Compressed to ${lab.peak.toFixed(2)}×; the count restarts` }; }
        c.time += dt; return { p: clamp01(c.time / 8), note: `Peak ${lab.peak.toFixed(2)}× for ${secs(c.time)}` };
      },
    },
    {
      id: 'posts', title: 'Build an obstacle course', scene: 'dam',
      goal: 'Obstacles split the flow, raise its local speed, and shed eddies behind them.',
      steps: ['Pick the Obstacle tool.', 'Click three times in the path of the water to place three obstacles.', 'Keep play running until moving water reaches all three.'],
      init: () => ({ wet: new Set() }),
      check(lab, c) {
        // A post counts once moving water touches it, so a click in dry air adds nothing.
        const v2 = (60 * lab.TICK / lab.U) ** 2;
        for (const o of lab.obs) {
          if (c.wet.has(o)) continue;
          const r2 = (o.r + 0.8) ** 2; let touching = 0;
          for (let i = 0; i < lab.n; i++) if ((lab.x[i] - o.x) ** 2 + (lab.y[i] - o.y) ** 2 < r2 && lab.vx[i] ** 2 + lab.vy[i] ** 2 > v2) touching++;
          if (touching >= 5) c.wet.add(o);
        }
        const k = lab.obs.filter(o => c.wet.has(o)).length;
        return { p: clamp01(k / 3), note: `${Math.min(k, 3)} of 3 obstacles in the flow · ${lab.obs.length} placed` };
      },
    },
    {
      id: 'archimedes', title: 'Float one three-quarters under', scene: 'floats',
      goal: 'A float settles where the liquid it pushes aside weighs as much as it does (Archimedes). So its density against water sets how much of it rides under the surface.',
      steps: ['Pick the Float tool and choose the Density of new floats under Controls.', 'Click the pool to set a float on the water, and let it settle.', 'Find the density that rides three-quarters under the surface.'],
      // Only floats set during the experiment count, not the scene's own.
      init: lab => ({ old: new Set(lab.obs.map(o => o.id)) }),
      check(lab, c) {
        let best = null;
        for (const o of lab.obs) {
          if (o.rho == null || c.old.has(o.id)) continue;
          const a = lab.archimedes(o);
          if (a && !a.sunk && a.speed < 15 && (!best || Math.abs(a.sim - 0.75) < Math.abs(best.a.sim - 0.75))) best = { o, a };
        }
        if (!best) return { p: 0, note: lab.obs.some(o => o.rho != null && !c.old.has(o.id)) ? 'Waiting for a new float to settle afloat' : 'Set a float on the pool with the Float tool' };
        const d = Math.abs(best.a.sim - 0.75);
        return { p: d <= 0.05 ? 1 : clamp01(1 - (d - 0.05) / 0.4) * 0.95, note: `A ${best.o.rho.toFixed(2)}× float rides ${(best.a.sim * 100).toFixed(0)} % under` };
      },
    },
    {
      id: 'spread', title: 'Watch the energy spread', scene: 'dam',
      goal: 'A breaking dam packs its kinetic energy into the surge. As the surge breaks and sloshes, the energy spreads through the liquid before viscosity turns it into heat.',
      steps: ['Keep Energy map on, under Display, to see the profile on the back of the tank.', 'Let the dam break; leave the liquid alone.', 'Run until the busiest tenth of the liquid holds under 30 % of the energy.'],
      init: () => ({ max: 0 }),
      check(lab, c) {
        const k = lab.conc;
        if (!Number.isFinite(k)) return { p: c.max > 0.35 ? 0.95 : 0, note: 'The liquid is at rest; Reset to break the dam again' };
        c.max = Math.max(c.max, k);
        if (c.max < 0.35) return { p: 0, note: `Busiest tenth holds ${(k * 100).toFixed(0)} %; waiting for the surge` };
        return { p: k < 0.3 ? 1 : clamp01((c.max - k) / (c.max - 0.3)) * 0.95, note: `Busiest tenth holds ${(k * 100).toFixed(0)} %, from ${(c.max * 100).toFixed(0)} % at the surge` };
      },
    },
  ],
  waves: [
    {
      id: 'fringes', title: 'Halve the fringe spacing', scene: 'double',
      goal: 'Bright fringes behind two slits sit at sin θ = mλ/d. Doubling the frequency halves the wavelength λ = c/f and packs the fringes twice as close.',
      steps: ['Note the fringe pattern on the detector chart.', 'Raise the source frequency f to at least twice its starting value.', 'Keep play running until the new fringes reach the detector.'],
      init: () => ({}),
      check(lab) {
        const f0 = lab.presets.find(p => p.id === this.scene).params.f, r = lab.p.f / f0, s = lab.fringeSpacing(), k = s / lab.fringeTheory(f0);
        if (!Number.isFinite(s)) return { p: 0, note: `f is ${r.toFixed(2)}× the scene's ${f0} Hz; fewer than two fringes on the detector so far` };
        return { p: Math.min(clamp01((1 - k) / 0.4), clamp01(r - 1)), note: `Fringes ${s.toFixed(0)} cells apart, ${k.toFixed(2)}× the spacing at ${f0} Hz; f is ${r.toFixed(2)}× that` };
      },
    },
    {
      id: 'steer', title: 'Steer the beam', scene: 'phased',
      goal: 'A phased array delays each source a little more than the last. The wavefronts tilt and the beam swings to sin θ = Δφ λ / (2π d).',
      steps: ['Change the source phase step Δφ.', 'Swing the main beam at least 20° off the axis.', 'Keep play running until the new beam reaches the far side of the tank.'],
      init: () => ({ since: 0, key: '', p: 0 }),
      check(lab, c) {
        const st = lab.steering(), key = [lab.p.phaseStep, lab.p.f, lab.p.c].join();
        if (!st) return { p: 0, note: 'Needs two or more point sources; Reset the scene' };
        if (Math.abs(st.s) > 1) return { p: 0, note: 'No main beam at this phase step' };
        // The arc reads true only once waves of this setting have crossed the tank and filled the 1.2 s intensity average.
        if (key !== c.key) { c.key = key; c.since = lab.t; }
        const ang = lab.t - c.since < lab.Nx * 0.6 / lab.p.c + 3 ? NaN : Math.abs(lab.beamAngle());
        if (!Number.isFinite(ang)) return { p: c.p, note: 'Waiting for the beam to cross the tank' };
        // The scene opens with its beam measured near 15°, so progress counts from just past there.
        c.p = ang >= 20 ? 1 : clamp01((ang - 16) / 4);
        return { p: c.p, note: `Beam measured at ${ang.toFixed(0)}°` };
      },
    },
    {
      id: 'resonate', title: 'Find another resonance', scene: 'standing',
      goal: 'A cavity rings only when a whole number of half-wavelengths fits between the source and the wall: f_m = m c / 2D. In between, each reflection comes back out of step and the water stays nearly still.',
      steps: ['Watch the cavity ring at the scene\'s frequency.', 'Change the source frequency f until the cavity rings again, three or more times the source\'s swing, at another frequency.', 'Keep play running while it builds.'],
      init: () => ({ since: 0, key: '' }),
      check(lab, c) {
        const R = lab.resonances(); if (!R) return { p: 0, note: 'Needs the cavity; Reset the scene' };
        const f0 = lab.presets.find(p => p.id === this.scene).params.f, key = [lab.p.f, lab.p.c].join(), g = lab.cavityGain();
        if (key !== c.key) { c.key = key; c.since = lab.t; }
        // The old ringing takes several seconds to die away, so a reading counts once f has held long enough for it to.
        const other = Math.abs(lab.p.f - f0) > 0.15, near = Math.abs(R.m - Math.round(R.m)) < 0.06, held = lab.t - c.since > 8;
        if (!other) return { p: 0, note: `At the scene's ${f0} Hz; try others` };
        if (!near) return { p: 0, note: `${R.m.toFixed(2)} half-wavelengths fit at ${lab.p.f} Hz; gain ${g.toFixed(1)}×` };
        return { p: held ? clamp01(g / 3) : Math.min(0.9, clamp01(g / 3)), note: `${Math.round(R.m)} half-wavelengths fit at ${lab.p.f} Hz; gain ${g.toFixed(1)}×` };
      },
    },
    {
      id: 'beat', title: 'Halve the beat period', scene: 'beats',
      goal: 'Two sources a fifth of f apart beat every 1 / |f₁ − f₂|. Raising f raises both frequencies and their difference with them, so the beats come faster.',
      steps: ['Select the probe and read its beat period, about 2 s.', 'Raise the source frequency f until the probe times a beat period of half that or less.', 'Keep play running while the probe records a few beats.'],
      init: () => ({ since: 0, key: '' }),
      check(lab, c) {
        const q = lab.probes[0]; if (!q) return { p: 0, note: 'Needs the probe; Reset the scene' };
        const fs = lab.frequencies(), key = [lab.p.f, lab.p.c].join();
        if (fs.length !== 2) return { p: 0, note: 'Needs exactly two frequencies; Reset the scene' };
        if (key !== c.key) { c.key = key; c.since = lab.t; }
        // The probe's record holds the last 8 s, so a reading belongs to this f only once it has run that long.
        const T0 = 1 / (0.2 * lab.presets.find(p => p.id === this.scene).params.f), bp = lab.t - c.since > 8 ? lab.beatPeriod(q) : NaN;
        if (!Number.isFinite(bp)) return { p: 0, note: `Waiting for the probe to time the beats at ${lab.p.f} Hz` };
        return { p: clamp01((T0 - bp) / (T0 / 2)), note: `Beat period ${bp.toFixed(2)} s, against ${T0.toFixed(2)} s at the start` };
      },
    },
  ],
  chaos: [
    {
      id: 'diverge', title: 'Time the butterfly effect', scene: 'chaos',
      goal: 'Copies that start 10⁻⁴ rad apart separate exponentially, δ(t) ≈ δ₀ e^{λt}, until the gap is as large as the motion itself.',
      steps: ['Run the sensitive start.', 'Watch the separation chart climb in a straight line on its log scale until the copies split.'],
      init: () => ({}),
      check(lab) {
        const s = lab.sep.last(), lo = Math.log10(lab.p.delta), p = Number.isFinite(lab.divergeAt) ? 1 : Number.isFinite(s) ? clamp01((s - lo) / (-1 - lo)) : 0;
        return { p, note: Number.isFinite(lab.divergeAt) ? `Diverged at t = ${lab.divergeAt.toFixed(2)} s, λ ≈ ${lab.lyap.toFixed(2)} s⁻¹` : `log₁₀ δ = ${Number.isFinite(s) ? s.toFixed(2) : '—'}` };
      },
    },
    {
      id: 'calm', title: 'Find the predictable regime', scene: 'calm',
      goal: 'At small swings the double pendulum is nearly linear: copies that start close stay close, and the motion is a sum of two normal modes.',
      steps: ['Run the small swing for 20 simulated seconds.', 'The copies should never diverge.'],
      init: () => ({ time: 0 }),
      check(lab, c, dt) {
        if (lab.N < 2) return { p: 0, note: 'One copy has nothing to diverge from; raise Copies to 2 or more' };
        if (Number.isFinite(lab.divergeAt)) return { p: 0, note: 'The copies diverged; lower the starting angles' };
        c.time += dt; return { p: clamp01(c.time / 20), note: `Still together after ${secs(c.time)}` };
      },
    },
    {
      id: 'island', title: 'Land on an island', scene: 'section',
      goal: 'At one energy the Poincaré section holds both kinds of motion: islands, where a copy\'s dots trace a closed curve and nearby starts stay nearby, and the chaotic sea around them.',
      steps: ['Watch the fan fill the section: closed curves are islands, scattered dots the sea.', 'Click the centre of the section, the lower arm straight down and still: the middle of the largest island. Every copy starts there, a hair apart.', 'Let the gate count 30 passes with the copies still together.'],
      init: () => ({}),
      check(lab) {
        const p = lab.p;
        if (p.fan || !p.spinAt) return { p: 0, note: 'Click the section to start the copies from a point on it' };
        if (lab.N < 2) return { p: 0, note: 'One copy has nothing to stay beside; raise Copies to 2 or more' };
        if (Number.isFinite(lab.divergeAt)) return { p: 0, note: `The copies parted at t = ${secs(lab.divergeAt)}: that point is in the sea; try nearer an island's middle` };
        return { p: clamp01(lab.gatePasses / 30), note: `${lab.gatePasses} passes, the copies still together` };
      },
    },
    {
      id: 'timemode', title: 'Time the fast mode', scene: 'mode',
      goal: 'A small swing has two normal modes. With equal arms and masses the slow one swings the arms together, θ₂ = √2 θ₁, and the fast one against each other, θ₂ = −√2 θ₁, at T₊ = 2π / √((2 + √2) g). Both periods hold only as the swing shrinks, and the fast mode, its arms bent against each other, stretches first: at θ₁ = 10° it runs 5 % long.',
      steps: ['Set the start angle θ₁ to 3°.', 'Set θ₂ to −4.2°, against the upper arm: θ₂ = −√2 θ₁.', 'Let the gate time four passes: the period must match T₊ within 1 %.'],
      init: () => ({}),
      check(lab) {
        const G = lab.gatePeriod(), [, fast] = lab.modes().map(w => 2 * Math.PI / w), { theta1: a, theta2: b } = lab.p;
        if (lab.p.damp > 0) return { p: 0, note: 'Set Damping to 0: a damped swing slows' };
        if (a * b >= 0) return { p: 0, note: 'Arms together swing in the slow mode; turn θ₂ against θ₁' };
        // Off the mode's shape the slow mode mixes in, and the passes beat.
        if (Math.abs(b / a + Math.SQRT2) > 0.15) return { p: 0, note: `θ₂ is ${(b / a).toFixed(2)} times θ₁; the fast mode needs −1.41 times` };
        if (!G || G.n < 4) return { p: 0.5 * (G ? G.n : 0) / 4, note: 'The gate is timing the swing' };
        const off = G.mean / fast - 1, ms = s => `${s.toFixed(3)} s`;
        if (Math.abs(off) <= 0.01) return { p: 1, note: `${ms(G.mean)} a swing against T₊ = ${ms(fast)}: ${(Math.abs(off) * 100).toFixed(1)} % off` };
        return { p: 0.5, note: `${ms(G.mean)} a swing, ${(off * 100).toFixed(1)} % longer than T₊ = ${ms(fast)}: the fast mode stretches with the swing; start smaller` };
      },
    },
  ],
  cloth: [
    {
      id: 'stretch', title: 'Stretch without tearing', scene: 'hammock',
      goal: 'Each link breaks past its tear stretch. Below that the cloth is elastic: pull it hard and let go, and it springs back.',
      steps: ['Pick the Grab tool.', 'Pull the hammock until some link stretches 40% past its rest length.', 'Do not tear a single link.'],
      init: lab => ({ base: lab.L - lab.aliveCount, best: 0 }),
      check(lab, c) {
        if (lab.L - lab.aliveCount > c.base) return { p: 0, note: 'A link tore; Reset to try again' };
        // The hammock's own weight stretches it too, so only a pull counts.
        if (lab.grab) c.best = Math.max(c.best, lab.maxStretch);
        return { p: clamp01(c.best / 0.4), note: lab.grab || c.best ? `Peak stretch while pulling ${(c.best * 100).toFixed(0)}%` : 'Grab the cloth and pull' };
      },
    },
    {
      id: 'tear', title: 'Tear the curtain apart', scene: 'curtain',
      goal: 'Tearing concentrates stress: once one link breaks, its neighbours carry the load and the rip runs along the cloth.',
      steps: ['Cut or pull the curtain.', 'Break at least 15% of all its links.'],
      init: lab => ({ base: lab.L - lab.aliveCount }),
      check(lab, c) { const k = lab.L - lab.aliveCount - c.base, f = lab.L ? k / lab.L : 0; return { p: clamp01(f / 0.15), note: `${(f * 100).toFixed(1)}% of links broken` }; },
    },
    {
      id: 'weigh', title: 'Weigh a weight by its pins', scene: 'chain',
      goal: 'At rest, the links from the pins hold up everything below them, so their pull is the weight they carry. The lab reads each link\'s pull from the solver, so the chain itself weighs the weight you hang on it.',
      steps: ['Pick the Weight tool and hang 200 g from the middle of the chain: set Weight, under Weights, then click a point near the bottom.', 'Let the chain come to rest, a V with a weight at its point.', 'The pins must pull up the chain and the weight together within 1 %.'],
      init: () => ({}),
      check(lab) {
        const k = lab.weights(), g0 = k ? Math.max(...Array.from({ length: lab.n }, (_, i) => lab.hungG(i))) : 0;
        if (!k) return { p: 0, note: 'Hang a weight with the Weight tool' };
        if (g0 < 200) return { p: 0.2, note: `The heaviest weight is ${g0} g; hang 200 g or more` };
        const why = lab.weighable(); if (why) return { p: 0.5, note: why };
        const W = lab.hungN(), P = lab.pinPullN(), off = Math.abs(P / W - 1);
        return { p: off <= 0.01 ? 1 : 0.7, note: `The pins pull ${lab.fmtN(P)} against ${lab.fmtN(W)} hung: ${(off * 100).toFixed(2)} % apart` };
      },
    },
  ],
  fields: [
    {
      id: 'zero', title: 'Find a point of zero field', scene: 'quad',
      goal: 'Between four alternating charges the fields cancel at the centre. The potential there is flat, so no field line passes through it.',
      steps: ['Pick the Probe tool.', 'Drag the field meter until |E| falls below 2% of its starting reading.'],
      init: lab => { lab.probe = { x: lab.w * 0.25, y: lab.h * 0.3 }; lab.probeRead(); return { e0: Math.max(lab.probeVal.E, lab.K() / 2e4), built: lab.built }; },
      check(lab, c) {
        // A Reset at t = 0 rebuilds the scene without moving the clock, and the scene puts the probe on the very point being sought.
        if (lab.built !== c.built) Object.assign(c, this.init(lab));
        if (lab.charges.length < 4) return { p: 0, note: 'The four charges are gone; Reset the scene' };
        if (!lab.probeVal) return { p: 0, note: 'Place the probe' };
        const f = lab.probeVal.E / c.e0; return { p: f < 0.02 ? 1 : clamp01(0.95 * (1 - f)), note: `|E| at ${(f * 100).toFixed(1)}% of the start` };
      },
    },
    {
      id: 'period', title: 'One period for every speed', scene: 'cyclotron',
      goal: 'In a uniform magnetic field every particle circles in the same time T = 2πm/|q|B, however fast it goes. Faster particles only draw bigger circles.',
      steps: ['Watch the five particles for two cyclotron periods.', 'Each returns to its start together with the others, and no speed changes.'],
      init(lab) {
        const orbits = new Map(); let w = 0;
        for (let i = 0; i < lab.n; i++) { w = lab.qm[i] * lab.p.B; orbits.set(lab.pid[i], { x: lab.x[i], y: lab.y[i], rx: -lab.vy[i] / w, ry: lab.vx[i] / w, v: Math.hypot(lab.vx[i], lab.vy[i]), w }); }
        return { orbits, time: 0, T: TAU / Math.abs(w), key: fieldKey(lab) };
      },
      check(lab, c, dt) {
        if (fieldKey(lab) !== c.key) Object.assign(c, this.init(lab)); else c.time += dt;
        if (!Number.isFinite(c.T)) return { p: 0, note: 'Turn the magnetic field back on' };
        // The return error, sampled at any moment: how far each particle sits from the start point carried round a circle of period T.
        let worst = 0, off = 0, miss = 0, k = 0;
        for (let i = 0; i < lab.n; i++) {
          const s = c.orbits.get(lab.pid[i]); if (!s) continue;
          const a = s.w * c.time, ca = Math.cos(a), sa = Math.sin(a), d = Math.hypot(lab.x[i] - (s.x - s.rx + ca * s.rx + sa * s.ry), lab.y[i] - (s.y - s.ry - sa * s.rx + ca * s.ry));
          worst = Math.max(worst, Math.abs(Math.hypot(lab.vx[i], lab.vy[i]) / s.v - 1)); off = Math.max(off, d); miss = Math.max(miss, d / Math.hypot(s.rx, s.ry)); k++;
        }
        if (k < 2) return { p: 0, note: 'Needs at least two of the particles; Reset the scene' };
        return { p: clamp01(c.time / (2 * c.T)) * (worst < 0.01 && miss < 0.02 ? 1 : 0.9), note: `${(c.time / c.T).toFixed(2)} periods of ${c.T.toFixed(2)} s · return error ${fmtQ(lab, 'len', off)} · speeds steady to ${(worst * 100).toFixed(3)}%` };
      },
    },
    {
      id: 'drift', title: 'Same drift for every charge', scene: 'exb',
      goal: 'In crossed fields every particle drifts at E/B in the direction of E × B. Positive and negative charges circle opposite ways but travel together.',
      steps: ['Run the crossed-field scene for two cyclotron periods.', 'Compare how far the amber and cyan particles have moved sideways.'],
      init(lab) {
        const x = new Map(); let w = 0;
        for (let i = 0; i < lab.n; i++) { w = lab.qm[i] * lab.p.B; x.set(lab.pid[i], [lab.x[i] + lab.vy[i] / w, lab.qm[i]]); }
        return { x, time: 0, T: TAU / Math.abs(w), vd: lab.p.E0 / lab.p.B, key: fieldKey(lab) };
      },
      check(lab, c, dt) {
        if (fieldKey(lab) !== c.key) Object.assign(c, this.init(lab)); else c.time += dt;
        if (!Number.isFinite(c.T)) return { p: 0, note: 'Turn the magnetic field back on' };
        if (!c.vd) return { p: 0, note: 'With E₀ = 0 nothing drifts; turn the electric field back on' };
        // Each particle's guiding centre, x + vy/ω, drifts without the cycloid's wobble, so this holds between whole periods too.
        const sum = { 1: [0, 0], '-1': [0, 0] };
        for (let i = 0; i < lab.n; i++) { const s = c.x.get(lab.pid[i]); if (s) { const k = s[1] > 0 ? 1 : '-1'; sum[k][0] += lab.x[i] + lab.vy[i] / (s[1] * lab.p.B) - s[0]; sum[k][1]++; } }
        const pos = sum[1][1] ? sum[1][0] / sum[1][1] : NaN, neg = sum['-1'][1] ? sum['-1'][0] / sum['-1'][1] : NaN, want = c.vd * c.time;
        if (!Number.isFinite(pos) || !Number.isFinite(neg)) return { p: 0, note: 'Needs particles of both signs; Reset the scene' };
        const miss = Math.max(Math.abs(pos - want), Math.abs(neg - want));
        return { p: clamp01(c.time / (2 * c.T)) * (miss < Math.max(2, 0.03 * Math.abs(want)) ? 1 : 0.9), note: `Moved: + ${fmtQ(lab, 'len', pos)} · − ${fmtQ(lab, 'len', neg)} · E/B × t = ${fmtQ(lab, 'len', want)}` };
      },
    },
    {
      id: 'roads', title: 'Two roads, one answer', scene: 'dipole',
      goal: 'The field summed along a path from A to B, ∫E·dl, is the fall in potential V(A) − V(B), whichever way the path goes. That is what makes it an electrostatic field.',
      steps: ['Pick the Path tool (A) and drag a path from one point to another.', 'Start a second path on the first one\'s A and end it on its B, by a way at least a fifth longer.', 'Compare the two sums.'],
      init: lab => ({ from: lab.pathDone, built: lab.built }),
      check(lab, c) {
        if (lab.built !== c.built) Object.assign(c, this.init(lab));
        // Paths finished since the start, open and clear of any selector edge.
        const R = lab.pathLog.filter(r => r.seq > c.from && !r.closed && !r.cross);
        if (!R.length) return { p: 0, note: 'Drag a path with the Path tool (A)' };
        for (let i = R.length - 1; i > 0; i--) for (let j = i - 1; j >= 0; j--) {
          const a = R[j], b = R[i];
          if (Math.hypot(a.ax - b.ax, a.ay - b.ay) > 0.5 || Math.hypot(a.bx - b.bx, a.by - b.by) > 0.5) continue;
          if (Math.max(a.len, b.len) < 1.2 * Math.min(a.len, b.len)) return { p: 0.6, note: 'Same ends: now go a longer way round, at least a fifth longer' };
          const off = Math.abs(a.I - b.I) / Math.max(a.gross, b.gross, 1e-12);
          return { p: off < 1e-3 ? 1 : 0.8, note: `Two roads, ${fmtQ(lab, 'len', a.len)} and ${fmtQ(lab, 'len', b.len)}: ∫E·dl ${fmtSI(a.I)} and ${fmtSI(b.I)} · V(A) − V(B) ${fmtSI(b.dV)}` };
        }
        return { p: 0.35, note: 'Now start a path on the last one\'s A and end it on its B: the ends snap together' };
      },
    },
    {
      id: 'halve', title: 'Halve the gap', scene: 'plate',
      goal: 'A grounded plate pulls a charge as a charge of the opposite sign would, standing as far behind the plate as the charge is in front. Halve the gap and that image is half as far away, so its pull grows four times.',
      steps: ['Pick the Move tool (G).', 'Drag the charge, or the plate, until the charge stands half as far from the plate as at the start.', 'Read the image\'s field at the charge.'],
      init(lab) {
        const q = lab.charges[0];
        return q && lab.plate ? { d0: lab.plate.x - q.x, f0: lab.imageField(q), built: lab.built } : { d0: NaN, f0: NaN, built: lab.built };
      },
      check(lab, c) {
        if (lab.built !== c.built) Object.assign(c, this.init(lab));
        if (!lab.plate || lab.charges.length !== 1 || !Number.isFinite(c.d0)) return { p: 0, note: 'Needs the plate and its one charge; Reset the scene' };
        const q = lab.charges[0], d = lab.plate.x - q.x, r = d / c.d0, grow = lab.imageField(q) / c.f0, want = (c.d0 / d) ** 2;
        const near = Math.abs(r - 0.5) < 0.03, fits = Math.abs(grow / want - 1) < 0.02;
        return { p: near && fits ? 1 : clamp01(0.9 * (1 - r) / 0.5), note: `Gap ${fmtQ(lab, 'len', d)} of ${fmtQ(lab, 'len', c.d0)} · the image's field ×${grow.toFixed(2)}, (d₀/d)² = ${want.toFixed(2)}` };
      },
    },
  ],
};
