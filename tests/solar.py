"""
✒ Metadata
    - Title: Solar System Tests (digiSpace Edition - v2.24)
    - File Name: solar.py
    - Relative Path: tests/solar.py
    - Artifact Type: test
    - Version: 2.24.0
    - Date: 12/03/2026
    - Update: Thursday, December 3, 2026
    - Author: Dennis 'dendogg' Smaltz
    - A.I. Acknowledgement: Anthropic - Claude Opus 5.5
    - Signature: ︻デ═─── ✦ ✦ ✦ | Aim Twice, Shoot Once!

✒ Changelog:
    - 2.24.0 (12/03/2026) [dendogg + Anthropic - Claude Opus 5.5] — The
      Moon's tilt is held to the range the Sun's pull nods it through, 4.95
      to 5.35 degrees. Its old bound, 5.24 +- 0.05, failed whenever the
      300 ms before the pause bought 0.15 to 0.40 s of simulated time.
    - 2.23.0 (12/03/2026) [dendogg + Anthropic - Claude Opus 5.5] — Pluto's
      Inspect orbit size is compared as a number, not as text: it may step by
      one in its last place shown, no more. The orbit sits near 39.45 AU, on
      the edge between 39.4 and 39.5 AU, and matching the text failed a run of
      the 2.22.0 suites whose orbit held to 2 parts in 100,000.
    - 2.21.1 (12/03/2026) [dendogg + Anthropic - Claude Opus 5.5] — The short
      mass units read M Sun, M Jup and M Earth, the long ones stay words, and
      the hover tag carries the short form.
    - 2.19.0 (11/17/2026) [dendogg + Anthropic - Claude Opus 5.5] — A click on
      a drawn orbit follows its body with Throw and with Select, in the flat
      view and in 3D.
    - 2.18.0 (11/16/2026) [dendogg + Anthropic - Claude Opus 5.5] — The
      planets' equilibrium temperatures within 10 % of the textbook values at
      their mean distances; Venus's, Earth's and Mars's surfaces and the
      giants' cloud tops; each planet's climate and spin, the Moon locked to
      Earth; the climate rows in Inspect.
    - 2.15.0 (11/16/2026) [dendogg + Anthropic - Claude Opus 5.5] — Pluto's
      orbit holds through a turn of Charon: size to 1e-5 and shape to 2e-5
      where Pluto alone swings by 1.6 %, one Inspect size throughout, and the
      line through Pluto.
    - 2.10.0 (11/14/2026) [dendogg + Anthropic - Claude Opus 5.5] — Orbits
      stay smooth with the 3D camera inside them and in 2D; the zoom's limits,
      pace toward the cursor, reach to all of Sedna's orbit and short-form
      reading.
    - 2.8.0 (11/10/2026) [dendogg + Anthropic - Claude Opus 5.5] — Created
      for release 2.8.0: Gravity's Our Solar System scene.

✒ Description:
    Checks Gravity's Our Solar System scene (js/labs/solarsystem.js and the
    multi-scale machinery in js/labs/gravity.js) in the real interface: what
    the scene builds, how faithfully it runs for a simulated year, that its
    names and moons survive rewind and saved states, and how it is drawn in
    2D and 3D.

✒ Key Features:
    - Setup: the Sun, eight planets, Pluto, 17 moons, the dwarf planets,
      Sedna, Halley and 214 belt bodies; 31 bodies with mass, 216 without;
      each moon linked to its planet and given its own substeps.
    - Orbits from the elements: Earth's year and size, Jupiter's tilt,
      Pluto–Charon's 17.14°, the Moon's 5.24° within the range the Sun nods
      it through, the Uranian moons' 98° and Triton's and Halley's backward
      orbits.
    - One simulated year: ten real periods within 0.2 %, counted by whole
      turns so eccentric orbits count true; Phobos's orbit unchanged;
      Jupiter's Trojans still at L4 and L5; energy within 2e-7 all year;
      nothing merged or lost.
    - Climate: equilibrium temperatures within 10 % of the textbook values,
      Venus's, Earth's and Mars's surfaces, the giants' cloud tops, each
      planet's climate and spin, and the climate rows in Inspect.
    - Rewind and saved states keep every name, moon link, radius and floor;
      a tampered state's self-host, cycle, chain or massless host is cut.
    - Display: the date beside the clock, the softening in significant
      figures, the names in the hover readout, moons hidden inside their
      planet until a zoom draws them apart, the head-up display's callout
      clear of the names, and the Orbits and Names switches.
    - Speed: when the run falls behind, the offered fix removes the belts'
      unnamed bodies and keeps every moon.
    - 3D: the first frame reaches Saturn, the near plane follows the camera
      in to a moon, moons hide and appear as in 2D, the target box sits on
      the followed planet, and the orbits are drawn in the scene.

✒ Usage Instructions:
    $ python tests/solar.py
    Needs the dev server. run_all.py runs it with the other suites.

✒ Other Important Information:
    - Dependencies: playwright
    - Compatible platforms: Python 3.9+ with Playwright for Python on
      Windows, macOS and Linux
    - The year is stepped in the page, one step at a time, so a moon that
      turns in ten steps is still counted turn by turn.
---------
"""
import math
import re

from playwright.sync_api import sync_playwright
from harness import URL, finish, launch, ok, open_page, settle

VIEW = {"width": 1440, "height": 900}
P = "PhysicsPlayground"
G = P + ".labs.gravity"
# Real sidereal periods in days (JPL), against which the simulated ones are measured.
PERIODS = {"Mercury": 87.969, "Earth": 365.256, "Moon": 27.3217, "Io": 1.769138, "Europa": 3.551181, "Ganymede": 7.154553,
           "Callisto": 16.689017, "Titan": 15.945, "Triton": 5.876854, "Charon": 6.387221}
MOONS = ["Moon", "Phobos", "Deimos", "Io", "Europa", "Ganymede", "Callisto", "Enceladus", "Rhea", "Titan", "Iapetus",
         "Miranda", "Ariel", "Titania", "Oberon", "Triton", "Charon"]
NAMED = ["Sun", "Mercury", "Venus", "Earth", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune", "Pluto",
         "Ceres", "Haumea", "Makemake", "Eris", "Sedna", "Halley"] + MOONS
