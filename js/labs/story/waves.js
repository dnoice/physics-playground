/*
✒ Metadata
    - Title: Waves Narrator (digiSpace Edition - v2.27)
    - File Name: waves.js
    - Relative Path: js/labs/story/waves.js
    - Artifact Type: javascript
    - Version: 2.27.0
    - Date: 12/04/2026
    - Update: Friday, December 4, 2026
    - Author: Dennis 'dendogg' Smaltz
    - A.I. Acknowledgement: Anthropic - Claude Opus 5.5
    - Signature: ︻デ═─── ✦ ✦ ✦ | Aim Twice, Shoot Once!

✒ Changelog:
    - 2.27.0 (12/04/2026) [dendogg + Anthropic - Claude Fable 5.2] — On
      Dennis's call for math that is easier to scan: the wavelengths, angles
      and frequencies leave the prose for math rows.
    - 2.24.0 (12/03/2026) [dendogg + Anthropic - Claude Opus 5.5] — On
      Dennis's call to make Waves more involved: moments for the cavity's
      nodes, its resonances and its quiet between them, the elliptical
      mirror's far focus, beats timed by a probe, and what a probe counts.
    - 2.19.0 (11/17/2026) [dendogg + Anthropic - Claude Opus 5.5] — On
      Dennis's call for one way to select: Show me selects a source through
      the lab's select().
    Earlier entries: see CHANGELOG.md

✒ Description:
    Mixed into the Waves lab by the registry: narrate(N) reads the wave
    field and the detector four times a second and tells the Story what the
    tank shows, measured, beside the law it should obey.

✒ Key Features:
    - Wavelength from the zero crossings along a row, with the cells per
      wavelength that set the grid's dispersion.
    - Double-slit fringes, the phased array's beam angle and the lens's
      brightest point on the axis, each against its formula.
    - Standing waves when the edges reflect; the share an absorbing edge
      removes; the Doppler wavelengths ahead of and behind a moving source,
      and the Mach cone past c.
    - The standing-wave cavity: nodes half a wavelength apart, ringing at a
      resonance f_m = m c / 2D and quiet between them.
    - The elliptical mirror's far focus; beats timed by a probe against
      1 / |f1 - f2|; what a probe counts in water, in glass and from a
      moving source.

✒ Other Important Information:
    - Dependencies: none beyond the modules it imports
    - Compatible platforms: Evergreen browsers with ES modules, import maps
      and container queries (Chrome and Edge 105+, Firefox 110+, Safari
      16.4+)
    - A look reads a few rows of the grid, never the whole field.
---------
*/
import { fmtQ, sig } from '../../core/units.js';
import { selectView } from '../../shell/dock.js';

let S = null;
const len = (L, cells) => fmtQ(L, 'len', cells, { prefix: true }), spd = (L, v) => fmtQ(L, 'speed', v, { prefix: true });
const pc = x => `${sig(x * 100, 2)} %`;
const degs = r => `${(r * 180 / Math.PI).toFixed(1)}°`;
const intensity = L => ({ label: 'Show the intensity', can: () => L.p.view !== 'int', run() { selectView('int'); } });

function start(L, t) { S = { t0: t, holds: new Map(), filled: NaN, f: NaN, c: NaN, fAt: t }; }
/* A condition seen on n looks in a row, by key. */
function hold(key, ok, n) {
  if (!ok) { S.holds.delete(key); return false; }
  const k = (S.holds.get(key) || 0) + 1; S.holds.set(key, k); return k >= n;
}
/* The mean spacing of upward zero crossings of the displacement along row y, from x0 to x1 (cells), placed by linear
   interpolation; NaN with fewer than three crossings. */
