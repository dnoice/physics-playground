/*
✒ Metadata
    - Title: Chaos Narrator (digiSpace Edition - v2.28)
    - File Name: chaos.js
    - Relative Path: js/labs/story/chaos.js
    - Artifact Type: javascript
    - Version: 2.28.0
    - Date: 12/04/2026
    - Update: Friday, December 4, 2026
    - Author: Dennis 'dendogg' Smaltz
    - A.I. Acknowledgement: Anthropic - Claude Opus 5.5
    - Signature: ︻デ═─── ✦ ✦ ✦ | Aim Twice, Shoot Once!

✒ Changelog:
    - 2.28.0 (12/04/2026) [dendogg + Anthropic - Claude Opus 5.5] — Tells
      a fan's copies apart by their twins after a minute, chaotic or on an
      island; the finished flip map against the energy bar; small swings
      timed by the light gate, with the modes for any mass and length, and
      four intervals waited for so a stretched mode is not called a beat.
    - 2.27.0 (12/04/2026) [dendogg + Anthropic - Claude Fable 5.2] — On
      Dennis's call for math that is easier to scan: the Lyapunov rate and its
      times, the modes' periods and the damping leave the prose for math rows.
    - 2.19.0 (11/17/2026) [dendogg + Anthropic - Claude Opus 5.5] — On
      Dennis's call for one way to select: Show me selects a copy through the
      lab's select().
    Earlier entries: see CHANGELOG.md

✒ Description:
    Mixed into the Chaos lab by the registry: narrate(N) reads the copies
    four times a second, and the front pendulum's angle history, and tells
    the Story how predictability is lost or kept.

✒ Key Features:
    - Lyapunov time from the lab's fitted λ, and the moment the copies
      part set beside the forecast made halfway there.
    - Flips of either arm over the top, with the energy each needs and how
      many copies have flipped; energy held by RK4 when nothing damps it.
    - Small swings timed by the light gate, or from the angle history,
      against the two normal modes; damping's half-life; regular motion on
      an island.
    - A fan across the Poincaré section: how many copies their twins have
      left (the chaotic sea) and how many ride islands, with the dots'
      worst energy error.
    - The finished flip map: starts the energy bars from flipping, and
      that none of them flipped.

✒ Other Important Information:
    - Dependencies: none beyond the modules it imports
    - Compatible platforms: Evergreen browsers with ES modules, import maps
      and container queries (Chrome and Edge 105+, Firefox 110+, Safari
      16.4+)
---------
*/
import { fmtQ, sig } from '../../core/units.js';
import { TAU } from '../../core/util.js';
import { FLIP_T, PEND_TRAIL } from '../chaos.js';

let S = null;
const secs = t => `${sig(t, 3)} s`;
const spec = (L, e) => fmtQ(L, 'spec', e, { digits: 2 });
const turns = a => Math.floor((a + Math.PI) / TAU);
const select = (L, i, label) => ({ label, can: () => i < L.N, run() { L.select(i); } });
const POWERS = { 2: 'a hundred', 3: 'a thousand', 4: 'ten thousand', 5: 'a hundred thousand', 6: 'a million', 7: 'ten million', 8: 'a hundred million' };
const times = k => { const p = Math.round(Math.log10(k)); return POWERS[p] || `10^${p}`; };

function start(L, t) {
  S = { t0: t, up: new Int32Array(L.N), lo: new Int32Array(L.N), flipped: new Uint8Array(L.N), flips: 0, Ehalf: false, E0: L.N ? L.energy(0) : 0 };
  for (let i = 0; i < L.N; i++) { S.up[i] = turns(L.s[i * 4]); S.lo[i] = turns(L.s[i * 4 + 1]); }
}
/* The front pendulum's period from its angle history (sampled at 60 Hz): the time between its last two upward
   crossings of θ₁ = 0, placed by interpolation. NaN with fewer than two in the trail. Used when the gate stands
   where a small swing never reaches it; otherwise the gate's own timing is finer. */
