"""
✒ Metadata
    - Title: Boot Test (digiSpace Edition - v2.20)
    - File Name: boot.py
    - Relative Path: tests/boot.py
    - Artifact Type: test
    - Version: 2.20.0
    - Date: 12/03/2026
    - Update: Thursday, December 3, 2026
    - Author: Dennis 'dendogg' Smaltz
    - A.I. Acknowledgement: Anthropic - Claude Opus 5.5
    - Signature: ︻デ═─── ✦ ✦ ✦ | Aim Twice, Shoot Once!

✒ Changelog:
    - 2.20.0 (12/03/2026) [dendogg + Anthropic - Claude Opus 5.5] — The
      engine's release is looked for in the colophon, between the two credits,
      and the top bar is checked to carry no changelog link. Each lab's glyphs
      are checked against the icon font's subset.
    - 2.16.0 (11/16/2026) [dendogg + Anthropic - Claude Opus 5.5] — The
      engine's release beside the name matches package.json.
    - 2.1.0 (11/06/2026) [dendogg + Anthropic - Claude Opus 5.5] — Added real
      assertions on every lab it visits, started the page in flat 2D mode
      and moved the marks to the shared harness.
    - 2.0.0 (11/05/2026) [dendogg + Anthropic - Claude Opus 5.5] — Moved
      into the project in v2.0 with a shared harness; covers the Fields lab.

✒ Description:
    Opens the playground in flat 2D mode, visits every lab and checks that
    each one takes over the shell and runs, with no console or page errors.

✒ Key Features:
    - Selects all seven labs; each must become active, take the hash, the
      tab and the stage title, and advance its clock.
    - Confirms the stored mode reaches the app as flat 2D.
    - Reads the engine's release from the colophon, at the centre of the
      page's foot, and checks it matches package.json and links to the
      changelog.
    - In every lab, checks that each glyph on the page is in the icon font's
      subset, which catches a glyph name passed through a variable.
    - Fails on console errors and uncaught exceptions.
    - Saves a boot screenshot and checks it was written.

✒ Other Important Information:
    - Dependencies: playwright
    - Compatible platforms: Python 3.9+ with Playwright for Python on
      Windows, macOS and Linux
---------
"""
import os
from playwright.sync_api import sync_playwright
from harness import URL, finish, launch, ok, open_page, settle, shot
with sync_playwright() as p:
    b = launch(p)
    pg = open_page(b, viewport={"width": 1440, "height": 900})
    pg.goto(URL + "#gravity"); pg.wait_for_timeout(2500)
    ok("mode_stored_2d", pg.evaluate("localStorage.getItem('psp:mode')") == '"2d"')
    ok("app_in_2d", pg.evaluate("PhysicsPlayground.mode.get()") == "2d", pg.evaluate("PhysicsPlayground.mode.get()"))
    ok("lab_count", pg.evaluate("Object.keys(PhysicsPlayground.labs).length") == 7)
    # The engine's release shows in the colophon, between the two credits, read from js/core/version.js, which
    # tools/check.mjs ties to package.json. The top bar keeps the name alone.
    want = __import__("json").load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "package.json")))["version"]
    ver = pg.evaluate("""(() => { const a = document.getElementById('engine-ver');
      return a && !a.hidden ? [a.textContent, a.href, !!a.closest('.colophon .colophon-mid'), !document.querySelector('.topbar [href$="CHANGELOG.md"]')] : null; })()""")
    ok("engine_version_in_the_colophon", ver is not None and ver[0] == f"Engine {want}" and ver[1].endswith("/CHANGELOG.md") and ver[2] and ver[3], ver)
    for lab in ["gravity", "collisions", "fluid", "waves", "chaos", "cloth", "fields"]:
        pg.evaluate(f"PhysicsPlayground.select('{lab}')"); pg.wait_for_timeout(900)
        settle(pg, "PhysicsPlayground.active.t > 0")
        s = pg.evaluate("""(id) => { const P = PhysicsPlayground, tab = document.getElementById('tab-' + id);
          return { id: P.active.id, t: P.active.t, name: P.labs[id].name, hash: location.hash, tab: tab.getAttribute('aria-selected'), title: document.getElementById('stage-lab').textContent } }""", lab)
        ok(f"{lab}_selected", s["id"] == lab, s["id"])
        ok(f"{lab}_clock_runs", s["t"] > 0, round(s["t"], 2))
        ok(f"{lab}_hash", s["hash"] == "#" + lab, s["hash"])
        ok(f"{lab}_tab_selected", s["tab"] == "true")
        ok(f"{lab}_stage_title", s["title"] == s["name"], s["title"])
        # Every glyph the lab puts on the page (its tools, sections, Guide and the chrome around them) is one the font
        # subset carries; a glyph name outside it would print nothing. tools/check.mjs reads the code, but a name passed
        # through a variable (the Guide's row('dice', ...)) is out of its sight.
        stray = pg.evaluate("""(() => { const have = new Set(new URL(document.getElementById('icon-font').href).searchParams.get('icon_names').split(','));
          return [...new Set([...document.querySelectorAll('.ms')].map(e => e.textContent.trim()).filter(g => g && !have.has(g)))]; })()""")
        ok(f"{lab}_glyphs_in_the_font", stray == [], stray)
    pg.screenshot(path=shot("v20_boot.png"))
    ok("screenshot_saved", os.path.getsize(shot("v20_boot.png")) > 1000)
    b.close()
finish()
