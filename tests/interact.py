"""
✒ Metadata
    - Title: Interaction Test (digiSpace Edition - v2.30)
    - File Name: interact.py
    - Relative Path: tests/interact.py
    - Artifact Type: test
    - Version: 2.30.0
    - Date: 12/04/2026
    - Update: Friday, December 4, 2026
    - Author: Dennis 'dendogg' Smaltz
    - A.I. Acknowledgement: Anthropic - Claude Opus 5.5
    - Signature: ︻デ═─── ✦ ✦ ✦ | Aim Twice, Shoot Once!

✒ Changelog:
    - 2.30.0 (12/04/2026) [dendogg + Anthropic - Claude Opus 5.5] — Fields'
      Path tool lays a path by mouse; a second road snaps to both ends; the
      Inspect card closes the loop; a drag back to the start closes one; Move
      slides the grounded plate, and Add + refuses a charge behind it.
    - 2.29.0 (12/04/2026) [dendogg + Anthropic - Claude Opus 5.5] — Cloth's
      Weight tool hangs the slider's grams on the point clicked, and a
      second click takes the weight off.
    - 2.28.0 (12/04/2026) [dendogg + Anthropic - Claude Opus 5.5] — Chaos's
      Gate tool turns the light gate to where it is clicked and selects it,
      and a click on the Poincaré section starts every copy there.
    - 2.24.0 (12/03/2026) [dendogg + Anthropic - Claude Opus 5.5] — Checks the
      Waves Probe tool: placed and dragged in one move, recording, selected by
      another tool and read out.
    - 2.22.0 (12/03/2026) [dendogg + Anthropic - Claude Opus 5.5] — On
      Dennis's call to beef up Collisions: the opening's control is off duty
      until Gap or Demon raises the divider, and Newton's cradle notes that
      its row fixes the count.
    - 2.19.0 (11/17/2026) [dendogg + Anthropic - Claude Opus 5.5] — Gravity's
      zoom is the rail's alone: the wheel's zoom shows in the rail's reading,
      and Controls has no Zoom dial.
    - 2.11.0 (11/14/2026) [dendogg + Anthropic - Claude Opus 5.5] — The Chaos
      start-angle dial reads its degrees against the number (35.1°), as the
      controls now write a degree sign.
    - 2.4.0 (11/10/2026) [dendogg + Anthropic - Claude Opus 5.5] — Waves'
      Intensity view is picked from the stage rail, where it moved from the
      Controls page.
    - 2.1.0 (11/06/2026) [dendogg + Anthropic - Claude Opus 5.5] — Every tool
      result is now checked against what it should be, both pages start in
      flat 2D mode and the marks come from the shared harness.
    - 2.0.0 (11/05/2026) [dendogg + Anthropic - Claude Opus 5.5] — Moved
      into the project in v2.0 with a shared harness.

✒ Description:
    Drives tools in each lab and checks what they did: throwing, spawning,
    sources, bob dragging, cloth cutting, tab focus and the mobile layout.

✒ Key Features:
    - Gravity throw and drop each add a body; the wheel syncs the zoom
      slider.
    - Collisions spawn with the drag speed; the pool rack locks its count.
    - Waves frequency control enables with a source.
    - Chaos bob drag syncs its slider.
    - Mobile page has no horizontal overflow.

✒ Other Important Information:
    - Dependencies: playwright
    - Compatible platforms: Python 3.9+ with Playwright for Python on
      Windows, macOS and Linux
---------
"""
import re
from playwright.sync_api import sync_playwright
from harness import URL, finish, launch, ok, open_page, settle, shot, scene
with sync_playwright() as p:
    b = launch(p)
    pg = open_page(b, viewport={"width": 1440, "height": 900})
    pg.goto(URL + "#fluid"); pg.wait_for_timeout(5000)
    ok("boot_lab", pg.evaluate("PhysicsPlayground.active.id") == "fluid", pg.evaluate("PhysicsPlayground.active.id"))
    pg.screenshot(path=shot("fluid2.png"))
    r = pg.inner_text("#readouts")
    ok("fluid_readouts", re.search(r"Particles\s+\d+ / \d+", r) is not None and "Obstacles" in r, r[:40])
    box = pg.locator("#stage-canvas").bounding_box()
    cx, cy = box["x"] + box["width"] * 0.5, box["y"] + box["height"] * 0.5
    # gravity: drag to launch, click to orbit. Paused for the count, because the random orbits of the
    # running scene can merge two bodies at any moment.
    pg.keyboard.press("1"); pg.wait_for_timeout(300)
    pg.evaluate("PhysicsPlayground.pause()")
    n0 = pg.evaluate("PhysicsPlayground.labs.gravity.bodies.length")
    z0 = pg.evaluate("PhysicsPlayground.labs.gravity.p.zoom")
    pg.mouse.move(cx + 250, cy - 200); pg.mouse.down(); pg.mouse.move(cx + 200, cy - 120, steps=8)
    pg.wait_for_timeout(200); pg.screenshot(path=shot("gravity_aim.png")); pg.mouse.up()
    # A click within reach of a body follows it instead of dropping a new one, so aim at clear sky.
    spots = [[box["width"] * 0.5 - 150 + 40 * k, box["height"] * 0.5 + 60] for k in range(6)]
    spot = pg.evaluate("(spots) => spots.find(([x, y]) => !PhysicsPlayground.labs.gravity.bodyAt({ x, y }))", spots)
    pg.mouse.click(box["x"] + spot[0], box["y"] + spot[1])
    r = pg.evaluate("PhysicsPlayground.labs.gravity.bodies.length") - n0
    ok("gravity_throw_and_drop_add_bodies", r == 2, r)
    pg.evaluate("PhysicsPlayground.play()")
    pg.mouse.wheel(0, -300); pg.wait_for_timeout(700)
    settle(pg, f"PhysicsPlayground.labs.gravity.p.zoom > {z0 * 1.2}")
    r = pg.evaluate("[PhysicsPlayground.labs.gravity.p.zoom, document.getElementById('nav-zoom').textContent, !!document.getElementById('ctl-gravity-zoom')]")
    ok("gravity_wheel_zooms", r[0] > z0 * 1.2, (round(z0, 3), round(r[0], 3)))
    # Zoom is the rail's alone now: its reading follows the wheel to the per cent, and Controls has no second dial.
    ok("zoom_readout_follows", r[1].endswith("%") and abs(float(r[1][:-1]) - r[0] * 100) <= max(0.051, r[0]) and not r[2], r)
    # collisions: click empty -> spawn, drag throw
    pg.keyboard.press("2"); pg.wait_for_timeout(200)
    scene(pg, "#preset-collisions-pool"); pg.wait_for_timeout(100)
    ok("pool_count_disabled", pg.evaluate("document.getElementById('ctl-collisions-count').disabled"))
    r = pg.inner_text("#ctl-collisions-count-note")
    ok("pool_count_note", "15-ball rack" in r, r)
    n0 = pg.evaluate("PhysicsPlayground.labs.collisions.n")
    pg.mouse.move(box["x"] + 60, box["y"] + 80); pg.mouse.down(); pg.mouse.move(box["x"] + 300, box["y"] + 200, steps=6); pg.mouse.up()
    r = pg.evaluate("PhysicsPlayground.labs.collisions.n") - n0
    ok("collisions_spawned", r == 1, r)
    r = pg.evaluate("(() => { const c = PhysicsPlayground.labs.collisions, i = c.n - 1; return Math.round(Math.hypot(c.vx[i], c.vy[i])) })()")
    ok("thrown_ball_has_speed", r > 100, r)
    # The divider: its opening is off duty with no divider up, and choosing Gap brings it in.
    scene(pg, "#preset-collisions-gas"); pg.wait_for_timeout(100)
    idle, note = pg.evaluate("document.getElementById('ctl-collisions-gap').disabled"), pg.inner_text("#ctl-collisions-gap-note")
    pg.evaluate("document.getElementById('ctl-collisions-divider-gap').click()"); pg.wait_for_timeout(100)
    live = not pg.evaluate("document.getElementById('ctl-collisions-gap').disabled")
    ok("divider_controls_follow", idle and "Gap or Demon" in note and live and pg.evaluate("PhysicsPlayground.labs.collisions.p.divider") == "gap", (idle, note, live))
    scene(pg, "#preset-collisions-cradle"); pg.wait_for_timeout(100)
    ok("cradle_count_note", "five-ball row" in pg.inner_text("#ctl-collisions-count-note"), pg.inner_text("#ctl-collisions-count-note"))
    # waves: source tool adds a source, enabling f
    pg.keyboard.press("4"); pg.wait_for_timeout(200)
    scene(pg, "#preset-waves-ripple"); pg.wait_for_timeout(100)
    ok("f_disabled_without_source", pg.evaluate("document.getElementById('ctl-waves-f').disabled"))
    pg.click("#dock-waves-source"); pg.mouse.click(cx, cy)
    r = pg.evaluate("PhysicsPlayground.labs.waves.sources.length")
    ok("source_added", r == 1, r)
    ok("f_enabled_with_source", not pg.evaluate("document.getElementById('ctl-waves-f').disabled"))
    # waves: the Probe tool (I) floats a probe where it is pressed and carries it to where the drag ends; it records the
    # surface while the tank runs, and a click on it with another tool selects it for Inspect.
    pg.evaluate("PhysicsPlayground.pause()")
    pg.keyboard.press("i"); pg.wait_for_timeout(100)
    tool = pg.evaluate("PhysicsPlayground.labs.waves.p.tool")
    pg.mouse.move(cx - 160, cy + 40); pg.mouse.down(); pg.mouse.move(cx - 120, cy + 70, steps=5); pg.mouse.up()
    r = pg.evaluate("""([sx, sy]) => { const w = PhysicsPlayground.labs.waves, p = PhysicsPlayground.view.toWorld(sx, sy);
      return { n: w.probes.length, d: w.probes.length ? Math.hypot(w.probes[0].x - p.x / w.cs, w.probes[0].y - p.y / w.cs) : -1 } }""", [cx - 120 - box["x"], cy + 70 - box["y"]])
    ok("probe_placed_and_dragged", tool == "probe" and r["n"] == 1 and 0 <= r["d"] < 0.6, (tool, r))
    pg.evaluate("PhysicsPlayground.play()"); pg.wait_for_timeout(1500); pg.evaluate("PhysicsPlayground.pause()")
    rec = pg.evaluate("PhysicsPlayground.labs.waves.probes[0].n")
    pg.keyboard.press("p"); pg.mouse.click(cx - 120, cy + 70); pg.wait_for_timeout(300)
    r = pg.evaluate("(() => { const w = PhysicsPlayground.labs.waves; return [w.selectedId() === w.probes[0].id, w.probes.length, w.p.tool] })()")
    ok("probe_records_and_selects", rec > 30 and r == [True, 1, "pulse"], (rec, r))
    ok("probe_reads_out", "Probe frequency" in pg.inner_text("#readouts"), pg.inner_text("#readouts")[-120:])
    pg.evaluate("PhysicsPlayground.play()")
    pg.click("#view-waves-int"); scene(pg, "#preset-waves-lens"); pg.wait_for_timeout(7000)
    pg.screenshot(path=shot("waves_lens_int.png"))
    # chaos: drag bob 2, paused so it is still where it was read when the mouse goes down
    pg.keyboard.press("5"); pg.wait_for_timeout(300)
    pg.evaluate("PhysicsPlayground.pause()")
    bob = pg.evaluate("(() => { const c = PhysicsPlayground.labs.chaos, b = c.bobs(0); return [b.x2, b.y2] })()")
    t0 = pg.evaluate("PhysicsPlayground.labs.chaos.p.theta2")
    pg.mouse.move(box["x"] + bob[0], box["y"] + bob[1]); pg.mouse.down(); pg.mouse.move(box["x"] + bob[0] + 80, box["y"] + bob[1] - 60, steps=5); pg.mouse.up()
    r = pg.evaluate("PhysicsPlayground.labs.chaos.p.theta2")
    ok("bob_drag_sets_theta2", abs(r - t0) > 5, (t0, r))
    ok("theta2_slider_follows", pg.inner_text("#ctl-chaos-theta2-out") == f"{r:.1f}°", pg.inner_text("#ctl-chaos-theta2-out"))
    # chaos: the Gate tool (G) turns the light gate round the pivot to where it is clicked, and selects it.
    pg.keyboard.press("g"); pg.wait_for_timeout(100)
    piv = pg.evaluate("(() => { const c = PhysicsPlayground.labs.chaos; return [c.pivot.x, c.pivot.y, c.scale] })()")
    pg.mouse.click(box["x"] + piv[0] + piv[2], box["y"] + piv[1]); pg.wait_for_timeout(100)
    r = pg.evaluate("(() => { const c = PhysicsPlayground.labs.chaos; return [c.p.gate, c.selectedId(), c.p.tool] })()")
    ok("gate_tool_turns_gate", r == [90, "gate", "gate"], r)
    # chaos: a click on the Poincaré section starts every copy through the gate there, whichever tool is out.
    pg.click("#view-chaos-section"); pg.wait_for_timeout(200)
    at = pg.evaluate("(() => { const c = PhysicsPlayground.labs.chaos, q = c.secXY(0, 0); return [q.x, q.y] })()")
    pg.mouse.click(box["x"] + at[0], box["y"] + at[1]); pg.wait_for_timeout(100)
    r = pg.evaluate("(() => { const c = PhysicsPlayground.labs.chaos; return { fan: c.p.fan, t1: c.p.theta1, t2: c.p.theta2, w1: c.p.w1, w2: c.p.w2 } })()")
    ok("section_click_starts_there", not r["fan"] and r["t1"] == 90 and r["t2"] == 0 and r["w2"] == 0 and r["w1"] > 0, r)
    pg.click("#view-chaos-pend"); pg.keyboard.press("s")
    pg.evaluate("PhysicsPlayground.play()")
    pg.wait_for_timeout(9000); pg.screenshot(path=shot("chaos2.png"))
    # cloth: cut across
    pg.keyboard.press("6"); pg.wait_for_timeout(500)
    alive0 = pg.evaluate("PhysicsPlayground.labs.cloth.alive.subarray(0, PhysicsPlayground.labs.cloth.L).reduce((a,b)=>a+b,0)")
    pg.keyboard.down("Shift"); pg.mouse.move(cx - 300, cy - 50); pg.mouse.down(); pg.mouse.move(cx + 300, cy - 30, steps=20); pg.mouse.up(); pg.keyboard.up("Shift")
    pg.wait_for_timeout(2500)
    r = alive0 - pg.evaluate("PhysicsPlayground.labs.cloth.alive.subarray(0, PhysicsPlayground.labs.cloth.L).reduce((a,b)=>a+b,0)")
    ok("cloth_links_cut", r >= 10, r)
    pg.screenshot(path=shot("cloth_cut.png"))
    # cloth: the weight tool hangs a weight on the point clicked, and a second click on that point takes it off
    pg.evaluate("PhysicsPlayground.preset('chain')"); pg.keyboard.press("w"); pg.wait_for_timeout(2500)
    lo, x, y = pg.evaluate("(() => { const c = PhysicsPlayground.labs.cloth; let lo = 0; for (let i = 0; i < c.n; i++) if (c.y[i] > c.y[lo]) lo = i; return [lo, c.x[lo], c.y[lo]] })()")
    pg.mouse.click(box["x"] + x, box["y"] + y); pg.wait_for_timeout(1500)
    r = pg.evaluate(f"(() => {{ const c = PhysicsPlayground.labs.cloth; return [c.p.tool, c.weights(), c.hungG({lo}), c.p.weight] }})()")
    ok("weight_tool_hangs_a_weight", r[0] == "weight" and r[1] == 1 and r[2] == r[3], r)
    pg.screenshot(path=shot("cloth_weight.png"))
    x, y = pg.evaluate(f"[PhysicsPlayground.labs.cloth.x[{lo}], PhysicsPlayground.labs.cloth.y[{lo}]]")
    pg.mouse.click(box["x"] + x, box["y"] + y); pg.wait_for_timeout(300)
    ok("weight_tool_takes_it_off", pg.evaluate("PhysicsPlayground.labs.cloth.weights()") == 0, pg.evaluate("PhysicsPlayground.labs.cloth.weights()"))
    # fields: the Path tool (A) lays a path where the mouse drags. A second path begun on the first's end B and let go
    # near its start A takes both ends exactly, so the two roads add the field to the same sum; the Inspect card's
    # Close the loop closes it, and a drag that ends where it began is a loop of its own, round which the sum is 0.
    F = "PhysicsPlayground.labs.fields"
    pg.evaluate("(() => { PhysicsPlayground.select('fields'); PhysicsPlayground.preset('dipole'); PhysicsPlayground.pause(); })()"); pg.wait_for_timeout(400)
    pg.keyboard.press("a"); pg.wait_for_timeout(100)
    W, H = pg.evaluate(f"[{F}.w, {F}.h]")

    def lay(pts):
        pg.mouse.move(box["x"] + pts[0][0], box["y"] + pts[0][1]); pg.mouse.down()
        for x, y in pts[1:]:
            pg.mouse.move(box["x"] + x, box["y"] + y, steps=12)
        pg.mouse.up(); pg.wait_for_timeout(150)
    PATH = f"""(() => {{ const L = {F}, P = L.path, Q = L.pathPrev, v = L.pathRead(), n = P.pts.length, m = Q ? Q.pts.length : 0;
      return {{ tool: L.p.tool, id: L.selectedId(), closed: P.closed, logged: L.pathLog.length, rel: Math.abs(v.I - (P.closed ? 0 : v.dV)) / v.gross, I: v.I, gross: v.gross,
        a: [P.pts[0], P.pts[1]], b: [P.pts[n - 2], P.pts[n - 1]], qa: Q && [Q.pts[0], Q.pts[1]], qb: Q && [Q.pts[m - 2], Q.pts[m - 1]] }}; }})()"""
    A, B = (W * 0.3, H * 0.3), (W * 0.65, H * 0.6)
    lay([A, B]); one = pg.evaluate(PATH)
    ok("path_tool_lays_a_path", one["tool"] == "path" and one["id"] == "path" and not one["closed"] and one["logged"] == 1 and one["rel"] < 1e-6, one)
    lay([(B[0] + 4, B[1] + 3), (W * 0.45, H * 0.8), (A[0] + 5, A[1] - 4)]); two = pg.evaluate(PATH)
    ok("second_road_shares_the_ends", two["a"] == one["b"] and two["b"] == one["a"] and two["qb"] == one["b"] and abs(two["I"] + one["I"]) < 1e-3 * two["gross"], (one, two))
    pg.click("#dt-inspect"); pg.wait_for_timeout(200)
    kicker, buttons = pg.inner_text("#details-kicker"), pg.locator("#details-actions button").all_inner_texts()
    ok("path_card_inspects", "Instrument" in kicker and "Close the loop" in buttons and "Clear the path" in buttons, (kicker, buttons))
    pg.locator("#details-actions button", has_text="Close the loop").click(); pg.wait_for_timeout(200)
    r = pg.evaluate(PATH)
    ok("card_closes_the_loop", r["closed"] and r["logged"] == 3 and r["rel"] < 1e-6, r)
    C = (W * 0.2, H * 0.35)
    lay([C, (W * 0.4, H * 0.35), (W * 0.4, H * 0.7), (W * 0.2, H * 0.7), (C[0] + 3, C[1] + 2)]); r = pg.evaluate(PATH)
    ok("drag_back_closes_a_loop", r["closed"] and r["logged"] == 4 and r["rel"] < 1e-6, r)
    pg.screenshot(path=shot("fields_path.png"))
    # fields: the grounded plate slides with the Move tool (G), and Add + refuses a charge behind it, in the metal.
    pg.evaluate("PhysicsPlayground.preset('plate')"); pg.wait_for_timeout(300); pg.keyboard.press("g"); pg.wait_for_timeout(100)
    x0 = pg.evaluate(f"{F}.plate.x")
    pg.mouse.move(box["x"] + x0, box["y"] + H * 0.2); pg.mouse.down(); pg.mouse.move(box["x"] + x0 + 40, box["y"] + H * 0.2, steps=8); pg.mouse.up(); pg.wait_for_timeout(150)
    x1 = pg.evaluate(f"{F}.plate.x")
    ok("move_slides_the_plate", abs(x1 - x0 - 40) < 1.5, (x0, x1))
    pg.keyboard.press("p"); n0 = pg.evaluate(f"{F}.charges.length")
    pg.mouse.click(box["x"] + x1 + 30, box["y"] + H * 0.3); pg.wait_for_timeout(150)
    ok("no_charge_behind_the_plate", pg.evaluate(f"{F}.charges.length") == n0 and "Behind the grounded plate" in pg.inner_text("#sr-status"), pg.inner_text("#sr-status"))
    pg.screenshot(path=shot("fields_plate.png"))
    # focus ring visibility: Tab leaves the rail for the workspace controls, with a visible ring
    pg.focus("#tab-cloth"); pg.keyboard.press("Tab"); pg.keyboard.press("Tab")
    r = pg.evaluate("(() => { const a = document.activeElement; return [a.id || a.textContent, !!a.closest('.top-actions'), a.matches(':focus-visible')] })()")
    ok("tab_reaches_workspace_controls", r[1] and r[2], r)
    # narrow viewport
    m = open_page(b, viewport={"width": 390, "height": 844}, device_scale_factor=2)
    m.goto(URL + "#waves"); m.wait_for_timeout(3000)
    m.screenshot(path=shot("mobile_top.png"))
    r = m.evaluate("[document.documentElement.scrollWidth, window.innerWidth]")
    ok("mobile_no_horizontal_overflow", r[0] <= r[1], r)
    m.evaluate("window.scrollTo(0, 900)"); m.wait_for_timeout(500)
    m.screenshot(path=shot("mobile_panel.png"))
    b.close()
finish()