function period(L) {
  const P = L.phist, n = L.tn, th = L.th;
  let last = NaN, prev = NaN;
  for (let j = 1; j < n; j++) {
    const k0 = ((th - n + j - 1 + PEND_TRAIL) % PEND_TRAIL) * 2, k1 = ((th - n + j + PEND_TRAIL) % PEND_TRAIL) * 2, a = P[k0], b = P[k1];
    if (a < 0 && b >= 0 && b - a < 1) { prev = last; last = (j - 1 + -a / (b - a)) / 60; }
  }
  return last - prev;
}
/* The first copy whose twin has not parted, or -1. */
const calmCopy = L => { for (let i = 0; i < L.N; i++) if (!Number.isFinite(L.twAt[i])) return i; return -1; };

export const chaosStory = {
  storyHint: 'Let the copies swing: their parting, the Lyapunov time, flips over the top and the normal modes of a small swing are told here as they happen.',
  narrate(N) {
    const L = this, t = N.t, n = L.N, s = L.s;
    if (N.fresh || !S || S.up.length !== n) start(L, t);
    if (!n) return;
    const damped = L.p.damp > 0, E = L.energy(0), M = L.p.mass, g = L.p.g, l = L.p.len;

    // 1. The copies part: first the growth rate, then the moment they disagree, against the forecast.
    // Told when the lab makes its forecast, halfway to parting on a log scale, from the growth measured so far.
    if (n >= 2 && Number.isFinite(L.predAt) && L.lyap > 0.2 && !N.said('lyapunov')) {
      const lam = L.lyap;
      N.add({ kind: 'lyapunov', key: 'lyapunov', tone: 'key', t: Number.isFinite(L.predFrom) ? L.predFrom : t, title: 'The copies drift apart exponentially',
        body: `The gap between the copies grows exponentially: it multiplies by e every <b>${secs(1 / lam)}</b>, the Lyapunov time, and by ten every ${secs(Math.LN10 / lam)}. They started ${L.p.delta.toExponential(0)} rad apart and are halfway, on a log scale, to disagreeing completely (a gap of 0.1); at this rate they get there at about <b>t = ${secs(L.predAt)}</b>. Cutting the starting error a thousandfold would buy only ${secs(Math.log(1000) / lam)} more.`,
        math: [['gap ∝ e^(λt)', null, 'how the copies part'], ['λ', `${lam.toFixed(2)} s⁻¹`, 'the growth rate measured'], ['1/λ', secs(1 / lam), 'the Lyapunov time: the gap times e'], ['ln 10 / λ', secs(Math.LN10 / lam), 'the gap times ten'], ['ln 1000 / λ', secs(Math.log(1000) / lam), 'bought by a start a thousand times finer']] });
    }
    if (n >= 2 && Number.isFinite(L.divergeAt) && !N.said('parted')) {
      const f = L.predAt;
      N.add({ kind: 'parted', key: 'parted', tone: 'key', show: select(L, n - 1, 'Select the last copy'), t: L.divergeAt, title: `The copies have parted at t = ${secs(L.divergeAt)}`,
        body: `Started ${L.p.delta.toExponential(0)} rad apart, the copies are now ${times(0.1 / L.p.delta)} times further apart and share nothing but their energy. ${Number.isFinite(f) ? `Halfway there, at t = ${secs(L.predFrom)}, the measured growth forecast <b>${secs(f)}</b>: ${Math.abs(L.divergeAt / f - 1) < 0.15 ? `within ${sig(Math.abs(L.divergeAt / f - 1) * 100, 2)} %` : 'the growth rate itself wanders as the pendulum visits calmer and wilder regions'}.` : ''} Deterministic laws, and still no forecast beyond a few Lyapunov times: that is chaos.` });
    }

    // 2. Flips over the top, by the front pendulum and across the copies, with the energy a flip needs.
    for (let i = 0; i < n; i++) {
      const u = turns(s[i * 4]), w = turns(s[i * 4 + 1]);
      const lower = w !== S.lo[i], upper = u !== S.up[i];
      if ((lower || upper) && !S.flipped[i]) { S.flipped[i] = 1; S.flips++; }
      if ((lower || upper) && i === 0) {
        const need = upper ? (1 + M) * g - M * g * l : -(1 + M) * g + M * g * l, rest = -(1 + M) * g - M * g * l;
        N.add({ kind: 'flip', group: 'flips', show: select(L, 0, 'Select the front pendulum'), title: upper ? 'The whole pendulum went over the top' : 'The lower arm flipped over the top',
          body: `${upper ? 'The upper arm swung right over the pivot' : 'The lower arm swung over its elbow'}. That takes at least ${spec(L, need - rest)} above hanging still, ${upper ? 'enough to carry the upper bob over the pivot' : `enough to lift the lower bob ${(2 * l).toFixed(2)} m, twice its arm`}; the front pendulum has ${spec(L, E - rest)}. ${n > 1 ? `So far <b>${S.flips} of ${n}</b> copies have flipped at least once: which ones, and when, turns on the tiniest difference in how they started.` : ''}` });
      }
      S.up[i] = u; S.lo[i] = w;
    }

    // 3. Energy held: with nothing damping it, any drift would be the integrator's, and there is almost none.
    if (!damped && t - S.t0 >= 20 && !N.said('energy')) {
      const d = Math.abs(L.driftPct(E));
      if (d < 1e-3) N.add({ kind: 'energy', key: 'energy', title: 'Energy is holding',
        body: `After ${secs(t - S.t0)} of chaotic swinging, the front pendulum's energy has moved by only <b>${d < 1e-6 ? 'less than 0.000001' : sig(d, 2)} %</b>. Fourth-order Runge–Kutta at 1/600 s follows the motion this closely, so the copies' parting is the physics, not rounding error.` });
    }

    // 4. Regular motion: some starts lie on islands where nothing grows.
    if (n >= 2 && !L.tw && t - S.t0 > 15 && !Number.isFinite(L.divergeAt) && (!Number.isFinite(L.lyap) || L.lyap < 0.2) && !N.said('regular')) {
      N.add({ kind: 'regular', key: 'regular', title: 'Still together: regular motion',
        body: `After ${secs(t - S.t0)} the copies have barely separated, growing slowly rather than exponentially. This start lies on a quasi-periodic island in the phase map, where nearby motions stay nearby; a larger swing would carry it into the chaotic sea around it.`,
        math: [Number.isFinite(L.lyap) && ['λ', `≈ ${L.lyap.toFixed(2)} s⁻¹`, 'the growth rate measured, against well above 1 in the chaotic sea']] });
    }

    // 5. Small swings: the two normal modes, and the front pendulum's period timed against them, by the light gate
    // when the swing reaches it (the mean of its last four intervals), else from the angle history. A swing that
    // passes the gate waits for its four intervals: the history alone cannot tell a stretched mode from a beat.
    const G = L.gatePeriod(), byGate = !!G && G.n >= 4;
    if (L.tn > 240 && L.swing() < 0.45 && !damped && !N.said('mode') && (byGate || !L.gatePasses)) {
      const T = byGate ? G.mean : period(L);
      const [slow, fast] = L.modes().map(w => TAU / w), near = Math.abs(T / slow - 1) < Math.abs(T / fast - 1) ? slow : fast, off = Math.abs(T / near - 1);
      // Even passes at the gate mean one mode, even when a larger swing has stretched its period; uneven ones, two beating.
      const steady = byGate ? G.spread <= 0.02 * G.mean : off < 0.03;
      if (Number.isFinite(T)) N.add({ kind: 'mode', key: 'mode', title: steady ? `Swinging in a normal mode: ${secs(T)} a swing` : 'Two normal modes beat together',
        body: steady
          ? `The front pendulum's swing repeats every <b>${secs(T)}</b>${byGate ? ', timed by the light gate over its last four passes' : ''}. For small angles a double pendulum has exactly two ways to swing at one frequency, its normal modes, here ${secs(slow)} (arms together) and ${secs(fast)} (arms opposed); this one is the ${near === slow ? 'slow, in-step' : 'fast, opposed'} mode, ${off <= 0.01 ? `within ${sig(off * 100, 2)} %` : `but ${sig(off * 100, 2)} % slower: a mode's period holds only as the swing shrinks, and the opposed mode, its arms bent against each other, stretches first`}.`
          : `For small angles a double pendulum has two normal modes: the arms swinging together every ${secs(slow)}, or against each other every ${secs(fast)}. This start mixes both, so the motion beats: the timing from one swing to the next (${secs(T)} just now) wanders as the two modes drift in and out of step.`,
        math: [['T', secs(T), byGate ? "the front pendulum's swing, timed at the gate" : "the front pendulum's swing, timed"], ['T₋ = 2π/ω₋', secs(slow), 'the slow mode, arms together'], ['T₊ = 2π/ω₊', secs(fast), 'the fast mode, arms opposed']] });
    }

    // 6. Damping: the energy above hanging still halves.
    if (damped && !S.Ehalf) {
      const rest = -(1 + M) * g - M * g * l, above = E - rest, above0 = S.E0 - rest;
      if (above0 > 0 && above < 0.5 * above0) {
        S.Ehalf = true;
        N.add({ kind: 'damped', key: 'damped', title: 'Damping has taken half the energy',
          body: `In ${secs(t - S.t0)} the swing lost half its energy above hanging still. Damping of ${L.p.damp}/s brakes each arm in proportion to its spin, so for small swings the energy falls exponentially, halving every ${secs(Math.LN2 / L.p.damp)}. The chaos is transient: every copy ends hanging straight down, together again.`,
          math: [['E ∝ e^(−bt)', null, 'the energy of small swings'], ['b', `${L.p.damp}/s`, 'the damping'], ['ln 2 / b', secs(Math.LN2 / L.p.damp), 'the time to halve'], ['', secs(t - S.t0), 'what this swing took']] });
      }
    }

    // 7. A fan across the section: after a minute, how many copies a twin 10⁻⁸ rad off has left, and how many ride
    // islands. Chaos here is slow to show: at 30 s the standard fan has one twin parted, at 60 s sixteen of 24.
    if (L.tw && n >= 2 && t - S.t0 >= 60 && !N.said('sea')) {
      const k = L.chaotic(), calm = calmCopy(L);
      N.add({ kind: 'sea', key: 'sea', tone: 'key', show: calm >= 0 ? select(L, calm, 'Select a copy on an island') : null,
        title: k === n ? 'The whole section is a chaotic sea' : k ? `${k} of ${n} copies ${k === 1 ? 'is' : 'are'} in the chaotic sea` : 'Every copy rides an island',
        body: `The ${n} copies share one energy and pass the gate with the lower arm still, each at its own angle. Beside each runs a twin started 10⁻⁸ rad away: in ${secs(t - S.t0)}, <b>${k}</b> ${k === 1 ? 'twin has' : 'twins have'} parted by more than 10⁻³, an error grown a hundred-thousandfold, and ${n - k} ${n - k === 1 ? 'has' : 'have'} stayed close. On the <b>Section</b> view the copies that stay close lay their dots on closed curves, the islands of regular motion; the others scatter over the sea between them. One energy, one set of laws, and both kinds of motion side by side.`,
        math: [['', `${k} of ${n}`, 'copies whose twins parted: chaotic'], ['', `${n - k} of ${n}`, 'copies still with their twins: on islands'], [`|ΔE| / E`, L.secAll ? `≤ ${L.secWorst.toExponential(1)}` : '—', `the worst energy error over ${L.secAll} dots`]] });
    }

    // 8. The flip map finished: the energy bar holds and the chaotic tongues around it.
    if (L.p.mapBg === 'flip' && L.flip && L.flip.done && L.flip.last && !N.said('flipmap')) {
      const F = L.flip.last.stats, pc = k => `${sig(100 * k / F.total, 2)} %`;
      N.add({ kind: 'flipmap', key: 'flipmap', tone: 'key', title: 'The flip map is finished',
        body: `Every one of ${F.total.toLocaleString()} starts at rest has been run for ${FLIP_T} s. <b>${pc(F.barred)}</b> lie inside the dashed curve, where the energy is below the least a flip needs, and ${F.barredFlipped ? `<b>${F.barredFlipped}</b> of them flipped anyway: a fault` : '<b>none</b> of them flipped: energy alone forbids it'}. Outside it, ${pc(F.soon)} flip within 2 s and ${pc(F.never - F.barred)} never do in ${FLIP_T} s; the bands between them are interleaved finely, so neighbouring starts can flip seconds apart. Point at the map to see a start's own time.`,
        math: [['V(θ₁, θ₂) < E_flip', null, 'no flip is possible'], ['', `${F.barred} of ${F.total}`, 'starts barred by energy'], ['', String(F.barredFlipped), 'of those that flipped'], ['', `${F.soon}`, 'starts that flip within 2 s']] });
    }
  },
};