# A body by name, and the tilt of its orbit to the ecliptic about what it circles, in degrees.
HELP = f"""const L = {G}, by = n => L.bodies.find(b => b.name === n);
  const tilt = b => {{ const H = L.pullHost(b), rx = b.x - H.x, ry = b.y - H.y, rz = b.z - H.z, vx = b.vx - H.vx, vy = b.vy - H.vy, vz = b.vz - H.vz;
    const hx = ry * vz - rz * vy, hy = rz * vx - rx * vz, hz = rx * vy - ry * vx; return Math.acos(L.pole() * hz / Math.hypot(hx, hy, hz)) * 180 / Math.PI; }};
  const osc = b => {{ const H = b.host, mu = 5000 * L.p.G * (H.m + b.m), rx = b.x - H.x, ry = b.y - H.y, rz = b.z - H.z, vx = b.vx - H.vx, vy = b.vy - H.vy, vz = b.vz - H.vz;
    const r = Math.hypot(rx, ry, rz), v2 = vx * vx + vy * vy + vz * vz, a = 1 / (2 / r - v2 / mu), h2 = (ry * vz - rz * vy) ** 2 + (rz * vx - rx * vz) ** 2 + (rx * vy - ry * vx) ** 2;
    return {{ a, e: Math.sqrt(Math.max(0, 1 - h2 / (mu * a))) }}; }};"""

