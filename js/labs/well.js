/*
✒ Metadata
    - Title: Gravity Well (digiSpace Edition - v2.22)
    - File Name: well.js
    - Relative Path: js/labs/well.js
    - Artifact Type: javascript
    - Version: 2.22.0
    - Date: 12/03/2026
    - Update: Thursday, December 3, 2026
    - Author: Dennis 'dendogg' Smaltz
    - A.I. Acknowledgement: Anthropic - Claude Opus 5.5
    - Signature: ︻デ═─── ✦ ✦ ✦ | Aim Twice, Shoot Once!

✒ Changelog:
    - 2.22.0 (12/03/2026) [dendogg + Anthropic - Claude Opus 5.5] — On
      Dennis's call for a better-looking well where the bodies meet the mesh:
      Dents (dentShare, dentDepth) press a dimple for each world, drawn deeper
      than its true well so it can be seen; sheetAt() wraps the sheet round
      the underside of each resting ball a hair below it (CRADLE_GAP), and
      pickY3 lands on that sheet as drawn.
    - 2.21.0 (12/03/2026) [dendogg + Anthropic - Claude Opus 5.5] — Created
      on Dennis's call for a gravity well simulation scene, from the maths of
      his gravity well banner and its Blender build (2026-023): the potential
      of each heavy body as a uniform ball, the ball seated in its own throat
      by closed form, and the banner's depth, A = 3R² for one solar mass.
    Earlier entries: see CHANGELOG.md

✒ Description:
    Mixed into the gravity lab: the gravity well the 3D view draws when Well
    is on. Height over the orbital plane is the gravitational potential of the
    heaviest bodies, each a uniform ball of its own radius, and every body,
    trail, orbit and pointer test in 3D goes through the same lift, so what is
    drawn, what is picked and where the camera aims agree.

✒ Key Features:
    - Exact surface: -A/r outside a ball and the shell theorem's harmonic
      bowl -A(3R^2 - r^2)/(2R^3) inside, meeting at r = R in value and slope,
      summed over the WELL_SRC heaviest bodies.
    - The banner's depth: a star of one solar mass (1000 here) at G = 1x
      sinks three of its own radii at its surface, A = 3R^2; Well depth
      scales it, and G deepens it as it strengthens the pull.
    - Seated bodies: a heavy body sits in its own throat at the lowest
      height where it touches without passing through, h = -A/R + R^3/(2A)
      (on the bottom of its bowl when A <= R^2), on the others' wells; a light
      body rests on the surface, its centre one radius out along the normal.
    - One lift for everything: bodyY3() for a body's centre, wellLift() for
      any point (trails, orbits, the throw preview, the plane under a click),
      and aimY3() for the camera's target, never below the top of the
      heaviest ball, where the banner's camera aims.
    - Dents: each world presses a dimple of depth constant dentShare(m) R^2
      (0.8 for an Earth to about 1.4 for a Jupiter, 2 at most), the same ball
      potential faded out between 2 and DENT_REACH radii; drawn, not felt.
    - The cradle: sheetAt() is the potential wrapped up round the underside of
      each ball resting on the orbital plane, CRADLE_GAP of its radius below
      it, so the sheet holds a star or world instead of slicing it.
    - pickY3 marches the pointer's ray down the sheet as drawn and bisects, so
      a click lands on the sheet where it is seen.
    - Recomputed once a frame by the 3D scene (wellSync), so a pick between
      frames measures against what is on the screen; it also says how far
      the sheet reaches, which the scene draws and the camera frames.
    - Off in the flat view and in Our Solar System, whose real-sized Sun
      would be a needle far deeper than the sheet can show.

✒ Usage Instructions:
    gravity.js mixes gravityWell in beside gravity3d. The 3D scene calls
    lab.wellSync() at the top of each frame and reads lab.well3 for the
    surface's sources and dents; everything else asks bodyY3(b),
    wellLift(x, y), sheetAt(x, y) or aimY3(point).

✒ Examples:
    > lab.p.well = true; lab.wellSync();         // in the 3D view
    > lab.wellLift(60, 0)                        // about -16.2 under one sun
    > lab.bodyY3(star)                           // -2.833 R: the banner's seat
    > wellSeat(3 * 18 * 18, 18)                  // -51.0
    > wellContact(3 * 18 * 18, 18)               // 16.97: the ring it touches
    > dentShare(1000 / 332946)                   // 0.8: an Earth's dent
    > lab.sheetAt(star.x, star.y)                // just under the star's base

✒ Other Important Information:
    - Dependencies: none beyond the modules it imports
    - Compatible platforms: Evergreen browsers with ES modules, import maps
      and container queries (Chrome and Edge 105+, Firefox 110+, Safari
      16.4+)
    - Companion: the scene draws the sheet from the same sources in its
      vertex shader (js/render/world/scenes/gravity.js), with the same
      formula
---------
*/