function crestSpacing(L, y, x0, x1, dir = 1) {
  const u = L.u, Nx = L.Nx, row = Math.round(y) * Nx;
  let first = NaN, last = NaN, k = 0;
  for (let x = x0; dir > 0 ? x < x1 : x > x1; x += dir) {
    const a = u[row + x], b = u[row + x + dir];
    if (a < 0 && b >= 0) { const at = x + dir * (-a / (b - a)); if (!k) first = at; last = at; k++; }
  }
  return k >= 3 ? Math.abs(last - first) / (k - 1) : NaN;
}
/* The first wall or glass along row y to the right of x, or the absorbing edge. */
function clearTo(L, y, x) {
  const row = Math.round(y) * L.Nx, end = L.Nx - (L.p.absorb ? L.Ls : 2) - 2;
  for (; x < end; x++) if (L.wall[row + x] || L.glass[row + x]) return x - 2;
  return end;
}
function meanI(L, x, y0, y1) { let s = 0, n = 0; for (let y = y0; y <= y1; y++) { s += L.inten[y * L.Nx + x]; n++; } return n ? s / n : 0; }

export const wavesStory = {
  storyHint: 'Let the sources run, or change the frequency, the edges or the source\'s speed, or float a probe: the wavelength, fringes, beams, standing waves and resonances, the Doppler shift, the foci of the lens and the elliptical mirror, and beats are measured here as they form.',
  narrate(N) {
    const L = this, t = N.t, c = L.p.c, f = L.p.f, Nx = L.Nx, Ny = L.Ny, cy = Ny >> 1;
    if (N.fresh || !S) start(L, t);
    const pts = L.sources.filter(s => s.type === 'point'), line = L.sources.find(s => s.type === 'line');
    const src = line || pts[0];
    if (!src) return;
    const lam = c / (f * (src.fm || 1)), ran = L.time - src.t0, moving = L.p.srcSpeed > 0 && !line;
    // A change of frequency or speed restarts the clock that lets a new pattern settle.
    if (S.f !== f || S.c !== c) { S.f = f; S.c = c; S.fAt = t; }
    const steady = t - S.fAt;

    // 1. The wavelength, crest to crest, against c/f; the grid's cells per wavelength set how true it holds.
    if (!moving) {
      const y = line ? cy : src.y, x0 = Math.round(src.x) + 4, x1 = clearTo(L, y, x0);
      if (x1 - x0 > 2.5 * lam && ran > (x1 - x0) / c + 1) {
        const m = crestSpacing(L, y, x0, x1), off = Math.abs(m / lam - 1);
        if (hold('lambda', Number.isFinite(m) && off < 0.08, 2)) {
          const cells = lam, slow = m < lam;
          N.add({ kind: 'arrive', group: 'wavelengths', key: `lambda|${f}|${c}`, title: `Crest to crest: ${len(L, m)}`,
            body: `The waves measure <b>${len(L, m)}</b> from one crest to the next, and theory gives <b>${len(L, lam)}</b>: ${pc(off)} apart. Each wavelength spans ${cells.toFixed(1)} grid cells${cells < 12 ? ', few enough that the grid slows short waves a little (numerical dispersion), so they come out short' : `, so the grid follows them closely${slow && off > 0.01 ? '; the small shortfall is its slight numerical dispersion' : ''}`}. Raise f and the crests crowd closer.`,
            math: [['λ = c/f', len(L, lam), `${spd(L, c)} ÷ ${(f * (src.fm || 1)).toFixed(2)} Hz`], ['', len(L, m), 'measured, crest to crest']] });
        }
      }
    }

    // 2. Double-slit fringes on the detector line, against 2 L tan θ with sin θ = λ/2d.
    if (L.slits && line) {
      const m = L.fringeSpacing(), th = L.fringeTheory(f), settle = ran > (L.detectorX() - src.x) / c + 4;
      if (settle && hold('fringes', Number.isFinite(m) && Math.abs(m / th - 1) < 0.12, 3)) {
        const s = lam / (2 * L.slits.d);
        N.add({ kind: 'fringes', group: 'fringe patterns', key: `fringes|${f}|${c}`, tone: 'key', show: intensity(L), title: 'Interference fringes have formed',
          body: `On the detector line the dark bands either side of the centre lie <b>${len(L, m)}</b> apart. Waves from the two slits, ${len(L, L.slits.d)} apart, arrive in step where their paths differ by whole wavelengths and cancel where they differ by half of one, which puts the first dark bands ${len(L, th)} apart at ${len(L, L.detectorX() - L.slits.x)} from the slits. Measured against theory: ${pc(Math.abs(m / th - 1))}.`,
          math: [['sin θ = λ/2d', s.toFixed(3), `the first dark band, for slits d = ${len(L, L.slits.d)} apart`], ['', len(L, th), 'the dark bands apart, predicted'], ['', len(L, m), 'measured']] });
      }
    }

    // 3. The phased array's beam, against asin(Δφ λ / 2π d).
    const st = pts.length > 2 && L.p.phaseStep !== 0 && !moving ? L.steering() : null;
    if (st && st.row && Math.abs(st.s) <= 1 && ran > Nx / c + 3) {
      const a = L.beamAngle(), th = Math.asin(st.s) * 180 / Math.PI;
      if (hold('beam', Number.isFinite(a) && Math.abs(a - th) < 3, 3)) N.add({ kind: 'beam', group: 'beams', key: `beam|${L.p.phaseStep}|${f}|${c}`, show: intensity(L), title: `The beam is steered ${a.toFixed(1)}°`,
        body: `The array's main beam leaves at <b>${a.toFixed(1)}°</b> off its axis. Each source lags the one before by ${L.p.phaseStep}°, so the wavefronts add up in step only along the angle where the path difference makes up that lag, which theory puts at <b>${th.toFixed(1)}°</b>. Radar and 5G antennas steer this way, with no moving parts.`,
        math: [['sin θ = Δφ λ / 2πd', `${th.toFixed(1)}°`, `for Δφ = ${L.p.phaseStep}° and d = ${len(L, st.d)}`], ['', `${a.toFixed(1)}°`, 'the beam, measured']] });
    }

    // 4. The edges: reflecting ones build standing waves; absorbing ones swallow nearly everything.
    const cross = (Nx - src.x) / c;
    if (!L.p.absorb && ran > 3 * cross && hold('standing', L.maxU > 1.5, 2)) {
      N.add({ kind: 'standing', key: 'edges|reflect', title: 'Reflections build standing waves',
        body: `With the edges reflecting, every wave stays in the tank: in ${sig(ran, 2)} s the waves have crossed it about ${Math.floor(ran / cross)} times, and the displacement now peaks at <b>${L.maxU.toFixed(1)}</b>, ${L.maxU.toFixed(1)} times the source's own. Incoming and returning waves add into a pattern whose nodes stay still while the antinodes swing, half a wavelength (${len(L, lam / 2)}) apart. Only the damping γ = ${L.p.damp}/s limits how high it builds.` });
    }
    if (L.p.absorb && ran > cross + 2.5 && !N.said('edges|absorb')) {
      const y0 = L.Ls + 2, y1 = Ny - L.Ls - 3, inner = meanI(L, Nx - L.Ls - 1, y0, y1), outer = meanI(L, Nx - 4, y0, y1);
      if (inner > 1e-4) N.add({ kind: 'absorb', key: 'edges|absorb', title: 'The absorbing edges swallow the waves',
        body: `Of the wave intensity that enters the right-hand edge strip, only <b>${pc(Math.min(1, outer / inner))}</b> is left by the wall, and whatever reflects must cross the strip again, so about ${pc(Math.min(1, outer / inner) ** 2)} comes back into the tank. The damping rises gently over ${len(L, L.Ls)}, so a wave never meets a sudden change that it could reflect from: it fades away instead, as it would running out across an open sea.` });
    }

    // 5. A moving source: bunched waves ahead, stretched behind, or a Mach cone once it outruns them.
    if (moving && pts.length === 1 && ran > 2) {
      const s = pts[0], M = L.p.srcSpeed;
      if (M < 1) {
        const ahead = crestSpacing(L, s.y, Math.round(s.x) + 3 * s.dir, s.dir > 0 ? Nx - L.Ls - 3 : L.Ls + 3, s.dir), behind = crestSpacing(L, s.y, Math.round(s.x) - 3 * s.dir, s.dir > 0 ? L.Ls + 3 : Nx - L.Ls - 3, -s.dir);
        const ta = lam * (1 - M), tb = lam * (1 + M);
        if (hold('doppler', Math.abs(ahead / ta - 1) < 0.2 && Math.abs(behind / tb - 1) < 0.2, 2)) N.add({ kind: 'doppler', group: 'Doppler shifts', key: `doppler|${M}|${f}`, show: { label: 'Select the source', can: () => L.sources.includes(s), run() { L.select(s.id); } }, title: 'Waves bunch ahead, stretch behind',
          body: `Moving at ${M.toFixed(2)} c, the source chases the waves it sends forward and runs from those it sends back. Ahead the crests crowd to <b>${len(L, ahead)}</b> apart; behind they stretch to <b>${len(L, behind)}</b>. A listener ahead hears ${(f / (1 - M)).toFixed(2)} Hz: the rising pitch of an approaching siren.`,
          math: [['λ(1 − M)', len(L, ta), 'ahead, predicted'], ['', len(L, ahead), 'measured'], ['λ(1 + M)', len(L, tb), 'behind, predicted'], ['', len(L, behind), 'measured'], ['f/(1 − M)', `${(f / (1 - M)).toFixed(2)} Hz`, 'the pitch heard ahead']] });
      } else if (!N.said(`mach|${M}`)) {
        N.add({ kind: 'doppler', group: 'Doppler shifts', key: `mach|${M}`, tone: 'key', title: `A Mach cone at ${M.toFixed(2)} c`,
          body: `The source now outruns its own waves, so none can travel ahead of it: they pile up along a cone whose half-angle is <b>${degs(Math.asin(1 / M))}</b>. That pile-up is a shock front, the sonic boom of an aircraft or the bow wave of a fast boat.`,
          math: [['θ = asin(1/M)', degs(Math.asin(1 / M)), `the cone's half-angle at M = ${M.toFixed(2)}`]] });
      }
    }

    // 6. The glass lens: the brightest point on the axis, against a thin lens's focal length R / 2(n − 1).
    if (L.presetId === 'lens' && line && ran > Nx / c + 4) {
      const row = cy * Nx; let xl = -1, xr = -1;
      for (let x = 0; x < Nx; x++) if (L.glass[row + x]) { if (xl < 0) xl = x; xr = x; }
      if (xl >= 0) {
        let best = 0, at = -1; for (let x = xr + 3; x < Nx - L.Ls - 2; x++) { const v = L.inten[row + x]; if (v > best) { best = v; at = x; } }
        const R = Ny * 0.75, fl = R / (2 * (L.p.glassN - 1)), mid = (xl + xr) / 2;
        if (hold('focus', at > 0, 3)) N.add({ kind: 'focus', group: 'foci', key: `focus|${L.p.glassN}|${f}|${c}`, show: intensity(L), title: 'The lens brings the waves to a focus',
          body: `The brightest point on the axis lies <b>${len(L, at - mid)}</b> beyond the middle of the lens. Waves cross the glass at ${spd(L, c / L.p.glassN)}, slowest where it is thickest, so the middle of each front falls behind its edges and the front curves toward a point. A thin lens of these surfaces (radius ${len(L, R)}, n = ${L.p.glassN}) focuses at ${len(L, fl)}${at - mid < fl * 0.8 ? '. The peak sits nearer: this lens is wide for its curvature, so waves through its outer parts cross the axis sooner (spherical aberration), and at a focus only a few wavelengths across, diffraction pulls the peak toward the lens as well' : ''}.`,
          math: [['c/n', spd(L, c / L.p.glassN), 'the speed in the glass'], ['f = R/2(n − 1)', len(L, fl), 'a thin lens\'s focus'], ['', len(L, at - mid), 'the brightest point, measured']] });
      }
    }

    // 7. The standing-wave cavity: its nodes half a wavelength apart, ringing at a resonance and quiet between them.
    if (L.cavity && line && steady > 8 && ran > 8) {
      const R = L.resonances(), g = L.cavityGain(), near = Math.abs(R.m - Math.round(R.m)) < 0.06, nodes = L.nodeSpacing(), D = R.D;
      if (g >= 2 && hold('nodes', Number.isFinite(nodes) && Math.abs(nodes / (lam / 2) - 1) < 0.02, 2)) N.add({ kind: 'standing', group: 'standing waves', key: `nodes|${f}|${c}`, show: intensity(L), title: `Nodes ${len(L, nodes)} apart`,
        body: `In the cavity the water stands still at points <b>${len(L, nodes)}</b> apart, and swings hardest halfway between them. The wave from the source and its reflection from the wall run through each other in opposite directions: where they always cancel is a node, and nodes fall every half wavelength. Measured against that: ${pc(Math.abs(nodes / (lam / 2) - 1))}.`,
        math: [['λ/2', len(L, lam / 2), 'node to node, predicted'], ['', len(L, nodes), 'measured']] });
      if (near && hold('ring', g >= 3, 2)) N.add({ kind: 'resonance', group: 'resonances', key: `ring|${f}|${c}`, tone: 'key', show: intensity(L), title: `The cavity rings at ${f} Hz`,
        body: `At ${f} Hz exactly ${Math.round(R.m)} half-wavelengths fit between the source and the wall, ${len(L, D)} apart, so each reflection comes back in step with the source and adds to what is already there. The swing has built to <b>${g.toFixed(1)}×</b> the source's own, and the damping is all that stops it growing. The resonances lie every ${R.step.toFixed(2)} Hz. A guitar string, an organ pipe and a laser cavity choose their notes this way.`,
        math: [['f<sub>m</sub> = m c/2D', null, 'the resonances'], ['c/2D', `${R.step.toFixed(2)} Hz`, 'from one to the next'], ['γ', `${L.p.damp}/s`, 'the damping that caps the swing']] });
      if (!near && steady > 14 && hold('quiet', g < 1.8, 3)) N.add({ kind: 'standing', group: 'standing waves', key: `quiet|${f}|${c}`, title: `Off resonance, the cavity stays quiet`,
        body: `At ${f} Hz, ${R.m.toFixed(2)} half-wavelengths fit in the cavity, not a whole number, so each reflection returns out of step and cancels part of what the source adds: the swing stays at <b>${g.toFixed(1)}×</b> the source's own. The nearest resonances are ${R.below.toFixed(2)} and ${R.above.toFixed(2)} Hz.` });
    }

    // 8. The elliptical mirror gathers a source at one focus into the other.
    const E = L.ellipse;
    if (E && pts.length === 1 && !moving && Math.hypot(pts[0].x - E.x1, pts[0].y - E.y) < 1.5 && ran > 2 * E.a / c + 4) {
      const x = L.ellipseFocus();
      if (hold('ellipse', Number.isFinite(x) && Math.abs(x - E.x2) < lam / 3, 3)) N.add({ kind: 'focus', group: 'foci', key: `ellipse|${f}|${c}`, show: intensity(L), title: 'The mirror gathers the waves at its far focus',
        body: `The brightest point on the far half of the axis lies <b>${len(L, Math.abs(x - E.x2))}</b> from the ellipse's far focus. From one focus, every path off the wall to the other focus has the same length, so the reflections from all round the wall arrive there in step. Diffraction spreads the focus into a spot about half a wavelength across, and the wave straight from the source, crossing it, shifts the brightest point within it. Whispering galleries work this way, and so does the lithotripter, which breaks kidney stones with shock waves gathered by an elliptical reflector.`,
        math: [['√(a² − b²)', len(L, E.x2 - E.cx), 'each focus, from the centre'], ['2a', len(L, 2 * E.a), 'every path from focus to wall to focus'], ['λ/2', len(L, lam / 2), 'the width of the spot']] });
    }

    // 9. Beats at a probe: two close frequencies fall into and out of step every 1/|f₁ − f₂|.
    const q = L.probe() || L.probes[0], fs = L.frequencies(), pick = q && { label: 'Select the probe', can: () => L.probes.includes(q), run() { L.select(q.id); } };
    if (q && fs.length === 2 && !moving) {
      const T = 1 / (fs[1] - fs[0]), bp = L.beatPeriod(q);
      if (hold('beats', Number.isFinite(bp) && Math.abs(bp / T - 1) < 0.05, 2)) N.add({ kind: 'beats', group: 'beats', key: `beats|${fs.join('|')}`, tone: 'key', show: pick, title: `Beats every ${bp.toFixed(2)} s`,
        body: `The probe's trace swells and falls quiet every <b>${bp.toFixed(2)} s</b>. Sources at ${fs[0].toFixed(2)} and ${fs[1].toFixed(2)} Hz slip one whole cycle against each other every ${T.toFixed(2)} s: in step they add, half a cycle apart they cancel. Measured against that: ${pc(Math.abs(bp / T - 1))}. Musicians tune by ear this way, turning a string until the beats against a reference slow and stop.`,
        math: [['1/|f₁ − f₂|', `${T.toFixed(2)} s`, 'the beat, predicted'], ['', `${bp.toFixed(2)} s`, 'measured at the probe']] });
    }

    // 10. A probe counts the crests that pass it: the source's own frequency wherever it floats, unless the source moves.
    if (q && fs.length === 1 && ran > 4 && steady > 4) {
      const st = L.probeStats(q), f0 = fs[0], cell = clampCell(L, q), inGlass = L.glass[cell] === 1;
      if (!moving && hold('probe', Number.isFinite(st.f) && Math.abs(st.f / f0 - 1) < 0.02, 3)) N.add({ kind: 'probe', group: 'probe readings', key: `probe|${f0}|${inGlass ? 'glass' : 'water'}`, show: pick, title: `The probe counts ${st.f.toFixed(2)} Hz`,
        body: inGlass
          ? `Inside the glass the probe counts <b>${st.f.toFixed(2)} Hz</b>, the source's ${f0.toFixed(2)} Hz, though the waves there are ${L.p.glassN}× shorter. Each crest that enters the glass leaves it, so crests can neither pile up nor go missing at the boundary: the frequency carries through unchanged, and the slower speed shortens the wavelength instead.`
          : `The probe counts <b>${st.f.toFixed(2)} Hz</b> from the crests passing under it, the source's ${f0.toFixed(2)} Hz: ${pc(Math.abs(st.f / f0 - 1))} apart. Its swing there is ${st.amp.toFixed(2)}, against the source's 1: the wave spreads its energy over a growing circle, so its amplitude falls with distance while the frequency stays the same everywhere.`,
        math: [inGlass && ['λ = c/nf', null, `the wavelength in glass of n = ${L.p.glassN}`], ['f', `${st.f.toFixed(2)} Hz`, 'counted at the probe'], ['', `${f0.toFixed(2)} Hz`, 'the source']] });
      if (moving && pts.length === 1 && L.p.srcSpeed < 1 && Number.isFinite(st.f)) {
        const M = L.p.srcSpeed, up = f0 / (1 - M), down = f0 / (1 + M), near = Math.abs(st.f / up - 1) < 0.04 ? 'ahead' : Math.abs(st.f / down - 1) < 0.04 ? 'behind' : '';
        if (hold('probe-doppler', !!near, 2)) N.add({ kind: 'doppler', group: 'Doppler shifts', key: `probe-doppler|${M}|${f0}|${near}`, show: pick, title: `The probe hears ${st.f.toFixed(2)} Hz`,
          body: near === 'ahead'
            ? `The probe counts <b>${st.f.toFixed(2)} Hz</b> while the source, at ${M.toFixed(2)} c, comes toward it, raising the source's ${f0.toFixed(2)} Hz. Each crest starts closer than the last, so they reach the probe more often than they leave the source.`
            : `The probe counts <b>${st.f.toFixed(2)} Hz</b> while the source, at ${M.toFixed(2)} c, moves away from it, lowering the source's ${f0.toFixed(2)} Hz. Each crest starts farther off than the last, so they arrive more slowly than they were made.`,
          math: [near === 'ahead' ? ['f/(1 − M)', `${up.toFixed(2)} Hz`, 'predicted, ahead of the source'] : ['f/(1 + M)', `${down.toFixed(2)} Hz`, 'predicted, behind the source'], ['', `${st.f.toFixed(2)} Hz`, 'counted at the probe']] });
      }
    }
  },
};
const clampCell = (L, q) => Math.min(L.Ny - 1, Math.max(0, Math.round(q.y))) * L.Nx + Math.min(L.Nx - 1, Math.max(0, Math.round(q.x)));