with sync_playwright() as p:
    b = launch(p)

    def fresh(mode="2d"):
        """A new page on Gravity's Solar System, paused, in the given mode."""
        pg = open_page(b, mode=mode, viewport=VIEW)
        pg.goto(URL + "#gravity")
        pg.wait_for_function("window.PhysicsPlayground && PhysicsPlayground.active && PhysicsPlayground.active.id === 'gravity'")
        pg.wait_for_timeout(400)
        return pg

    # ---- The scene is offered in the stage's scene menu and builds the whole system
    pg = fresh()
    pg.click("#scene-btn"); pg.click("#preset-gravity-sol"); pg.wait_for_timeout(300)
    pg.evaluate(P + ".pause()")
    s = pg.evaluate(f"""(() => {{ {HELP}
      const B = L.bodies, moons = {MOONS!r};
      return {{ n: B.length, srcs: L.srcs.length, tests: L.tests.length, sub: L.sub, sky: L.sky, missing: {NAMED!r}.filter(n => !by(n)),
        hosts: moons.every(n => by(n).host && by(n).host.name === ({{ Moon: 'Earth', Phobos: 'Mars', Deimos: 'Mars', Io: 'Jupiter', Europa: 'Jupiter', Ganymede: 'Jupiter', Callisto: 'Jupiter',
          Enceladus: 'Saturn', Rhea: 'Saturn', Titan: 'Saturn', Iapetus: 'Saturn', Miranda: 'Uranus', Ariel: 'Uranus', Titania: 'Uranus', Oberon: 'Uranus', Triton: 'Neptune', Charon: 'Pluto' }})[n]),
        moonsListed: L.moons.length, belts: B.filter(b => b.m === 0 && !b.name).length, sunAtCentre: Math.hypot(by('Sun').x, by('Sun').y, by('Sun').z) < 2,
        real: B.every(b => b.real), ringed: B.filter(b => b.ring).map(b => b.name), trails: B.filter(b => b.trail.length).map(b => b.name) }}; }})()""")
    ok("sol_builds_every_body", s["n"] == 247 and not s["missing"] and s["belts"] == 214 and s["real"], s)
    ok("sol_sources_and_test_bodies", s["srcs"] == 31 and s["tests"] == 216 and s["sky"] is True, (s["srcs"], s["tests"]))
    ok("sol_moons_linked_and_substepped", s["hosts"] and s["moonsListed"] == 17 and 2 <= s["sub"] <= 256, (s["moonsListed"], s["sub"]))
    ok("sol_sun_ring_trails", s["sunAtCentre"] and s["ringed"] == ["Saturn"] and "Sun" not in s["trails"] and "Io" not in s["trails"] and "Earth" in s["trails"] and "Halley" in s["trails"],
       (s["ringed"], s["trails"]))

    # ---- Orbits from the elements: sizes, periods and tilts as Inspect reports them
    rows = pg.evaluate(f"""(() => {{ {HELP} L.track = by('Earth').id; const r = Object.fromEntries(L.inspect().rows.map(q => [q[0], q[1]])), i = L.inspect(); L.track = null;
      return {{ r, title: i.title, short: i.short, focus: i.focus }}; }})()""")
    ok("sol_earth_inspect", rows["short"] == "Earth" and rows["focus"] == "Distance from the Sun" and rows["r"].get("Orbit size") == "1.00 AU"
       and rows["r"].get("Time for one orbit") == "1.00 yr" and rows["r"].get("Radius") == "6371 km" and rows["r"].get("Orbit tilt") == "0.0°", rows)
    io = pg.evaluate(f"""(() => {{ {HELP} L.track = by('Io').id; const i = L.inspect(); L.track = null; return {{ title: i.title, focus: i.focus }}; }})()""")
    ok("sol_moon_inspects_about_its_planet", io == {"title": "Moon of Jupiter", "focus": "Distance from Jupiter"}, io)

    # ---- Climate from sunlight: each planet's equilibrium temperature at its mean distance against the textbook value,
    # its surface or cloud tops, its look and its spin. Temperatures here go as r^-½ while internal heat is small, so
    # each is carried from where the planet stands at J2000 to its semi-major axis.
    REAL = {"Mercury": (0.387098, 440), "Venus": (0.723336, 230), "Earth": (1.000003, 255), "Mars": (1.523710, 210), "Jupiter": (5.202887, 110),
            "Saturn": (9.536676, 81), "Uranus": (19.189165, 58), "Neptune": (30.069923, 47)}
    # The climate is read again first, with no time passing, so the starlight is the planets' where they stand now.
    clim = pg.evaluate(f"""(real) => {{ {HELP} const sun = by('Sun'), out = {{}}; L.climateAll(0, false);
      for (const [n, [a]] of Object.entries(real)) {{ const b = by(n), c = L.climateOf(b), r = Math.hypot(b.x - sun.x, b.y - sun.y, b.z - sun.z) / 135, k = Math.sqrt(r / a);
        out[n] = {{ eq: c.Teq * k, T: c.T * k, top: c.T, law: 278.6 * Math.pow((1 - c.A) / (r * r), 0.25) / c.Teq, cls: c.cls, spin: c.spin, type: c.type, haze: c.haze, xIce: c.xIce }}; }}
      for (const n of ['Moon', 'Io', 'Titan']) {{ const c = L.climateOf(by(n)); out[n] = {{ cls: c.cls, spin: c.spin, lock: c.lock && c.lock.name, T: c.T }}; }}
      L.track = by('Earth').id; out.rows = Object.fromEntries(L.inspect().rows.map(q => [q[0], q[1]])); L.track = null;
      return out; }}""", REAL)
    ok("sol_climate_equilibrium_near_reality", all(abs(clim[n]["eq"] / t - 1) < 0.1 and abs(clim[n]["law"] - 1) < 1e-6 for n, (_, t) in REAL.items()),
       {n: round(clim[n]["eq"], 1) for n in REAL})
    # Venus's runaway greenhouse, Earth's mild one and Mars's thin air; the giants' cloud tops near their measured effective
    # temperatures, their own heat included.
    ok("sol_climate_surfaces_and_cloud_tops", abs(clim["Venus"]["T"] / 737 - 1) < 0.03 and abs(clim["Earth"]["T"] / 288 - 1) < 0.02 and abs(clim["Mars"]["T"] / 210 - 1) < 0.05
       and all(abs(clim[n]["top"] / t - 1) < 0.1 for n, t in (("Jupiter", 124.4), ("Saturn", 95.0), ("Uranus", 59.1), ("Neptune", 59.3))),
       {n: round(clim[n]["T"] if n in ("Venus", "Earth", "Mars") else clim[n]["top"], 1) for n in REAL})
    ident = {n: (clim[n]["cls"], clim[n]["spin"]) for n in REAL}
    ok("sol_climate_keeps_each_identity", ident == {"Mercury": ("hot", "resonant"), "Venus": ("hothouse", "slowed"), "Earth": ("temperate", "free"), "Mars": ("dry", "free"),
                                                    "Jupiter": ("coldGiant", "free"), "Saturn": ("coldGiant", "free"), "Uranus": ("iceGiant", "free"), "Neptune": ("iceGiant", "free")}
       and clim["Earth"]["type"] == 1 and clim["Venus"]["haze"] == 1 and clim["Mercury"]["type"] == 0 and clim["Mars"]["type"] == 0 and 0.8 < clim["Mars"]["xIce"] < 1
       and (clim["Moon"]["cls"], clim["Moon"]["lock"]) == ("bare", "Earth") and clim["Io"]["lock"] == "Jupiter" and (clim["Titan"]["cls"], clim["Titan"]["lock"]) == ("frozen", "Saturn")
       and 90 < clim["Titan"]["T"] < 100, (ident, {n: clim[n] for n in ("Moon", "Io", "Titan")}))
    ok("sol_climate_in_inspect", re.fullmatch(r"\d+ K \(\d+ °C\)", clim["rows"].get("Surface temperature", "")) is not None and clim["rows"].get("Climate") == "Temperate"
       and clim["rows"].get("Air") == "Earth-like" and clim["rows"].get("Rotation") == "Spins freely" and clim["rows"].get("Starlight received", "").startswith("1.03 × Earth's"),
       {k: clim["rows"].get(k) for k in ("Starlight received", "Surface temperature", "Air", "Climate", "Rotation")})
    # Pluto's own orbit wobbles as it swings round Charon; the elements are the pair's, so its barycentre is measured.
    t = pg.evaluate(f"""(() => {{ {HELP} const pl = by('Pluto'), ch = by('Charon'), M = pl.m + ch.m, w = (k) => (pl[k] * pl.m + ch[k] * ch.m) / M;
      const pc = {{ x: w('x'), y: w('y'), z: w('z'), vx: w('vx'), vy: w('vy'), vz: w('vz'), m: M }};
      const out = Object.fromEntries(['Jupiter', 'Miranda', 'Oberon', 'Triton', 'Halley', 'Moon'].map(n => [n, +tilt(by(n)).toFixed(2)]));
      out.Pluto = +tilt(pc).toFixed(2); return out; }})()""")
    # The Moon's tilt nods: the Sun's pull swings it between about 4.99 and 5.30 degrees every 173 days, and it moves
    # from 5.24 to 5.30 and back within the first 0.6 s of simulated time, so the scene's 300 ms of real time before
    # the pause decided the old bound of 5.24 +- 0.05. It is held to the range it nods through.
    ok("sol_tilts_to_the_ecliptic", abs(t["Jupiter"] - 1.30) < 0.05 and abs(t["Pluto"] - 17.14) < 0.05 and 97 < t["Miranda"] < 99.5 and 97 < t["Oberon"] < 99.5
       and t["Triton"] > 120 and abs(t["Halley"] - 162.26) < 0.2 and 4.95 < t["Moon"] < 5.35, t)

    # ---- One simulated year, stepped one step at a time
    yr = pg.evaluate(f"""(() => {{ {HELP}
      const REAL = {PERIODS!r}, sun = by('Sun'), yr = 2 * Math.PI * Math.sqrt(135 ** 3 / (5000 * 1000));
      const W = Object.keys(REAL).map(n => {{ const q = by(n); return {{ n, b: q, h: q.host || sun, acc: 0, prev: null, turns: 0, tTurn: 0 }}; }});
      const rel = w => [w.b.x - w.h.x, w.b.y - w.h.y, w.b.z - w.h.z];
      for (const w of W) w.prev = rel(w);
      const lon = q => Math.atan2(-(q.y - sun.y), q.x - sun.x) * 180 / Math.PI, J = by('Jupiter');
      const troj = L.bodies.filter(q => q.desc && q.desc.startsWith('Jupiter Trojan')), side = () => troj.map(q => ((lon(q) - lon(J) + 540) % 360) - 180);
      const at0 = side(), ph0 = osc(by('Phobos')), E0 = L.energy(), t0 = L.t; let k = 0, worst = 0;
      while (L.t - t0 < yr * 1.03) {{
        L.step(L.dt()); L.t += L.dt(); k++;
        if (k % 48 === 0) L.after();
        if (k % 24 === 0) {{ const d = (L.energy() - E0) / Math.abs(E0); if (Math.abs(d) > Math.abs(worst)) worst = d; }}
        for (const w of W) {{ const r = rel(w), q = w.prev, cx = q[1] * r[2] - q[2] * r[1], cy = q[2] * r[0] - q[0] * r[2], cz = q[0] * r[1] - q[1] * r[0];
          const d = Math.atan2(Math.hypot(cx, cy, cz), q[0] * r[0] + q[1] * r[1] + q[2] * r[2]);
          // A completed turn is placed inside the step by the share of the step's angle it needed.
          if (w.acc + d >= 2 * Math.PI * (w.turns + 1)) {{ w.tTurn = L.t - t0 - L.dt() * (1 - (2 * Math.PI * (w.turns + 1) - w.acc) / d); w.turns++; }}
          w.acc += d; w.prev = r; }}
      }}
      const err = {{}};
      for (const w of W) err[w.n] = +((w.tTurn / w.turns / yr * 365.25 / REAL[w.n] - 1) * 100).toFixed(3);
      const at1 = side(), ph1 = osc(by('Phobos'));
      return {{ err, drift: (L.energy() - E0) / Math.abs(E0), worst, n: L.bodies.length, merged: L.merged, escaped: L.escaped,
        start: [Math.min(...at0), Math.max(...at0)], L4: at1.filter(d => d > 0).length, L5: at1.filter(d => d < 0).length,
        lo4: Math.min(...at1.filter(d => d > 0)), hi4: Math.max(...at1.filter(d => d > 0)), lo5: Math.min(...at1.filter(d => d < 0)), hi5: Math.max(...at1.filter(d => d < 0)),
        phobos: [ph1.a / ph0.a - 1, ph1.e - ph0.e] }}; }})()""")
    ok("sol_year_periods_within_0p2pct", all(abs(v) < 0.2 for v in yr["err"].values()), yr["err"])
    # Leapfrog's energy swings and returns rather than drifting; here the swing is Mercury's perihelion passage, about
    # 8e-8 of the total. The largest error sampled through the year must stay inside it, and the error at the end too.
    ok("sol_year_energy_kept", abs(yr["worst"]) < 2e-7 and abs(yr["drift"]) <= abs(yr["worst"]), (yr["worst"], yr["drift"]))
    ok("sol_year_nothing_lost", yr["n"] == 247 and yr["merged"] == 0 and yr["escaped"] == 0, (yr["n"], yr["merged"], yr["escaped"]))
    ok("sol_year_phobos_orbit_holds", abs(yr["phobos"][0]) < 1e-3 and abs(yr["phobos"][1]) < 2e-3, yr["phobos"])
    ok("sol_year_trojans_at_L4_L5", yr["L4"] == 16 and yr["L5"] == 14 and 25 < yr["lo4"] and yr["hi4"] < 95 and -95 < yr["lo5"] and yr["hi5"] < -25,
       {k: yr[k] for k in ("L4", "L5", "lo4", "hi4", "lo5", "hi5")})

    # ---- Pluto's orbit holds still through a turn of Charon. Charon swings Pluto round their barycentre at about 24 m/s,
    # and an orbit taken from Pluto alone swung with it, 0.4 AU each 6.4 days: the drawn line, Inspect's figures and
    # the live Math all read the Pluto–Charon system instead, and the line still passes through Pluto. Inspect's orbit
    # size is compared as a number, not as text: the pair's orbit is about 39.45 AU, on the rounding edge between
    # "39.4 AU" and "39.5 AU", so a wobble of a few parts in 100,000 can tip the readout across: matching the text once
    # failed a run whose orbit held to 2e-5. The readout may step by one in its last place shown, no more; Pluto alone
    # moved it by several tenths of an AU.
    hoop = pg.evaluate(f"""(() => {{ {HELP} const pl = by('Pluto'), sun = by('Sun'), yr = 2 * Math.PI * Math.sqrt(135 ** 3 / (5000 * 1000)), t0 = L.t;
      const lone = () => {{ const mu = 5000 * L.p.G * (sun.m + pl.m), rx = pl.x - sun.x, ry = pl.y - sun.y, rz = pl.z - sun.z, v2 = (pl.vx - sun.vx) ** 2 + (pl.vy - sun.vy) ** 2 + (pl.vz - sun.vz) ** 2;
        return 1 / (2 / Math.hypot(rx, ry, rz) - v2 / mu); }};
      const A = [], E = [], B = [], S = [], miss = [];
      L.track = pl.id;
      while (L.t - t0 < yr * 7 / 365.25) {{
        L.step(L.dt()); L.t += L.dt();
        const f = L.orbitFrame(pl, sun), c = f.a * (Math.cos(f.E0) - f.e), s = f.bb * Math.sin(f.E0);
        A.push(f.a); E.push(f.e); B.push(lone()); S.push(L.inspect().rows.find(q => q[0] === 'Orbit size')[1]);
        miss.push(Math.hypot(f.cx + f.Px * c + f.Qx * s - pl.x, f.cy + f.Py * c + f.Qy * s - pl.y, f.cz + f.Pz * c + f.Qz * s - pl.z) / f.a);
      }}
      L.track = null; L.after();
      const spread = v => (Math.max(...v) - Math.min(...v)) / Math.min(...v);
      return {{ a: spread(A), e: Math.max(...E) - Math.min(...E), alone: spread(B), sizes: [...new Set(S)], miss: Math.max(...miss), n: A.length }}; }})()""")
    # Each size as a figure and its unit; a reading that is not one, such as 'unbounded', fails the check.
    read = [re.fullmatch(r"(\d+(?:\.(\d+))?)\s+(\S.*)", s) for s in hoop["sizes"]]
    nums = [float(m[1]) for m in read if m]
    step = 10.0 ** -max((len(m[2] or "") for m in read if m), default=0)
    ok("sol_pluto_orbit_holds_through_charon_turn", hoop["n"] > 20 and hoop["a"] < 1e-4 and hoop["e"] < 1e-4 and hoop["alone"] > 3e-3
       and all(read) and len({m[3] for m in read}) == 1 and round((max(nums) - min(nums)) / step) <= 1 and hoop["miss"] < 1e-9, hoop)

    # ---- Rewind and saved states keep names, moons, radii and floors
    keep = pg.evaluate(f"""(() => {{ {HELP}
      const sig = () => L.bodies.map(q => [q.id, q.name || '', q.desc || '', q.host ? q.host.id : 0, q.r, q.px || 0, q.real, q.label, q.ring, q.noTrail, q.m].join('|')).join(';');
      const before = sig(), E = L.energy(), snap = L.snapshot();
      for (let k = 0; k < 40; k++) {{ L.step(L.dt()); L.t += L.dt(); }}
      L.restore(snap); const rewound = sig() === before && L.moons.length === 17 && L.tests.length === 216 && L.sub > 1;
      const text = JSON.stringify(L.serialize()); L.bodies = []; L.accDirty = true;
      L.deserialize(JSON.parse(text));
      return {{ rewound, saved: sig() === before, moons: L.moons.length, tests: L.tests.length, sub: L.sub, dE: Math.abs(L.energy() - E) / Math.abs(E) }}; }})()""")
    ok("sol_rewind_keeps_names_and_moons", keep["rewound"], keep)
    ok("sol_saved_state_round_trip", keep["saved"] and keep["moons"] == 17 and keep["tests"] == 216 and keep["sub"] > 1 and keep["dE"] < 1e-12, keep)
    bad = pg.evaluate(f"""(() => {{ const o = {G}.serialize(), q = o.bodies.find(d => d.meta && d.meta.name === 'Io');
      Object.assign(q.meta, {{ name: 'x'.repeat(500), px: 1e9, r: -4, hostId: 'Jupiter', tint: [1, 2], extra: 'nope' }});
      {G}.deserialize(o); const io = {G}.bodies.find(b => b.id === q.id);
      return {{ name: io.name.length, px: io.px ?? null, host: io.host ?? null, meta: Object.keys(io.meta).includes('extra') }}; }})()""")
    ok("sol_saved_state_meta_checked", bad == {"name": 40, "px": None, "host": None, "meta": False}, bad)
    # Host links in a tampered state: Io its own host, Europa and Ganymede each other's, Jupiter a moon of the Sun
    # (which would make Callisto a moon's moon), Titan a moon of a massless belt body. Only valid links survive.
    pg.evaluate(P + ".preset('sol')"); pg.evaluate(P + ".pause()")
    links = pg.evaluate(f"""(() => {{ const L = {G}, o = L.serialize(), by = n => o.bodies.find(d => d.meta && d.meta.name === n), belt = o.bodies.find(d => d.m === 0 && !(d.meta && d.meta.name));
      by('Io').meta.hostId = by('Io').id; by('Europa').meta.hostId = by('Ganymede').id; by('Ganymede').meta.hostId = by('Europa').id;
      by('Jupiter').meta.hostId = by('Sun').id; by('Titan').meta.hostId = belt.id;
      L.deserialize(o); const B = L.bodies, named = n => B.find(b => b.name === n), host = n => (named(n).host || {{}}).name || null;
      for (let k = 0; k < 20; k++) {{ L.step(L.dt()); L.t += L.dt(); }}
      return {{ self: B.some(b => b.host === b), chain: B.some(b => b.host && b.host.host), heavier: B.every(b => !b.host || b.host.m > b.m),
        io: host('Io'), europa: host('Europa'), ganymede: host('Ganymede'), jupiter: host('Jupiter'), callisto: host('Callisto'), titan: host('Titan'),
        moon: host('Moon'), sub: L.sub, finite: L.sane() && Number.isFinite(L.energy()) }}; }})()""")
    ok("sol_saved_state_host_links_checked", links["self"] is False and links["chain"] is False and links["heavier"] is True and links["io"] is None
       and links["ganymede"] is None and links["europa"] == "Ganymede" and links["jupiter"] == "Sun" and links["callisto"] is None
       and links["titan"] is None and links["moon"] == "Earth" and links["sub"] == 80 and links["finite"] is True, links)

    # ---- Display: the date, the softening, the hover readout, moons hidden in their planet, the switches
    pg.evaluate(P + ".preset('sol')"); pg.evaluate(P + ".pause()"); pg.wait_for_timeout(300)
    note = pg.evaluate(f"[{G}.timeNote(0), {G}.timeNote(4.5)]")
    # The chip refreshes every 0.1 s of frame time; after a long in-page computation, wait for the reloaded run's.
    settle(pg, "document.getElementById('hud-time').textContent.startsWith('t = 0.00 s')", 8000)
    clock = pg.inner_text("#hud-time")
    ok("sol_clock_reads_the_date", note[0].endswith("Jan 2000") and note[1].endswith("Jan 2001") and "Jan 2000" in clock, (note, clock))
    soft = [pg.inner_text("#ctl-gravity-soft-out")]
    pg.evaluate(P + ".units.set('sim')"); pg.wait_for_timeout(200); soft.append(pg.inner_text("#ctl-gravity-soft-out")); soft.append(pg.evaluate(f"{G}.timeNote(1)"))
    pg.evaluate(P + ".units.set('si')"); pg.wait_for_timeout(200)
    ok("sol_softening_in_significant_figures", soft[:2] == ["7.41e-7 AU", "0.000100 px"] and soft[2] == "", soft)
    hov = pg.evaluate(f"""(() => {{ {HELP} const belt = L.bodies.find(q => q.m === 0 && !q.name); return [L.hoverText(by('Io')), L.hoverText(belt)]; }})()""")
    ok("sol_hover_names_the_body", hov[0].startswith("Io · ") and "Jupiter masses" not in hov[1] and hov[1].count("·") == 0 and hov[1].endswith("km/s"), hov)
    # The short mass units read M Sun, M Jup and M Earth, the M held to its body by a no-break space; the long ones stay words.
    units = pg.evaluate(f"""(() => {{ {HELP} return [...['Sun', 'Jupiter', 'Earth'].map(n => L.massText(by(n).m, true)), L.massText(by('Sun').m), L.hoverText(by('Sun'))]; }})()""")
    ok("sol_mass_units_spaced", units[:4] == ["1.00 M\u00a0Sun", "1.00 M\u00a0Jup", "1.00 M\u00a0Earth", "1.00 solar masses"] and "1.00 M\u00a0Sun · " in units[4], units)
    # Followed from afar, Io keeps its follow ring though it is still inside Jupiter's disc, neither drawn nor picked
    # there: the stage round it changes with the ring and without, the camera held still between the two looks. Each
    # look copies the square round the ring off the stage, so the stage itself is read once.
    ring = pg.evaluate(f"""(async () => {{ {HELP} const io = by('Io'), cv = document.getElementById('stage-canvas'), frame = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      const k = cv.width / cv.getBoundingClientRect().width, c = document.createElement('canvas'), g = c.getContext('2d', {{ willReadFrequently: true }});
      const look = () => {{ const s = L.spot(io.id, false), R = (s.r + 8) * k, x0 = Math.floor(s.x * k - R - 4), y0 = Math.floor(s.y * k - R - 4), n = Math.ceil(2 * R + 8);
        c.width = c.height = n; g.drawImage(cv, x0, y0, n, n, 0, 0, n, n); return {{ x: s.x, y: s.y, R, cx: s.x * k - x0, cy: s.y * k - y0, n, d: g.getImageData(0, 0, n, n).data }}; }};
      L.select(io.id); await new Promise(r => setTimeout(r, 1500)); await frame();
      const apart = L.apart(io, L.viewXf.z), on = look(); L.track = null; await frame(); await frame(); const off = look();
      let changed = 0;
      for (let a = 0; a < 120; a++) {{ let hit = false;
        for (let rr = on.R - 2; rr <= on.R + 2 && !hit; rr += 0.5) {{ const px = Math.round(on.cx + rr * Math.cos(a * Math.PI / 60)), py = Math.round(on.cy + rr * Math.sin(a * Math.PI / 60)), i = (py * on.n + px) * 4;
          hit = Math.abs(on.d[i] - off.d[i]) + Math.abs(on.d[i + 1] - off.d[i + 1]) + Math.abs(on.d[i + 2] - off.d[i + 2]) > 40; }}
        if (hit) changed++; }}
      return {{ apart, still: Math.hypot(on.x - off.x, on.y - off.y) < 0.5 && on.n === off.n, share: changed / 120 }}; }})()""")
    # The dashes cover about half the ring, less where names are drawn over it; without the ring nothing changes.
    ok("sol_followed_moon_ringed_inside_planet", ring["apart"] is False and ring["still"] and ring["share"] > 0.1, ring)
    pg.evaluate(P + ".preset('sol')"); pg.evaluate(P + ".pause()"); pg.wait_for_timeout(300)
    hid = pg.evaluate(f"""(async () => {{ {HELP} const io = by('Io'), J = by('Jupiter'), frame = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      await frame(); const z0 = L.viewXf.z, far = L.apart(io, z0), {{ ox, oy }} = L.viewXf, pick = L.bodyAt({{ x: io.x * z0 + ox, y: io.y * z0 + oy }}, 10);
      L.track = J.id; L.trackEase = 1; {P}.view.zoomBy(400); await frame(); await new Promise(r => setTimeout(r, 900)); await frame();
      const z1 = L.viewXf.z, near = L.apart(io, z1), o = L.viewXf, pick2 = L.bodyAt({{ x: io.x * z1 + o.ox, y: io.y * z1 + o.oy }}, 4);
      return {{ far, picked: pick && pick.name, near, picked2: pick2 && pick2.name, z0, z1 }}; }})()""")
    ok("sol_moon_hidden_in_planet_until_apart", hid["far"] is False and hid["picked"] != "Io" and hid["near"] is True and hid["picked2"] == "Io", hid)
    # Still on Jupiter with its moons named: the head-up display's callout sits clear of every name drawn.
    clear = pg.evaluate(f"""(async () => {{ const L = {G}; await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      const s = document.getElementById('stage').getBoundingClientRect(), c = document.getElementById('hu-card').getBoundingClientRect();
      const box = {{ l: c.left - s.left, t: c.top - s.top, r: c.right - s.left, b: c.bottom - s.top }}, N = L.hudClear || [];
      const hit = N.filter(q => Math.min(q.r, box.r) > Math.max(q.l, box.l) && Math.min(q.b, box.b) > Math.max(q.t, box.t)).length;
      return {{ names: N.length, hit, shown: getComputedStyle(document.getElementById('hu-card')).visibility }}; }})()""")
    ok("sol_hud_callout_clear_of_names", clear["names"] >= 3 and clear["hit"] == 0 and clear["shown"] == "visible", clear)
    fix = pg.evaluate(f"""(() => {{ {HELP} const f = L.perfFixes(); f[0].run(); L.computeAcc();
      return {{ labels: f.map(q => q.label), n: L.bodies.length, named: {NAMED!r}.every(n => by(n)), tests: L.tests.length, moons: L.moons.length }}; }})()""")
    ok("sol_speed_fix_keeps_every_named_body", fix == {"labels": ["Remove the 214 belt bodies"], "n": 33, "named": True, "tests": 2, "moons": 17}, fix)
    # A click on a drawn orbit, away from its body, follows the body, with the Throw tool or with Select; empty sky
    # beside it still drops a body.
    pg.evaluate(P + ".preset('sol')"); pg.evaluate(P + ".pause()"); pg.wait_for_timeout(600)
    ORBIT = f"""(() => {{ const L = {G}, {{ ox, oy, z }} = L.viewXf, cv = document.getElementById('stage-canvas'), r = cv.getBoundingClientRect();
      for (const nm of ['Saturn', 'Jupiter', 'Uranus']) {{ const b = L.bodies.find(q => q.name === nm), f = L.orbitFrame(b, L.pullHost(b)), bx = b.x * z + ox, by = b.y * z + oy;
        for (let k = 10; k < 90; k++) {{ const E = f.E0 - 2 * Math.PI * k / 96, c = f.a * (Math.cos(E) - f.e), s = f.bb * Math.sin(E), x = (f.cx + f.Px * c + f.Qx * s) * z + ox, y = (f.cy + f.Py * c + f.Qy * s) * z + oy;
          if (Math.hypot(x - bx, y - by) > 80 && x > 40 && y > 40 && document.elementFromPoint(r.left + x, r.top + y) === cv && !L.bodyAt({{ x, y }}, 24)) return [r.left + x, r.top + y, b.id, nm]; }} }}
      return null; }})()"""
    at = pg.evaluate(ORBIT); n_sol = pg.evaluate(f"{G}.bodies.length")
    pg.click("#dock-gravity-throw"); pg.mouse.click(at[0], at[1]); pg.wait_for_timeout(300)
    by_throw = [pg.evaluate(f"{G}.track"), pg.evaluate(f"{G}.bodies.length") - n_sol]
    named = at[3] in pg.inner_text("#details-kicker")
    # Following it moved the camera, so the line is found again where it now is.
    pg.evaluate(f"{G}.select(null)"); pg.wait_for_timeout(300); at2 = pg.evaluate(ORBIT)
    pg.keyboard.press("q"); pg.mouse.click(at2[0], at2[1]); pg.wait_for_timeout(300)
    by_select = [pg.evaluate(f"{G}.track"), pg.evaluate(f"{G}.bodies.length") - n_sol]
    pg.keyboard.press("q"); pg.evaluate(f"{G}.select(null)")
    ok("sol_orbit_line_click_selects", at is not None and at2 is not None and by_throw == [at[2], 0] and by_select == [at2[2], 0] and named, (at, by_throw, at2, by_select))
    # Empty sky beside an orbit, 15 px or more from every orbit drawn and every body's disc, takes a Throw click as a
    # drop: exactly one body more, and nothing followed.
    SKY = f"""(() => {{ const L = {G}, cv = document.getElementById('stage-canvas'), r = cv.getBoundingClientRect(), project = L.projector(), o = {{ x: 0, y: 0, r: 0 }};
      const clear = p => {{ const best = {{ d: 15, b: null }}; L.orbitNear(p, best); return !best.b && L.bodies.every(b => !project(b, o) || Math.hypot(o.x - p.x, o.y - p.y) - o.r >= 15); }};
      const line = {ORBIT}; if (!line) return null;
      const x0 = line[0] - r.left, y0 = line[1] - r.top;
      for (const d of [16, 20, 26, 34, 44]) for (let k = 0; k < 16; k++) {{ const p = {{ x: x0 + d * Math.cos(k * Math.PI / 8), y: y0 + d * Math.sin(k * Math.PI / 8) }};
        if (p.x > 40 && p.y > 40 && p.x < r.width - 40 && p.y < r.height - 40 && document.elementFromPoint(r.left + p.x, r.top + p.y) === cv && clear(p)) return [r.left + p.x, r.top + p.y, d]; }}
      return null; }})()"""
    pg.wait_for_timeout(300); sky = pg.evaluate(SKY); n_sky = pg.evaluate(f"{G}.bodies.length")
    if sky: pg.mouse.click(sky[0], sky[1]); pg.wait_for_timeout(300)
    dropped = [pg.evaluate(f"{G}.bodies.length") - n_sky, pg.evaluate(f"{G}.track"), pg.evaluate(f"{G}.p.tool")]
    ok("sol_sky_beside_orbit_drops_a_body", sky is not None and dropped == [1, None, "throw"], (sky, dropped))
    pg.evaluate(P + ".preset('sol')"); pg.wait_for_timeout(200)
    sw = pg.evaluate("""(() => ['orbits', 'labels'].map(k => document.getElementById('ctl-gravity-' + k)).map(e => e && [e.getAttribute('aria-checked'), e.textContent.trim()]))()""")
    pg.click("#ctl-gravity-orbits"); off = pg.evaluate(f"{G}.p.orbits"); pg.click("#ctl-gravity-orbits")
    pg.evaluate(P + ".preset('kepler')"); pg.wait_for_timeout(200); other = pg.evaluate(f"[{G}.p.orbits, {G}.sky, {G}.sub]")
    ok("sol_orbits_and_names_switches", sw == [["true", "Orbits"], ["true", "Names"]] and off is False and other == [False, False, 0], (sw, off, other))
    pg.close()

    # ---- 3D: framing, the near plane, hidden moons, the target box and orbits in the scene
    pg = fresh("3d")
    pg.evaluate(P + ".preset('sol')"); pg.wait_for_timeout(300)
    settle(pg, f"{P}.mode.world.engine && {P}.mode.world.engine.info().calls > 0")
    pg.wait_for_timeout(1500)
    f3 = pg.evaluate(f"""(() => {{ {HELP} const W = innerWidth, H = innerHeight;
      const on = n => {{ const q = by(n), s = L.project3(q.x, q.y, q.z); return !!s && s.x > 0 && s.y > 0 && s.x < L.basis3().w && s.y < L.basis3().h; }};
      return {{ inner: ['Mercury', 'Earth', 'Mars', 'Jupiter', 'Saturn'].map(on), io: L.apart3(by('Io')), near: L.camMatrices(800, 600).near }}; }})()""")
    ok("sol_3d_first_frame_reaches_saturn", all(f3["inner"]) and f3["io"] is False, f3)
    tri = [pg.evaluate(f"{P}.mode.world.engine.info().triangles")]
    pg.evaluate(f"{P}.setParam('orbits', false)"); pg.wait_for_timeout(400); tri.append(pg.evaluate(f"{P}.mode.world.engine.info().triangles"))
    pg.evaluate(f"{P}.setParam('orbits', true)"); pg.wait_for_timeout(300)
    ok("sol_3d_orbits_drawn_in_scene", tri[0] - tri[1] > 2000, tri)
    # Close enough to Jupiter that Io is on the stage and drawn apart, then all the way in.
    ZOOM = f"""async n => {{ {HELP} for (let k = 0; k < n; k++) {{ {P}.view.zoomBy(3); await new Promise(r => setTimeout(r, 120)); }}
      await new Promise(r => setTimeout(r, 1500)); const J = by('Jupiter'), io = by('Io'), t = L.spot(L.selectedId(), true), s = L.project3(J.x, J.y, J.z), si = L.project3(io.x, io.y, io.z), V = L.basis3();
      return {{ near: V.near, dist: L.c3().dist, apart: L.apart3(io), ioOn: !!si && si.x > 0 && si.y > 0 && si.x < V.w && si.y < V.h,
        box: t && Math.hypot(t.x - s.x, t.y - s.y), r: t && t.r, px: J.px }}; }}"""
    pg.evaluate(f"(() => {{ const L = {G}, J = L.bodies.find(b => b.name === 'Jupiter'); L.track = J.id; L.trackEase = 0; }})()")
    z = pg.evaluate(ZOOM, 6)
    ok("sol_3d_moons_appear_when_apart", z["apart"] is True and z["ioOn"] is True, z)
    ok("sol_3d_target_on_followed_planet", z["box"] is not None and z["box"] < 1 and z["r"] >= z["px"], z)
    z = pg.evaluate(ZOOM, 8)
    ok("sol_3d_near_plane_follows_in", z["near"] < 1e-2 and z["near"] <= z["dist"] * 0.0041, z)
    # In 3D an orbit is picked on the very curve the scene draws: framed again, a click on Saturn's line follows Saturn.
    pg.evaluate(f"{G}.select(null)"); pg.evaluate(P + ".view.frame()"); pg.wait_for_timeout(2500)
    o3 = pg.evaluate(f"""(() => {{ const L = {G}, cv = document.getElementById('stage-canvas'), r = cv.getBoundingClientRect();
      for (const nm of ['Saturn', 'Jupiter']) {{ const b = L.bodies.find(q => q.name === nm), f = L.orbitFrame(b, L.pullHost(b)), sb = L.project3(b.x, b.y, b.z);
        for (let k = 12; k < 84; k++) {{ const E = f.E0 - 2 * Math.PI * k / 96, c = f.a * (Math.cos(E) - f.e), s = f.bb * Math.sin(E), q = L.project3(f.cx + f.Px * c + f.Qx * s, f.cy + f.Py * c + f.Qy * s, f.cz + f.Pz * c + f.Qz * s);
          if (q && sb && Math.hypot(q.x - sb.x, q.y - sb.y) > 80 && q.x > 40 && q.y > 40 && document.elementFromPoint(r.left + q.x, r.top + q.y) === cv && !L.bodyAt({{ x: q.x, y: q.y }}, 24) && L.lineAt({{ x: q.x, y: q.y }}, false, true) === b) return [r.left + q.x, r.top + q.y, b.id]; }} }}
      return null; }})()""")
    if o3: pg.keyboard.press("q"); pg.mouse.click(o3[0], o3[1]); pg.wait_for_timeout(300); pg.keyboard.press("q")
    ok("sol_3d_orbit_line_click_selects", o3 is not None and pg.evaluate(f"{G}.track") == o3[2], o3)
    pg.close()

    # ---- Orbits stay smooth curves where the 3D view sits inside them: 10.7 years in, the camera turned as in the
    # report, Pluto's orbit passes 425 px from it, and its 128 chords had crossed the stage as lines 25,000 px long.
    pg = fresh("3d")
    pg.evaluate(P + ".preset('sol')"); pg.evaluate(P + ".pause()")
    settle(pg, f"{P}.mode.world.engine && {P}.mode.world.engine.info().calls > 0")
    pg.evaluate(f"() => {{ const L = {G}, end = L.t + 47.16; while (L.t < end) {{ L.step(L.dt()); L.t += L.dt(); }} L.after(); }}")
    pg.wait_for_timeout(800); pg.evaluate(f"{P}.view.orbit(160, -40)"); pg.wait_for_timeout(1500)
    SPANS = f"""(() => {{ const L = {G}, V = L.basis3(), cut = V.near * 3, out = {{}};
      const project = p => {{ const s = L.project3(p[0], p[1], p[2]); return s && s.w > cut ? s : null; }}, inside = s => s.x >= 0 && s.y >= 0 && s.x <= V.w && s.y <= V.h;
      for (const b of L.orbiters()) {{ const P = L.pullHost(b), f = P && L.orbitFrame(b, P); if (!f) continue;
        let last = null, worst = 0, old = 0; const pts = L.orbitPath(b, P, 128);
        L.orbitCurve(f, project, (p, s) => {{ if (!p) {{ last = null; return; }} if (last && inside(last) && inside(s)) worst = Math.max(worst, Math.hypot(s.x - last.x, s.y - last.y)); last = s; }}, {{ maxPx: 7, w: V.w, h: V.h, cap: 1400 }});
        for (let k = 0; k + 3 < pts.length; k += 3) {{ const a = project([pts[k], pts[k + 1], pts[k + 2]]), c = project([pts[k + 3], pts[k + 4], pts[k + 5]]); if (a && c) old = Math.max(old, Math.hypot(a.x - c.x, a.y - c.y)); }}
        out[b.name] = [Math.round(worst), Math.round(old)]; }}
      return out; }})()"""
    sp = pg.evaluate(SPANS)
    ok("sol_3d_orbits_smooth_inside_them", all(v[0] <= 8 for v in sp.values()) and sp["Pluto"][1] > 1000, {k: v for k, v in sp.items() if v[1] > 100})

    # ---- Zoom: the wheel zooms toward the cursor, twice as far a notch as elsewhere, from a few thousand km to all of
    # Sedna's orbit, and the rail reads deep zooms in short form
    zm = pg.evaluate(f"""(() => {{ const L = {G}, c = L.c3(), D0 = L.dist0(), [lo, hi] = L.zoomLimits3();
      {P}.view.zoomBy(1e12); const near = c.distT / D0; {P}.view.zoomBy(1e-12); const far = c.distT / D0; {P}.view.frame();
      return {{ lo, hi, near, far, follow: L.p.follow }}; }})()""")
    ok("sol_3d_zoom_limits", zm["lo"] == 1e-6 and zm["hi"] == 80 and abs(zm["near"] / 1e-6 - 1) < 1e-6 and abs(zm["far"] / 80 - 1) < 1e-6 and zm["follow"] is False, zm)
    pg.wait_for_timeout(1500)
    box = pg.locator("#stage-canvas").bounding_box()
    pg.mouse.move(box["x"] + box["width"] * 0.25, box["y"] + box["height"] * 0.5)
    d0 = pg.evaluate(f"[{G}.c3().distT, {G}.c3().txT]")
    pg.mouse.wheel(0, -100); pg.wait_for_timeout(200)
    d1 = pg.evaluate(f"[{G}.c3().distT, {G}.c3().txT]")
    ok("sol_wheel_zooms_toward_cursor_at_double_pace", abs(d1[0] / d0[0] - math.exp(-0.3)) < 1e-6 and abs(d1[1] - d0[1]) > 1, (d0, d1))
    pg.evaluate(f"{P}.view.zoomBy(1e-12)")
    pg.wait_for_timeout(1800)
    ap = pg.evaluate(f"""(() => {{ const L = {G}, s = L.bodies.find(b => b.name === 'Sedna'), S = L.bodies.find(b => b.name === 'Sun'), f = L.orbitFrame(s, S), V = L.basis3(), c = f.a * (-1 - f.e);
      const p = L.project3(f.cx + f.Px * c, f.cy + f.Py * c, f.cz + f.Pz * c); return [p && p.x > 0 && p.y > 0 && p.x < V.w && p.y < V.h, document.getElementById('nav-zoom').textContent]; }})()""")
    pg.evaluate(f"{P}.view.zoomBy(1e5)"); pg.wait_for_timeout(1800)
    deep = pg.inner_text("#nav-zoom")
    ok("sol_zoom_out_shows_sedna_and_readout_fits", ap[0] is True and ap[1] == "1.3%" and re.fullmatch(r"\d+(\.\d+)?k%", deep) is not None, (ap, deep))
    pg.close()

    # ---- 2D: the same curves on the flat stage, close on Jupiter's moons
    pg = fresh("2d")
    pg.evaluate(P + ".preset('sol')"); pg.evaluate(P + ".pause()"); pg.wait_for_timeout(200)
    pg.evaluate(f"(() => {{ const L = {G}, J = L.bodies.find(b => b.name === 'Jupiter'); L.track = J.id; L.trackEase = 1; {P}.view.zoomBy(420); }})()"); pg.wait_for_timeout(1500)
    flat = pg.evaluate(f"""(() => {{ const L = {G}, {{ ox, oy, z }} = L.viewXf, w = innerWidth, h = innerHeight, project = p => ({{ x: p[0] * z + ox, y: p[1] * z + oy }}), out = {{}};
      for (const b of L.orbiters()) {{ if (b.host && !L.apart(b, z)) continue; const P = L.pullHost(b), f = P && L.orbitFrame(b, P); if (!f) continue; let last = null, worst = 0;
        L.orbitCurve(f, project, (p, s) => {{ if (!p) {{ last = null; return; }} if (last && last.x > 0 && last.x < w && s.x > 0 && s.x < w && last.y > 0 && s.y > 0 && last.y < h && s.y < h) worst = Math.max(worst, Math.hypot(s.x - last.x, s.y - last.y)); last = s; }}, {{ maxPx: 5, w, h }});
        out[b.name] = Math.round(worst); }}
      return out; }})()""")
    ok("sol_2d_orbits_smooth", all(v <= 6 for v in flat.values()) and {"Io", "Europa", "Ganymede", "Callisto"} <= set(flat), flat)
    pg.close()

    b.close()
finish()
