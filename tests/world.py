"""
✒ Metadata
    - Title: 3D Mode Test (digiSpace Edition - v2.30)
    - File Name: world.py
    - Relative Path: tests/world.py
    - Artifact Type: test
    - Version: 2.30.0
    - Date: 12/04/2026
    - Update: Friday, December 4, 2026
    - Author: Dennis 'dendogg' Smaltz
    - A.I. Acknowledgement: Anthropic - Claude Opus 5.5
    - Signature: ︻デ═─── ✦ ✦ ✦ | Aim Twice, Shoot Once!

✒ Changelog:
    - 2.30.0 (12/04/2026) [dendogg + Anthropic - Claude Opus 5.5] — Fields'
      grounded plate stands as a wall the pointer takes with any tool and
      slides along the bench; a drawn path is a ribbon on the relief; the
      spectrometer's plates and detector stand in their scene.
    - 2.29.0 (12/04/2026) [dendogg + Anthropic - Claude Opus 5.5] — The
      cloth's black stage: a node with both side links cut keeps a unit
      normal at a tier with bloom, and the stage still draws and changes
      with a zoom after the tear. The chain and span hang as beaded cords
      with no sheet, the span with a hanger from every inner point, and two
      weights on the chain are drawn on hooks of their own.
    - 2.28.0 (12/04/2026) [dendogg + Anthropic - Claude Opus 5.5] — Chaos's
      light gate on the 3D dial: the grab cursor and a brighter beam on its
      post, a drag round the pivot that turns, selects and announces it,
      and the Section view painted on the apparatus's screen.
    - 2.26.0 (12/04/2026) [dendogg + Anthropic - Claude Opus 5.5] — On
      Dennis's call for wrapped edges: a ball across an edge is drawn at
      both edges and at all four across a corner, the tracer too; curtains
      stand on the wrapped edges only; the balls are two-sided only while
      an edge wraps. The roll check takes the balls, not the tracer, now
      that both are instanced, and the path check lets its window settle
      before the next check.
    - 2.25.0 (12/04/2026) [dendogg + Anthropic - Claude Opus 5.5] — On
      Dennis's calls for Collisions: the lever takes the pointer, tilts the
      table and sets Gravity and its control; tiltFor and gravityFor undo each
      other; a ball moved a quarter of its round turns a quarter turn; the
      mirror leaves the bed's contents out; a smaller window keeps the
      tracer's path on the table.
    - 2.24.0 (12/03/2026) [dendogg + Anthropic - Claude Opus 5.5] — Checks
      that each Waves probe floats as a buoy, its float, mast and cap riding
      the surface under it.
    - 2.23.0 (12/03/2026) [dendogg + Anthropic - Claude Opus 5.5] — In the
      Fluid tank, each float is a log apart from the posts, and the energy map
      lights the back panel while Energy map is on and fades when it is off.
    - 2.22.0 (12/03/2026) [dendogg + Anthropic - Claude Opus 5.5] — On
      Dennis's call for a better-looking well: the sheet cradles the star a
      hair under its underside, Dents presses each world deeper and sits it
      down, and Dents is off duty without Well. On his call to beef up
      Collisions: the divider stands on the 3D table, the demon's door shut,
      lifted and lit, and gone with the divider.
    - 2.21.1 (12/03/2026) [dendogg + Anthropic - Claude Opus 5.5] — The late-
      loading modules (the engine, its helpers and the seven scenes) come
      stamped with the release; This machine names the GPU by its model and
      backend; gpuLabel() reads ten real renderer strings. On Dennis's call
      for a camera that can hold still: Chase holds the 3D camera's target
      while a selected body moves on, and rides with it when on.
    - 2.21.0 (12/03/2026) [dendogg + Anthropic - Claude Opus 5.5] — On
      Dennis's call for a gravity well scene: the scene menu holds nine
      scenes; the Gravity well draws its sheet from six sources, seats its
      star 2.833 radii down touching its throat on the r0 ring, lets a
      massless comet ride the sheet, picks a point on the sheet back where
      it was and a planet where it is drawn; Our Solar System keeps Well off
      duty. The Star system click pauses the run and waits for the camera
      to rest: the giant, drawn at 2.6 px, moved a few pixels between aim
      and click and the click took its moon in about one run in three.
    - 2.20.0 (12/03/2026) [dendogg + Anthropic - Claude Opus 5.5] — For the
      rebuilt Graphics section: the quality row reads Auto then Lite to Ultra
      with the machine's suggestion marked and named, and the tier panel names
      the pick and what it spends; the folds start shut, are opened before
      their contents are read or clicked, and open again where they were left
      after a reload; a setting of one's own marks the tier's value.
    - 2.19.0 (11/17/2026) [dendogg + Anthropic - Claude Opus 5.5] — Select
      picks a body a few pixels off in 3D and clears on empty sky without
      throwing; the Tilt marks switch hides the drop lines and foot rings. On
      Dennis's call for drag handles: the deck's grip replaces the size
      button; a double-click steps it tall, compact and back to standard. The
      3D Select check steps the run on and looks again when no planet stands
      clear on the shorter stage.
    - 2.18.0 (11/16/2026) [dendogg + Anthropic - Claude Opus 5.5] — On
      Dennis's call for one settings dialog: the Graphics checks drive
      Settings, and the machine's four verdicts mark the GPU. A setting of
      one's own reaches the engine, holds over a change of tier and across a
      reload, resets on its own and with Reset to tier, frees what it made and
      stays within the GPU's limits.
    - 2.17.0 (11/16/2026) [dendogg + Anthropic - Claude Opus 5.5] — The Chaos
      back-view check waits for the camera to finish turning, as the Fluid one
      does, before it reads the yaw; on a busy machine the turn had not ended
      in the fixed 900 ms.
    - 2.15.0 (11/16/2026) [dendogg + Anthropic - Claude Opus 5.5] — Fluid seen
      from behind with the backdrop's glow behind it; each tier's budgets
      reaching the studio and the texture shop; Ultra's finer environment; the
      GPU, CPU, memory and texture-limit verdicts and the suggestion as their
      cheapest; the speed test; and the Graphics menu reading the whole
      machine. A change of tier frees what the last one made. Fluid is seen
      from behind in the Chaos page, with no second start-up.
    - 2.8.0 (11/10/2026) [dendogg + Anthropic - Claude Opus 5.5] — The scene
      menu check expects Gravity's eight scenes, now that Our Solar System is
      one of them. The frame key check waits for the camera to arrive home, up
      to 8 s, instead of a fixed 0.9 s: the camera eases on frame time capped
      at 0.05 s a frame, and software WebGL can draw the Waves view at 4
      frames a second, on main as on this branch.
    - 2.7.0 (11/10/2026) [dendogg + Anthropic - Claude Opus 5.5] — The pick
      round trip in Collisions uses the Heat tool, which picks the table: the
      Grab tool picks the balls' spheres first, so a ball drifting under the
      test point was hit on its surface, a radius off, which failed the check
      now and then since 2.4.
    - 2.4.0 (11/10/2026) [dendogg + Anthropic - Claude Opus 5.5] — Deck checks
      use the Insights pane and the size button; the Details card is checked
      in the Inspect pane; the orbital period is checked in simulated seconds
      and in years.
    - 2.1.0 (11/06/2026) [dendogg + Anthropic - Claude Opus 5.5] — Created
      with the 3D mode: rendering, the mode switch, picking, the camera,
      capture, graphics tiers, every failure path and a resource soak.

✒ Description:
    Drives the 3D mode through the real interface. It checks that each lab
    renders, that the simulation does not notice a change of mode, that a
    click lands where it points, and that every way 3D can fail ends in a
    working 2D stage that says why.

✒ Key Features:
    - Every lab draws lit pixels with no console messages.
    - Switching modes neither resets nor pauses the run, and is remembered.
    - Ray picking round-trips within two world units on every plane lab.
    - Orbit, Shift-drag pan, wheel zoom and the floor limit on the camera;
      the pivot stays on the apparatus, zooming out returns home, the first
      pan does not jump, a resize keeps the angle, and dragging the space
      around the apparatus orbits.
    - Instruments: a reading plots, the plot rewinds and scrubs, plotted
      readings are remembered, diagnostics open on demand, and the deck's
      grip steps through its sizes.
    - The scene dropdown, tools in the gizmo, and the Details card with a
      period that matches Kepler's third law and a drawn portrait.
    - The gravity well: its sheet in the grid's place, the star seated in
      its throat by the banner's numbers, a light body riding the surface,
      picks on the sheet and on a seated planet, and the switch off duty in
      Our Solar System; the sheet cradling the star and each world's dent.
    - Collisions' divider on the 3D table: rails, posts, and the demon's
      door lifting and lit while it lets a ball through.
    - The late-loading modules, the engine with its helpers and the seven
      scenes, come stamped with the release (?v=).
    - This machine names the GPU by its model and backend, and gpuLabel()
      reads Windows, Mac, Linux, Android and software renderer strings.
    - The pendulum can be seen from behind.
    - Rewind and video capture work on the 3D stage.
    - All five tiers apply; Auto lands on Lite under software rendering and
      steps down from a tier the machine cannot hold.
    - Graphics settings of one's own reach the engine, hold over a change of
      tier and a reload, reset one by one and all at once, free what they
      made and stay within the GPU's limits.
    - No three.js, no WebGL 2, a lost context and a scene that throws each
      leave a working workspace.
    - A soak through every scene of every lab, twice, finds growth in GPU
      resources and JavaScript heap, and any crash.

✒ Usage Instructions:
    $ python tests/world.py
    Needs the dev server. run_all.py runs it with the other suites.

✒ Other Important Information:
    - Dependencies: playwright
    - Compatible platforms: Python 3.9+ with Playwright for Python on
      Windows, macOS and Linux
---------
"""
import math

from playwright.sync_api import sync_playwright
from harness import URL, finish, launch, ok, open_page, settle

VIEW = {"width": 1100, "height": 700}
P = "PhysicsPlayground"
LABS = ["gravity", "collisions", "fluid", "waves", "chaos", "cloth", "fields"]
PLANES = ["collisions", "fluid", "waves", "chaos", "cloth", "fields"]
IS3D = "window.PhysicsPlayground && PhysicsPlayground.mode.is3D()"
# Read a small copy: reading the stage itself would push it onto a slow software path and starve the recorder.
LIT = """(() => { const t = document.createElement('canvas'); t.width = 96; t.height = 60; const g = t.getContext('2d', { willReadFrequently: true });
  g.drawImage(document.getElementById('stage-canvas'), 0, 0, 96, 60); const d = g.getImageData(0, 0, 96, 60).data;
  let lit = 0, n = 0; for (let i = 0; i < d.length; i += 4) { n++; if (d[i] * 0.3 + d[i + 1] * 0.6 + d[i + 2] * 0.1 > 24) lit++; } return lit / n; })()"""


def page(owner, tier="lite", mode="3d", lab="chaos", **kw):
    pg = open_page(owner, mode=mode, **kw)
    pg.add_init_script(f"try {{ localStorage.setItem('psp:tier', '\"{tier}\"'); }} catch (_) {{ /* no storage here */ }}")
    pg.goto(URL + "#" + lab)
    return pg


