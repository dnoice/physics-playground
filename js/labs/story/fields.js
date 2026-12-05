/*
✒ Metadata
    - Title: Fields Narrator (digiSpace Edition - v2.30)
    - File Name: fields.js
    - Relative Path: js/labs/story/fields.js
    - Artifact Type: javascript
    - Version: 2.30.0
    - Date: 12/04/2026
    - Update: Friday, December 4, 2026
    - Author: Dennis 'dendogg' Smaltz
    - A.I. Acknowledgement: Anthropic - Claude Opus 5.5
    - Signature: ︻デ═─── ✦ ✦ ✦ | Aim Twice, Shoot Once!

✒ Changelog:
    - 2.30.0 (12/04/2026) [dendogg + Anthropic - Claude Opus 5.5] — Moments
      for the path, the loop and two roads to the same ends, the grounded
      plate's image and the spectrometer's lines, each with math rows.
    - 2.27.0 (12/04/2026) [dendogg + Anthropic - Claude Fable 5.2] — On
      Dennis's call for math that is easier to scan: the gyroradius, the
      drift speed and the other formulas leave the prose for math rows.
    - 2.19.0 (11/17/2026) [dendogg + Anthropic - Claude Opus 5.5] — On
      Dennis's call for one way to select: Show me selects a particle through
      the lab's select().
    Earlier entries: see CHANGELOG.md

✒ Description:
    Mixed into the Fields lab by the registry: narrate(N) follows the test
    particles four times a second and tells the Story what the Lorentz
    force does to them, measured against the textbook formula.

✒ Key Features:
    - A full turn of a particle's velocity timed against the cyclotron
      period, and, over that turn, the guiding centre's drift against E/B
      or the grad-B formula.
    - Particles bound to a charge (energy below the escape level), falling
      into one, or leaving the bench; the beam's exit angle between the
      plates against a uniform field's.
    - Each drawn path's ∫E·dl beside V(A) − V(B); a loop's sum of nothing;
      two roads between the same ends; the grounded plate's image; the
      spectrometer's two lines against 2v/(q/m)B.

✒ Other Important Information:
    - Dependencies: none beyond the modules it imports
    - Compatible platforms: Evergreen browsers with ES modules, import maps
      and container queries (Chrome and Edge 105+, Firefox 110+, Safari
      16.4+)
    - At most 24 particles are timed; records persist between looks.
---------
*/
import { fmtQ, sig } from '../../core/units.js';
import { TAU, fmtSI } from '../../core/util.js';

let S = null;
const secs = t => `${sig(t, 3)} s`;
const spd = (L, v) => fmtQ(L, 'speed', v, { prefix: true });
const pc = x => `${sig(x * 100, 2)} %`;
const TRACK = 24;
const choose = (L, pid) => ({ label: `Select particle ${pid}`, can: () => L.indexOf(pid) >= 0, run() { L.select(pid); } });

function start(L, t) { S = { t0: t, t, look: 0, recs: new Map(), absorbed: L.absorbed, escaped: L.escaped, periods: [], same: false, drifted: false, bent: false, hits: [], pathSeen: L.pathDone, loopTold: false, roadsTold: false, image: false, spectro: false }; }
const len = (L, d) => fmtQ(L, 'len', d, { prefix: true });
const showPath = L => ({ label: 'Select the path', can: () => !!L.path, run() { L.select('path'); } });
/* A particle's record: its velocity in the frame drifting at E/B (so a cycloid from rest still turns evenly), where
   it began its turn, and what has been told about it. */
function rec(L, i, t, vE) {
  const pid = L.pid[i];
  let r = S.recs.get(pid);
  if (!r && S.recs.size < TRACK) { r = { pid, ux: L.vx[i] - vE, uy: L.vy[i], x0: L.x[i], y0: L.y[i], t0: t, turn: 0, done: false, trapped: false, lx: L.x[i], ly: L.y[i], speed: Math.hypot(L.vx[i] - vE, L.vy[i]), q: L.qm[i], seen: 0, ys: 0, yn: 0 }; S.recs.set(pid, r); }
  return r;
}

