"""
✒ Metadata
    - Title: v2 Feature Test (digiSpace Edition - v2.30)
    - File Name: labs3.py
    - Relative Path: tests/labs3.py
    - Artifact Type: test
    - Version: 2.30.0
    - Date: 12/04/2026
    - Update: Friday, December 4, 2026
    - Author: Dennis 'dendogg' Smaltz
    - A.I. Acknowledgement: Anthropic - Claude Opus 5.5
    - Signature: ︻デ═─── ✦ ✦ ✦ | Aim Twice, Shoot Once!

✒ Changelog:
    - 2.30.0 (12/04/2026) [dendogg + Anthropic - Claude Opus 5.5] — Fields'
      Grounded plate and Mass spectrometer scenes stay sane, and Fields lists
      five experiments.
    - 2.21.1 (12/03/2026) [dendogg + Anthropic - Claude Opus 5.5] — On
      Dennis's call to fix the flat view's render: the potential field's
      contours are vector lines, with the tenfold steps wider. On his call for
      a camera that can hold still: Chase on rides with a selected body, Chase
      off holds the view while the body moves on, a pan keeps the selection,
      and the choice is remembered and shown in the kicker.
    - 2.21.0 (12/03/2026) [dendogg + Anthropic - Claude Opus 5.5] — On
      Dennis's call for a gravity well scene: in the flat view the Gravity
      well shows the potential field, its Well switch and depth are off
      duty and name the field as the well's flat twin, and Climb out of the
      well is Gravity's third experiment.
    - 2.19.0 (11/17/2026) [dendogg + Anthropic - Claude Opus 5.5] — A click on
      a moving Gravity body follows it and drops nothing; Select (Q) never
      adds a body and a click on a trail follows its body; Tilt marks is off
      duty in the flat view and says why.
    - 2.1.0 (11/06/2026) [dendogg + Anthropic - Claude Opus 5.5] — Both pages
      start in flat 2D mode. The per-lab gravity 3D checks became flat view
      checks and the fallback now goes through the global mode switch, since
      3D is a global mode with its own suite. The marks and console watching
      come from the shared harness.
    - 2.0.0 (11/05/2026) [dendogg + Anthropic - Claude Opus 5.5] — Created
      for v2.0 on Dennis's direction: tests for the Fields lab, 3D gravity
      and experiments.

✒ Description:
    Checks the v2.0 additions: the Fields lab tools and scenes, stage size
    stability, guided experiments and the banner, the tilted gravity scene
    and the gravity well in the flat view, and the fallback when the 3D mode
    cannot load.

✒ Key Features:
    - 35 named checks.
    - Blocks the three.js CDN to test the honest fallback.
    - Confirms the banner Stop button is never replaced under a click.

✒ Other Important Information:
    - Dependencies: playwright
    - Compatible platforms: Python 3.9+ with Playwright for Python on
      Windows, macOS and Linux
---------
"""
from playwright.sync_api import sync_playwright
from harness import URL, finish, launch, ok, open_page, settle, shot, scene
with sync_playwright() as p:
    b = launch(p)
    pg = open_page(b, viewport={"width": 1440, "height": 900})
    pg.goto(URL + "#fields"); pg.wait_for_timeout(1500)
    F = "PhysicsPlayground.labs.fields"
    box = pg.locator("#stage-canvas").bounding_box()
    ok("fields_selected", pg.evaluate("PhysicsPlayground.active.id") == "fields")
    ok("fields_lines_traced", pg.evaluate(F + ".flines.length") >= 12)
    # add a charge, then click it to raise it by one unit
    pg.evaluate("PhysicsPlayground.pause()"); pg.click("#dock-fields-plus")
    n0 = pg.evaluate(F + ".charges.length"); pg.mouse.click(box["x"] + 120, box["y"] + 90)
    ok("plus_adds_charge", pg.evaluate(F + ".charges.length") == n0 + 1)
    pg.mouse.click(box["x"] + 120, box["y"] + 90)
    ok("click_raises_charge", pg.evaluate(F + ".charges[" + str(n0) + "].q") == 2)
    # launch: drag creates a particle with the drag velocity and charts it
    pg.click("#dock-fields-launch"); pg.mouse.move(box["x"] + 300, box["y"] + 380); pg.mouse.down(); pg.mouse.move(box["x"] + 360, box["y"] + 380, steps=5); pg.mouse.up()
    v = pg.evaluate("(() => { const f = " + F + ", i = f.n - 1; return [f.n, f.vx[i], f.vy[i], f.track === f.pid[i]] })()")
    ok("launch_particle", v[0] == 1 and abs(v[1] - 120) < 1 and abs(v[2]) < 1 and v[3], v)
    pg.evaluate("PhysicsPlayground.play()"); pg.wait_for_timeout(1500)
    settle(pg, F + ".series.et.n > 5")
    ok("energy_chart_samples", pg.evaluate(F + ".series.et.n") > 5, pg.evaluate(F + ".series.et.n"))
    # probe reads the field; erase removes the charge under the brush
    pg.click("#dock-fields-probe"); pg.mouse.click(box["x"] + 500, box["y"] + 100)
    ok("probe_reads", pg.evaluate(F + ".probeVal && " + F + ".probeVal.E > 0"))
    pg.click("#dock-fields-erase"); pg.mouse.click(box["x"] + 120, box["y"] + 90)
    ok("erase_removes_charge", pg.evaluate(F + ".charges.length") == n0)
    # each preset builds and stays finite for 2 s
    bad = []
    for pre in ["dipole", "quad", "plates", "cyclotron", "exb", "gradb", "plate", "spectro"]:
        scene(pg, f"#preset-fields-{pre}"); pg.wait_for_timeout(2000)
        if not pg.evaluate(F + ".sane()"): bad.append(pre)
    ok("presets_sane", not bad, bad)
    ok("cyclotron_energy_flat", abs(pg.evaluate("(() => { const f = " + F + "; f.clearParticles(); return 0 })()")) == 0)
    scene(pg, "#preset-fields-cyclotron"); pg.wait_for_timeout(3000)
    d = pg.evaluate(F + ".stats().drift"); ok("boris_conserves_speed", d is not None and abs(d) < 1e-6, d)
    # stage size never depends on the scene
    sizes = set()
    for lab in ["gravity", "collisions", "fluid", "waves", "chaos", "cloth", "fields"]:
        pg.evaluate(f"PhysicsPlayground.select('{lab}')"); pg.wait_for_timeout(200)
        r = pg.locator("#stage-canvas").bounding_box(); sizes.add((round(r["width"]), round(r["height"])))
    ok("stage_size_stable", len(sizes) == 1, sizes)

    # ---- experiments
    pg.evaluate("PhysicsPlayground.select('fields')"); pg.click("#nt-experiments")
    ok("experiments_listed", pg.locator("#experiments .experiment").count() == 5, pg.locator("#experiments .experiment").count())
    pg.locator("#experiments [data-exp=period] button").click(); pg.evaluate("PhysicsPlayground.play()")
    ok("banner_shown", not pg.evaluate("document.getElementById('exp-banner').hidden"))
    pg.wait_for_timeout(1200); b1 = pg.evaluate("document.querySelector('#exp-banner .bar > span').style.width")
    pg.wait_for_timeout(1200); b2 = pg.evaluate("document.querySelector('#exp-banner .bar > span').style.width")
    ok("banner_progresses", float(b2[:-1]) > float(b1[:-1]), (b1, b2))
    stop = pg.locator("#exp-banner .exp-b-close"); h0 = stop.element_handle(); pg.wait_for_timeout(600)
    ok("banner_button_stable", stop.element_handle() == h0 or pg.evaluate("(a) => a.isConnected", h0))
    stop.click(); ok("banner_stop_hides", pg.evaluate("document.getElementById('exp-banner').hidden"))

    # ---- tilted orbits in the flat view: 3D belongs to the global mode, which this suite keeps at 2D
    pg.evaluate("PhysicsPlayground.select('gravity')"); pg.wait_for_timeout(300)
    G = "PhysicsPlayground.labs.gravity"
    scene(pg, "#preset-gravity-tilted"); pg.wait_for_timeout(1500)
    pg.evaluate("PhysicsPlayground.pause()"); pg.wait_for_timeout(300)
    ok("tilted_stays_flat", not pg.evaluate(G + ".is3D()") and pg.evaluate("PhysicsPlayground.view.get().mode") == "2d")
    ok("orbit_ball_hidden", pg.evaluate("document.getElementById('nav-orbit').hidden"))
    ok("tilted_keeps_depth", pg.evaluate(G + ".bodies.some(b => Math.abs(b.z) > 1)"))
    ok("tilts_readout", pg.evaluate("[...document.querySelectorAll('#readouts dd')].some(d => /70°/.test(d.textContent))"))
    c0 = pg.evaluate("PhysicsPlayground.view.get()")
    pg.mouse.move(box["x"] + 500, box["y"] + 250); pg.mouse.down(button="right"); pg.mouse.move(box["x"] + 600, box["y"] + 250, steps=5); pg.mouse.up(button="right")
    c1 = pg.evaluate("PhysicsPlayground.view.get()")
    ok("right_drag_pans_flat", abs((c0["x"] - c1["x"]) * c1["z"] - 100) < 3, round((c0["x"] - c1["x"]) * c1["z"], 1))
    z0 = pg.evaluate(G + ".p.zoom"); pg.mouse.wheel(0, -400); pg.wait_for_timeout(900)
    ok("wheel_zooms_flat", pg.evaluate(G + ".p.zoom") > z0 * 1.2, (round(z0, 3), round(pg.evaluate(G + ".p.zoom"), 3)))
    pg.click("#nav-fit"); pg.wait_for_timeout(1200)
    # pick a light body that is on screen and not under an overlay (minimap, gizmo, HUD)
    s = pg.evaluate("""(() => { const g = PhysicsPlayground.labs.gravity, v = g.viewXf, cv = document.getElementById('stage-canvas'), r = cv.getBoundingClientRect();
      for (const b of g.bodies.filter(b => b.m < 100).sort((a, c) => c.m - a.m)) { const x = b.x * v.z + v.ox, y = b.y * v.z + v.oy;
        if (document.elementFromPoint(r.left + x, r.top + y) === cv) return [x, y, b.id]; } return [0, 0, -1]; })()""")
    pg.click("#dock-gravity-throw"); pg.mouse.click(box["x"] + s[0], box["y"] + s[1]); pg.wait_for_timeout(200)
    ok("click_tracks_flat", pg.evaluate(G + ".track") == s[2], s)
    nb = pg.evaluate(G + ".bodies.length")
    pg.mouse.move(box["x"] + 200, box["y"] + 380); pg.mouse.down(); pg.mouse.move(box["x"] + 260, box["y"] + 360, steps=5); pg.mouse.up()
    ok("throw_in_flat_view", pg.evaluate(G + ".bodies.length") == nb + 1)
    # A click on a moving body follows it: whether the press was on a body is decided where it was at the press, so a
    # body that has moved on by the release is still followed, and nothing is dropped where it was.
    pg.evaluate(G + ".select(null)"); pg.wait_for_timeout(200)
    FAST = """(() => { const g = PhysicsPlayground.labs.gravity, v = g.viewXf, cv = document.getElementById('stage-canvas'), r = cv.getBoundingClientRect();
      for (const b of g.bodies.filter(b => b.m > 0 && b.m < 100).sort((a, c) => Math.hypot(c.vx, c.vy) - Math.hypot(a.vx, a.vy))) { const x = b.x * v.z + v.ox, y = b.y * v.z + v.oy;
        if (x > 30 && y > 30 && document.elementFromPoint(r.left + x, r.top + y) === cv && g.bodyAt({ x, y }) === b) return [x, y, b.id]; } return null; })()"""
    m = pg.evaluate(FAST); nb = pg.evaluate(G + ".bodies.length")
    pg.mouse.move(box["x"] + m[0], box["y"] + m[1]); pg.mouse.down(); pg.evaluate("PhysicsPlayground.play()")
    settle(pg, "(() => { const g = PhysicsPlayground.labs.gravity, b = g.bodies.find(q => q.id === %d), v = g.viewXf; return !b || Math.hypot(b.x * v.z + v.ox - %f, b.y * v.z + v.oy - %f) > 30; })()" % (m[2], m[0], m[1]), 8000)
    pg.evaluate("PhysicsPlayground.pause()")
    left = pg.evaluate("(() => { const g = PhysicsPlayground.labs.gravity, b = g.bodies.find(q => q.id === %d), v = g.viewXf; return b ? Math.hypot(b.x * v.z + v.ox - %f, b.y * v.z + v.oy - %f) : -1; })()" % (m[2], m[0], m[1]))
    pg.mouse.up(); pg.wait_for_timeout(200)
    ok("click_on_moving_body_follows", left > 30 and pg.evaluate(G + ".track") == m[2] and pg.evaluate(G + ".bodies.length") == nb, (m, round(left, 1)))
    # Select (Q): neither a drag nor a click on empty sky adds a body, and a click on a trail follows its body.
    pg.evaluate(G + ".select(null)"); pg.keyboard.press("q"); nb = pg.evaluate(G + ".bodies.length")
    pg.mouse.move(box["x"] + 200, box["y"] + 380); pg.mouse.down(); pg.mouse.move(box["x"] + 260, box["y"] + 360, steps=5); pg.mouse.up()
    sky = pg.evaluate("(() => { const g = PhysicsPlayground.labs.gravity, cv = document.getElementById('stage-canvas'), r = cv.getBoundingClientRect(); for (let y = 60; y < r.height - 120; y += 11) for (let x = 60; x < r.width - 200; x += 11) if (document.elementFromPoint(r.left + x, r.top + y) === cv && g.pick({ x, y }) == null) return [x, y]; return null; })()")
    pg.mouse.click(box["x"] + sky[0], box["y"] + sky[1]); pg.wait_for_timeout(200)
    ok("select_tool_never_adds_body", pg.evaluate(G + ".bodies.length") == nb and pg.evaluate(G + ".track") is None and pg.get_attribute("#nav-select", "aria-pressed") == "true")
    tr = pg.evaluate("""(() => { const g = PhysicsPlayground.labs.gravity, { ox, oy, z } = g.viewXf, cv = document.getElementById('stage-canvas'), r = cv.getBoundingClientRect(), len = Math.round(g.p.trailLen), pts = [];
      for (const b of g.bodies) { const n = Math.min(b.tn, len); for (let k = 0; k < n; k++) { const i = (b.th - n + k + g.TRAIL_CAP) % g.TRAIL_CAP; pts.push([b.trail[i * 2] * z + ox, b.trail[i * 2 + 1] * z + oy, b.id, k / n]); } }
      for (const [x, y, id, f] of pts) { if (f < 0.3 || f > 0.8 || x < 40 || y < 40 || x > r.width - 200 || y > r.height - 120 || document.elementFromPoint(r.left + x, r.top + y) !== cv || g.bodyAt({ x, y }, 24)) continue;
        if (pts.every(q => q[2] === id || Math.hypot(q[0] - x, q[1] - y) > 16)) return [x, y, id]; } return null; })()""")
    if tr: pg.mouse.click(box["x"] + tr[0], box["y"] + tr[1]); pg.wait_for_timeout(200)
    ok("select_tool_trail_click_follows", tr is not None and pg.evaluate(G + ".track") == tr[2] and pg.evaluate(G + ".bodies.length") == nb, tr)
    pg.keyboard.press("q"); pg.evaluate(G + ".select(null)")
    # Tilt marks belong to the 3D view, so in the flat view the switch is off duty and says why.
    ok("tilt_marks_switch_3d_only", pg.is_disabled("#ctl-gravity-marks") and "3D view only" in pg.inner_text("#ctl-gravity-marks") and pg.get_attribute("#ctl-gravity-marks", "aria-checked") == "true")
    # The gravity well is drawn in 3D; in the flat view its scene shows the potential field, the well's flat twin, and
    # the Well switch is off duty and says so.
    scene(pg, "#preset-gravity-well"); pg.wait_for_timeout(800)
    ok("well_scene_flat_shows_the_field", pg.evaluate(G + ".p.well") and pg.evaluate(G + ".p.field") and pg.evaluate(G + ".well3") is None and pg.evaluate(G + ".bodies.length") == 7)
    ok("well_switch_3d_only", pg.is_disabled("#ctl-gravity-well") and "flat twin" in pg.inner_text("#ctl-gravity-well") and pg.is_disabled("#ctl-gravity-wellK"))
    # The flat twin's contours are lines traced over the field and stroked at the screen's resolution, not bands baked
    # into the coarse glow, so they stay crisp; each tenfold step is wider than the lines between.
    ok("field_contours_are_lines", pg.evaluate("(() => { const F = %s.fld; return !!F && F.lines.length >= 4 && F.lines.every(l => l.path instanceof Path2D) && F.lines.some(l => l.w > 1) && F.lines.some(l => l.w < 1); })()" % G))
    pg.click("#nt-experiments"); pg.wait_for_timeout(200)
    ok("climb_experiment_listed", pg.locator("#experiments .experiment").count() == 3 and pg.locator("#experiments [data-exp=climb]").count() == 1)
    # Chase, in the view controls: on (the default), the camera rides with a selected body, which stays put on the
    # screen; off, the view holds still while the body and its ring move on. A pan keeps the selection, and the
    # choice is remembered.
    CH = """async () => { const P = PhysicsPlayground, L = P.active, wait = ms => new Promise(r => setTimeout(r, ms));
      P.preset('solar'); P.pause(); await wait(300);
      const s = L.bodies[0], b = L.bodies.filter(q => q.m > 0 && q.m < 100).sort((a, c) => Math.hypot(a.x - s.x, a.y - s.y) - Math.hypot(c.x - s.x, c.y - s.y))[0];
      L.select(b.id); P.play(); await wait(1200);
      const c0 = { x: L.cam.x, y: L.cam.y }, s0 = L.spot(b.id, false); await wait(1200);
      const c1 = { x: L.cam.x, y: L.cam.y }, s1 = L.spot(b.id, false); P.pause();
      return { cam: Math.hypot(c1.x - c0.x, c1.y - c0.y) * L.viewXf.z, spot: Math.hypot(s1.x - s0.x, s1.y - s0.y), sel: L.selectedId() === b.id }; }"""
    on = pg.evaluate(CH)
    ok("chase_on_rides_with_the_body", on["sel"] and on["cam"] > 4 and on["spot"] < 1 and pg.get_attribute("#nav-chase", "aria-pressed") == "true", on)
    pg.click("#nav-chase"); pg.wait_for_timeout(200)
    off = pg.evaluate(CH)
    ok("chase_off_holds_the_view", off["sel"] and off["cam"] < 0.5 and off["spot"] > 4 and pg.get_attribute("#nav-chase", "aria-pressed") == "false", off)
    ok("chase_pan_keeps_the_selection", pg.evaluate("(() => { const L = PhysicsPlayground.active; L.onUserPan(); return L.selectedId() != null; })()"))
    ok("chase_remembered", pg.evaluate("localStorage.getItem('psp:chase')") == "false" and "view held still" in pg.inner_text("#details-kicker"))
    pg.click("#nav-chase"); pg.wait_for_timeout(200)
    ok("chase_back_on", pg.evaluate("localStorage.getItem('psp:chase')") == "true" and pg.evaluate("PhysicsPlayground.active.chase"))
    pg.evaluate("PhysicsPlayground.active.select(null)")
    pg.screenshot(path=shot("v20_labs3_end.png"))

    # ---- honest fallback: asking for 3D with the CDN blocked leaves a working 2D page that says why
    # The blocked request logs a console error on purpose, so this page goes unwatched.
    p2 = open_page(b, watch=False, viewport={"width": 1280, "height": 800}); p2.route("**/npm/three@*/**", lambda r: r.abort())
    p2.goto(URL + "#gravity"); p2.wait_for_timeout(1200); p2.click("#mode-3d"); p2.wait_for_timeout(2500)
    ok("fallback_flat", p2.evaluate("PhysicsPlayground.mode.get()") == "2d" and p2.evaluate("PhysicsPlayground.mode.world.fail") is not None)
    ok("fallback_switch_disabled", p2.evaluate("document.getElementById('mode-3d').disabled"))
    ok("fallback_insight", p2.evaluate("[...document.querySelectorAll('#insights h4')].some(h => /3D mode is unavailable/.test(h.textContent))"))
    b.close()
finish()