/* ================================================================== */
/*  Gravity · the well: the potential drawn as height in 3D            */
/* ================================================================== */
/* A star of one solar mass at G = 1x sinks WELL_RATIO of its own radii at its surface: the banner's A = 3R^2. */
export const WELL_RATIO = 3;
/* The heaviest bodies whose wells are summed; lighter ones ride the surface without denting it. The scene's shader
   holds the same number of sources. */
export const WELL_SRC = 16;
/* The banner's camera looks down at atan(11.6 / 12), about 44 degrees: from (0, -12, 10) radii toward (0, 0, -1.6). */
export const WELL_PITCH = Math.atan2(11.6, 12);
/* The banner's lines fade from 3.5 to 11.5 radii of its ball. A system that reaches further takes the sheet with it,
   and its fade starts later, up to three fifths of the way out, so the outer orbits keep their lines. */
export const WELL_REACH = 11.5, WELL_FADE = 3.5;
/* A world's dent is whole out to two of its radii and gone by DENT_REACH, so it never tilts the sheet further out. */
export const DENT_REACH = 8;
/* The sheet lies this share of a ball's radius under the ball where it wraps it, so the two never fight for a pixel. */
export const CRADLE_GAP = 0.02;
/* Earth's mass in these units, where the Sun is 1000 (gravity.js's EARTH). */
const EARTH_M = 1000 / 332946.0487;

/* Height of the potential of a uniform ball of depth constant A and radius R at distance r from its centre: -A/r
   outside, the harmonic bowl -A(3R^2 - r^2)/(2R^3) inside (the shell theorem). */
export const wellDepth = (r, A, R) => (r >= R ? -A / r : -A * (3 * R * R - r * r) / (2 * R * R * R));
/* How fast that height rises with r: A/r^2 outside the ball, A r/R^3 inside. */
export const wellRise = (r, A, R) => { const q = Math.max(r, R); return A * r / (q * q * q); };
/* The lowest centre height at which the ball rests in its own well without passing through it. With A > R^2 the
   throat is tighter than the ball: z(r) + sqrt(R^2 - r^2) peaks where sqrt(R^2 - r^2) = R^3/A, so it touches on a
   ring; otherwise it rests on the bottom of its bowl. */
export const wellSeat = (A, R) => (A > R * R ? -A / R + R ** 3 / (2 * A) : -1.5 * A / R + R);
/* The radius of the ring a seated ball touches, 0 when it rests on the bottom. */
export const wellContact = (A, R) => (A > R * R ? Math.sqrt(R * R - R ** 6 / (A * A)) : 0);

/* A world's true well is thousandths of its star's, far too slight to see on the star's sheet. With Dents on, each
   body with mass presses a dimple of depth constant dentShare(m) R^2 instead, whichever is deeper: from 0.8 R^2 for an
   Earth, which rests in its bowl a fifth of its radius under the sheet's level, to about 1.4 for a Jupiter, seated in a
   throat of its own nearly a radius down, and 2 at most. It is the same ball potential, faded out between 2 and
   DENT_REACH radii. */
