"""
✒ Metadata
    - Title: Physics Check (digiSpace Edition - v2.30)
    - File Name: check.py
    - Relative Path: tests/check.py
    - Artifact Type: test
    - Version: 2.30.0
    - Date: 12/04/2026
    - Update: Friday, December 4, 2026
    - Author: Dennis 'dendogg' Smaltz
    - A.I. Acknowledgement: Anthropic - Claude Opus 5.5
    - Signature: ︻デ═─── ✦ ✦ ✦ | Aim Twice, Shoot Once!

✒ Changelog:
    - 2.30.0 (12/04/2026) [dendogg + Anthropic - Claude Opus 5.5] — Fields:
      the field along any path is the fall in potential and round a loop
      nothing, to 10⁻⁹; the grounded plate holds V = 0 with the field square
      to it and twice the bare charge's; E is −∇V; the spectrometer's two
      lines land where 2v/(q/m)B puts them; a save from before 2.30.0 loads.
    - 2.29.0 (12/04/2026) [dendogg + Anthropic - Claude Opus 5.5] — A hanging
      chain settles within 0.1 % of the span of its catenary, with its sag
      within 0.2 % of the one its length predicts, and a loaded span as
      close to its parabola; the pins' pull meets a 200 g weight within
      0.5 %; and the wind keeps the weighing back.
    - 2.28.0 (12/04/2026) [dendogg + Anthropic - Claude Opus 5.5] — Chaos's
      light gate times the slow mode within 0.5 % and a 3° fast mode
      within 1 %; the fanned section's dots keep their energy to 10⁻⁶ with
      both sea and islands in it; the section's centre holds the copies
      together for 30 passes; no barred start flips on the flip map.
    - 2.26.0 (12/04/2026) [dendogg + Anthropic - Claude Opus 5.5] — On
      Dennis's call for wrapped edges: a ball comes back on its line, a
      pair meets across the seam, a ball crosses the top, a divider lets
      the seam through, a resize folds rather than clamps, a pair meets
      across a corner; a wrapped gas keeps its energy, stays in the box,
      overlaps nothing and meets Henderson's equation by the virial; a
      pile keeps its floor with the sides wrapped; a fall reaches terminal
      speed.
    - 2.24.0 (12/03/2026) [dendogg + Anthropic - Claude Opus 5.5] — Checks
      that a bounce keeps its path: one ball against the folded billiard path,
      and four pairs against the exact elastic answer. Checks Waves' new
      scenes: the cavity's nodes, its ringing and its quiet, the elliptical
      mirror's focus, the beat period and a probe's frequency. The Mach
      check gives back the wave speed it borrows, and the cavity's quiet is
      held against its ringing, not a fixed gain. The mirror's brightest
      point is held within a third of a wavelength of the focus.
    - 2.23.0 (12/03/2026) [dendogg + Anthropic - Claude Opus 5.5] — On
      Dennis's call to make Fluid more involved: the Floats scene's floats
      ride in density order within a tenth of Archimedes and its stone reaches
      the floor; a float set by the Float tool from high above lands on the
      water and settles three-quarters under; a settled pool reads at rest; a
      slosh wakes the whole pool; a breaking dam packs its energy, then
      spreads it.
    - 2.22.0 (12/03/2026) [dendogg + Anthropic - Claude Opus 5.5] — On
      Dennis's call to beef up Collisions: a sealed divider holds the two
      gases apart, even at fourteen times their speed; the demon sorts the
      gas without doing work and its Landauer bill outweighs the entropy it
      takes; heat flows until the sides agree; the two gases mix; the cradle
      sends one ball out at the striker's speed; and the mean free path
      matches Enskog's within 8 %.
    - 2.12.0 (11/16/2026) [dendogg + Anthropic - Claude Opus 5.5] — The Star
      system's 30 s run accounts for twelve bodies, and its star, seven
      planets and three moons survive.
    - 2.1.0 (11/06/2026) [dendogg + Anthropic - Claude Opus 5.5] — Every
      physical reading is now checked against what it should be instead of
      printed, the page starts in flat 2D mode and the marks come from the
      shared harness.
    - 2.0.0 (11/05/2026) [dendogg + Anthropic - Claude Opus 5.5] — Moved
      into the project in v2.0 with a shared harness.

✒ Description:
    Runs named scenes headless and checks their physics: figure-eight
    energy, the Kepler period, gas and pile statistics, the divider, the
    demon, the cradle and the mean free path, fluid density, the wave Mach
    cone, chaos, the normal mode and the cloth flag, plus keyboard lab
    switching.

✒ Key Features:
    - Limits drawn from the physics: conservation, Maxwell thermalisation,
      fringe counts, the Lyapunov exponent and the normal-mode period.
    - Wall-clock limits only catch a hang: a shared machine can slow unchanged
      code dozens of times. Each mark carries the reading.
    - Keyboard lab switching, Space and tab focus.
    - Screenshots of every lab, with a floor under the live frame rate.

✒ Other Important Information:
    - Dependencies: playwright
    - Compatible platforms: Python 3.9+ with Playwright for Python on
      Windows, macOS and Linux
---------
"""
import math
from playwright.sync_api import sync_playwright
from harness import URL, finish, launch, ok, open_page, shot

RUN = """
([id, preset, seconds, params]) => {
  const P = window.PhysicsPlayground; P.pause(); P.select(id); if (preset) P.preset(preset);
  const lab = P.active; if (params) { Object.assign(lab.p, params); }
  const h = lab.dt(); const n = Math.round(seconds / h); const t0 = performance.now();
  for (let i = 0; i < n; i++) { lab.step(h); lab.t += h; if (lab.after) lab.after(h); }
  return { steps: n, ms: performance.now() - t0 };
}
"""

def wrap(a):
    """An angle folded into -pi..pi."""
    return (a + math.pi) % (2 * math.pi) - math.pi