with sync_playwright() as p:
    b = launch(p)

    # Every lab renders.
    ctx = b.new_context(viewport=VIEW)
    pg = page(ctx)
    ok("engine_ready", settle(pg, IS3D, 30000))
    for lab in LABS:
        pg.evaluate(f"{P}.select('{lab}')")
        up = settle(pg, IS3D, 20000)
        pg.wait_for_timeout(700)
        ok(f"{lab}_renders", up and pg.evaluate(LIT) > 0.02, round(pg.evaluate(LIT), 3))
    # Every module that loads late, the engine with its helpers and the seven scenes, comes stamped with the release
    # (?v=), so a browser holding an older release's copy in its cache never runs it beside this release's page.
    late = pg.evaluate("""import(new URL('js/core/version.js', location.href).href).then(m => ({ v: m.APP.version,
      urls: [...new Set(performance.getEntriesByType('resource').map(e => e.name).filter(n => n.includes('/js/render/world/')))] }))""")
    ok("late_modules_carry_the_release", len(late["urls"]) == 12 and all(u.endswith(f"?v={late['v']}") for u in late["urls"]), late)
    ok("orbit_ball_shown", not pg.evaluate("document.getElementById('nav-orbit').hidden"))
    ok("gizmo_starts_with_the_axis_ball", pg.evaluate("document.querySelector('#nav .nav-sec').firstElementChild.id") == "nav-orbit")
    ok("stage_marked_3d", pg.evaluate("document.getElementById('stage').dataset.mode") == "3d")

    # The mode switch leaves the simulation alone, and is remembered.
    pg.evaluate(f"{P}.select('chaos')"); settle(pg, IS3D)
    pg.wait_for_timeout(400)
    t0 = pg.evaluate(f"{P}.active.t")
    pg.click("#mode-2d"); pg.wait_for_timeout(500)
    ok("switch_to_2d", pg.evaluate(f"{P}.mode.get()") == "2d" and not pg.evaluate(f"{P}.mode.is3D()"))
    ok("orbit_ball_hidden_in_2d", pg.evaluate("document.getElementById('nav-orbit').hidden"))
    ok("run_survives_switch", pg.evaluate(f"{P}.active.t") >= t0, t0)
    ok("flat_view_draws", pg.evaluate(LIT) > 0.005)
    pg.keyboard.press("z")
    ok("z_returns_to_3d", settle(pg, IS3D))
    pg.reload()
    ok("mode_remembered", settle(pg, IS3D, 30000))
    ok("switch_state_true", pg.evaluate("document.getElementById('mode-3d').getAttribute('aria-checked')") == "true")
    ctx.close()

    ctx = b.new_context(viewport=VIEW)
    pg = ctx.new_page()
    pg.goto(URL)
    ok("3d_is_the_default", pg.evaluate(f"{P}.mode.get()") == "3d")
    ctx.close()

    # A click lands where it points, from any angle.
    ctx = b.new_context(viewport=VIEW)
    pg = page(ctx)
    settle(pg, IS3D, 30000)
    for lab in PLANES:
        pg.evaluate(f"{P}.select('{lab}')"); settle(pg, IS3D, 20000); pg.wait_for_timeout(300)
        pg.evaluate(f"{P}.view.orbit(70, -30)"); pg.wait_for_timeout(200)
        # Collisions' Grab tool picks the balls' spheres before the table, so a ball drifting under the point would
        # be hit on its surface, a radius off; this check is about the table, so it uses a tool that picks the table.
        if lab == "collisions": pg.evaluate(f"{P}.tool('heat')")
        err = pg.evaluate("""(() => { const L = PhysicsPlayground.active, W = L.plane3(), x = W.cx * 0.3, y = W.cy * 1.6, s = L.project3(x, y, L.lift3 ? L.lift3(x, y) : 0), q = s && L.pick3(s); return q ? Math.hypot(q.x - x, q.y - y) : 1e9; })()""")
        ok(f"{lab}_pick_round_trip", err < 2.5 / pg.evaluate("Math.min(1, PhysicsPlayground.active.plane3().k * 96)"), round(err, 3))
        # Back to Grab, which the checks below rely on: with it, a click on the table adds a ball.
        if lab == "collisions": pg.evaluate(f"{P}.tool('grab')")

    # The camera.
    pg.evaluate(f"{P}.select('waves')"); settle(pg, IS3D); pg.wait_for_timeout(300)
    box = pg.locator("#stage-canvas").bounding_box()
    cx, cy = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2
    V = lambda: pg.evaluate(f"{P}.view.get()")
    v0 = V()
    pg.mouse.move(cx, cy); pg.mouse.down(button="right"); pg.mouse.move(cx + 100, cy, steps=5); pg.mouse.up(button="right")
    ok("right_drag_orbits", abs(V()["yaw"] - (v0["yaw"] - 0.8)) < 0.06, round(V()["yaw"] - v0["yaw"], 3))
    v1 = V()
    pg.keyboard.down("Shift"); pg.mouse.move(cx, cy); pg.mouse.down(); pg.mouse.move(cx - 60, cy + 30, steps=5); pg.mouse.up(); pg.keyboard.up("Shift")
    v2 = V()
    ok("shift_left_drag_pans", abs(v2["tx"] - v1["tx"]) + abs(v2["tz"] - v1["tz"]) > 0.05 and abs(v2["yaw"] - v1["yaw"]) < 1e-6)
    d0 = V()["dist"]
    pg.mouse.move(cx, cy); pg.mouse.wheel(0, -300); pg.wait_for_timeout(500)
    ok("wheel_zooms", V()["dist"] < d0, round(V()["dist"] / d0, 3))
    pg.evaluate(f"{P}.view.orbit(0, -2000)"); pg.wait_for_timeout(300)
    ok("camera_stays_above_floor", pg.evaluate("PhysicsPlayground.active.camMatrices(800, 500).eye[1]") > 0.05)
    # The camera eases on frame time, which the loop caps at 0.05 s a frame; software WebGL can draw this view at
    # 4 frames a second, so wait for it to arrive rather than for a fixed 0.9 s.
    pg.keyboard.press("0"); settle(pg, f"Math.abs({P}.view.get().zoom - 100) < 8", 8000)
    ok("frame_key_returns_home", abs(V()["zoom"] - 100) < 8, round(V()["zoom"], 1))

    # The pivot stays on the apparatus, however the wheel wanders.
    pg.evaluate(f"{P}.select('collisions')"); settle(pg, IS3D); pg.wait_for_timeout(400)
    pg.evaluate(f"{P}.view.frame()"); pg.wait_for_timeout(700)
    home = V()
    for fx, fy in [(0.92, 0.1), (0.06, 0.9), (0.95, 0.92), (0.05, 0.08)]:
        pg.mouse.move(box["x"] + box["width"] * fx, box["y"] + box["height"] * fy)
        for _ in range(4): pg.mouse.wheel(0, -240); pg.wait_for_timeout(40)
        for _ in range(2): pg.mouse.wheel(0, 240); pg.wait_for_timeout(40)
    pg.wait_for_timeout(600)
    off = pg.evaluate("""(() => { const L = PhysicsPlayground.active, c = L.c3(), P = L.plane3(), H = L.home3(); return Math.max(Math.abs(c.tx - H.tx) / P.hw, Math.abs(c.tz - H.tz) / P.hh); })()""")
    ok("wheel_keeps_pivot_on_apparatus", off <= 1.02, round(off, 3))
    for _ in range(14): pg.mouse.wheel(0, 240); pg.wait_for_timeout(30)
    pg.wait_for_timeout(700)
    v = V()
    ok("zooming_out_returns_home", abs(v["tx"] - home["tx"]) < 0.02 and abs(v["tz"] - home["tz"]) < 0.02, (round(v["tx"], 3), round(v["tz"], 3)))
    pg.evaluate(f"{P}.view.frame()"); pg.wait_for_timeout(700)
    v1 = V()
    pg.keyboard.down("Shift"); pg.mouse.move(cx, cy); pg.mouse.down(); pg.mouse.move(cx + 4, cy, steps=2); pg.mouse.up(); pg.keyboard.up("Shift")
    v2 = V()
    ok("first_pan_does_not_jump", abs(v2["tx"] - v1["tx"]) + abs(v2["tz"] - v1["tz"]) < 0.25, round(abs(v2["tx"] - v1["tx"]) + abs(v2["tz"] - v1["tz"]), 3))
    pg.evaluate(f"{P}.view.orbit(120, 0)"); pg.wait_for_timeout(200)
    yaw = V()["yaw"]
    pg.keyboard.press("Shift+B"); pg.wait_for_timeout(700); pg.keyboard.press("Shift+B"); pg.wait_for_timeout(700)
    ok("resize_keeps_the_angle", abs(V()["yaw"] - yaw) < 1e-6, round(V()["yaw"] - yaw, 6))
    pg.evaluate(f"{P}.view.frame()"); pg.wait_for_timeout(700)
    n0 = pg.evaluate(f"{P}.labs.collisions.n"); y0 = V()["yaw"]
    free = pg.evaluate("""(() => { const L = PhysicsPlayground.active, c = document.getElementById('stage-canvas'), r = c.getBoundingClientRect();
      for (let y = r.height - 8; y > 8; y -= 12) for (let x = 12; x < r.width * 0.7; x += 12) if (L.offStage3({ x, y }) && document.elementFromPoint(r.left + x, r.top + y) === c) return { x: r.left + x, y: r.top + y };
      return null; })()""")
    pg.mouse.move(free["x"], free["y"]); pg.mouse.down(); pg.mouse.move(free["x"] + 90, free["y"], steps=5); pg.mouse.up()
    ok("drag_around_apparatus_orbits", abs(V()["yaw"] - y0) > 0.2 and pg.evaluate(f"{P}.labs.collisions.n") == n0, round(V()["yaw"] - y0, 3))

    # Tools reach the simulation through the ray.
    n0 = pg.evaluate(f"{P}.labs.gravity.bodies.length")
    pg.evaluate(f"{P}.select('gravity')"); settle(pg, IS3D); pg.wait_for_timeout(300)
    pg.mouse.move(cx + 120, cy - 60); pg.mouse.down(); pg.mouse.move(cx + 60, cy, steps=6); pg.mouse.up()
    pg.wait_for_timeout(200)
    ok("throw_works_in_3d", pg.evaluate(f"{P}.labs.gravity.bodies.length") > n0)

    # Capture works on the 3D stage.
    pg.evaluate(f"{P}.select('chaos')"); settle(pg, IS3D); pg.wait_for_timeout(1400)
    size = pg.evaluate(f"{P}.history.size()")
    pg.evaluate(f"{P}.history.back()"); pg.wait_for_timeout(300)
    ok("rewind_in_3d", size > 1 and pg.evaluate(LIT) > 0.02, size)
    pg.evaluate(f"{P}.play()")
    pg.evaluate(f"{P}.capture.toggleVideo()"); pg.wait_for_timeout(3000); pg.evaluate(f"{P}.capture.toggleVideo()")
    ok("video_saves_from_3d", settle(pg, f"{P}.capture.vault.list().some(i => i.kind === 'clip' && !i.saving && i.sizeBytes > 0)", 10000))
    ctx.close()

    # Instruments: a reading plots, the plot rewinds, diagnostics open on demand.
    ctx = b.new_context(viewport={"width": 1440, "height": 900})
    pg = page(ctx, lab="chaos")
    settle(pg, IS3D, 30000); pg.wait_for_timeout(2600)
    hits = pg.locator("#readouts .gauge-hit")
    ok("readings_are_gauges", hits.count() >= 4 and pg.locator("#readouts dd").count() == hits.count(), hits.count())
    ok("lab_chart_shows_first", pg.inner_text("#chart-title").upper() != "SCOPE")
    hits.nth(0).click()
    ok("reading_plots", settle(pg, "document.getElementById('chart-title').textContent === 'Scope'", 4000) and pg.locator(".scope-chip").count() == 1)
    ok("gauge_shows_pressed", hits.nth(0).get_attribute("aria-pressed") == "true")
    cb = pg.locator("#chart").bounding_box()
    t0 = pg.evaluate(f"{P}.active.t")
    pg.mouse.click(cb["x"] + cb["width"] * 0.3, cb["y"] + cb["height"] * 0.5); pg.wait_for_timeout(400)
    ok("plot_click_rewinds", pg.evaluate(f"{P}.active.t") < t0 and pg.evaluate(f"{P}.active.hist.pos") >= 0 and pg.evaluate(f"!{P}.state.running"), round(pg.evaluate(f"{P}.active.t"), 2))
    pg.mouse.move(cb["x"] + cb["width"] * 0.3, cb["y"] + cb["height"] * 0.5); pg.mouse.down(); pg.mouse.move(cb["x"] + cb["width"] * 0.8, cb["y"] + cb["height"] * 0.5, steps=6); pg.mouse.up(); pg.wait_for_timeout(300)
    t1 = pg.evaluate(f"{P}.active.t")
    ok("plot_drag_scrubs_forward", pg.evaluate(f"{P}.active.hist.pos") >= 0 and t1 > t0 * 0.45, round(t1, 2))
    pg.reload(); settle(pg, IS3D, 30000); pg.wait_for_timeout(1400)
    ok("plotted_readings_remembered", pg.locator(".scope-chip").count() == 1)
    pg.locator(".scope-x").first.click(); pg.wait_for_timeout(300)
    ok("removing_the_last_returns_to_lab_chart", pg.inner_text("#chart-title").upper() != "SCOPE")
    pg.click("#dt-insights")
    ok("diagnostics_open_on_demand", not pg.evaluate("document.getElementById('dp-insights').hidden") and pg.evaluate("document.getElementById('dp-telemetry').hidden"))
    pg.click("#dt-telemetry")
    ok("telemetry_returns", not pg.evaluate("document.getElementById('dp-telemetry').hidden") and pg.evaluate("document.activeElement.id") == "dt-telemetry")
    # The deck's grip is its one size control: a double-click steps standard, tall, compact and back.
    grip = lambda: (lambda g: (g["x"] + g["width"] / 2, g["y"] + g["height"] / 2))(pg.locator("#deck-grip").bounding_box())
    std = pg.locator("#tile-deck").bounding_box()["height"]
    pg.mouse.dblclick(*grip()); pg.wait_for_timeout(500)
    tall = pg.locator("#tile-deck").bounding_box()["height"]
    pg.mouse.dblclick(*grip()); pg.wait_for_timeout(500)
    ok("deck_grows_and_shrinks", tall > std + 40 and pg.locator("#tile-deck").bounding_box()["height"] < std - 40, round(tall))
    pg.mouse.dblclick(*grip()); pg.wait_for_timeout(300)
    ok("deck_cycles_back_to_standard", abs(pg.locator("#tile-deck").bounding_box()["height"] - std) < 4)
    ctx.close()

    # The console: scene dropdown, tools in the gizmo, and a click that opens up what was clicked.
    ctx = b.new_context(viewport={"width": 1440, "height": 900})
    pg = page(ctx, lab="gravity")
    settle(pg, IS3D, 30000); pg.wait_for_timeout(1500)
    pg.click("#scene-btn")
    # Gravity's nine scenes, Our Solar System and the Gravity well among them.
    ok("scene_menu_opens", pg.locator("#scene-menu [role=radio]").count() == 9 and not pg.evaluate("document.getElementById('scene-menu').hidden"))
    pg.keyboard.press("Escape")
    ok("escape_closes_scene_menu", pg.evaluate("document.getElementById('scene-menu').hidden") and pg.evaluate("document.activeElement.id") == "scene-btn")
    pg.click("#scene-btn"); pg.click("#preset-gravity-kepler"); pg.wait_for_timeout(300)
    ok("scene_menu_picks_and_closes", pg.evaluate(f"{P}.active.presetId") == "kepler" and pg.evaluate("document.getElementById('scene-menu').hidden") and "Kepler" in pg.inner_text("#stage-scene"))
    pg.click("#dock-gravity-erase")
    ok("tools_live_in_the_gizmo", pg.evaluate(f"{P}.active.p.tool") == "erase" and pg.evaluate("!!document.querySelector('#nav #dock-gravity-erase')"))
    pg.click("#dock-gravity-throw")
    pg.click("#scene-btn"); pg.click("#preset-gravity-solar"); pg.wait_for_timeout(1000)
    ok("nothing_selected_at_first", pg.evaluate("document.getElementById('details').hidden"))
    # The giant is drawn at the 2.6 px floor and moves a few pixels a frame on software GL, so a click aimed at where
    # it was can land nearer its moon: the run is paused and the camera left to come to rest first. A click on a
    # moving body is labs3's to check.
    pg.evaluate(f"{P}.pause()")
    AIM = f"""(() => {{ const L = {P}.active, B = L.bodies.filter(b => b.m < L.STAR_MASS).sort((a, c) => c.m - a.m)[0], q = L.project3(B.x, B.y, B.z), r = document.getElementById('stage-canvas').getBoundingClientRect(); return {{ x: r.left + q.x, y: r.top + q.y, id: B.id }}; }})()"""
    spot = pg.evaluate(AIM)
    for _ in range(20):
        pg.wait_for_timeout(150); s2 = pg.evaluate(AIM)
        if abs(s2["x"] - spot["x"]) < 0.25 and abs(s2["y"] - spot["y"]) < 0.25: break
        spot = s2
    pg.mouse.click(spot["x"], spot["y"]); pg.wait_for_timeout(900)
    ok("click_shows_the_body", not pg.evaluate("document.getElementById('details').hidden") and pg.evaluate(f"{P}.active.track") == spot["id"] and pg.evaluate("document.getElementById('tile-deck').dataset.pane") == "inspect", pg.inner_text("#details-title"))
    ok("details_name_their_reference", "Distance from the star" in pg.inner_text("#details-rows") and "Speed relative to the star" in pg.inner_text("#details-rows"))
    orbit = pg.evaluate(f"""(() => {{ const L = {P}.active, b = L.bodies.find(q => q.id === L.track), P = L.bodies.reduce((a, q) => (q !== b && q.m > a.m ? q : a), {{ m: 0 }}), r = Math.hypot(b.x - P.x, b.y - P.y, b.z - P.z), mu = 5000 * L.p.G * (P.m + b.m); return 2 * Math.PI * Math.sqrt(r ** 3 / mu); }})()""")
    # In simulation units the card's period is in simulated seconds; in metric it is in years, a year being the
    # Star system's third planet's orbit (1 AU around a star of mass 1000 at G = 1).
    pg.evaluate(f"{P}.units.set('sim')"); pg.wait_for_timeout(600)
    card = float(pg.inner_text("#details-rows").split("Time for one orbit")[1].split()[0])
    ok("period_matches_kepler", abs(card - orbit) / orbit < 0.2, (card, round(orbit, 2)))
    pg.evaluate(f"{P}.units.set('si')"); pg.wait_for_timeout(600)
    years = orbit / (2 * 3.141592653589793 * (135 ** 3 / 5e6) ** 0.5)
    text = pg.inner_text("#details-rows").split("Time for one orbit")[1].split()
    card = float(text[0]) / (365.25 if text[1].startswith("day") else 1)
    ok("period_in_years", abs(card - years) / years < 0.2, (text[:2], round(years, 3)))
    pg.wait_for_timeout(600)
    ok("portrait_is_drawn", pg.evaluate("""(() => { const d = document.getElementById('details-portrait').getContext('2d').getImageData(44, 44, 88, 88).data; let lit = 0; for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] > 90) lit++; return lit > 200; })()"""))
    pg.click("#details-close"); pg.wait_for_timeout(200)
    ok("close_clears_the_selection", pg.evaluate("document.getElementById('details').hidden") and pg.evaluate(f"{P}.active.track") is None)
    # Select in 3D: a click a few pixels off a body picks it, and a press on empty sky clears it; nothing is thrown.
    pg.evaluate(f"{P}.pause()"); pg.wait_for_timeout(300)
    # The body is one standing clear of the rest on the stage (a giant's moon drawn beside it would rightly win a click
    # that lands on it), and the click lands 6 px outside its drawn disc.
    # Where the planets stand depends on how far the run has gone, and on a shorter stage none may stand clear at a
    # given moment; the run then steps on a little and the search looks again. What a click must do is unchanged.
    find = f"""(() => {{ const L = {P}.active, pr = L.projector(), o = {{ x: 0, y: 0, r: 0 }}, cv = document.getElementById('stage-canvas'), r = cv.getBoundingClientRect(), drawn = [];
      for (const b of L.bodies) if (pr(b, o)) drawn.push([b, o.x, o.y, o.r]);
      const free = (x, y) => x > 40 && y > 60 && x < r.width - 220 && y < r.height - 140 && document.elementFromPoint(r.left + x, r.top + y) === cv;
      let hit = null;
      for (const [b, x, y, R] of drawn.filter(d => d[0].m > 0 && d[0].m < L.STAR_MASS).sort((a, c) => c[0].m - a[0].m)) {{
        if (drawn.some(d => d[0] !== b && Math.hypot(d[1] - x, d[2] - y) - d[3] < R + 40)) continue;
        for (let k = 0; k < 8 && !hit; k++) {{ const a = k * Math.PI / 4, px = x + (R + 6) * Math.cos(a), py = y + (R + 6) * Math.sin(a); if (free(px, py)) hit = {{ x: r.left + px, y: r.top + py, id: b.id }}; }}
        if (hit) break;
      }}
      let ex = null, ey = null; for (let y = 60; y < r.height - 140 && ex == null; y += 13) for (let x = 60; x < r.width - 220 && ex == null; x += 13) if (free(x, y) && L.pick({{ x, y }}) == null) {{ ex = r.left + x; ey = r.top + y; }}
      return hit && {{ ...hit, ex, ey }}; }})()"""
    spot = pg.evaluate(find)
    for _ in range(12):
        if spot: break
        pg.evaluate(f"{P}.play()"); pg.wait_for_timeout(700); pg.evaluate(f"{P}.pause()"); pg.wait_for_timeout(300); spot = pg.evaluate(find)
    n3 = pg.evaluate(f"{P}.active.bodies.length"); picked = None
    pg.keyboard.press("q")
    if spot: pg.mouse.click(spot["x"], spot["y"]); pg.wait_for_timeout(300); picked = pg.evaluate(f"{P}.active.track"); pg.mouse.click(spot["ex"], spot["ey"]); pg.wait_for_timeout(300)
    ok("select_tool_picks_in_3d", spot is not None and picked == spot["id"] and pg.evaluate(f"{P}.active.bodies.length") == n3 and pg.evaluate(f"{P}.active.track") is None, (spot, picked))
    pg.keyboard.press("q")
    # Tilt marks: the drop lines and foot rings have a switch of their own under Display; off, no body drops one.
    pg.evaluate(f"{P}.preset('tilted')"); pg.evaluate(f"{P}.pause()"); pg.wait_for_timeout(1500)
    MARKS = f"(() => {{ const m = {P}.mode.world.engine.sceneOf('gravity').scene.children.find(o => o.renderOrder === 5); return m ? (m.visible ? m.geometry.drawRange.count : 0) : -1; }})()"
    on, enabled = pg.evaluate(MARKS), not pg.is_disabled("#ctl-gravity-marks")
    pg.click("#ctl-gravity-marks"); pg.wait_for_timeout(700); off = pg.evaluate(MARKS)
    pg.click("#ctl-gravity-marks"); pg.wait_for_timeout(700); back = pg.evaluate(MARKS)
    ok("tilt_marks_switch_hides_marks", enabled and on > 0 and off == 0 and back > 0, (enabled, on, off, back))
    # The gravity well: its scene turns Well on, and the sheet takes the plane grid's place, drawn from the lab's sources.
    pg.click("#scene-btn"); pg.click("#preset-gravity-well"); pg.evaluate(f"{P}.pause()"); pg.wait_for_timeout(1500)
    SHEET = f"""(() => {{ const ch = {P}.mode.world.engine.sceneOf('gravity').scene.children, w = ch.find(o => o.material && o.material.uniforms && o.material.uniforms.uSrc), W = {P}.active.well3;
      return {{ sheet: !!(w && w.visible), n: w ? w.material.uniforms.uN.value : -1, src: W ? W.n : -1, on: {P}.active.p.well, enabled: !document.getElementById('ctl-gravity-well').disabled }}; }})()"""
    s = pg.evaluate(SHEET)
    ok("well_scene_draws_the_sheet", s["on"] and s["enabled"] and s["sheet"] and s["n"] == s["src"] == 6, s)
    # The banner's depth and seat: a star of 1000 at G = 1x sinks three of its radii at its surface, its ball sits
    # 2.833 radii down, and its underside touches the throat on the ring r0 = 0.943 R, where the sheet meets it.
    w = pg.evaluate(f"""(() => {{ const L = {P}.active, W = L.well3, s = W.top, R = s.r, A = W.src[2], r0 = R * Math.sqrt(1 - R ** 4 / (A * A)), y = L.bodyY3(s);
      return {{ ratio: A / (R * R), seat: (y - W.z0) / R, gap: (y - Math.sqrt(R * R - r0 * r0)) - (W.z0 + L.wellAt(s.x + r0, s.y)) }}; }})()""")
    ok("well_star_seated_in_its_throat", abs(w["ratio"] - 3) < 1e-6 and abs(w["seat"] + 2.833) < 0.05 and abs(w["gap"]) < 0.5, w)
    # A massless body is no source: it rides the surface, its centre a radius or a little more above the sheet.
    c = pg.evaluate(f"""(() => {{ const L = {P}.active, c = L.bodies.find(b => b.kind === 'comet'); if (!c) return null; const top = L.bodyY3(c) - (c.z + L.wellAt(c.x, c.y));
      return {{ src: L.well3.idx.has(c), over: top / c.r }}; }})()""")
    ok("well_light_body_rides_the_sheet", c is not None and not c["src"] and 1 - 1e-9 <= c["over"] < 3, c)
    # A point on the sheet between the star and the camera projects to the stage and is picked back where it was.
    rt = pg.evaluate(f"""(() => {{ const L = {P}.active, s = L.well3.top, e = L.basis3().eye, dx = e[0] - s.x, dy = e[2] - s.y, k = 70 / Math.hypot(dx, dy), x = s.x + dx * k, y = s.y + dy * k;
      const q = L.project3(x, y, L.well3.z0), p = q && L.pick3(q); return p ? Math.hypot(p.x - x, p.y - y) : null; }})()""")
    ok("well_pick_round_trip", rt is not None and rt < 0.5, rt)
    # A planet is picked where it is drawn on the sheet, not where it would stand on the flat plane.
    # The innermost world sits deepest, tens of pixels below where the flat plane would put it.
    pk = pg.evaluate(f"""(() => {{ const L = {P}.active, t = L.well3.top, d = q => Math.hypot(q.x - t.x, q.y - t.y), b = L.bodies.filter(q => q.m > 0 && q !== t).sort((a, c) => d(a) - d(c))[0], s = L.projectB3(b), f = {{ x: 0, y: 0, w: 0 }};
      L.projectAt3(b.x, b.z, b.y, f); return {{ id: b.id, at: L.pick(s), lift: Math.hypot(s.x - f.x, s.y - f.y) }}; }})()""")
    ok("well_planet_picked_where_drawn", pk["at"] == pk["id"] and pk["lift"] > 20, pk)
    # The star rests in a cradle: under it the sheet follows its underside a hair below, never the bare well's bowl.
    cr = pg.evaluate(f"""(() => {{ const L = {P}.active, W = L.well3, s = W.top, R = s.r, y = L.bodyY3(s), g = L.CRADLE_GAP;
      const at = f => L.sheetAt(s.x + f * R, s.y) - (y - W.z0 - Math.sqrt(R * R - (f * R) ** 2) - g * R);
      return {{ centre: at(0), half: at(0.5), above: L.sheetAt(s.x + 0.5 * R, s.y) >= L.wellAt(s.x + 0.5 * R, s.y) }}; }})()""")
    ok("well_cradle_follows_the_star", abs(cr["centre"]) < 1e-6 and abs(cr["half"]) < 1e-6 and cr["above"], cr)
    # Each world presses a dimple of its own, deeper than its true well, and sits down in it; Dents off, the dimple
    # goes and the world rides higher. The switch is off duty while Well is off.
    DENT = f"""(() => {{ const L = {P}.active, W = L.well3, b = L.bodies.filter(q => q !== W.top && W.idx.has(q)).sort((a, c) => c.m - a.m)[0], i = W.idx.get(b);
      return {{ dent: W.dent[i], y: L.bodyY3(b), under: L.wellAt(b.x, b.y) }}; }})()"""
    on = pg.evaluate(DENT); live = not pg.is_disabled("#ctl-gravity-dents")
    pg.evaluate(f"{P}.setParam('dents', false)"); pg.wait_for_timeout(500); off = pg.evaluate(DENT)
    pg.evaluate(f"{P}.setParam('dents', true)"); pg.evaluate(f"{P}.setParam('well', false)"); pg.wait_for_timeout(500)
    idle, note = pg.is_disabled("#ctl-gravity-dents"), pg.evaluate("document.querySelector('#ctl-gravity-dents .switch-note').textContent")
    pg.evaluate(f"{P}.setParam('well', true)"); pg.wait_for_timeout(500)
    ok("well_dents_press_each_world", live and on["dent"] > 0 and off["dent"] == 0 and on["y"] < off["y"] and on["under"] < off["under"], (on, off))
    ok("dents_need_the_well", idle and "Well on" in note, (idle, note))
    # Chase in 3D: on (the default), the camera's target rides with a selected body; off, it holds still while the
    # body and its ring move on across the screen.
    CH3 = f"""async () => {{ const P = {P}, L = P.active, wait = ms => new Promise(r => setTimeout(r, ms));
      P.preset('solar'); P.pause(); await wait(300);
      const s = L.bodies[0], b = L.bodies.filter(q => q.m > 0 && q.m < 100).sort((a, c) => Math.hypot(a.x - s.x, a.y - s.y) - Math.hypot(c.x - s.x, c.y - s.y))[0];
      L.select(b.id); P.play(); await wait(1500);
      const c0 = P.view.get(), s0 = L.spot(b.id, true); await wait(1500);
      const c1 = P.view.get(), s1 = L.spot(b.id, true); P.pause(); L.select(null);
      return {{ cam: Math.hypot(c1.tx - c0.tx, c1.tz - c0.tz), spot: Math.hypot(s1.x - s0.x, s1.y - s0.y) }}; }}"""
    on = pg.evaluate(CH3)
    pg.click("#nav-chase"); pg.wait_for_timeout(200)
    off = pg.evaluate(CH3)
    pg.click("#nav-chase"); pg.wait_for_timeout(200)
    ok("chase_holds_the_3d_view", on["cam"] > 2 and off["cam"] < 0.2 and off["spot"] > 4, (on, off))
    # Our Solar System's Sun is drawn at its real size, a needle too deep for the sheet: the switch is off duty there.
    pg.evaluate(f"{P}.preset('sol')"); pg.evaluate(f"{P}.setParam('well', true)"); pg.wait_for_timeout(800)
    s = pg.evaluate(SHEET)
    ok("well_off_duty_in_the_solar_system", not s["enabled"] and not s["sheet"] and s["src"] == -1 and "real size" in pg.inner_text("#ctl-gravity-well"), s)
    pg.evaluate(f"{P}.setParam('well', false)")
    ctx.close()

    # Collisions' divider stands on the 3D table: two rails either side of the opening, and for the demon a lintel
    # and a door that lifts while a ball it let through passes; with the divider down nothing of it stands.
    ctx = b.new_context(viewport=VIEW)
    pg = page(ctx, lab="collisions")
    settle(pg, IS3D, 30000)
    # Lit: the glow a piece gives off, its emissive colour times its intensity (three.js leaves the intensity at 1 on a
    # material whose emissive colour is black, as the rails' is).
    FENCE = f"""(() => {{ const out = {{ boxes: 0, lit: 0 }}; {P}.mode.world.engine.sceneOf('collisions').scene.traverse(o => {{
      if (o.isMesh && o.visible && o.geometry.type === 'BoxGeometry') {{ const m = o.material; out.boxes++; if (Math.max(m.emissive.r, m.emissive.g, m.emissive.b) * m.emissiveIntensity > 0.6) out.lit++; }} }}); return out; }})()"""
    # Paused, the door holds as it was, open if the demon had just let a ball through; start from a shut door.
    pg.evaluate(f"(() => {{ {P}.preset('demon'); {P}.pause(); {P}.active.gateT = -1; }})()"); pg.wait_for_timeout(1200); shut = pg.evaluate(FENCE)
    pg.evaluate(f"(() => {{ const L = {P}.active; L.gateT = L.t; }})()"); pg.wait_for_timeout(800); lifted = pg.evaluate(FENCE)
    pg.evaluate(f"{P}.setParam('divider', 'gap')"); pg.wait_for_timeout(500); gap = pg.evaluate(FENCE)
    pg.evaluate(f"{P}.setParam('divider', 'none')"); pg.wait_for_timeout(500); down = pg.evaluate(FENCE)
    ok("collisions_divider_on_the_table", shut == {"boxes": 4, "lit": 0} and lifted["lit"] == 1 and gap["boxes"] == 2 and down["boxes"] == 0, (shut, lifted, gap, down))

    # The tilt lever on the right trunnion, by the pointer: on its knob the stage shows the grab cursor and the lever
    # warms; a drag down tilts the table and sets Gravity to the gravity that tilt stands for, on the control as well;
    # let go, the table settles on that gravity's own tilt; a drag back up past level stops at level and no gravity.
    # tiltFor and gravityFor undo each other on every step of the Gravity control.
    pg.evaluate(f"""(() => {{ {P}.preset('gas'); {P}.pause(); const L = {P}.active, k = L.c3(), H = L.home3();
      Object.assign(k, {{ dist: H.dist / 3, pitch: 0.35, yaw: 0.9, tx: L.plane3().hw + 1.1, ty: L.rig3.height - 0.3, tz: 0.4 }});
      for (const q of ['yaw', 'pitch', 'dist', 'tx', 'ty', 'tz']) k[q + 'T'] = k[q]; }})()""")
    pg.wait_for_timeout(1200)
    box = pg.evaluate("(() => { const r = document.getElementById('stage-canvas').getBoundingClientRect(); return { x: r.left, y: r.top }; })()")
    kn = pg.evaluate(f"{P}.active.lever3.knob()")
    pg.mouse.move(box["x"] + kn["x"], box["y"] + kn["y"]); pg.wait_for_timeout(300)
    hover = pg.evaluate(f"({{ hot: {P}.active.leverHot, cursor: document.getElementById('stage-canvas').style.cursor }})")
    pg.mouse.down()
    for k in range(1, 9):
        pg.mouse.move(box["x"] + kn["x"] + k, box["y"] + kn["y"] + k * 8); pg.wait_for_timeout(40)
    pg.wait_for_timeout(200)
    TILT = f"(() => {{ const L = {P}.active; return {{ g: L.p.gravity, a: L.tiltNow, held: !!L.lever, ctl: +document.getElementById('ctl-collisions-gravity').value }}; }})()"
    held = pg.evaluate(TILT)
    pg.mouse.up(); pg.wait_for_timeout(2500)
    let_go = pg.evaluate(TILT); said = pg.inner_text("#sr-status")
    k2 = pg.evaluate(f"{P}.active.lever3.knob()")
    pg.mouse.move(box["x"] + k2["x"], box["y"] + k2["y"]); pg.mouse.down()
    for k in range(1, 13):
        pg.mouse.move(box["x"] + k2["x"], box["y"] + k2["y"] - k * 30); pg.wait_for_timeout(30)
    pg.mouse.up(); pg.wait_for_timeout(300)
    level = pg.evaluate(TILT)
    trip = pg.evaluate("""import(new URL('js/labs/collisions.js', location.href).href).then(m => {
      let bad = 0; for (let g = 0; g <= m.GRAVITY_MAX; g += 10) if (m.gravityFor(m.tiltFor(g)) !== g) bad++; return bad; })""")
    want = round(-420 * math.log(1 - held["a"] / 0.6) / 10) * 10
    ok("collisions_lever_tilts_the_table", hover == {"hot": True, "cursor": "grab"} and held["held"] and held["g"] > 0 and held["g"] == want and held["ctl"] == held["g"]
       and not let_go["held"] and abs(let_go["a"] - 0.6 * (1 - math.exp(-let_go["g"] / 420))) < 0.01 and said.startswith("Table tilted to")
       and level["g"] == 0 and level["a"] == 0 and trip == 0, (hover, held, want, let_go, said, level, trip))

    # The balls roll: moved a quarter of the way round, a ball has turned a quarter turn about the axis across its
    # path, its turn kept in its instance matrix, which stays a rotation at the ball's own scale. The floor's mirror
    # leaves out everything on the bed, which nothing under the table can see.
    ROLL = f"""(() => {{ const S = {P}.mode.world.engine.sceneOf('collisions'); let m = null; S.scene.traverse(o => {{ if (!m && o.isInstancedMesh && o.material.type === 'MeshPhysicalMaterial') m = o; }});
      return Array.from(m.instanceMatrix.array.slice(0, 16)); }})()"""
    pg.evaluate(f"(() => {{ {P}.preset('gas'); {P}.pause(); }})()"); pg.wait_for_timeout(800)
    m0 = pg.evaluate(ROLL); r = pg.evaluate(f"{P}.active.r[0]") * pg.evaluate(f"{P}.active.plane3().k")
    pg.evaluate(f"(() => {{ const L = {P}.active; L.x[0] += L.r[0] * Math.PI / 2; }})()"); pg.wait_for_timeout(800)
    m1 = pg.evaluate(ROLL)
    col = lambda m, c: [m[c * 4 + i] / r for i in range(3)]
    # Rolling along +x turns a ball about -z: Rz(-90°) takes each column (x, y, z) to (y, -x, z).
    turned = max(abs(a - b) for c in range(3) for a, b in zip(col(m1, c), [col(m0, c)[1], -col(m0, c)[0], col(m0, c)[2]]))
    ortho = max(abs(sum(col(m1, a)[i] * col(m1, b)[i] for i in range(3)) - (1 if a == b else 0)) for a in range(3) for b in range(3))
    hidden = pg.evaluate(f"""(() => {{ const S = {P}.mode.world.engine.sceneOf('collisions'), F = S.studio.floor; let n = 0, out = 0;
      S.scene.traverse(o => {{ if (o.isInstancedMesh) {{ n++; if (F.hide.includes(o)) out++; }} }}); return [n, out]; }})()""")
    ok("collisions_balls_roll", turned < 1e-4 and ortho < 1e-4 and abs(m1[12] - m0[12] - r * math.pi / 2) < 1e-4 and hidden[0] >= 5 and hidden[0] == hidden[1],
       (round(turned, 6), round(ortho, 6), hidden))

    # A smaller window keeps the tracer's path on the table: the oldest stretch that the new box leaves outside goes,
    # and a paused ball left outside it is set back in.
    pg.evaluate(f"""(() => {{ {P}.preset('brownian'); {P}.pause(); const L = {P}.active, n = 400; L.tn = n; L.th = n;
      for (let k = 0; k < n; k++) {{ const f = k / (n - 1); L.trail[k * 2] = L.w * (0.98 - 0.5 * f); L.trail[k * 2 + 1] = L.h * (0.97 - 0.5 * f); }}
      L.x[1] = L.w - 2; L.y[1] = L.h - 2; }})()""")
    was = pg.evaluate(f"({{ w: {P}.active.w, h: {P}.active.h }})")
    pg.set_viewport_size({"width": 960, "height": 600}); pg.wait_for_timeout(1200)
    path = pg.evaluate(f"""(() => {{ const L = {P}.active; let out = 0, balls = 0;
      for (let c = 0; c < L.tn; c++) {{ const k = (L.th - 1 - c + 900) % 900, x = L.trail[k * 2], y = L.trail[k * 2 + 1]; if (x < 0 || x > L.w || y < 0 || y > L.h) out++; }}
      for (let i = 0; i < L.n; i++) if (L.x[i] < L.r[i] || L.x[i] > L.w - L.r[i] || L.y[i] < L.r[i] || L.y[i] > L.h - L.r[i]) balls++;
      return {{ w: L.w, h: L.h, tn: L.tn, out, balls }}; }})()""")
    pg.set_viewport_size(VIEW); pg.wait_for_timeout(1200)
    ok("collisions_path_stays_on_the_table", (path["w"] < was["w"] or path["h"] < was["h"]) and 0 < path["tn"] < 400 and path["out"] == 0 and path["balls"] == 0, (was, path))

    # Wrapped edges on the table: a ball across an edge is drawn at both edges (one across a corner at all four), the
    # tracer as well; a curtain stands on each wrapped edge and on no other; the balls turn two-sided only while an edge
    # wraps; and Bounce puts everything back.
    WRAP = f"""(edges => {{ const L = {P}.active, S = {P}.mode.world.engine.sceneOf('collisions'); L.p.edges = edges; L.onParam('edges');
      const W = L.w, H = L.h; L.x[2] = W - 1; L.y[2] = H / 2; L.x[3] = 1; L.y[3] = 1; L.x[L.tracer] = W / 2; L.y[L.tracer] = 1;
      let want = 0, hero = 0; for (let i = 0; i < L.n; i++) L.images(i, () => {{ if (i === L.tracer) hero++; else want++; }});
      return {{ want, hero }}; }})"""
    SEEN = f"""(() => {{ const S = {P}.mode.world.engine.sceneOf('collisions'); let balls = null, hero = null, seams = 0;
      S.scene.traverse(o => {{ if (o.isInstancedMesh && o.material.type === 'MeshPhysicalMaterial') {{ if (!balls) balls = o; else hero = o; }}
        if (o.isMesh && !o.isInstancedMesh && o.renderOrder === 3 && o.visible) seams++; }});
      return {{ balls: balls.count, hero: hero.count, seams, two: balls.material.side === 2 && hero.material.side === 2 }}; }})()"""
    pg.evaluate(f"(() => {{ {P}.preset('brownian'); {P}.pause(); }})()")
    seen = {}
    for edges in ["all", "sides", "bounce"]:
        want = pg.evaluate(WRAP, edges); pg.wait_for_timeout(700); seen[edges] = (want, pg.evaluate(SEEN))
    n = pg.evaluate(f"{P}.active.n")
    a, s_, o_ = seen["all"], seen["sides"], seen["bounce"]
    ok("collisions_wrap_on_the_table", a[0]["want"] == n + 3 and a[1]["balls"] == a[0]["want"] and a[1]["hero"] == 2 and a[1]["seams"] == 4 and a[1]["two"]
       and s_[1]["balls"] == s_[0]["want"] == n + 1 and s_[1]["hero"] == 1 and s_[1]["seams"] == 2 and s_[1]["two"]
       and o_[1]["balls"] == n - 1 and o_[1]["hero"] == 1 and o_[1]["seams"] == 0 and not o_[1]["two"], (n, seen))
    ctx.close()

    # Every apparatus can be walked around, front and back.
    ctx = b.new_context(viewport=VIEW)
    pg = page(ctx, lab="chaos")
    settle(pg, IS3D, 30000); pg.wait_for_timeout(400)
    # Chaos's light gate stands on the dial: on its post the stage shows the grab cursor and the beam brightens; a drag
    # round the pivot turns the gate, selects it and says where it went. Paused, so no pass lights the beam meanwhile.
    # A fresh start, paused at once: paused just after a pass, the beam would stay lit.
    pg.click("#view-chaos-pend"); pg.evaluate(f"(() => {{ {P}.preset('chaos'); {P}.pause(); }})()"); pg.wait_for_timeout(1500)
    BEAM = f"""(() => {{ const L = {P}.active, sc = {P}.mode.world.engine.sceneOf('chaos').scene, m = sc.getObjectByName('gate-beam');
      return {{ hot: L.gateHot, cursor: document.getElementById('stage-canvas').style.cursor, glow: m ? +m.material.opacity.toFixed(2) : -1, gate: L.p.gate, id: L.selectedId() }}; }})()"""
    ON = f"""(([x, y, z]) => {{ const L = {P}.active, q = L.project3(x, y, z), r = document.getElementById('stage-canvas').getBoundingClientRect(); return q && {{ x: r.left + q.x, y: r.top + q.y }}; }})"""
    T = pg.evaluate(f"(() => {{ const L = {P}.active, G = L.gateGeom(); return {{ ...L.gate3, px: L.pivot.x, py: L.pivot.y, ux: G.ux, uy: G.uy, gate: L.p.gate }}; }})()")
    post = pg.evaluate(ON, [T["px"] + T["out"] * T["ux"], T["py"] + T["out"] * T["uy"], T["top"] * 0.5])
    pg.mouse.move(post["x"] + 60, post["y"] + 60); pg.wait_for_timeout(300)
    idle = pg.evaluate(BEAM)
    pg.mouse.move(post["x"], post["y"]); pg.wait_for_timeout(400)
    hover = pg.evaluate(BEAM)
    pg.mouse.down()
    for k in range(1, 13):
        a = math.radians(T["gate"] + 4 * k)
        q = pg.evaluate(ON, [T["px"] + T["out"] * math.sin(a), T["py"] + T["out"] * math.cos(a), 0]); pg.mouse.move(q["x"], q["y"]); pg.wait_for_timeout(40)
    pg.mouse.up(); pg.wait_for_timeout(300)
    moved = pg.evaluate(BEAM); said = pg.inner_text("#sr-status")
    ok("chaos_gate_grips_in_3d", idle["glow"] < 0.5 and not idle["hot"] and hover["hot"] and hover["cursor"] == "grab" and hover["glow"] >= 0.7
       and abs(moved["gate"] - (T["gate"] + 48)) <= 6 and moved["id"] == "gate" and said == f"Light gate moved to {moved['gate']}°", (idle, hover, moved, said))
    # The Section view paints the Poincaré section onto the apparatus's screen, through the lab's own painter.
    pg.evaluate(f"{P}.play()"); pg.click("#view-chaos-section"); pg.wait_for_timeout(300)
    n = pg.evaluate("""() => new Promise(res => { const L = PhysicsPlayground.active, f = L.drawSection; let n = 0;
      L.drawSection = function (...a) { n++; return f.apply(this, a); }; setTimeout(() => { L.drawSection = f; res(n); }, 1500); })""")
    ok("chaos_section_on_the_screen", n > 0 and pg.evaluate(LIT) > 0.02, n)
    pg.click("#view-chaos-pend")
    pg.evaluate(f"{P}.view.snap('y')"); settle(pg, f"Math.abs(Math.abs({P}.view.get().yaw) - Math.PI) < 0.05", 10000); pg.wait_for_timeout(300)
    yaw = abs(pg.evaluate(f"{P}.view.get().yaw"))
    ok("chaos_seen_from_behind", abs(yaw - 3.1416) < 0.3 and pg.evaluate(LIT) > 0.02, round(yaw, 2))
    # The Fluid tank too, now that its yaw is free: its back is finished, and the backdrop's glow follows the camera
    # round, so it stays behind the apparatus (+z) when seen from the back (-z). Same page, so no second start-up.
    pg.evaluate(f"{P}.select('fluid')")
    settle(pg, f"{P}.active.id === 'fluid' && " + IS3D, 30000); pg.wait_for_timeout(400)
    # The camera eases round; the heavier tank draws fewer frames a second on software GL, so wait for it to arrive.
    pg.evaluate(f"{P}.view.snap('y')"); settle(pg, f"Math.abs(Math.abs({P}.view.get().yaw) - Math.PI) < 0.05", 10000); pg.wait_for_timeout(300)
    yaw = abs(pg.evaluate(f"{P}.view.get().yaw"))
    glow = pg.evaluate(f"{P}.mode.world.engine.studioOf('fluid').dome.material.uniforms.uDir.value.z")
    ok("fluid_seen_from_behind", abs(yaw - 3.1416) < 0.3 and pg.evaluate(LIT) > 0.02, round(yaw, 2))
    ok("backdrop_glow_follows_the_camera", glow > 0.8, round(glow, 3))
    # The Floats scene: each float is a log in its density's colour, apart from the posts; the energy map lights the
    # back panel while Energy map is on and fades out when it is turned off.
    pg.evaluate(f"(() => {{ {P}.preset('floats'); {P}.play(); }})()"); pg.wait_for_timeout(2500)
    TANK = f"""(() => {{ const ch = {P}.mode.world.engine.sceneOf('fluid').scene.children, L = {P}.active;
      const logs = ch.find(o => o.isInstancedMesh && o.instanceColor), posts = ch.find(o => o.isInstancedMesh && !o.instanceColor);
      let u = null; {P}.mode.world.engine.sceneOf('fluid').scene.traverse(o => {{ if (!u && o.material && o.material.uniforms && o.material.uniforms.uHeat) u = o.material.uniforms; }});
      return {{ logs: logs ? logs.count : -1, posts: posts ? posts.count : -1, floats: L.obs.filter(o => o.rho != null).length, heat: u ? +u.uHeat.value.toFixed(3) : -1,
        tex: !!(u && u.tHeat.value && u.tHeat.value.image.width === L.heatW), band: u ? [u.uBand.value.x, u.uBand.value.y] : null }}; }})()"""
    on = pg.evaluate(TANK)
    # The panel eases out on frame time, and software GL draws the tank at a few frames a second: wait for it.
    pg.evaluate(f"{P}.setParam('energy', false)"); settle(pg, f"{TANK}.heat < 0.1", 10000)
    off = pg.evaluate(TANK)
    ok("fluid_floats_are_logs", on["floats"] == 4 and on["logs"] == 4 and on["posts"] == 0, on)
    ok("fluid_energy_map_on_the_back_panel", on["heat"] > 0.5 and on["tex"] and on["band"] == [0.64, 0.93] and off["heat"] < 0.1, (on["heat"], on["tex"], off["heat"]))
    pg.evaluate(f"{P}.setParam('energy', true)")
    # Waves: each probe floats as a buoy, a float with its mast and cap, riding the surface under it.
    pg.evaluate(f"{P}.select('waves')"); settle(pg, f"{P}.active.id === 'waves' && " + IS3D, 30000)
    pg.evaluate(f"(() => {{ {P}.preset('beats'); const L = {P}.active; L.addProbe(L.Nx * 0.45, L.Ny * 0.3); {P}.play(); }})()"); pg.wait_for_timeout(2500)
    pg.evaluate(f"{P}.pause()"); pg.wait_for_timeout(600)
    BUOYS = f"""(() => {{ const L = {P}.active, sc = {P}.mode.world.engine.sceneOf('waves').scene, f = sc.getObjectByName('probe-floats');
      const parts = ['probe-floats', 'probe-masts', 'probe-caps'].map(n => {{ const o = sc.getObjectByName(n); return o ? o.count : -1; }});
      if (!f) return {{ parts, err: -1 }};
      const m = f.matrix.clone(); let err = 0;
      L.probes.forEach((q, i) => {{ f.getMatrixAt(i, m); err = Math.max(err, Math.abs(m.elements[13] - (L.plane3().o[1] + L.height3(L.uAt(q.x, q.y))))); }});
      return {{ parts, probes: L.probes.length, err }}; }})()"""
    r = pg.evaluate(BUOYS)
    ok("waves_probes_float_as_buoys", r["parts"] == [2, 2, 2] and r.get("probes") == 2 and 0 <= r["err"] < 1e-4, r)
    ctx.close()

    # Graphics tiers.
    ctx = b.new_context(viewport=VIEW)
    pg = page(ctx, tier="auto")
    settle(pg, IS3D, 30000)
    ok("auto_finds_lite_on_software_gl", pg.evaluate(f"{P}.mode.world.engine.tier.id") == "lite")
    BUDGET = f"""(() => {{ const E = {P}.mode.world.engine, t = E.tier, st = E.studioOf('chaos'), d = {P}.mode.world.device, b = E.mats.budget();
      return {{ radius: st.key.shadow.radius, want: t.shadow ? Math.max(1, t.soft * t.shadow / 2048) : null, fill: st.fill.intensity > 0, haze: !!(st.haze && st.haze.visible),
        contact: st.contacts.length > 0 && st.contacts.every(c => c.visible), aniso: b.aniso, maxAniso: d.maxAniso, env: st.env.userData.size,
        maps: b.maps.every(m => m.at <= Math.max(t.tex, 1)) }}; }})()"""
    env = {}
    for tier in ["ultra", "high", "medium", "low", "lite"]:
        pg.evaluate(f"{P}.mode.tier('{tier}')"); pg.wait_for_timeout(600)
        ok(f"tier_{tier}_applies", pg.evaluate(f"{P}.mode.world.engine.tier.id") == tier and pg.evaluate(LIT) > 0.02)
        g = pg.evaluate(BUDGET); env[tier] = g["env"]
        spec = {"ultra": (True, True, 16), "high": (True, True, 8), "medium": (True, False, 4), "low": (False, False, 2), "lite": (False, False, 1)}[tier]
        ok(f"tier_{tier}_budgets_reach_the_studio", (g["want"] is None or abs(g["radius"] - g["want"]) < 1e-9) and g["fill"] == spec[0] and g["haze"] == spec[1]
           and g["contact"] and g["aniso"] == min(spec[2], g["maxAniso"]) and g["maps"], g)
    ok("ultra_bakes_a_finer_environment", env["ultra"] > env["high"] == env["lite"], env)
    # A change of tier frees what the last one made: the bloom's eleven targets, and the environment's render target with
    # its texture. Both had leaked at every change, and at every resize.
    counts = []
    for _ in range(2):
        for tier in ["ultra", "lite"]:
            pg.evaluate(f"{P}.mode.tier('{tier}')"); pg.wait_for_timeout(600)
        counts.append(pg.evaluate(f"{P}.mode.info().textures"))
    ok("tier_changes_free_their_targets", counts[0] == counts[1], counts)
    # The Graphics section of Settings, opened from the top bar's Graphics button: the quality row, the machine's four
    # verdicts with the one that set the suggestion marked, and a setting of one's own laid over the tier (here Lite).
    pg.click("#btn-gfx")
    ok("menu_opens", pg.evaluate(f"document.getElementById('settings').matches(':modal') && {P}.settings.section() === 'graphics'") and pg.is_visible("#sp-graphics")
       and pg.evaluate("document.activeElement === document.querySelector('#gfx-list [aria-checked=true]')"))
    # The quality row reads as a scale: Auto, then Lite up to Ultra, the machine's suggestion marked and named to a
    # screen reader. One panel names the chosen tier and lists what the tier running now spends. Both folds start shut.
    row = pg.evaluate("""(() => { const r = [...document.querySelectorAll('#gfx-list [role=radio]')];
      return { order: r.map(b => b.dataset.tier), suggest: r.filter(b => b.dataset.suggest === 'true').map(b => b.dataset.tier), named: r.filter(b => /suggested/.test(b.textContent)).length,
        key: !document.getElementById('gfx-key').hidden, desc: document.getElementById(r[1].getAttribute('aria-describedby')).textContent, pick: document.getElementById('gfx-pick-name').textContent,
        spend: [...document.querySelectorAll('#gfx-now li')].map(li => [li.textContent, !li.classList.contains('off')]),
        shut: [document.getElementById('gfx-machine').open, document.getElementById('gfx-fine').open] }; })()""")
    ok("quality_row_reads_as_a_scale", row["order"] == ["auto", "lite", "low", "medium", "high", "ultra"] and row["suggest"] == ["lite"] and row["named"] == 1 and row["key"]
       and row["desc"].startswith("Lit shapes") and row["pick"] == "Lite" and row["spend"][0] == ["Resolution up to 0.75×", True] and ["No shadows", False] in row["spend"]
       and row["shut"] == [False, False], row)
    pg.click("#gfx-machine-sum"); pg.wait_for_timeout(150)
    dev = pg.inner_text("#gfx-machine")
    rows = pg.evaluate("[...document.querySelectorAll('#gfx-device .dev-row')].map(r => [r.querySelector('dt').textContent, r.dataset.sets])")
    # Each part reads as a value over a quieter line; the GPU by its model and backend, with no long tooltip.
    gpu = pg.evaluate(f"""(() => {{ const w = document.querySelector('#gfx-device .dev-what'); return {{ val: w.querySelector('.dev-val').textContent,
      note: w.querySelector('.dev-note').textContent, title: w.title, raw: {P}.mode.world.device.name }}; }})()""")
    ok("menu_reads_the_whole_machine", "threads" in dev and "a laptop core" in dev and ("GB" in dev or "Not reported" in dev) and "suggests Lite, set by the GPU" in dev
       and rows == [["GPU", "true"], ["CPU", "false"], ["Memory", "false"], ["Texture limit", "false"]], (dev, rows))
    ok("menu_names_the_gpu_by_its_model", not gpu["val"].startswith("ANGLE") and "0x" not in gpu["val"] and gpu["note"].startswith("Software renderer")
       and gpu["title"] == "" and gpu["raw"].startswith("ANGLE"), gpu)
    ok("menu_lists_all_tiers", pg.evaluate("document.querySelectorAll('#gfx-list [role=radio]').length") == 6)
    OWN = f"""(() => {{ const E = {P}.mode.world.engine, t = E.tier, st = E.studioOf('chaos'), row = k => document.querySelector(`.knob[data-key="${{k}}"]`);
      return {{ id: t.id, shadow: t.shadow, bloom: t.bloom, cast: st.key.castShadow, map: st.key.shadow.mapSize.x, freed: !st.key.shadow.map, radius: st.key.shadow.radius,
        contact: st.contacts.some(c => c.visible), own: {P}.gfx.own(), kept: JSON.parse(localStorage.getItem('psp:gfxOverrides') || 'null'), focus: document.activeElement.id,
        marked: [...document.querySelectorAll('.knob[data-own="true"]')].map(r => r.dataset.key), resets: [...document.querySelectorAll('.knob-reset:not([hidden])')].map(b => b.id),
        dot: document.getElementById('btn-gfx').classList.contains('has-own'), all: !document.getElementById('gfx-reset').hidden, now: document.getElementById('gfx-now').textContent }}; }})()"""
    pg.click("#gfx-fine-sum"); pg.wait_for_timeout(150)
    pg.click("#ov-shadow-2048"); pg.wait_for_timeout(600)
    g = pg.evaluate(OWN)
    ok("override_reaches_the_engine", g["id"] == "lite" and g["shadow"] == 2048 and g["cast"] and g["map"] == 2048 and abs(g["radius"] - 5) < 1e-9 and g["kept"] == {"shadow": 2048}
       and g["marked"] == ["shadow"] and g["resets"] == ["ov-shadow-reset"] and g["dot"] and g["all"] and "Lite with 1 setting of your own" in g["now"] and "2048 shadows" in g["now"], g)
    pg.click("#ov-bloom"); pg.wait_for_timeout(600)
    g = pg.evaluate(OWN)
    ok("override_switch_reaches_the_engine", g["bloom"] and g["shadow"] == 2048 and g["kept"] == {"shadow": 2048, "bloom": True} and sorted(g["marked"]) == ["bloom", "shadow"], g)
    pg.keyboard.press("Escape")
    ok("escape_closes_menu", not pg.evaluate("document.getElementById('settings').open") and pg.evaluate("document.activeElement.id") == "btn-gfx")
    pg.reload()
    settle(pg, IS3D, 30000); pg.wait_for_timeout(600)
    g = pg.evaluate(OWN)
    # The folds open where they were left, after a reload too; the fine-tune fold's summary counts the settings of one's
    # own, and the row of one marks the tier's own value among its choices.
    pg.click("#btn-gfx"); pg.wait_for_timeout(200)
    folds = pg.evaluate("""[document.getElementById('gfx-machine').open, document.getElementById('gfx-fine').open, document.getElementById('gfx-own').textContent,
      [...document.querySelectorAll('.knob[data-key=shadow] .is-tier')].map(b => b.id)]""")
    pg.keyboard.press("Escape"); pg.wait_for_timeout(150)
    ok("folds_remembered_and_counted", folds == [True, True, "2 settings of your own", ["ov-shadow-0"]], folds)
    ok("overrides_kept_across_a_reload", g["id"] == "lite" and g["shadow"] == 2048 and g["cast"] and g["bloom"] and g["own"] == {"shadow": 2048, "bloom": True} and sorted(g["marked"]) == ["bloom", "shadow"], g)
    # A setting held over a change of tier: contact shadows off stay off on High, whose own are on.
    pg.evaluate(f"{P}.gfx.set('contact', false); {P}.mode.tier('high')"); pg.wait_for_timeout(600)
    g = pg.evaluate(OWN)
    ok("override_holds_over_a_change_of_tier", g["id"] == "high" and not g["contact"] and g["shadow"] == 2048 and g["own"] == {"shadow": 2048, "bloom": True, "contact": False}, g)
    pg.evaluate(f"{P}.gfx.reset('contact'); {P}.mode.tier('lite')"); pg.wait_for_timeout(600)
    pg.click("#btn-gfx"); pg.wait_for_timeout(200)
    pg.click("#ov-shadow-reset"); pg.wait_for_timeout(600)
    g = pg.evaluate(OWN)
    ok("override_resets_on_its_own", g["shadow"] == 0 and not g["cast"] and g["freed"] and g["bloom"] and g["kept"] == {"bloom": True} and g["marked"] == ["bloom"] and g["focus"] == "ov-shadow-0", g)
    pg.click("#gfx-reset"); pg.wait_for_timeout(600)
    g = pg.evaluate(OWN)
    ok("reset_to_tier", not g["bloom"] and g["shadow"] == 0 and g["own"] == {} and g["kept"] == {} and not g["marked"] and not g["dot"] and not g["all"]
       and pg.evaluate("document.activeElement === document.querySelector('#gfx-list [aria-checked=true]')"), g)
    # Settings of one's own free what they made through the tier's path: two laps leave the same textures.
    counts = []
    for _ in range(2):
        for k, v in [("env", 1024), ("shadow", 4096), ("reflect", 0.75), ("bloom", "true"), ("tex", 2048), ("msaa", 2)]:
            pg.evaluate(f"{P}.gfx.set('{k}', {v})"); pg.wait_for_timeout(500)
        pg.evaluate(f"{P}.gfx.reset()"); pg.wait_for_timeout(1500)
        counts.append(pg.evaluate(f"{P}.mode.info().textures"))
    ok("overrides_free_their_targets", counts[0] == counts[1], counts)
    # The GPU's limits still hold: nothing above them is offered, and a value above them is refused.
    lim = pg.evaluate(f"""(() => {{ const d = {P}.mode.world.device, msaa = [...document.querySelectorAll('.knob[data-key=msaa] [role=radio]')].map(b => +b.id.slice(8));
      return {{ s: d.maxSamples, a: d.maxAniso, msaa, eight: {P}.gfx.set('msaa', 8), sixteen: {P}.gfx.set('aniso', 16), aniso: {P}.gfx.budget().aniso }}; }})()""")
    pg.evaluate(f"{P}.gfx.reset()")
    ok("gpu_limits_hold_over_overrides", lim["msaa"] == [m for m in [0, 2, 4, 8] if m <= lim["s"]] and lim["eight"] == (8 <= lim["s"]) and lim["sixteen"] == (16 <= lim["a"])
       and lim["aniso"] == (16 if 16 <= lim["a"] else 1), lim)
    pg.keyboard.press("Escape")
    pg.evaluate(f"{P}.mode.tier('auto')")
    pg.evaluate(f"{P}.mode.world.autoTier = 'ultra'; {P}.mode.world.engine.setTier({{ ...{P}.mode.world.engine.tier, id: 'ultra', scale: 2, msaa: 4, shadow: 4096, reflect: 0.75, bloom: true, grade: true, detail: 1 }})")
    ok("auto_steps_down_when_slow", settle(pg, f"{P}.mode.world.autoTier !== 'ultra'", 30000), pg.evaluate(f"{P}.mode.world.autoTier"))
    # The suggested tier is the cheapest of four verdicts: the GPU by name, the CPU by threads and measured speed, the
    # memory the browser reports, and the GPU's texture limit.
    v = pg.evaluate("""import(new URL('js/core/tiers.js', location.href).href).then(m => ({
      gpu: ['ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)', 'NVIDIA GeForce RTX 4070', 'Apple M1 Pro', 'AMD Radeon RX 580',
        'Intel(R) Iris(R) Xe Graphics', 'Intel(R) UHD Graphics 620', 'Intel HD Graphics 4000', 'Mystery GPU'].map(name => m.gpuVerdict({ name }).tier),
      mobile: [m.gpuVerdict({ name: 'Adreno (TM) 740', mobile: true }).tier, m.gpuVerdict({ name: 'Mali-G52', mobile: true }).tier],
      cpu: [m.cpuVerdict({ cores: 2, cpu: 1 }).tier, m.cpuVerdict({ cores: 4, cpu: 1 }).tier, m.cpuVerdict({ cores: 16, cpu: 1.2 }).tier, m.cpuVerdict({ cores: 16, cpu: 0.6 }).tier, m.cpuVerdict({ cores: 16, cpu: 0.2 }).tier],
      mem: [m.memoryVerdict({ memory: null }), m.memoryVerdict({ memory: 2 }).tier, m.memoryVerdict({ memory: 4 }).tier, m.memoryVerdict({ memory: 8 }).tier],
      limits: [m.limitsVerdict({ maxTexture: 2048 }).tier, m.limitsVerdict({ maxTexture: 4096 }).tier, m.limitsVerdict({ maxTexture: 16384 }).tier],
      pick: m.suggestTier({ name: 'NVIDIA GeForce RTX 4070', cores: 16, cpu: 1.1, memory: 4, maxTexture: 16384 }),
      top: m.suggestTier({ name: 'NVIDIA GeForce RTX 4070', cores: 16, cpu: 1.1, memory: 8, maxTexture: 16384 }),
      bench: m.benchCPU() }))""")
    names = pg.evaluate("""import(new URL('js/core/tiers.js', location.href).href).then(m => [
      'ANGLE (NVIDIA, NVIDIA GeForce RTX 5050 Laptop GPU (0x00002D98) Direct3D11 vs_5_0 ps_5_0, D3D11)',
      'ANGLE (Intel, Intel(R) UHD Graphics 620 (0x00005917) Direct3D11 vs_5_0 ps_5_0, D3D11)',
      'ANGLE (AMD, AMD Radeon RX 6800 XT (0x000073BF) Direct3D11 vs_5_0 ps_5_0, D3D11-30.0.13025.1000)',
      'ANGLE (Apple, ANGLE Metal Renderer: Apple M2, Unspecified Version)', 'ANGLE (NVIDIA Corporation, NVIDIA GeForce RTX 3080/PCIe/SSE2, OpenGL 4.5.0)',
      'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)', 'ANGLE (Qualcomm, Adreno (TM) 740, OpenGL ES 3.2)',
      'NVIDIA GeForce GTX 980, or similar', 'Apple GPU', ''].map(n => { const g = m.gpuLabel(n); return [g.name, g.via]; }))""")
    ok("gpu_names_read_as_models", names == [["NVIDIA GeForce RTX 5050 Laptop GPU", "Direct3D 11"], ["Intel UHD Graphics 620", "Direct3D 11"],
       ["AMD Radeon RX 6800 XT", "Direct3D 11"], ["Apple M2", "Metal"], ["NVIDIA GeForce RTX 3080", "OpenGL 4.5"], ["SwiftShader Device (Subzero)", "Vulkan 1.3"],
       ["Adreno 740", "OpenGL ES 3.2"], ["NVIDIA GeForce GTX 980, or similar", ""], ["Apple GPU", ""], ["Unknown GPU", ""]], names)
    ok("gpu_verdicts", v["gpu"] == ["lite", "ultra", "high", "high", "medium", "low", "low", "medium"] and v["mobile"] == ["medium", "low"], v["gpu"] + v["mobile"])
    ok("cpu_verdicts", v["cpu"] == ["low", "high", "ultra", "high", "low"], v["cpu"])
    ok("memory_and_limit_verdicts", v["mem"][0] == {"tier": "ultra", "unknown": True} and v["mem"][1:] == ["low", "medium", "ultra"] and v["limits"] == ["low", "high", "ultra"], (v["mem"], v["limits"]))
    ok("suggestion_is_the_cheapest_verdict", v["pick"]["tier"] == "medium" and v["pick"]["by"] == "Memory" and v["top"]["tier"] == "ultra" and v["top"]["by"] is None, (v["pick"]["tier"], v["pick"]["by"], v["top"]["tier"]))
    ok("cpu_bench_measures", 0.05 < v["bench"] < 20, v["bench"])
    ctx.close()

    # Every way 3D can fail ends in a working 2D stage that says why.
    ctx = b.new_context(viewport=VIEW)
    pg = open_page(ctx, mode="3d", watch=False)
    pg.route("**/three@*/**", lambda r: r.abort())
    pg.goto(URL + "#chaos")
    ok("no_three_falls_back", settle(pg, f"window.PhysicsPlayground && {P}.mode.get() === '2d' && !!{P}.mode.world.fail", 20000))
    ok("no_three_switch_disabled", pg.evaluate("document.getElementById('mode-3d').disabled"))
    ok("no_three_says_why", "three.js" in pg.evaluate("document.getElementById('mode-3d').title"))
    t0 = pg.evaluate(f"{P}.active.t"); pg.wait_for_timeout(500)
    ok("no_three_still_runs", pg.evaluate(f"{P}.active.t") > t0)
    ctx.close()

    ctx = b.new_context(viewport=VIEW)
    pg = open_page(ctx, mode="3d", watch=False)
    pg.add_init_script("const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, o) { return t === 'webgl2' ? null : g.call(this, t, o); };")
    pg.goto(URL + "#chaos"); pg.wait_for_timeout(1200)
    ok("no_webgl2_stays_2d", pg.evaluate(f"{P}.mode.get()") == "2d" and pg.evaluate("document.getElementById('mode-3d').disabled"))
    # With no 3D there is nothing to set under Graphics: its section leaves Settings, which opens at the next one.
    hid = pg.evaluate("document.getElementById('st-graphics').hidden")
    pg.click("#btn-settings"); pg.wait_for_timeout(200)
    r = pg.evaluate(f"({{ open: document.getElementById('settings').open, section: {P}.settings.section(), pane: document.getElementById('sp-graphics').hidden }})")
    ok("no_webgl2_no_graphics_section", hid and r["open"] and r["section"] == "units" and r["pane"], (hid, r))
    ctx.close()

    ctx = b.new_context(viewport=VIEW)
    pg = open_page(ctx, mode="3d", watch=False)
    pg.add_init_script("try { localStorage.setItem('psp:tier', '\"lite\"'); } catch (_) { /* no storage here */ }")
    pg.goto(URL + "#chaos"); settle(pg, IS3D, 30000)
    pg.evaluate(f"window.__lose = {P}.mode.world.engine.renderer.getContext().getExtension('WEBGL_lose_context'); window.__lose.loseContext()")
    ok("lost_context_drops_to_2d", settle(pg, f"!{P}.mode.is3D()", 8000))
    ok("lost_context_keeps_the_mode", pg.evaluate(f"{P}.mode.get()") == "3d")
    pg.evaluate("window.__lose.restoreContext()")
    ok("restored_context_returns", settle(pg, IS3D, 12000))
    pg.wait_for_timeout(600)
    ok("restored_context_draws", pg.evaluate(LIT) > 0.02)
    pg.evaluate(f"void ({P}.labs.chaos.bobR = () => {{ throw new Error('planted') }})")
    ok("broken_scene_goes_to_2d", settle(pg, f"!{P}.mode.is3D()", 8000))
    pg.evaluate(f"{P}.select('cloth')")
    ok("other_labs_unaffected", settle(pg, IS3D, 20000))
    ctx.close()

    # A tear can leave a node of the cloth with no span across it. With both its side links cut, the cross of its spans
    # is zero; the sheet must keep a unit normal there all the same, or the shader's NaN, spread by the bloom, takes the
    # whole stage (black on a GPU, a frame that stops changing on software GL). Low is the cheapest tier with bloom.
    ctx = b.new_context(viewport=VIEW)
    pg = page(ctx, tier="low", lab="cloth")
    settle(pg, IS3D, 30000)
    pg.evaluate(f"{P}.preset('curtain')"); pg.wait_for_timeout(2000); pg.evaluate(f"{P}.pause()")
    pg.evaluate(f"""(() => {{ const L = {P}.active, r = L.rows >> 1; let c = L.cols >> 1; if (!((c + r) & 1)) c++;
      const i = r * L.cols + c; L.alive[L.hL[i - 1]] = 0; L.alive[L.hL[i]] = 0; }})()""")
    pg.wait_for_timeout(800)
    NORMALS = f"""(() => {{ let sh = null; {P}.mode.world.engine.sceneOf('cloth').scene.traverse(o => {{ if (!sh && o.isMesh && o.geometry.attributes.aFold) sh = o; }});
      const g = sh.geometry, N = g.attributes.normal.array, I = g.index.array, used = new Set();
      for (let k = 0; k < Math.min(g.drawRange.count, I.length); k++) used.add(I[k]);
      let off = 0; for (const v of used) if (!(Math.abs(Math.hypot(N[v * 3], N[v * 3 + 1], N[v * 3 + 2]) - 1) < 1e-3)) off++;
      return {{ bloom: {P}.mode.world.engine.tier.bloom, used: used.size, off }}; }})()"""
    nm, lit0 = pg.evaluate(NORMALS), pg.evaluate(LIT)
    pg.mouse.move(VIEW["width"] / 2, VIEW["height"] / 2)
    for _ in range(2): pg.mouse.wheel(0, -240); pg.wait_for_timeout(400)
    lit1 = pg.evaluate(LIT)
    ok("cloth_torn_node_keeps_a_normal", nm["bloom"] and nm["used"] > 0 and nm["off"] == 0, nm)
    ok("cloth_stage_lit_after_the_tear", lit0 > 0.02 and abs(lit1 - lit0) > 0.01, (round(lit0, 3), round(lit1, 3)))
    ctx.close()

    # The chain and the span hang as cords with a bead at every point and no sheet. The span's deck hangs from every
    # inner point; a weight on the chain is a body below its point, on a hook of its own.
    ctx = b.new_context(viewport=VIEW)
    pg = page(ctx, tier="high", lab="cloth")
    settle(pg, IS3D, 30000)
    LINE3 = f"""(() => {{ const S = {P}.mode.world.engine.sceneOf('cloth').scene, L = {P}.active; let sheet = null;
      S.traverse(o => {{ if (o.isMesh && o.geometry.attributes.aFold) sheet = o; }});
      const n = k => S.getObjectByName(k), w = n('weights'), m = w.instanceMatrix.array;
      let fin = true; for (let j = 0; j < w.count * 16; j++) if (!Number.isFinite(m[j])) fin = false;
      return {{ line: L.line, n: L.n, sheet: sheet.visible, cords: n('cords').count, knots: n('knots').count, weights: w.count, hangers: n('hangers').count, fin }}; }})()"""
    pg.evaluate(f"{P}.preset('span')"); pg.wait_for_timeout(1500)
    r = pg.evaluate(LINE3)
    ok("span_3d_hangs_its_deck", r["line"] == "span" and not r["sheet"] and r["cords"] == r["n"] - 1 and r["knots"] == r["n"] and r["hangers"] == r["n"] - 2 and r["weights"] == 0, r)
    pg.evaluate(f"{P}.preset('chain')"); pg.wait_for_timeout(1000)
    pg.evaluate(f"(() => {{ const L = {P}.active; L.setWeight(L.n >> 1, 300); L.setWeight(5, 100); }})()"); pg.wait_for_timeout(1500)
    r, lit = pg.evaluate(LINE3), pg.evaluate(LIT)
    ok("chain_3d_draws_its_weights", r["line"] == "chain" and not r["sheet"] and r["weights"] == 2 and r["hangers"] == 2 and r["fin"] and lit > 0.02, (r, round(lit, 3)))
    ctx.close()

    # Fields' grounded plate stands on the bench as a steel wall, and the stage hands it to the pointer whatever the
    # tool: over it the cursor grabs and its top edge lights, and a drag slides it along the bench and says where it
    # went. A drawn path rides the relief as a ribbon; the spectrometer's plates and detector stand in its own scene.
    ctx = b.new_context(viewport=VIEW)
    pg = page(ctx, tier="high", lab="fields")
    settle(pg, IS3D, 30000)
    pg.evaluate(f"(() => {{ {P}.preset('plate'); {P}.pause(); }})()"); pg.wait_for_timeout(1500)
    KIT = f"""(() => {{ const S = {P}.mode.world.engine.sceneOf('fields').scene, L = {P}.active, n = k => S.getObjectByName(k);
      let fin = true; S.traverse(o => {{ if (o.isMesh && o.visible) for (const v of o.matrixWorld.elements) if (!Number.isFinite(v)) fin = false; }});
      return {{ wall: n('plate-wall').visible, edge: n('plate-edge').visible, sel: n('sel-top').visible, det: n('detector').visible, path: n('path').visible,
        tris: n('path').geometry.drawRange.count, hot: L.plateHot, x: L.plate && L.plate.x, cursor: document.getElementById('stage-canvas').style.cursor, fin }}; }})()"""
    ON = f"""(([x, y, z]) => {{ const L = {P}.active, q = L.project3(x, y, z), r = document.getElementById('stage-canvas').getBoundingClientRect(); return q && {{ x: r.left + q.x, y: r.top + q.y }}; }})"""
    r = pg.evaluate(KIT)
    ok("plate_3d_wall_stands", r["wall"] and not r["sel"] and not r["det"] and r["fin"] and pg.evaluate(LIT) > 0.02, r)
    T = pg.evaluate(f"(() => {{ const L = {P}.active; return {{ x: L.plate.x, y: L.h * 0.25, mid: L.wall3 / 2 }}; }})()")
    at = pg.evaluate(ON, [T["x"], T["y"], T["mid"]])
    pg.mouse.move(at["x"] - 90, at["y"] + 40); pg.wait_for_timeout(300)
    idle = pg.evaluate(KIT)
    pg.mouse.move(at["x"], at["y"]); pg.wait_for_timeout(400)
    hover = pg.evaluate(KIT)
    pg.mouse.down()
    for k in range(1, 9):
        q = pg.evaluate(ON, [T["x"] + 5 * k, T["y"], T["mid"]]); pg.mouse.move(q["x"], q["y"]); pg.wait_for_timeout(40)
    pg.mouse.up(); settle(pg, "document.getElementById('sr-status').textContent.length > 0", 5000)
    moved = pg.evaluate(KIT); said = pg.inner_text("#sr-status")
    ok("plate_grips_in_3d", not idle["hot"] and hover["hot"] and hover["edge"] and hover["cursor"] == "grab" and abs(moved["x"] - (T["x"] + 40)) < 4
       and said.startswith("Grounded plate moved") and moved["fin"], (idle, hover, moved, said))
    # Waits on the scene and the ribbon rather than the clock: under the full suite a frame can take a while.
    pg.evaluate(f"{P}.preset('dipole')"); settle(pg, f"!{P}.active.plate && {P}.active.charges.length === 2", 10000); pg.wait_for_timeout(300)
    pg.evaluate(f"""(() => {{ const L = {P}.active; L.p.tool = 'path'; L.pointerDown({{ x: L.w * 0.3, y: L.h * 0.3 }});
      for (let k = 1; k <= 30; k++) L.pointerMove({{ x: L.w * (0.3 + 0.012 * k), y: L.h * (0.3 + 0.01 * k) }}, null, true); L.pointerUp(); }})()""")
    settle(pg, f"(() => {{ const m = {P}.mode.world.engine.sceneOf('fields').scene.getObjectByName('path'); return m.visible && m.geometry.drawRange.count > 0; }})()", 10000)
    r = pg.evaluate(KIT)
    ok("path_3d_ribbon", r["path"] and r["tris"] > 0 and not r["wall"] and r["fin"] and pg.evaluate(LIT) > 0.02, r)
    pg.evaluate(f"(() => {{ {P}.preset('spectro'); {P}.play(); }})()"); pg.wait_for_timeout(4000)
    r = pg.evaluate(KIT)
    ok("spectro_3d_kit_stands", r["sel"] and r["det"] and not r["wall"] and not r["path"] and r["fin"] and pg.evaluate(LIT) > 0.02, r)
    ctx.close()

    # Soak: every scene of every lab, twice, drawn each time so its resources exist. The second lap must not grow.
    ctx = b.new_context(viewport=VIEW)
    pg = page(ctx, tier="high")
    crashed = []
    pg.on("crash", lambda *_: crashed.append(1))
    settle(pg, IS3D, 30000)
    lap = f"""async () => {{
      const frames = n => new Promise(r => {{ const f = () => n-- > 0 ? requestAnimationFrame(f) : r(); f(); }});
      for (const id of {LABS!r}) {{
        {P}.select(id);
        while (!{P}.mode.is3D()) await new Promise(r => setTimeout(r, 50));
        for (const q of {P}.active.presets) {{ {P}.preset(q.id); await frames(3); }}
      }}
      const i = {P}.mode.info();
      return {{ geo: i.geometries, tex: i.textures, heap: (performance.memory || {{}}).usedJSHeapSize || 0 }};
    }}"""
    pg.set_default_timeout(170000)
    one = pg.evaluate(lap)
    two = pg.evaluate(lap)
    ok("soak_no_crash", not crashed)
    ok("soak_geometry_stable", two["geo"] <= one["geo"] + 40, (one["geo"], two["geo"]))
    ok("soak_textures_stable", two["tex"] <= one["tex"] + 8, (one["tex"], two["tex"]))
    ok("soak_heap_stable", two["heap"] <= one["heap"] * 1.4, (one["heap"] >> 20, two["heap"] >> 20))
    ok("soak_still_renders", pg.evaluate(LIT) > 0.02)
    ctx.close()
    b.close()

finish()