export const dentShare = m => Math.min(2, Math.max(0.5, 0.8 + 0.25 * Math.log10(Math.max(m, 1e-12) / EARTH_M)));
const fadeOf = t => (t <= 0 ? 1 : t >= 1 ? 0 : 1 - t * t * (3 - 2 * t));
const fadeRate = t => (t <= 0 || t >= 1 ? 0 : -6 * t * (1 - t));
export const dentDepth = (r, D, R) => wellDepth(r, D, R) * fadeOf((r - 2 * R) / ((DENT_REACH - 2) * R));
export const dentRise = (r, D, R) => {
  const L = (DENT_REACH - 2) * R, t = (r - 2 * R) / L;
  return wellRise(r, D, R) * fadeOf(t) + wellDepth(r, D, R) * fadeRate(t) / L;
};

export const gravityWell = {
  /* This frame's well: the sources as (x, y, A, R) quadruples, each one's dent D (0 where its own well is the deeper)
     and the height its centre is drawn at when it rests on the sheet (NaN when it floats off the orbital plane), the
     orbital plane's height, the sources' centre, the heaviest source, how deep the surface can go anywhere, and where
     the sheet's lines start to fade (near) and are gone (far: the banner's 11.5 radii of the heaviest body, or a tenth
     past the farthest body). Null when the well is not drawn. */
  well3: null,
  wellShown() { return !!this.p.well && this.is3D() && !this.sky; },
  /* Depth constant per unit of mass: A = m times this. */
  wellUnit() { const R = this.bodyRadius(1000); return WELL_RATIO * R * R / 1000 * this.p.G * this.p.wellK; },
  wellSync() {
    if (!this.wellShown() || !this.bodies.length) return (this.well3 = null);
    const W = this.well3 || (this.well3 = { n: 0, src: new Float64Array(WELL_SRC * 4), dent: new Float64Array(WELL_SRC), seat: new Float64Array(WELL_SRC), idx: new Map(), z0: 0, cx: 0, cy: 0, top: null, deep: 0, near: 0, far: 0 });
    const S = this.bodies.filter(b => b.m > 0).sort((a, b) => b.m - a.m).slice(0, WELL_SRC), k = this.wellUnit(), c = this.com3(), dents = this.p.dents !== false;
    let M = 0, cx = 0, cy = 0, deep = 0;
    W.idx.clear();
    S.forEach((b, i) => {
      const o = i * 4, A = b.m * k, D = dents ? Math.max(0, dentShare(b.m) * b.r * b.r * this.p.wellK - A) : 0;
      W.src[o] = b.x; W.src[o + 1] = b.y; W.src[o + 2] = A; W.src[o + 3] = b.r; W.dent[i] = D;
      W.idx.set(b, i); M += b.m; cx += b.m * b.x; cy += b.m * b.y; deep += 1.5 * (A + D) / b.r;
    });
    Object.assign(W, { n: S.length, z0: c.z, cx: M ? cx / M : c.x, cy: M ? cy / M : c.y, top: S[0] || null, deep });
    // Only a ball resting on the sheet is wrapped by it; one above or below the orbital plane floats clear.
    S.forEach((b, i) => { W.seat[i] = Math.abs(b.z - c.z) < 0.05 * b.r ? this.bodyY3(b) : NaN; });
    const R = S[0] ? S[0].r : 0;
    let far = WELL_REACH * R;
    for (const b of this.bodies) { const d = Math.hypot(b.x - W.cx, b.y - W.cy) * 1.1; if (d < 4000 && d > far) far = d; }
    const wide = far > 0 ? Math.min(1, Math.max(0, far / (WELL_REACH * R) - 1)) : 0;
    W.far = far; W.near = far * (WELL_FADE / WELL_REACH + (0.6 - WELL_FADE / WELL_REACH) * wide);
    return W;
  },
  /* The potential's height under (x, y), from the orbital plane, with each world's dent, leaving out source skip. */
  wellAt(x, y, skip = -1) {
    const W = this.well3; if (!W) return 0;
    const s = W.src; let h = 0;
    for (let i = 0; i < W.n; i++) {
      if (i === skip) continue;
      const o = i * 4, r = Math.hypot(x - s[o], y - s[o + 1]);
      h += wellDepth(r, s[o + 2], s[o + 3]);
      if (W.dent[i]) h += dentDepth(r, W.dent[i], s[o + 3]);
    }
    return h;
  },
  /* The square of the surface's slope under (x, y), leaving out source skip: each well falls at A/r^2 outside its
     ball and A r/R^3 inside, and a dent as its own fade allows. */
  wellSlope2(x, y, skip = -1) {
    const W = this.well3; if (!W) return 0;
    const s = W.src; let gx = 0, gy = 0;
    for (let i = 0; i < W.n; i++) {
      if (i === skip) continue;
      const o = i * 4, dx = x - s[o], dy = y - s[o + 1], r = Math.hypot(dx, dy); if (r < 1e-9) continue;
      const k = (wellRise(r, s[o + 2], s[o + 3]) + (W.dent[i] ? dentRise(r, W.dent[i], s[o + 3]) : 0)) / r;
      gx += k * dx; gy += k * dy;
    }
    return gx * gx + gy * gy;
  },
  /* The sheet as drawn: the potential, wrapped up round the underside of each ball resting in it, a hair below it,
     where the bare potential would pass under the ball (the shell theorem's bowl inside a star, a dent's floor). */
  sheetAt(x, y) {
    const W = this.well3; if (!W) return 0;
    let h = this.wellAt(x, y);
    for (let i = 0; i < W.n; i++) {
      const o = i * 4, R = W.src[o + 3], q = (x - W.src[o]) ** 2 + (y - W.src[o + 1]) ** 2;
      if (q < R * R && W.seat[i] === W.seat[i]) h = Math.max(h, W.seat[i] - W.z0 - Math.sqrt(R * R - q) - CRADLE_GAP * R);
    }
    return h;
  },
  /* How far a point is lifted in 3D: the surface's height under it, or nothing when the well is not drawn. */
  wellLift(x, y) { return this.well3 && this.is3D() ? this.wellAt(x, y) : 0; },
  /* Where a body's centre is drawn in 3D, as simulation z: seated in its own throat or dent on the others' wells, or
     resting on the surface one radius out along its normal; its own height over the orbital plane is kept. */
  bodyY3(b) {
    const W = this.well3; if (!W || !this.is3D()) return b.z;
    const i = W.idx.has(b) ? W.idx.get(b) : -1, R = i >= 0 ? W.src[i * 4 + 3] : b.r;
    const own = i >= 0 ? wellSeat(W.src[i * 4 + 2] + W.dent[i], R) : R;
    return b.z + this.wellAt(b.x, b.y, i) + own + R * (Math.sqrt(1 + this.wellSlope2(b.x, b.y, i)) - 1);
  },
  /* The height the camera aims at over point m: the orbital plane, or the surface there, never below the top of the
     heaviest ball, where the banner's camera aims. */
  aimY3(m) {
    const W = this.well3; if (!W || !this.is3D()) return m.z;
    const t = W.top;
    return Math.max(m.z + this.wellAt(m.x, m.y), t ? this.bodyY3(t) + t.r : -Infinity);
  },
  /* Where a pointer ray from eye e along d (scene axes: x, height, y) first meets the sheet as drawn, as simulation x
     and y, or null if it does not within reach. The surface lies between the plane and deep below it. */
  pickY3(e, d, reach) {
    const W = this.well3; if (!W || d[1] > -1e-5) return null;
    const z0 = W.z0, k0 = Math.max(0, (z0 - e[1]) / d[1]), k1 = (z0 - W.deep - e[1]) / d[1];
    if (k1 <= 0) return null;
    const below = k => e[1] + d[1] * k <= z0 + this.sheetAt(e[0] + d[0] * k, e[2] + d[2] * k), n = 64, dk = (k1 - k0) / n;
    if (below(k0)) return k0 > reach ? null : { x: e[0] + d[0] * k0, y: e[2] + d[2] * k0 };
    for (let i = 1; i <= n; i++) {
      let b = k0 + dk * i;
      if (!below(b)) continue;
      let a = b - dk;
      for (let j = 0; j < 24; j++) { const m = (a + b) / 2; if (below(m)) b = m; else a = m; }
      return b > reach ? null : { x: e[0] + d[0] * b, y: e[2] + d[2] * b };
    }
    return null;
  },
};