with sync_playwright() as p:
    b = launch(p)
    pg = open_page(b, viewport={"width": 1440, "height": 900})
    pg.goto(URL); pg.wait_for_timeout(1500)

    def run(name, lab, preset, seconds, params=None):
        """Run a scene headless and catch a hung solver. The limit is deliberately loose:
        unchanged code has measured 66 times slower while other jobs shared the machine."""
        r = pg.evaluate(RUN, [lab, preset, seconds, params])
        ok(name + "_finishes_in_time", r["ms"] < seconds * 20000, f"{r['ms']:.1f} ms, {r['ms'] / r['steps']:.3f} ms per step")
        return r

    # ---- live screenshots of each lab at default scene
    for lab in ["gravity", "collisions", "fluid", "waves", "chaos", "cloth"]:
        pg.evaluate("id => { PhysicsPlayground.select(id); PhysicsPlayground.play(); }", lab)
        pg.wait_for_timeout(3000)
        pg.screenshot(path=shot(f"{lab}.png"))
        fps = pg.evaluate("Math.round(PhysicsPlayground.perf.fps)")
        ok(lab + "_fps", 2 <= fps <= 130, fps)

    # ---- gravity: figure-eight energy + boundedness over 30 s
    run("fig8", "gravity", "figure8", 30)
    r = pg.evaluate("""() => { const g = PhysicsPlayground.labs.gravity; const E = g.energy();
      return { n: g.bodies.length, drift_pct: (E - g.E0) / Math.abs(g.E0) * 100,
               maxR: Math.max(...g.bodies.map(b => Math.hypot(b.x, b.y))) } }""")
    ok("fig8_three_bodies", r["n"] == 3, r["n"])
    ok("fig8_energy_conserved", abs(r["drift_pct"]) < 1e-4, r["drift_pct"])
    ok("fig8_stays_bounded", r["maxR"] < 200, round(r["maxR"], 1))
    run("solar", "gravity", "solar", 30)
    r = pg.evaluate("""() => { const g = PhysicsPlayground.labs.gravity; const E = g.energy();
      return { n: g.bodies.length, majors: g.bodies.filter(b => b.kind !== 'moon' && b.kind !== 'comet').length, moons: g.bodies.filter(b => b.kind === 'moon').length,
        merged: g.merged, escaped: g.escaped, drift_pct: (E - g.E0) / Math.abs(g.E0) * 100 } }""")
    # Phases are random and the comet's orbit crosses the planets, so a run can rightly lose the comet to a merge.
    # The star, its seven planets and the giants' three moons must survive, and every body must be accounted for.
    ok("solar_bodies_accounted_for", r["n"] + r["merged"] + r["escaped"] == 12, (r["n"], r["merged"], r["escaped"]))
    ok("solar_star_and_planets_survive", r["majors"] == 8, r["majors"])
    ok("solar_moons_keep_their_planets", r["moons"] == 3, r["moons"])
    ok("solar_nothing_escapes", r["escaped"] == 0, r["escaped"])
    ok("solar_energy_conserved", abs(r["drift_pct"]) < 0.01, r["drift_pct"])
    # One Kepler period brings every planet back to its start, so the phase error is the period error.
    # Each tolerance is about 20 ms of motion at periapsis, where an eccentric orbit sweeps fastest.
    run("kepler", "gravity", "kepler", 8.55)
    angles = pg.evaluate("""() => { const g = PhysicsPlayground.labs.gravity;
      return g.bodies.slice(1).map(b => Math.atan2(b.y, b.x)) }""")
    ok("kepler_three_planets", len(angles) == 3, len(angles))
    for name, start, tol, a in zip(["kepler_circular", "kepler_e045", "kepler_e075"], [0, 2.1, 4.2], [0.02, 0.05, 0.16], angles):
        ok(name + "_period", abs(wrap(a - start)) < tol, round(wrap(a - start), 4))

    # ---- collisions: KE conservation + thermalisation
    pg.evaluate("() => { PhysicsPlayground.select('collisions'); PhysicsPlayground.preset('gas'); }")
    ke0 = pg.evaluate("PhysicsPlayground.labs.collisions.stats().ke")
    ratio0 = pg.evaluate("""() => { const c = PhysicsPlayground.labs.collisions; let s=0, s2=0;
      for (let i=0;i<c.n;i++){ const v=Math.hypot(c.vx[i],c.vy[i]); s+=v; s2+=v*v; } return (s/c.n)/Math.sqrt(s2/c.n) }""")
    run("gas", "collisions", None, 20)
    r = pg.evaluate("""(ke0) => { const c = PhysicsPlayground.labs.collisions; let s=0, s2=0;
      for (let i=0;i<c.n;i++){ const v=Math.hypot(c.vx[i],c.vy[i]); s+=v; s2+=v*v; }
      return { ke_change_pct: (c.stats().ke - ke0)/ke0*100, mean_over_rms: (s/c.n)/Math.sqrt(s2/c.n), rayleigh: Math.sqrt(Math.PI)/2 } }""", ke0)
    ok("gas_starts_single_speed", abs(ratio0 - 1) < 1e-9, ratio0)
    ok("gas_energy_conserved", abs(r["ke_change_pct"]) < 1e-6, r["ke_change_pct"])
    ok("gas_thermalises_to_rayleigh", abs(r["mean_over_rms"] - r["rayleigh"]) < 0.04, (round(r["mean_over_rms"], 4), round(r["rayleigh"], 4)))

    # ---- collisions: bounces timed to the moment of contact, so no hit costs a ball distance. One ball crossing an
    # empty box against the exact billiard path, folded at the walls; two discs meeting at a glance, off centre and of
    # unequal sizes, against the exact elastic two-body answer. Clamping to the wall and pushing pairs apart along the
    # line of centres lost up to a step's travel at every hit: 1 to 4 px a bounce, 15 px for the first pair.
    r = pg.evaluate("""() => {
      const P = PhysicsPlayground; P.pause(); P.select('collisions'); P.preset('gas'); const c = P.active, h = c.dt();
      Object.assign(c.p, { gravity: 0, e: 1, drag: 0, mu: 0, divider: 'none' });
      const fold = (p, v, t, lo, hi) => { const s = hi - lo; let u = ((p - lo) + v * t) % (2 * s); if (u < 0) u += 2 * s; return lo + (u > s ? 2 * s - u : u); };
      c.n = 0; c.add(c.w / 2, c.h / 2, 1500, 900, 10);
      const x0 = c.x[0], y0 = c.y[0]; let wall = 0;
      for (let k = 1; k <= 240 * 4; k++) { c.step(h); const t = k * h;
        wall = Math.max(wall, Math.hypot(c.x[0] - fold(x0, 1500, t, 10, c.w - 10), c.y[0] - fold(y0, 900, t, 10, c.h - 10))); }
      let pair = 0;
      for (const [v, off, ra, rb] of [[1200, 7, 10, 10], [1500, 0, 10, 10], [900, 14, 10, 16], [1400, 10, 12, 6]]) {
        const rr = ra + rb, ma = ra * ra, mb = rb * rb, sx = Math.sqrt(rr * rr - off * off), tc = (200 - sx) / v, steps = Math.ceil((tc + 0.05) / h), T = steps * h - tc;
        c.n = 0; c.add(200, 200, v, 0, ra); c.add(400, 200 + off, 0, 0, rb);
        for (let k = 0; k < steps; k++) c.step(h);
        const nx = sx / rr, ny = off / rr, J = 2 * v * nx / (1 / ma + 1 / mb);
        pair = Math.max(pair, Math.hypot(c.x[0] - (200 + v * tc + (v - J / ma * nx) * T), c.y[0] - (200 - J / ma * ny * T)),
          Math.hypot(c.x[1] - (400 + J / mb * nx * T), c.y[1] - (200 + off + J / mb * ny * T)));
      }
      P.preset('gas'); return { wall, pair };
    }""")
    ok("collisions_wall_bounce_keeps_its_path", r["wall"] < 0.01, round(r["wall"], 4))
    ok("collisions_pair_bounce_is_exact", r["pair"] < 0.01, round(r["pair"], 4))
    run("pile", "collisions", "pile", 8)
    r = pg.evaluate("""() => { const c = PhysicsPlayground.labs.collisions; let maxOv=0;
      for (let i=0;i<c.n;i++) for (let j=i+1;j<c.n;j++){ const d=Math.hypot(c.x[j]-c.x[i],c.y[j]-c.y[i]); maxOv=Math.max(maxOv,(c.r[i]+c.r[j]-d)); }
      return { n: c.n, rms: c.stats().vrms, max_overlap_px: maxOv } }""")
    ok("pile_ball_count", r["n"] == 200, r["n"])
    ok("pile_settles", r["rms"] < 60, round(r["rms"], 1))
    ok("pile_overlap_small", r["max_overlap_px"] < 3, round(r["max_overlap_px"], 2))

    # ---- collisions: the divider, Maxwell's demon, Newton's cradle and the mean free path
    LEAKS = """() => { const c = PhysicsPlayground.labs.collisions; let bad = 0;
      for (let i = 0; i < c.n; i++) if ((c.kind[i] === 0) !== (c.x[i] < c.w / 2)) bad++; return bad }"""
    run("sealed", "collisions", "mix", 10, {"gap": 0})
    ok("divider_sealed_holds", pg.evaluate(LEAKS) == 0, pg.evaluate(LEAKS))
    # Fourteen times the gas's speed, thousands of px/s: a ball crosses the 6 px rail within one step, and is sent back.
    pg.evaluate("""() => { const P = PhysicsPlayground; P.pause(); P.select('collisions'); P.preset('mix'); const c = P.active; c.p.gap = 0;
      for (let i = 0; i < c.n; i++) { c.vx[i] *= 14; c.vy[i] *= 14; } }""")
    run("sealed_fast", "collisions", None, 6)
    ok("divider_holds_fast_balls", pg.evaluate(LEAKS) == 0, (pg.evaluate(LEAKS), round(pg.evaluate("PhysicsPlayground.labs.collisions.stats().vmax"))))
    SIDES = """() => { const c = PhysicsPlayground.labs.collisions, s = c.sides(); return { ratio: s.kTR / s.kTL, mix: s.mix, dS: s.dS, dec: c.dec, e: c.stats().etot } }"""
    pg.evaluate("() => { const P = PhysicsPlayground; P.pause(); P.select('collisions'); P.preset('demon'); }")
    e0 = pg.evaluate(SIDES)["e"]
    run("demon", "collisions", None, 40)
    r = pg.evaluate(SIDES)
    ok("demon_sorts_the_gas", r["ratio"] > 1.4 and r["dec"] > 50, (round(r["ratio"], 2), r["dec"]))
    ok("demon_does_no_work", abs(r["e"] / e0 - 1) < 1e-9, r["e"] / e0 - 1)
    ok("demon_pays_landauer", r["dS"] < 0 and r["dec"] * math.log(2) > -r["dS"], (round(r["dS"], 1), round(r["dec"] * math.log(2))))
    pg.evaluate("() => { const P = PhysicsPlayground; P.pause(); P.select('collisions'); P.preset('heat'); }")
    h0 = pg.evaluate(SIDES)
    run("heat", "collisions", None, 60)
    r = pg.evaluate(SIDES)
    ok("heat_flows_until_the_sides_agree", math.log(1 / h0["ratio"]) > 2 and abs(math.log(r["ratio"])) < 0.3 and abs(r["e"] / h0["e"] - 1) < 1e-9, (round(1 / h0["ratio"], 2), round(1 / r["ratio"], 2)))
    run("mix", "collisions", "mix", 40)
    r = pg.evaluate(SIDES)
    ok("two_gases_mix", r["mix"] > 0.7, round(r["mix"], 3))
    run("cradle", "collisions", "cradle", 0.6)
    r = pg.evaluate("""() => { const c = PhysicsPlayground.labs.collisions, v = {}; for (let i = 0; i < c.n; i++) v[c.uid[i]] = Math.hypot(c.vx[i], c.vy[i]); return v }""")
    ok("cradle_one_in_one_out", abs(r["5"] - 700) < 7 and all(r[k] < 7 for k in r if k != "5"), {k: round(v) for k, v in r.items()})
    run("free_path", "collisions", "gas", 30)
    r = pg.evaluate("""() => { const c = PhysicsPlayground.labs.collisions, phi = c.stats().phi, n = c.n / (c.w * c.h), g = (1 - 7 * phi / 16) / (1 - phi) ** 2;
      return { sim: c.mfp, theory: 1 / (2 * Math.SQRT2 * n * 2 * c.r[0] * g) } }""")
    ok("free_path_matches_enskog", abs(r["sim"] / r["theory"] - 1) < 0.08, (round(r["sim"], 1), round(r["theory"], 1)))

    # ---- collisions: wrapped edges. A ball out through one edge comes back in at the other on the same line and at
    # the same speed; a pair meets across the seam as it would anywhere else; and a divider never mistakes a ball
    # coming round through the seam for one crossing its rail.
    r = pg.evaluate("""() => {
      const P = PhysicsPlayground; P.pause(); P.select('collisions'); P.preset('gas'); const c = P.active, h = c.dt(), out = {};
      Object.assign(c.p, { gravity: 0, e: 1, drag: 0, mu: 0, divider: 'none', edges: 'sides' }); c.onParam('edges');
      c.n = 0; c.add(c.w - 20, 200, 600, 100, 10);
      for (let k = 0; k < 240; k++) c.step(h);
      out.side = Math.hypot(c.x[0] - (c.w - 20 + 600) % c.w, c.y[0] - 300) + Math.hypot(c.vx[0] - 600, c.vy[0] - 100);
      c.n = 0; c.add(c.w - 30, 300, 400, 0, 10); c.add(30, 300, -400, 0, 10);
      for (let k = 0; k < 60; k++) c.step(h);
      out.pair = Math.abs(c.vx[0] + 400) + Math.abs(c.vx[1] - 400);
      c.p.edges = 'all'; c.n = 0; c.add(300, 15, 0, -500, 10);
      for (let k = 0; k < 24; k++) c.step(h);
      out.top = Math.abs(c.y[0] - (15 - 50 + c.h)) + Math.abs(c.vy[0] + 500);
      P.preset('mix'); c.p.edges = 'sides'; c.onParam('edges');
      c.n = 0; c.add(c.w - 15, 50, 500, 0, 8);
      for (let k = 0; k < 24; k++) c.step(h);
      out.divider = Math.abs(c.x[0] - 35) + Math.abs(c.vx[0] - 500);
      // A resize leaves a ball partway through a wrapped edge where it is, and folds one a smaller box left out back
      // in at the other side; a bouncing edge still sets it back inside its wall.
      const W = c.w, H = c.h; c.p.edges = 'all'; c.n = 0; c.add(W - 2, 3, 0, 0, 10); c.add(W - 5, H / 2, 0, 0, 10);
      c.onResize(W, H); const kept = Math.abs(c.x[0] - (W - 2)) + Math.abs(c.y[0] - 3);
      c.onResize(W - 40, H); const folded = Math.abs(c.x[1] - 35);
      c.p.edges = 'bounce'; c.x[0] = W - 50; c.onResize(W - 60, H); const walled = Math.abs(c.x[1] - 35) + Math.abs(c.x[0] - (W - 60 - 10));
      c.onResize(W, H); out.resize = kept + folded + walled;
      // Two balls meeting head-on across a corner, through both seams at once, trade velocities as anywhere else.
      Object.assign(c.p, { edges: 'all', divider: 'none', gravity: 0, drag: 0, e: 1, mu: 0 }); c.onParam('edges');
      const s = 400 / Math.SQRT2; c.n = 0; c.add(W - 12, H - 12, s, s, 10); c.add(12, 12, -s, -s, 10);
      for (let k = 0; k < 48; k++) c.step(h);
      out.corner = Math.hypot(c.vx[0] + s, c.vy[0] + s) + Math.hypot(c.vx[1] - s, c.vy[1] - s);
      P.preset('gas'); return out;
    }""")
    ok("wrap_ball_comes_back_on_its_line", r["side"] < 1e-6, r["side"])
    ok("wrap_pair_meets_across_the_seam", r["pair"] < 1e-6, r["pair"])
    ok("wrap_all_crosses_the_top", r["top"] < 1e-6, r["top"])
    ok("wrap_divider_lets_the_seam_through", r["divider"] < 1e-6, r["divider"])
    ok("wrap_resize_folds_rather_than_clamps", r["resize"] < 1e-6, r["resize"])
    ok("wrap_pair_meets_across_a_corner", r["corner"] < 1e-6, r["corner"])
    # The gas with every edge wrapped: no walls, so its energy is exact, every ball stays in the box, none overlaps
    # another across a seam, and the pressure, read from the collisions alone (the virial), meets Henderson's equation.
    e0 = pg.evaluate("() => { const P = PhysicsPlayground; P.pause(); P.select('collisions'); P.preset('gas'); const c = P.active; c.p.edges = 'all'; c.onParam('edges'); return c.stats().etot }")
    run("wrap_gas", "collisions", None, 30)
    r = pg.evaluate("""() => { const c = PhysicsPlayground.labs.collisions, W = c.w, H = c.h; let out = 0, ov = 0;
      for (let i = 0; i < c.n; i++) { if (!(c.x[i] >= 0 && c.x[i] < W && c.y[i] >= 0 && c.y[i] < H)) out++;
        for (let j = i + 1; j < c.n; j++) { let dx = c.x[j] - c.x[i], dy = c.y[j] - c.y[i]; dx -= W * Math.round(dx / W); dy -= H * Math.round(dy / H);
          ov = Math.max(ov, c.r[i] + c.r[j] - Math.hypot(dx, dy)); } }
      const phi = c.stats().phi; return { e: c.stats().etot, out, ov, Z: c.Z, hend: (1 + phi * phi / 8) / (1 - phi) ** 2 } }""")
    ok("wrap_gas_keeps_its_energy", abs(r["e"] / e0 - 1) < 1e-9, r["e"] / e0 - 1)
    ok("wrap_gas_stays_in_the_box", r["out"] == 0, r["out"])
    ok("wrap_gas_no_overlap_across_seams", r["ov"] < 0.5, round(r["ov"], 3))
    ok("wrap_gas_virial_matches_henderson", abs(r["Z"] / r["hend"] - 1) < 0.03, (round(r["Z"], 4), round(r["hend"], 4)))
    # Under gravity: with the sides wrapped a pile keeps its floor; with every edge wrapped and drag, the gas falls
    # for ever at terminal speed, g / drag less the step's own share of drag.
    run("wrap_pile", "collisions", "pile", 8, {"edges": "sides"})
    r = pg.evaluate("""() => { const c = PhysicsPlayground.labs.collisions; let low = 0, ov = 0;
      for (let i = 0; i < c.n; i++) { low = Math.max(low, c.y[i] + c.r[i]);
        for (let j = i + 1; j < c.n; j++) { let dx = c.x[j] - c.x[i]; dx -= c.w * Math.round(dx / c.w); ov = Math.max(ov, c.r[i] + c.r[j] - Math.hypot(dx, c.y[j] - c.y[i])); } }
      return { rms: c.stats().vrms, low, h: c.h, ov } }""")
    ok("wrap_pile_keeps_its_floor", r["low"] <= r["h"] + 0.5 and r["rms"] < 60, (round(r["low"], 1), r["h"], round(r["rms"], 1)))
    ok("wrap_pile_overlap_small", r["ov"] < 3, round(r["ov"], 2))
    run("wrap_fall", "collisions", "gas", 8, {"edges": "all", "gravity": 900, "drag": 1})
    r = pg.evaluate("""() => { const c = PhysicsPlayground.labs.collisions, h = c.dt(); let m = 0, p = 0;
      for (let i = 0; i < c.n; i++) { const mi = c.r[i] ** 2; m += mi; p += mi * c.vy[i]; } return { v: p / m, vt: 900 * (1 - h) } }""")
    ok("wrap_fall_reaches_terminal_speed", abs(r["v"] / r["vt"] - 1) < 0.01, (round(r["v"], 1), round(r["vt"], 1)))
    pg.evaluate("() => PhysicsPlayground.preset('gas')")

    # ---- waves: stability + fringes
    run("double", "waves", "double", 15)
    r = pg.evaluate("""() => { const w = PhysicsPlayground.labs.waves; let m=0, bad=0;
      for (const v of w.u) { if (!Number.isFinite(v)) bad++; else m=Math.max(m,Math.abs(v)); }
      const xd=w.detectorX(), prof=[]; for (let y=0;y<w.Ny;y++) prof.push(w.inten[y*w.Nx+xd]);
      const mx=Math.max(...prof); let peaks=0; for (let y=2;y<prof.length-2;y++) if (prof[y]>prof[y-1]&&prof[y]>=prof[y+1]&&prof[y]>0.25*mx) peaks++;
      return { maxU: m, nonFinite: bad, detectorPeaks: peaks, Nx: w.Nx, Ny: w.Ny } }""")
    ok("double_finite", r["nonFinite"] == 0, r["nonFinite"])
    ok("double_bounded", 0 < r["maxU"] < 10, round(r["maxU"], 3))
    ok("double_fringes", r["detectorPeaks"] >= 3, r["detectorPeaks"])
    ok("double_grid_size", r["Nx"] > 100 and r["Ny"] > 50, (r["Nx"], r["Ny"]))
    run("mach", "waves", "doppler", 10, {"srcSpeed": 1.4, "c": 120})
    r = pg.evaluate("""() => { const w = PhysicsPlayground.labs.waves; let m=0, bad=0;
      for (const v of w.u) { if (!Number.isFinite(v)) bad++; else m=Math.max(m,Math.abs(v)); } return { maxU: m, nonFinite: bad } }""")
    ok("mach_finite", r["nonFinite"] == 0, r["nonFinite"])
    ok("mach_bounded", 0 < r["maxU"] < 5, round(r["maxU"], 3))
    # A scene sets only the settings it names, so the wave speed the Mach check borrowed goes back before the next scene.
    pg.evaluate("() => { PhysicsPlayground.labs.waves.p.c = 60; }")
    # Standing waves: at a resonance the nodes stand half a wavelength apart and the cavity rings; between two it stays quiet.
    STAND = """() => { const w = PhysicsPlayground.labs.waves, R = w.resonances(); return { nodes: w.nodeSpacing(), half: w.p.c / w.p.f / 2, gain: w.cavityGain(), m: R.m, maxU: w.maxU } }"""
    run("standing", "waves", "standing", 20)
    r = pg.evaluate(STAND)
    ok("standing_nodes_half_wavelength", abs(r["nodes"] / r["half"] - 1) < 0.01, (round(r["nodes"], 3), round(r["half"], 3)))
    ok("standing_rings_at_resonance", abs(r["m"] - round(r["m"])) < 0.01 and 5 < r["gain"] < 12 and r["maxU"] < 12, (round(r["m"], 3), round(r["gain"], 2), round(r["maxU"], 2)))
    # Halfway between two resonances the same cavity swings a fraction as hard. How hard depends on the tank's height,
    # since the absorbing top and bottom feed ripples across it (1.06 to 1.43 at the default wave speed, 1.97 at twice
    # it), so the check holds it against the resonant gain just measured, not a fixed number.
    ringing = r["gain"]
    run("standing_off", "waves", "standing", 20, {"f": 3.0})
    r = pg.evaluate(STAND)
    ok("standing_quiet_between_resonances", abs(r["m"] % 1 - 0.5) < 0.01 and r["gain"] < ringing / 4, (round(r["m"], 3), round(r["gain"], 2), round(ringing, 2)))
    # The elliptical mirror gathers a source at one focus into the other. The brightest point lies inside the focal spot,
    # about half a wavelength across, where the direct wave from the source, crossing it, puts it: measured 0.01 to
    # 0.29 wavelengths from the focus over six window sizes and three frequencies. So the bound is a third of one.
    run("ellipse", "waves", "ellipse", 15)
    r = pg.evaluate("""() => { const w = PhysicsPlayground.labs.waves, E = w.ellipse; return { at: w.ellipseFocus(), x2: E.x2, lam: w.p.c / w.p.f } }""")
    ok("ellipse_far_focus", abs(r["at"] - r["x2"]) < r["lam"] / 3, (round(r["at"], 2), round(r["x2"], 2), round(r["lam"] / 3, 2)))
    # Beats: the probe times 1 / |f1 - f2| between the quiet moments.
    run("beats", "waves", "beats", 12)
    r = pg.evaluate("""() => { const w = PhysicsPlayground.labs.waves, fs = w.frequencies(); return { bp: w.beatPeriod(w.probes[0]), T: 1 / (fs[1] - fs[0]), n: fs.length } }""")
    ok("beats_period", r["n"] == 2 and abs(r["bp"] / r["T"] - 1) < 0.02, (r["bp"], r["T"]))
    # A probe counts the source's own frequency from the crests passing under it.
    pg.evaluate(RUN, ["waves", "twosrc", 0.0, None])
    pg.evaluate("() => { const w = PhysicsPlayground.labs.waves; w.addProbe(w.Nx * 0.7, w.Ny * 0.5); }")
    run("probe", "waves", None, 10)
    r = pg.evaluate("""() => { const w = PhysicsPlayground.labs.waves, st = w.probeStats(w.probes[0]); return { f: st.f, f0: w.p.f, n: st.span } }""")
    ok("probe_counts_source_frequency", abs(r["f"] / r["f0"] - 1) < 0.01 and r["n"] >= 7.9, (r["f"], r["f0"], r["n"]))

    # ---- chaos
    run("chaos", "chaos", "chaos", 30)
    r = pg.evaluate("""() => { const c = PhysicsPlayground.labs.chaos; const E=c.energy(0);
      return { drift_pct: (E-c.E0)/Math.abs(c.E0)*100, lyap: c.lyap, divergeAt: c.divergeAt } }""")
    ok("chaos_energy_conserved", abs(r["drift_pct"]) < 1e-3, r["drift_pct"])
    ok("chaos_lyapunov_positive", r["lyap"] is not None and r["lyap"] > 0.3, r["lyap"])
    ok("chaos_copies_diverge", r["divergeAt"] is not None and 0 < r["divergeAt"] < 30, r["divergeAt"])
    pg.evaluate(RUN, ["chaos", "mode", 0.0, None])
    r = pg.evaluate("""() => { const c = PhysicsPlayground.labs.chaos; const h=c.dt(); let worst=0, t=0, T=2*Math.PI/Math.sqrt((2-Math.SQRT2)*c.p.g);
      for (let i=0;i<Math.round(3*T/h);i++){ c.step(h); t+=h; const r=c.s[1]/c.s[0]; if (Math.abs(c.s[0])>0.05) worst=Math.max(worst,Math.abs(r-Math.SQRT2)); }
      return { predictedPeriod: T, worstRatioErr: worst, theta1_after_3T_deg: c.s[0]*180/Math.PI } }""")
    ok("mode_predicted_period", abs(r["predictedPeriod"] - 2 * math.pi / math.sqrt((2 - math.sqrt(2)) * 9.81)) < 1e-6, round(r["predictedPeriod"], 4))
    ok("mode_shape_holds", r["worstRatioErr"] < 0.1, round(r["worstRatioErr"], 4))
    ok("mode_returns_after_3T", abs(r["theta1_after_3T_deg"] - 10) < 0.5, round(r["theta1_after_3T_deg"], 3))
    # The light gate times the slow mode from its passes; a small opposed swing, the fast one. At 10 degrees the fast
    # mode's period stretches about 5 %, so its start is 3 degrees.
    pg.evaluate(RUN, ["chaos", "mode", 16.0, None])
    r = pg.evaluate("""() => { const c = PhysicsPlayground.labs.chaos, G = c.gatePeriod(), [wm] = c.modes(); return { T: G && G.mean, n: G && G.n, Tm: 2 * Math.PI / wm } }""")
    ok("gate_times_slow_mode", r["n"] == 4 and abs(r["T"] / r["Tm"] - 1) < 0.005, (r["T"], r["Tm"]))
    pg.evaluate("() => { const P = PhysicsPlayground; P.preset('mode'); P.setParam('theta1', 3); P.setParam('theta2', -4.2); P.pause(); }")
    pg.evaluate(RUN, ["chaos", None, 9.0, None])
    r = pg.evaluate("""() => { const c = PhysicsPlayground.labs.chaos, G = c.gatePeriod(), [, wp] = c.modes(); return { T: G && G.mean, n: G && G.n, Tp: 2 * Math.PI / wp, t1: c.p.theta1, t2: c.p.theta2 } }""")
    ok("gate_times_fast_mode", r["n"] == 4 and abs(r["T"] / r["Tp"] - 1) < 0.01 and r["t1"] == 3, (r["T"], r["Tp"], r["t1"], r["t2"]))
    # The fan across the Poincaré section at one energy: every dot keeps that energy, and after a minute some copies'
    # twins have parted (the chaotic sea) and some have not (the islands).
    pg.evaluate(RUN, ["chaos", "section", 60.0, None])
    r = pg.evaluate("""() => { const c = PhysicsPlayground.labs.chaos; return { worst: c.secWorst, dots: c.secAll, k: c.chaotic(), N: c.N, fan: !!c.tw } }""")
    ok("section_dots_keep_energy", r["dots"] > 300 and r["worst"] < 1e-6, (r["dots"], r["worst"]))
    ok("section_holds_sea_and_islands", r["fan"] and 0 < r["k"] < r["N"], (r["k"], r["N"]))
    # A start at the section's centre lies on the largest island there: the copies stay together through 30 passes.
    pg.evaluate("() => { const P = PhysicsPlayground, c = P.labs.chaos; c.startFromSection(c.secXY(0, 0)); P.pause(); }")
    pg.evaluate(RUN, ["chaos", None, 50.0, None])
    r = pg.evaluate("""() => { const c = PhysicsPlayground.labs.chaos; return { fan: c.p.fan, passes: c.gatePasses, parted: Number.isFinite(c.divergeAt) ? c.divergeAt : null, lyap: c.lyap } }""")
    ok("section_island_stays_together", not r["fan"] and r["passes"] >= 30 and r["parted"] is None, r)
    # The flip map: no start below the energy a flip needs flips.
    pg.evaluate(RUN, ["chaos", "flipmap", 0.0, None])
    r = pg.evaluate("() => PhysicsPlayground.labs.chaos.flipAll(64)")
    ok("flip_map_energy_bar_holds", r["total"] == 64 * 64 and r["barred"] > 0 and r["barredFlipped"] == 0, (r["barred"], r["barredFlipped"]))

    # ---- fluid
    run("dam", "fluid", "dam", 10)
    r = pg.evaluate("""() => { const f = PhysicsPlayground.labs.fluid; let bad=0, vmax=0, top=1e9;
      for (let i=0;i<f.n;i++){ if(!Number.isFinite(f.x[i])||!Number.isFinite(f.y[i])) bad++; vmax=Math.max(vmax,Math.hypot(f.vx[i],f.vy[i])); top=Math.min(top,f.y[i]); }
      f.after(); return { n: f.n, nonFinite: bad, peak: f.peak, mean: f.mean, vmax_px_s: vmax*f.U/f.TICK, depth_units: f.Hu-top, Hu: f.Hu, Wu: f.Wu, keLast: f.series.last() } }""")
    # At rest the column fills the tank floor to the depth its hexagonally packed particles cover.
    depth = r["n"] * 0.42 * 0.42 * 0.866 / r["Wu"]
    ok("dam_particle_count", r["n"] >= 300, r["n"])
    ok("dam_finite", r["nonFinite"] == 0, r["nonFinite"])
    ok("dam_not_compressed", r["peak"] < 1.5, round(r["peak"], 3))
    ok("dam_mean_density", 0.7 < r["mean"] < 1.2, round(r["mean"], 3))
    ok("dam_speed_sane", r["vmax_px_s"] < 800, round(r["vmax_px_s"], 1))
    ok("dam_depth_matches_volume", abs(r["depth_units"] - depth) < 1.5, (round(r["depth_units"], 2), round(depth, 2)))
    ok("dam_tank_size", r["Hu"] > 0 and r["Wu"] > r["Hu"], (round(r["Wu"], 1), round(r["Hu"], 1)))
    ok("dam_ke_recorded", r["keLast"] is not None and 0 <= r["keLast"] < 1e5, r["keLast"])
    run("zerog", "fluid", "zerog", 6)
    r = pg.evaluate("""() => { const f = PhysicsPlayground.labs.fluid; let cx=0, cy=0; for (let i=0;i<f.n;i++){cx+=f.x[i];cy+=f.y[i];} cx/=f.n; cy/=f.n;
      let r=0; for (let i=0;i<f.n;i++) r=Math.max(r,Math.hypot(f.x[i]-cx,f.y[i]-cy)); f.after(); return { maxRadius_units: r, expected_disc_R: Math.sqrt(f.n*0.42*0.42*0.866/Math.PI), peak: f.peak, mean: f.mean } }""")
    ok("zerog_forms_a_disc", 0.8 < r["maxRadius_units"] / r["expected_disc_R"] < 1.7, (round(r["maxRadius_units"], 2), round(r["expected_disc_R"], 2)))
    ok("zerog_not_compressed", r["peak"] < 1.5, round(r["peak"], 3))
    ok("zerog_mean_density", 0.7 < r["mean"] < 1.2, round(r["mean"], 3))
    # Floats ride at their Archimedes share, the density over the water's; the stone sinks to the floor; and once the
    # pool has settled, the energy map has nothing to show.
    run("floats", "fluid", "floats", 8)
    r = pg.evaluate("""() => { const f = PhysicsPlayground.labs.fluid; return { floats: f.obs.filter(o => o.rho != null).map(o => { const a = f.archimedes(o);
      return { rho: o.rho, sim: a && a.sim, theory: a && a.theory, sunk: a && a.sunk, floor: a && a.floor }; }), conc: f.conc, amt: f.heatAmt } }""")
    # A settled pool is slightly stiff and has some surface tension, so a float can stop up to a tenth off its level,
    # most often high; but the denser a float, the deeper it always rides.
    light = sorted((x["rho"], round(x["sim"], 3)) for x in r["floats"] if x["rho"] < 1)
    ok("floats_ride_by_archimedes", len(light) == 3 and all(abs(s - rho) < 0.1 for rho, s in light) and light[0][1] < light[1][1] < light[2][1], light)
    ok("floats_stone_sinks", any(x["rho"] > 1 and x["sunk"] and x["floor"] for x in r["floats"]), [(x["rho"], x["sunk"], x["floor"]) for x in r["floats"] if x["rho"] > 1])
    ok("floats_settled_pool_is_quiet", (r["conc"] is None or math.isnan(r["conc"])) and r["amt"] < 0.15, (r["conc"], round(r["amt"], 3)))
    # A float set with the Float tool lands on the water under the click, however high the click, and settles
    # three-quarters under at three-quarters the water's density.
    r = pg.evaluate("""() => { const f = PhysicsPlayground.labs.fluid, h = f.dt(); f.obs = f.obs.filter(o => o.rho > 1);
      f.p.tool = 'float'; f.p.floatRho = 0.75; f.p.floatR = 2.4; f.pointerDown({ x: f.Wu * 0.35 * f.U, y: 2 * f.U }); f.ptr = null; f.p.tool = 'stir';
      const o = f.obs[f.obs.length - 1], y0 = o.y; for (let i = 0; i < 8 / h; i++) { f.step(h); f.t += h; f.after(h); }
      const a = f.archimedes(o); return { y0, r: o.r, top: f.surfaceUnder(o.x, o.r), sim: a && a.sim, sunk: a && a.sunk } }""")
    ok("float_tool_sets_on_the_water", r["y0"] > 2 + r["r"], round(r["y0"], 2))
    ok("float_tool_float_settles", r["sim"] is not None and not r["sunk"] and abs(r["sim"] - 0.75) < 0.06, r["sim"] and round(r["sim"], 3))
    # A slosh wakes the whole pool, so the energy is spread wide, not packed.
    r = pg.evaluate("""() => { const f = PhysicsPlayground.labs.fluid, h = f.dt(); f.slosh(); let amt = 0, conc = 0;
      for (let i = 0; i < 240; i++) { f.step(h); f.t += h; f.after(h); amt = Math.max(amt, f.heatAmt); conc = Math.max(conc, f.conc || 0); } return { amt, conc } }""")
    ok("slosh_wakes_the_pool", r["amt"] > 0.3 and 0 < r["conc"] < 0.35, (round(r["amt"], 3), round(r["conc"], 3)))
    # A breaking dam packs its energy into the surge, and it spreads as the surge breaks.
    pg.evaluate(RUN, ["fluid", "dam", 0, None])
    r = pg.evaluate("""() => { const f = PhysicsPlayground.labs.fluid, h = f.dt(); let packed = 0, spread = 1;
      for (let i = 0; i < 4 / h; i++) { f.step(h); f.t += h; f.after(h); if (Number.isFinite(f.conc)) { if (f.t < 1.5) packed = Math.max(packed, f.conc); else spread = Math.min(spread, f.conc); } }
      return { packed, spread } }""")
    ok("dam_energy_packed_then_spread", r["packed"] >= 0.35 and r["spread"] < 0.3, (round(r["packed"], 3), round(r["spread"], 3)))

    # ---- cloth
    run("flag", "cloth", "flag", 10)
    r = pg.evaluate("""() => { const c = PhysicsPlayground.labs.cloth; let bad=0, alive=0;
      for (let i=0;i<c.n;i++) if(!Number.isFinite(c.x[i])) bad++; for (let k=0;k<c.L;k++) alive+=c.alive[k]; return { n:c.n, L:c.L, alive, nonFinite: bad } }""")
    ok("flag_finite", r["nonFinite"] == 0, r["nonFinite"])
    ok("flag_has_mesh", r["n"] > 0 and r["L"] > r["n"], (r["n"], r["L"]))
    ok("flag_stays_whole", r["alive"] == r["L"], (r["alive"], r["L"]))
    # A hanging chain settles on the catenary of its own length and span, and not on the parabola; the cable of a
    # loaded span on the parabola, and not on the catenary; and the pins pull up what hangs between them, a weight too.
    FIT = "() => { const c = PhysicsPlayground.labs.cloth, F = c.lineFit(); return F && { cat: F.rmsCat, par: F.rmsPar, h: F.h, hL: F.hL, v: F.v } }"
    pg.evaluate(RUN, ["cloth", "chain", 8, None])
    r = pg.evaluate(FIT)
    ok("chain_hangs_as_catenary", r is not None and r["cat"] < 0.001 and r["par"] > 0.01 and abs(r["h"] / r["hL"] - 1) < 0.002, r)
    pg.evaluate(RUN, ["cloth", "span", 8, None])
    r = pg.evaluate(FIT)
    ok("span_hangs_as_parabola", r is not None and r["par"] < 0.001 and r["cat"] > 0.01, r)
    pg.evaluate(RUN, ["cloth", "chain", 6, None])
    r = pg.evaluate("""() => { const c = PhysicsPlayground.labs.cloth, h = c.dt(); c.setWeight(c.n >> 1, 200);
      for (let i = 0; i < 10 / h; i++) { c.step(h); c.t += h; if (c.after) c.after(h); }
      const still = { why: c.weighable(), W: c.hungN(), pull: c.pinPullN(), even: c.lineFit().even };
      c.p.wind = 300; still.windy = c.weighable(); c.p.wind = 0; return still }""")
    ok("pins_carry_the_weight", r["why"] is None and abs(r["pull"] / r["W"] - 1) < 0.005 and not r["even"], r)
    ok("weighing_waits_for_still_air", isinstance(r["windy"], str) and len(r["windy"]) > 0, r["windy"])

    # ---- fields
    # The field summed along any path is the fall in potential between its ends, whatever way it goes, and nothing
    # round a loop; E is the slope of V, plate or no plate.
    pg.evaluate(RUN, ["fields", "dipole", 0.5, None])
    PATHS = """(roads => { const L = PhysicsPlayground.labs.fields, out = [];
      for (const [pts, closed] of roads) { L.path = { pts: pts.map((u, k) => u * (k % 2 ? L.h : L.w)), closed, rev: ++L.pathSeq }; const v = L.pathRead();
        out.push({ rel: Math.abs(v.I - (closed ? 0 : v.dV)) / v.gross, I: v.I, dV: v.dV, gross: v.gross }); }
      return out; })"""
    r = pg.evaluate(PATHS, [[[0.32, 0.3, 0.68, 0.62], False], [[0.32, 0.3, 0.2, 0.75, 0.5, 0.9, 0.68, 0.62], False], [[0.15, 0.3, 0.38, 0.25, 0.38, 0.75, 0.15, 0.75], True]])
    ok("path_integral_is_the_fall", r[0]["rel"] < 1e-9 and r[1]["rel"] < 1e-9 and abs(r[0]["I"] - r[1]["I"]) < 1e-9 * r[1]["gross"], r[:2])
    ok("loop_integral_is_zero", r[2]["rel"] < 1e-9 and r[2]["gross"] > 0, r[2])
    SLOPE = """() => { const L = PhysicsPlayground.labs.fields, e = [0, 0], h = 1e-3; let worst = 0;
      for (const [u, v] of [[0.2, 0.3], [0.45, 0.6], [0.6, 0.2], [0.3, 0.8]]) { const x = u * L.w, y = v * L.h; L.E(x, y, e);
        const gx = -(L.Vat(x + h, y) - L.Vat(x - h, y)) / (2 * h), gy = -(L.Vat(x, y + h) - L.Vat(x, y - h)) / (2 * h);
        worst = Math.max(worst, Math.hypot(gx - e[0], gy - e[1]) / Math.hypot(e[0], e[1])); }
      return worst; }"""
    # A grounded plate: the field meets it square, it holds V = 0, there is no field behind it, and the field at the
    # plate opposite the charge is twice the bare charge's, as its image says; the image's pull is Kq²/(2d)².
    pg.evaluate(RUN, ["fields", "plate", 0.5, None])
    r = pg.evaluate("""() => { const L = PhysicsPlayground.labs.fields, c = L.charges[0], xp = L.plate.x, d = xp - c.x, f = [0, 0]; let worst = 0, vmax = 0;
      for (let y = 4; y < L.h; y += 8) { L.E(xp - 1e-6, y, f); worst = Math.max(worst, Math.atan2(Math.abs(f[1]), Math.abs(f[0]))); vmax = Math.max(vmax, Math.abs(L.Vat(xp - 1e-9, y))); }
      L.E(xp - 1e-6, c.y, f); const Ep = Math.hypot(f[0], f[1]), b = [0, 0]; L.E(xp + 20, c.y, b);
      return { d, worstDeg: worst * 180 / Math.PI, vmax, vNear: Math.abs(L.Vat(c.x + 20, c.y)), Ep, want: 2 * L.K() * Math.abs(c.q) / (d * d), img: L.imageField(c),
        imgWant: L.K() * Math.abs(c.q) / (4 * d * d), behind: Math.hypot(b[0], b[1]) + Math.abs(L.Vat(xp + 20, c.y)) }; }""")
    ok("plate_field_meets_it_square", r["worstDeg"] < 1e-3 and r["vmax"] < 1e-6 * r["vNear"] and r["behind"] == 0, r)
    ok("plate_field_is_twice_the_charge", abs(r["Ep"] / r["want"] - 1) < 0.02 and abs(r["img"] / r["imgWant"] - 1) < 0.005, r)
    ok("e_is_minus_grad_v", pg.evaluate(SLOPE) < 1e-4, pg.evaluate(SLOPE))
    # The spectrometer: the selector passes E/B only, and ions of each q/m land in one line, 2v/(q/m)B from the slit.
    pg.evaluate(RUN, ["fields", "spectro", 30, None])
    r = pg.evaluate("""() => { const L = PhysicsPlayground.labs.fields, v = L.p.E0 / L.p.B, by = {};
      for (const x of L.lands) (by[x.qm] = by[x.qm] || []).push(x.d);
      const lines = L.detLines().map(R => ({ qm: R.qm, n: R.n, d: R.d, want: 2 * v / (R.qm * L.p.B), spread: Math.max(...by[R.qm]) - Math.min(...by[R.qm]) }));
      return { lines, landed: L.landed, struck: L.selStruck, sane: L.sane() }; }""")
    ln = r["lines"]
    ok("spectro_lines_where_due", len(ln) == 2 and all(x["n"] >= 2 and abs(x["d"] / x["want"] - 1) < 0.002 and x["spread"] < 0.5 for x in ln) and r["struck"] > 0 and r["sane"], r)
    # A save from before 2.30.0 has no plate, selector, landings or paths, and still loads.
    r = pg.evaluate("""() => { const L = PhysicsPlayground.labs.fields, s = L.snapshot();
      for (const k of ['plate', 'vsel', 'lands', 'landed', 'selStruck', 'beamN', 'path', 'pathPrev', 'pathLog', 'pathDone']) delete s[k];
      const ok = L.restore(s); return { ok, plate: L.plate, vsel: L.vsel, lands: L.lands.length, path: L.path, sane: L.sane(), n: L.n }; }""")
    ok("old_fields_save_loads", r["ok"] and r["plate"] is None and r["vsel"] is None and r["lands"] == 0 and r["path"] is None and r["sane"], r)

    # ---- keyboard
    pg.evaluate("() => { PhysicsPlayground.select('gravity'); PhysicsPlayground.play(); document.activeElement && document.activeElement.blur(); }")
    pg.keyboard.press("2"); ok("key_2_selects_collisions", pg.evaluate("PhysicsPlayground.active.id") == "collisions")
    pg.keyboard.press("Space"); ok("space_pauses", pg.evaluate("PhysicsPlayground.state.running") is False)
    pg.focus("#tab-collisions"); pg.keyboard.press("ArrowRight")
    r = pg.evaluate("PhysicsPlayground.active.id + ' focus=' + document.activeElement.id")
    ok("arrow_moves_tab_and_focus", r == "fluid focus=tab-fluid", r)
    ok("hash_follows_tab", pg.evaluate("location.hash") == "#fluid", pg.evaluate("location.hash"))
    b.close()
finish()