export const fieldsStory = {
  storyHint: 'Launch particles, place charges or switch on a magnetic field: gyrations, drifts, trapped orbits and the beam\'s bend are timed and measured here against the formulas.',
  narrate(N) {
    const L = this, t = N.t;
    if (N.fresh || !S) start(L, t);
    const dt = t - S.t; S.t = t; S.look++;
    // In the spectrometer E0 acts only between the selector's plates, so its ions are not timed as gyrations.
    const B0 = L.p.B, E0 = L.p.E0, pure = !L.charges.length && !L.vsel, vE = pure && B0 !== 0 ? E0 / B0 : 0;
    for (let i = 0; i < L.n; i++) {
      const r = rec(L, i, t, vE); if (!r) continue;
      r.seen++; r.look = S.look;
      const vx = L.vx[i], vy = L.vy[i], q = L.qm[i], ux = vx - vE, uy = vy;

      // 1. Gyration: one full turn of the velocity (in the frame drifting at E/B), timed against 2πm/|q|B, and the
      //    circle's drift over that turn, from where the particle was when the turn began and ended.
      // The field at the circle's centre, the mean height over the turn so far, sets the period it should keep.
      if (!r.done) { r.ys += L.y[i]; r.yn++; }
      const Bc = L.Bz(r.ys / r.yn), w = Math.abs(q * Bc);
      if (pure && B0 !== 0 && !r.done && w * dt < 2.4 && Math.hypot(ux, uy) > 1) {
        const d = Math.atan2(r.ux * uy - r.uy * ux, r.ux * ux + r.uy * uy);
        r.turn += Math.abs(d);
        if (r.turn >= TAU && Math.abs(d) > 0) {
          r.done = true;
          const back = (r.turn - TAU) / Math.abs(d) * dt, T = t - back - r.t0, th = TAU / w;
          const dx = L.x[i] - vx * back - r.x0, dy = L.y[i] - vy * back - r.y0, vd = Math.hypot(dx, dy) / T;
          S.periods.push(r.speed);
          N.add({ kind: 'gyration', group: 'gyrations', show: choose(L, r.pid), title: `Particle ${r.pid} went once round in ${secs(T)}`,
            body: `Its velocity turned through a full circle in <b>${secs(T)}</b>. The magnetic force always pushes at right angles to the motion, so it bends the path into a circle without changing the speed, and the time round depends only on the charge, the mass and the field: theory and the measured turn are ${pc(Math.abs(T / th - 1))} apart.`,
            math: [['F = qv × B', null, 'the magnetic force'], ['T = 2πm/|q|B', secs(th), `for q/m = ${q.toFixed(2)} in ${Math.abs(Bc).toFixed(2)} T`], ['', secs(T), 'measured'], ['r = v/ω', fmtQ(L, 'len', r.speed / w, { prefix: true }), 'the circle\'s radius']] });
          // The drift across a turn: the circle's centre moving, set beside E/B or the grad-B formula.
          if (!S.drifted && vd > 0.5) {
            if (E0 !== 0 && L.p.gradB === 0) {
              const th2 = Math.abs(E0 / B0);
              S.drifted = true;
              N.add({ kind: 'drift', key: 'drift|exb', tone: 'key', show: choose(L, r.pid), title: 'Crossed fields: the circles drift sideways',
                body: `Over that turn the circle's centre moved <b>${spd(L, vd)}</b> ${dx > 0 ? 'to the right' : 'to the left'}, along E × B. On the half of each circle where it moves with the electric push it speeds up and its curve widens; against it, it slows and tightens, so the circles walk sideways, ${pc(Math.abs(vd / th2 - 1))} from the speed theory gives. Charge, mass and speed all drop out: every particle drifts the same way at the same speed.`,
                math: [['E/B', spd(L, th2), 'the drift, along E × B'], ['', spd(L, vd), 'measured over that turn']] });
            } else if (E0 === 0 && L.p.gradB > 0) {
              const g = L.p.gradB * B0 / (L.h / 2), v2 = r.speed * r.speed, th2 = v2 / (2 * Math.abs(q * Bc)) * Math.abs(g / Bc), off = Math.abs(vd / th2 - 1);
              const span = Math.abs(g) * r.speed / w / Math.abs(Bc);
              S.drifted = true;
              N.add({ kind: 'drift', key: 'drift|gradb', tone: 'key', show: choose(L, r.pid), title: 'A stronger field below: the circles drift',
                body: `Over that turn the circle's centre moved <b>${spd(L, vd)}</b> ${dx > 0 ? 'to the right' : 'to the left'}. B grows down the screen, so each circle is tighter on its lower side than its upper, and the loop does not close: the gradient drift, which theory gives ${off < 0.15 ? `within ${pc(off)}` : `${pc(off)} apart, because its formula assumes the field barely changes across one circle, and here it changes by ±${pc(span)}`}. Its direction depends on the sign of the charge, so positive and negative particles drift apart: that separation is how currents arise in the Earth's radiation belts.`,
                math: [['v = (v⊥²/2ω)(∇B/B)', spd(L, th2), 'the gradient drift'], ['', spd(L, vd), 'measured over that turn']] });
            }
          }
        }
      }
      r.ux = ux; r.uy = uy;

      // 2. Trapped by a charge: total energy below the level needed to reach far away, with no field to carry it off.
      if (!r.trapped && B0 === 0 && E0 === 0 && L.charges.length && r.seen > 2) {
        const en = L.energyOf(i);
        if (en.et < 0) {
          r.trapped = true;
          let best = null, bd = Infinity; for (const c of L.charges) { const dd = Math.hypot(c.x - L.x[i], c.y - L.y[i]); if (c.q * q < 0 && dd < bd) { bd = dd; best = c; } }
          N.add({ kind: 'trapped', group: 'trapped particles', show: choose(L, r.pid), title: `Particle ${r.pid} is trapped`,
            body: `Its energy per kilogram is below zero, the level it would need to get far away from every charge, so it cannot leave${best ? ` the ${best.q > 0 ? '+' : '−'}${Math.abs(best.q)} charge` : ''}: an inverse-square attraction holds it on an orbit, the electrical twin of a planet's.`,
            math: [['½v² + (q/m)V', fmtSI(en.et), 'its energy per kilogram; it is free at 0 or above']] });
        }
      }
      r.lx = L.x[i]; r.ly = L.y[i];
    }

    // 3. A gyration's period does not depend on speed: told once three particles at different speeds have been timed.
    if (!S.same && S.periods.length >= 3) {
      let lo = Infinity, hi = 0; for (const v of S.periods) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
      if (hi > 1.4 * lo) {
        S.same = true;
        N.add({ kind: 'gyration', key: 'isochronous', tone: 'key', title: 'Fast or slow, the same time round',
          body: `Particles from ${spd(L, lo)} to ${spd(L, hi)} each took the same time to go round: a faster one runs a wider circle at the same angular rate. That independence is what lets a cyclotron accelerate particles with a fixed-frequency voltage: they stay in step however fast they get.`,
          math: [['ω = |q|B/m', null, 'the angular rate, with no speed in it'], ['r = v/ω', null, 'the radius, wider for a faster particle']] });
      }
    }

    // 4. Falling into a charge, or leaving the bench: the particles that are gone. Each one told uses up one of the
    //    lab's new absorbed or escaped counts, so one erased by hand, or cleared, which raised neither, goes without
    //    a word, and its record with it, so the next particles are timed in its place.
    let absorbed = L.absorbed - S.absorbed, escaped = L.escaped - S.escaped;
    for (const [pid, r] of S.recs) {
      if (r.look === S.look) continue;
      S.recs.delete(pid);
      if (absorbed > 0 || escaped > 0) {
        let best = null, bd = Infinity; for (const c of L.charges) { const dd = Math.hypot(c.x - r.lx, c.y - r.ly); if (c.q * r.q < 0 && dd < bd) { bd = dd; best = c; } }
        const fell = absorbed > 0 && best && bd < L.chargeR(best) * 3;
        if (fell) absorbed--; else if (escaped > 0) escaped--; else continue;
        if (fell && L.presetId === 'plates' && L.p.beam) { if (S.hits.length < 3) S.hits.push(r.lx); }
        else if (fell) N.add({ kind: 'absorbed', group: 'particles absorbed', title: `Particle ${pid} fell into a charge`,
          body: `It was ${r.q > 0 ? 'positive' : 'negative'}, and the ${best.q > 0 ? '+' : '−'}${Math.abs(best.q)} charge pulled it in: opposite charges attract, with a force growing as 1/r² as they close. A particle aimed slightly to one side would have swung round it instead.` });
        else N.add({ kind: 'escape', group: 'particles gone', title: `Particle ${pid} left the bench`,
          body: `It crossed the edge of the bench and was taken out of the run.${B0 !== 0 ? ' A magnetic field can bend a path into a circle but never stop it, so a particle whose circle is wider than the bench runs off it.' : ' With nothing to turn it back, it simply kept going.'}` });
      }
    }
    S.absorbed = L.absorbed; S.escaped = L.escaped;

    // 5. Between the plates: the beam is pulled into the plate of opposite sign, as a ball thrown sideways falls to the
    //    floor. How far in it lands, set beside a uniform field's projectile: across the gap at (q/m)E, along at v₀.
    if (L.presetId === 'plates' && L.p.beam && !S.bent && S.hits.length >= 3 && L.probeVal && L.charges.length) {
      let x0 = Infinity, ytop = Infinity, ybot = -Infinity; for (const c of L.charges) { x0 = Math.min(x0, c.x); ytop = Math.min(ytop, c.y); ybot = Math.max(ybot, c.y); }
      const run = S.hits.reduce((s, x) => s + x, 0) / S.hits.length - x0, gap = (ybot - ytop) / 2, a = L.p.qm * L.probeVal.E, v0 = L.p.v0, land = v0 * Math.sqrt(2 * gap / a);
      S.bent = true;
      N.add({ kind: 'deflect', key: 'deflect', title: 'The beam falls into the plate',
        body: `The ${L.p.sign > 0 ? 'positive' : 'negative'} particles, fired along the middle at ${spd(L, v0)}, are pulled sideways by the field between the plates and strike the ${L.p.sign > 0 ? 'negative' : 'positive'} row about <b>${fmtQ(L, 'len', Math.max(0, run), { prefix: true })}</b> past its start. A ball thrown sideways falls to the floor the same way: in a uniform field of the strength at the centre, crossing the half-gap of ${fmtQ(L, 'len', gap, { prefix: true })} takes long enough to run <b>${fmtQ(L, 'len', land, { prefix: true })}</b>. ${run < land ? 'They land sooner, as the field of the rows already bends them before the plates begin.' : 'They land later, as the field of rows of charges is weaker than a solid plate\'s.'} A faster beam, or a weaker field, would carry them through.`,
        math: [['t = √(2d/a)', null, 'the time to fall the half-gap d'], ['v₀√(2d/a)', fmtQ(L, 'len', land, { prefix: true }), 'the run in that time, in a uniform field'], ['', fmtQ(L, 'len', Math.max(0, run), { prefix: true }), 'where they strike']] });
    }
    // 5b. Should the beam get through, the bend it leaves with.
    if (L.presetId === 'plates' && L.p.beam && !S.bent && L.probeVal && L.charges.length) {
      let x1 = 0, x0 = Infinity; for (const c of L.charges) { x1 = Math.max(x1, c.x); x0 = Math.min(x0, c.x); }
      // The particle that has got furthest between the plates, a quarter of their length in at least.
      let far = -1;
      for (let i = 0; i < L.n; i++) if (L.x[i] > x0 + 0.25 * (x1 - x0) && L.x[i] < x1 && (far < 0 || L.x[i] > L.x[far])) far = i;
      if (far >= 0) {
        const i = far, ang = Math.atan2(L.vy[i], L.vx[i]), v0 = L.p.v0, E = L.probeVal.E, run = L.x[i] - x0, th = Math.atan(Math.abs(L.qm[i]) * E * run / (v0 * v0));
        const deg = a => `${(Math.abs(a) * 180 / Math.PI).toFixed(1)}°`;
        S.bent = true;
        N.add({ kind: 'deflect', key: 'deflect', show: choose(L, L.pid[i]), title: `The beam bends ${deg(ang)} between the plates`,
          body: `Each particle enters the plates at ${spd(L, v0)} and feels a steady sideways push from the field between them, so its path bends into a parabola, as a ball thrown sideways falls. ${fmtQ(L, 'len', run, { prefix: true })} in, it is heading <b>${deg(ang)}</b> off its first line, toward the plate of opposite sign. A uniform field of the strength at the centre, acting over that run, gives <b>${deg(th)}</b>; the rows of charges make a field that ${Math.abs(ang) < th * 0.9 ? 'is weaker near their ends' : 'is close to uniform'}${Math.abs(ang) > th * 1.1 ? ', and stronger close to each row of charges, where the beam now runs' : ''}.`,
          math: [['θ = atan((q/m)EL/v²)', deg(th), 'a uniform field over that run'], ['', deg(ang), 'measured']] });
      }
    }

    // 6. Paths: each one finished, its sum beside the fall in potential; a loop, and two roads between the same ends,
    //    are told once as moments of their own.
    for (const r of L.pathLog) {
      if (r.seq <= S.pathSeen) continue;
      S.pathSeen = r.seq;
      const off = Math.abs(r.I - (r.closed ? 0 : r.dV)) / Math.max(r.gross, 1e-12), gap = off.toExponential(1);
      if (r.cross) {
        N.add({ kind: 'path', group: 'paths drawn', show: showPath(L), title: 'A path across the selector\'s edge',
          body: `This path crosses an edge of the velocity selector, where its ideal field stops dead. No potential can do that, so the field summed along the path, <b>${fmtSI(r.I)}</b>, need not match the fall in potential. Real plates have a fringe field round their ends that makes the two agree.`,
          math: [['∫E·dl', fmtSI(r.I), 'along the path'], ['V(A) − V(B)', r.closed ? '0' : fmtSI(r.dV), 'the fall between its ends']] });
        continue;
      }
      if (r.closed) {
        const first = !S.loopTold; S.loopTold = true;
        N.add({ kind: 'loop', ...(first ? { key: 'loop', tone: 'key' } : { group: 'loops drawn' }), show: showPath(L), title: 'Round a loop, the field adds to nothing',
          body: `Carried round this loop of ${len(L, r.len)}, a charge is pushed along some stretches and held back on others, ${fmtSI(r.gross)} of push and pull in all, and they cancel: the field summed round the loop is <b>${fmtSI(r.I)}</b>. An electrostatic field does no work round a closed path, which is what lets it have a potential at all.`,
          math: [['∮E·dl', fmtSI(r.I), 'round the loop'], ['∮|E·dl|', fmtSI(r.gross), 'every step counted as positive'], ['', gap, 'their ratio']] });
        continue;
      }
      const twin = L.pathLog.find(o => o !== r && !o.closed && !o.cross && Math.hypot(o.ax - r.ax, o.ay - r.ay) < 0.5 && Math.hypot(o.bx - r.bx, o.by - r.by) < 0.5 && Math.max(o.len, r.len) > 1.2 * Math.min(o.len, r.len));
      if (twin && !S.roadsTold) {
        S.roadsTold = true;
        N.add({ kind: 'path', key: 'roads', tone: 'key', show: showPath(L), title: 'Two roads, one answer',
          body: `Two paths from the same A to the same B, one ${len(L, twin.len)} long and one ${len(L, r.len)}, and the field summed along each comes to the same: <b>${fmtSI(twin.I)}</b> and <b>${fmtSI(r.I)}</b>, the fall in potential between the ends. The work the field does on a charge depends only on where it starts and ends, not on the way it goes.`,
          math: [['∫E·dl', fmtSI(twin.I), 'the first road'], ['∫E·dl', fmtSI(r.I), 'the second road'], ['V(A) − V(B)', fmtSI(r.dV), 'the fall between the ends']] });
        continue;
      }
      N.add({ kind: 'path', group: 'paths drawn', show: showPath(L), title: `A path ${len(L, r.len)} long`,
        body: `Summed step by step along the path from A to B, the field comes to <b>${fmtSI(r.I)}</b>, and the potential falls by <b>${fmtSI(r.dV)}</b> from A to B: the two agree to ${gap} of the ${fmtSI(r.gross)} of push and pull along the way. Draw another path between the same two ends, by a longer way round, and it will come to the same.`,
        math: [['∫E·dl', fmtSI(r.I), 'along the path'], ['V(A) − V(B)', fmtSI(r.dV), 'the fall from A to B'], ['', gap, 'apart, as a share of ∫|E·dl|']] });
    }

    // 7. The grounded plate: once it has run a moment with its one charge, the field meeting it square and the image.
    if (L.plate && !S.image && L.charges.length === 1 && t - S.t0 > 0.5) {
      S.image = true;
      const c = L.charges[0], xp = L.plate.x, d = xp - c.x, K = L.K(), q = Math.abs(c.q), e = [0, 0];
      let worst = 0;
      for (let y = 4; y < L.h; y += 8) { L.E(xp - 1e-6, y, e); const m = Math.hypot(e[0], e[1]); if (m > 1e-9 * K) worst = Math.max(worst, Math.atan2(Math.abs(e[1]), Math.abs(e[0])) * 180 / Math.PI); }
      L.E(xp - 1e-6, c.y, e);
      const Ep = Math.hypot(e[0], e[1]), th = 2 * K * q / (d * d), Ei = L.imageField(c);
      N.add({ kind: 'image', key: 'image', tone: 'key', title: 'The plate answers with an image',
        body: `The grounded plate holds itself at V = 0, so the field cannot run along its face: all along it the field meets the plate within <b>${worst < 1e-3 ? '0.001°' : `${worst.toPrecision(2)}°`}</b> of square. A charge reversed and standing ${len(L, d)} behind the plate, as far as the real one stands in front, gives exactly that, so in front of the plate the field is the two together. Opposite the charge they add to twice a lone charge's field, ${pc(Math.abs(Ep / th - 1))} from 2kq/d², and the plate pulls the charge as its image would, from ${len(L, 2 * d)} away.`,
        math: [['E⊥ = 2kq/d²', fmtSI(th), 'at the plate opposite the charge'], ['', fmtSI(Ep), 'measured'], ['E = kq/(2d)²', fmtSI(K * q / (4 * d * d)), 'the image\'s field at the charge'], ['', fmtSI(Ei), 'measured']] });
    }

    // 8. The spectrometer: once two ions of each kind have landed, the speed the selector passed and the two lines.
    if (L.vsel && !S.spectro) {
      const R = L.detLines().filter(r => r.n >= 2), B = Math.abs(L.p.B);
      if (R.length >= 2 && B && L.p.E0) {
        S.spectro = true;
        const v = Math.abs(L.p.E0 / B), D = r => 2 * v / (r.qm * B), off = Math.max(Math.abs(R[0].d / D(R[0]) - 1), Math.abs(R[1].d / D(R[1]) - 1));
        N.add({ kind: 'spectro', key: 'spectro', tone: 'key', title: 'The magnet sorts the ions by charge-to-mass',
          body: `Of the ions fired at three speeds, only those at ${spd(L, v)}, where the electric push and the magnetic push cancel, came through the slit; ${L.selStruck} others were bent into the selector's plates. Past the slit each turned through half a circle onto the detector: ions of q/m ${R[0].qm} at <b>${len(L, R[0].d)}</b> from the slit, ions of q/m ${R[1].qm} at <b>${len(L, R[1].d)}</b>. The circle's radius mv/|q|B grows with the mass, so the heavier ions land further out, each line within ${pc(off)} of where the formula puts it.`,
          math: [['v = E/B', spd(L, v), 'the one speed through the slit'], ['D = 2mv/|q|B', len(L, D(R[0])), `for q/m ${R[0].qm}`], ['', len(L, R[0].d), 'measured'], ['D = 2mv/|q|B', len(L, D(R[1])), `for q/m ${R[1].qm}`], ['', len(L, R[1].d), 'measured']] });
      }
    }
  },
};
