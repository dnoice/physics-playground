/*
✒ Metadata
    - Title: Collisions Scene (digiSpace Edition - v2.27)
    - File Name: collisions.js
    - Relative Path: js/render/world/scenes/collisions.js
    - Artifact Type: javascript
    - Version: 2.27.0
    - Date: 12/04/2026
    - Update: Friday, December 4, 2026
    - Author: Dennis 'dendogg' Smaltz
    - A.I. Acknowledgement: Anthropic - Claude Opus 5.5
    - Signature: ︻デ═─── ✦ ✦ ✦ | Aim Twice, Shoot Once!

✒ Changelog:
    - 2.27.0 (12/04/2026) [dendogg + Anthropic - Claude Opus 5.5] — On
      Dennis's calls about the table: the corner caps and trunnion blocks
      are satin, so the key no longer glares off them; each trunnion runs
      out of a block let into the table's end, flush with the rail; the
      rivets sit on the caps' visible brass and are round; the rails' grain
      bends round the corners; the stand's tubes run where the castings'
      band holds their collars; the left bearing faces outward.
    - 2.26.0 (12/04/2026) [dendogg + Anthropic - Claude Opus 5.5] — On
      Dennis's calls: the bed's air holes drilled in its shader, a bore
      under a countersink with depth at any zoom; the steel pan's corners
      follow the brass caps; with wrapped edges, balls cut at the edge
      with a solid face and drawn at both edges, their shadows, decals and
      reflections cut with them, and a curtain of light on each wrapped
      edge.
    - 2.25.0 (12/04/2026) [dendogg + Anthropic - Claude Opus 5.5] — On
      Dennis's calls: the quadrant's pointer is a lever with a knob, which the
      lab drags to tilt the table (lever3) and which warms under the pointer;
      the bed is its own slate, a quiet cloud under a fine grain, where a
      stretched stone map left pale splotches; the balls roll, with twelve
      spots to show it; the floor's mirror leaves out the bed's contents.
    Earlier entries: see CHANGELOG.md

✒ Description:
    The collisions lab in the 3D mode: a slate air table in a walnut frame
    with satin brass corners, carried on trunnions that run out of brass
    blocks at its ends, on a blackened steel stand. The
    table tilts as the lab's gravity rises, like a bagatelle board, and a
    brass lever on the right trunnion reads the angle off a quadrant on the
    stand; dragging the lever tilts the table and sets the gravity. Balls are
    resin spheres of the sim's own radii, so they touch when the discs touch,
    and they roll as they cross the bed.

✒ Key Features:
    - Walnut rails whose grain runs along each side and bends round each
      rounded corner without a seam, as one board would.
    - Slate bed painted once for each world size: a quiet cloud of its own,
      drawn square so nothing in it stretches, under a grain of one value per
      texel, with a graticule ruled in the lab's pixels. Its air holes are
      drilled in the shader, a bore under a countersink with true parallax,
      lit by the lamp through the opening and fading out under a pixel.
    - One instanced draw for the balls and one for their contact decals,
      which ground every ball at every tier; sphere detail follows the tier.
    - Balls roll: each is turned by the ground it covers, as a ball rolling
      without slipping, and about the vertical by the lab's spin, with twelve
      spots to show it; the spot where the 2D view's spin dot sits grows
      while spin is shown. They take the lab's heat ramp in every colour
      mode, with a faint glow from kinetic energy.
    - The tilt lever: a hub, an arm that reads the quadrant and a knob. The
      lab drags it through lever3 (hit, angle, knob), which will not take it
      through the table or the stand; it warms while under the pointer or held.
    - The Brownian tracer is a brass ball with its path in one ribbon batch.
    - Where the tier has reflections, the balls mirror in the bed at any tilt.
      The floor's mirror pass leaves out everything on the bed, which nothing
      under the table can see.
    - Wall hits glint on the steel liner, read from each ball's position and
      velocity, and the heat and cool brushes warm or chill the bed.
    - The divider from the lab's fence(): blackened steel rails from the
      liner to brass posts at the opening, and with the demon a lintel over a
      brass door that lifts and glows amber while it lets a ball through,
      eased toward the lab's gate and snapped with reduced motion.
    - Balls glint off the rail and off a shut door that refused them, and
      colour by Side takes the lab's own coral and cyan.
    - Wrapped edges: a ball across one is drawn at both edges and cut at the
      edge in the shader, its shadow and reflection with it, with a solid
      face where it is cut; a curtain of light stands on each wrapped edge.

✒ Other Important Information:
    - Dependencies: three@0.187.0 from jsDelivr via the import map; WebGL 2
    - Compatible platforms: Evergreen browsers with ES modules, import maps
      and container queries (Chrome and Edge 105+, Firefox 110+, Safari
      16.4+)
---------
*/
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { reduceMotion } from '../../../core/util.js';
import { COLL_CAP, COLL_RGB, DIV_T, SIDE_RGB } from '../../../labs/collisions.js';
import { canvasTexture, fbmField, paint } from '../materials.js';
import { createRibbons } from '../ribbons.js';
import { ringFrame, roundedBox, turned } from '../shapes.js';
import { createStudio } from '../studio.js';

/* The rail in section, in scene units measured out from the sim's wall. */
const LINER = 0.05, RAIL = 0.42, STEP = 0.12, TOP = 0.18, SKIRT = 0.3, CORNER = 0.06, OUT = LINER + RAIL + STEP;
const TRAIL_POINTS = 910, DECAL_REACH = 1.8, GLINTS = 96, GLINT_LIFE = 0.24, SEAM_H = 0.34;
const LINER_TOP = TOP - 0.03;
/* The divider stands as tall as the liner; the demon's posts rise above it to carry the lintel its door hangs from. */
const FENCE_H = LINER_TOP, POST_H = 2.3 * FENCE_H, DOOR_HOLD = 0.12;
const LOD = [6, 8, 10, 12, 16, 20, 24, 32];
/* Where the stand's two tubes run between the castings: their height and how far either side of the trunnions. */
const BAR = { y: 1.25, z: 0.435 };

const place = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
/* Parts that share a material become one mesh, so the stand costs a draw call and not thirty. */
function bake(parts) {
  const out = parts.map(([g, m]) => {
    const n = g.index ? g.toNonIndexed() : g.clone();
    for (const k of Object.keys(n.attributes)) if (!['position', 'normal', 'uv'].includes(k)) n.deleteAttribute(k);
    n.clearGroups();
    return m ? n.applyMatrix4(m) : n;
  });
  const merged = mergeGeometries(out, false);
  for (const g of out) g.dispose();
  return merged;
}
const rail = (w, h, band, y0, y1, corner, bevel) => ringFrame(w, h, band, y1 - y0, corner, bevel);
const flag = (a, len) => { a.clearUpdateRanges(); a.addUpdateRange(0, len); a.needsUpdate = true; };
/* ExtrudeGeometry cuts a frame's faces into long triangles, some running from a corner's arc to the far end of a side.
   The grain bends round each corner (mitreGrain), which a long triangle cannot follow, so every triangle that reaches
   into a corner (|x| > ax and |y| > ay) is split at its edges' midpoints until its edges are short. Only the flat
   faces need it: the walls and bevels are cut segment by segment round each arc already. Non-indexed in and out, the
   input disposed. */
function fineCorners(g, ax, ay, edge) {
  const P = g.attributes.position.array, N = g.attributes.normal.array, pos = [], nrm = [];
  const reaches = t => [[1, 1], [1, -1], [-1, 1], [-1, -1]].some(([sx, sy]) => Math.max(sx * t[0][0], sx * t[1][0], sx * t[2][0]) > ax && Math.max(sy * t[0][1], sy * t[1][1], sy * t[2][1]) > ay);
  const mid = (a, b) => a.map((v, k) => (v + b[k]) / 2), len = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const split = (t, depth) => {
    const [a, b, c] = t;
    if (depth > 10 || Math.abs(a[5]) < 0.99 || Math.max(len(a, b), len(b, c), len(c, a)) <= edge || !reaches(t)) { for (const v of t) { pos.push(v[0], v[1], v[2]); nrm.push(v[3], v[4], v[5]); } return; }
    const ab = mid(a, b), bc = mid(b, c), ca = mid(c, a);
    for (const s of [[a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]]) split(s, depth + 1);
  };
  for (let i = 0; i < P.length; i += 9) split([0, 1, 2].map(k => [...P.subarray(i + 3 * k, i + 3 * k + 3), ...N.subarray(i + 3 * k, i + 3 * k + 3)]), 0);
  g.dispose();
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  out.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2));
  return out;
}
/* The rails run with the grain along each side and bend it round each rounded corner, as one board would. Across the
   grain (v) every part counts out from the opening, so the figure meets itself where a side runs into a corner: a
   side counts its distance out, and a corner its radius about the arc's centre, offset to agree. Along the grain (u)
   each side is a board with a seed of its own, and a corner blends from one side's value to the other's by angle.
   Both agree at every edge of every part, so each vertex takes its own part's mapping. The corners' arcs are centred
   CORNER in from the opening's corners, as ringFrame draws them. Mitred instead, the grain ran straight off each side
   and met itself on the diagonal. */
function mitreGrain(g, w, h) {
  const ax = w / 2 - CORNER, ay = h / 2 - CORNER, f = fineCorners(g, ax, ay, 0.04), p = f.attributes.position, uv = f.attributes.uv;
  const along = (x, y, long) => (long ? x : y) * 0.11 + (long ? 0.13 : 0.57) + ((long ? y : x) > 0 ? 0.31 : 0);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), dx = Math.abs(x) - ax, dy = Math.abs(y) - ay;
    if (dx > 0 && dy > 0) {
      const u0 = along(Math.sign(x) * ax, Math.sign(y) * ay, false), u1 = along(Math.sign(x) * ax, Math.sign(y) * ay, true);
      uv.setXY(i, u0 + (u1 - u0) * Math.atan2(dy, dx) / (Math.PI / 2), (Math.hypot(dx, dy) + ay + z) * 2.1);
    } else {
      const long = dy > dx;
      uv.setXY(i, along(x, y, long), ((long ? Math.abs(y) : dx + ay) + z) * 2.1);
    }
  }
  return f;
}
/* A domed screw head, round enough to stay round when the camera comes close. */
const screw = r => turned([[0, r * 0.5], [r * 0.82, r * 0.46], [r, r * 0.22], [r * 1.02, 0]], 24, 3);
const frameAt = (y0, y1) => place(0, (y0 + y1) / 2, 0, -Math.PI / 2);

/* One brass corner: an L of plate following the frame's outer radius, around its arc centre. */
function capShape(R, ri, leg) {
  const s = new THREE.Shape();
  s.moveTo(R, -leg); s.lineTo(R, 0); s.absarc(0, 0, R, 0, Math.PI / 2, false); s.lineTo(-leg, R);
  s.absarc(-leg, (R + ri) / 2, (R - ri) / 2, Math.PI / 2, Math.PI * 1.5, false);
  s.absarc(0, 0, ri, Math.PI / 2, 0, true);
  s.absarc((R + ri) / 2, -leg, (R - ri) / 2, Math.PI, Math.PI * 2, false);
  return s;
}
/* A flat slab of thickness t, w by d in plan, whose corners are arcs of radius r, with its edges eased; it lies in the
   (x, z) plane, centred on the origin. The steel pan under the table is one, so its corners follow the brass caps. */
function slab(w, d, r, t, ease) {
  const s = new THREE.Shape(), x = w / 2 - r, z = d / 2 - r;
  s.moveTo(x, -d / 2); s.absarc(x, -z, r, -Math.PI / 2, 0, false); s.absarc(x, z, r, 0, Math.PI / 2, false);
  s.absarc(-x, z, r, Math.PI / 2, Math.PI, false); s.absarc(-x, -z, r, Math.PI, Math.PI * 1.5, false);
  const g = new THREE.ExtrudeGeometry(s, { depth: t - 2 * ease, bevelEnabled: true, bevelThickness: ease, bevelSize: ease, bevelOffset: -ease, bevelSegments: 3, curveSegments: 16 });
  return g.rotateX(-Math.PI / 2).translate(0, -t / 2 + ease, 0);
}
/* An end standard: a flared casting in the (z, y) plane, with a window through it. */
function trestle(H) {
  const b = 1.66, y0 = 0.27, t = 0.37, s = new THREE.Shape();
  s.moveTo(-b, y0); s.lineTo(b, y0); s.lineTo(b, y0 + 0.13);
  s.bezierCurveTo(b - 1.05, y0 + 0.22, t, H - 1.15, t, H);
  s.absarc(0, H, t, 0, Math.PI, false);
  s.bezierCurveTo(-t, H - 1.15, -(b - 1.05), y0 + 0.22, -b, y0 + 0.13);
  s.closePath();
  const w = new THREE.Path(), yw = y0 + 0.34, top = H - 0.74;
  w.moveTo(-0.98, yw); w.lineTo(0.98, yw);
  w.bezierCurveTo(0.56, yw + 0.1, 0.17, top - 0.8, 0.13, top);
  w.absarc(0, top, 0.13, 0, Math.PI, false);
  w.bezierCurveTo(-0.17, top - 0.8, -0.56, yw + 0.1, -0.98, yw);
  s.holes.push(w);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.22, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelOffset: -0.03, bevelSegments: 3, curveSegments: 28 });
  g.translate(0, 0, -0.11); g.rotateY(Math.PI / 2);
  return g;
}

/* The bed: honed slate and a graticule ruled every 50 of the lab's pixels. Its air holes are drilled by drillBed. */
/* A cell-hashed grain, one value per texel, so it never forms a shape at any size. */
const grainAt = (x, y) => { let s = ((x * 374761393 + y * 668265263) | 0) ^ 0x5bd1e995; s = Math.imul(s ^ (s >>> 13), 1274126177); return ((s ^ (s >>> 16)) >>> 0) / 4294967296; };
let slateCloud = null, slateGrain = null;
function paintBed(renderer, W) {
  const S = 2048 / Math.max(W.w, W.h), cw = Math.round(W.w * S), ch = Math.round(W.h * S);
  const sheet = () => { const c = document.createElement('canvas'); c.width = cw; c.height = ch; return c; };
  const c = sheet(), l = sheet(), g = c.getContext('2d'), e = l.getContext('2d');
  // The slate's own stone, painted once and kept: a broad, quiet cloud drawn square over the whole bed, so nothing in
  // it stretches into a blotch, under a grain of one value per texel that only shows close up. A tiled stone map left
  // pale flecks stretched into splotches across the bed.
  if (!slateCloud) {
    const f = fbmField(31, 3, 4);
    slateCloud = paint(256, (u, v) => { const t = 34 + (f(u, v) - 0.5) * 14; return [t * 0.92, t * 0.97, t * 1.08]; });
    slateGrain = paint(128, (u, v) => { const t = 128 + (grainAt(Math.round(u * 128), Math.round(v * 128)) - 0.5) * 70; return [t, t, t]; });
  }
  const side = Math.max(cw, ch);
  g.drawImage(slateCloud, (cw - side) / 2, (ch - side) / 2, side, side);
  g.globalCompositeOperation = 'soft-light'; g.globalAlpha = 0.55; g.fillStyle = g.createPattern(slateGrain, 'repeat'); g.fillRect(0, 0, cw, ch);
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  const wash = g.createRadialGradient(cw / 2, ch * 0.46, ch * 0.1, cw / 2, ch / 2, Math.hypot(cw, ch) * 0.56);
  wash.addColorStop(0, 'rgba(84,100,124,0.62)'); wash.addColorStop(0.7, 'rgba(50,62,78,0.6)'); wash.addColorStop(1, 'rgba(10,13,19,0.72)');
  g.fillStyle = wash; g.fillRect(0, 0, cw, ch);
  e.fillStyle = '#000'; e.fillRect(0, 0, cw, ch);
  const rule = (x0, y0, x1, y1, a, w) => { e.strokeStyle = `rgba(214,184,130,${a})`; e.lineWidth = w; e.beginPath(); e.moveTo(x0, y0); e.lineTo(x1, y1); e.stroke(); };
  for (let x = 50; x < W.w; x += 50) { const major = x % 100 === 0; rule(x * S, 0, x * S, ch, major ? 0.16 : 0.07, major ? 1.6 : 1); }
  for (let y = 50; y < W.h; y += 50) { const major = y % 100 === 0; rule(0, y * S, cw, y * S, major ? 0.16 : 0.07, major ? 1.6 : 1); }
  for (let x = 10; x < W.w; x += 10) { const t = (x % 100 === 0 ? 26 : x % 50 === 0 ? 18 : 10), a = x % 50 === 0 ? 0.7 : 0.4; rule(x * S, 0, x * S, t, a, 1.5); rule(x * S, ch, x * S, ch - t, a, 1.5); }
  for (let y = 10; y < W.h; y += 10) { const t = (y % 100 === 0 ? 26 : y % 50 === 0 ? 18 : 10), a = y % 50 === 0 ? 0.7 : 0.4; rule(0, y * S, t, y * S, a, 1.5); rule(cw, y * S, cw - t, y * S, a, 1.5); }
  g.globalCompositeOperation = 'lighter'; g.drawImage(l, 0, 0); g.globalCompositeOperation = 'source-over';
  // The figures are cut into the stone rather than lit, so they stay quiet until the camera comes close.
  g.fillStyle = 'rgba(214,190,146,0.46)'; g.font = '500 20px "JetBrains Mono", monospace'; g.textBaseline = 'top';
  g.textAlign = 'center'; for (let x = 200; x < W.w; x += 200) g.fillText(String(x), x * S, 32);
  g.textAlign = 'left'; g.textBaseline = 'middle'; for (let y = 200; y < W.h; y += 200) g.fillText(String(y), 32, y * S);
  const tex = (cv, srgb) => { const t = canvasTexture(cv, { renderer, srgb }); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t; };
  return { map: tex(c, true), lines: tex(l, true) };
}

/* The air holes, drilled in the bed's shader rather than painted, so they have depth at any zoom. They sit on the
   hex grid the 2D view's table implies, 20 of the lab's pixels apart in rows 17.32 apart, every other row offset by
   half. Each is a bore of radius 1.3 px under a 45° countersink out to 2.05 px. The countersink turns its normal
   toward the bore, so the lamp lights its far side and leaves its near side dark, and polishes it a little. Inside,
   the line of sight is followed down the bore to where it meets the wall, so the wall shows with true parallax: the
   lamp lights it where its own line to the wall leaves through the opening, the room's light fades with depth, and a
   line that clears the plate's 7 px finds the plenum below, near black. Under a pixel, the bore fades to a faint dot
   and the countersink to the flat bed, so a far table never shimmers. */
const BORE = { pitch: 20, rise: 17.3205, r: 1.3, rim: 2.05, depth: 7 };
function drillBed(mat, U) {
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
      varying vec3 vBedL; varying vec3 vEyeL; varying vec3 vAxX; varying vec3 vAxY; varying vec3 vAxZ;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vBedL = position; vEyeL = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz;
      vAxX = normalize(normalMatrix * vec3(1.0, 0.0, 0.0)); vAxY = normalize(normalMatrix * vec3(0.0, 1.0, 0.0)); vAxZ = normalize(normalMatrix * vec3(0.0, 0.0, 1.0));`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vBedL; varying vec3 vEyeL; varying vec3 vAxX; varying vec3 vAxY; varying vec3 vAxZ;
      uniform float uLabK; uniform vec2 uLabC; uniform vec3 uKeyL;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      float holeTone = 1.0;
      {
        const float PITCH = ${BORE.pitch.toFixed(4)}, RISE = ${BORE.rise.toFixed(4)}, RB = ${BORE.r.toFixed(4)}, RC = ${BORE.rim.toFixed(4)}, HD = ${BORE.depth.toFixed(4)};
        vec2 hp = vBedL.xz / uLabK + uLabC;
        float fw = max(length(fwidth(hp)) * 0.7, 1e-4);
        float row = floor(hp.y / RISE), off = 0.5 * PITCH * (1.0 + mod(row, 2.0));
        vec2 hq = hp - vec2(off + floor((hp.x - off) / PITCH + 0.5) * PITCH, (row + 0.5) * RISE);
        float hr = length(hq);
        // The countersink, a 45° cone from the rim down to the bore, while it spans more than a pixel or so.
        float sink = clamp((RC - hr) / fw + 0.5, 0.0, 1.0) * clamp((hr - RB) / fw + 0.5, 0.0, 1.0) * (1.0 - smoothstep(0.35, 0.9, fw / (RC - RB)));
        if (sink > 0.0) {
          vec2 rd = hq / max(hr, 1e-4);
          vec3 nl = normalize(vec3(-rd.x, 1.0, -rd.y));
          normal = normalize(mix(normal, normalize(vAxX * nl.x + vAxY * nl.y + vAxZ * nl.z), sink));
          roughnessFactor = mix(roughnessFactor, 0.4, sink);
        }
        // The bore: follow the line of sight down from the opening to the wall, or past the plate to the plenum.
        float cover = clamp((RB - hr) / fw + 0.5, 0.0, 1.0) * min(1.0, 1.6 * (RB / fw) * (RB / fw));
        if (cover > 0.0) {
          vec3 dv = normalize(vBedL - vEyeL);
          vec2 dh = dv.xz; float dn = max(-dv.y, 1e-3);
          float a = dot(dh, dh), b = dot(hq, dh), c = min(dot(hq, hq) - RB * RB, 0.0);
          float t = a > 1e-8 ? (-b + sqrt(max(b * b - a * c, 0.0))) / a : 1e6, z = dn * t;
          float tone = 0.015;
          if (z < HD) {
            vec2 w = hq + dh * t;
            vec3 nw = vec3(-w.x, 0.0, -w.y) / RB, toKey = normalize(uKeyL - vec3(vBedL.x, 0.0, vBedL.z));
            float lit = 0.0;
            if (toKey.y > 0.02) {
              float e = length(w + toKey.xz / toKey.y * z);
              lit = (1.0 - smoothstep(RB - fw, RB + fw, e)) * min(max(dot(nw, toKey), 0.0) / toKey.y, 1.6);
            }
            tone = 0.3 * exp(-z / (1.1 * RB)) + 0.6 * lit * exp(-z / (4.0 * RB));
          }
          holeTone = mix(1.0, mix(0.06, tone, 1.0 - smoothstep(0.3, 1.2, fw / RB)), cover);
        }
      }`)
      .replace('#include <opaque_fragment>', `outgoingLight *= holeTone;
      #include <opaque_fragment>`);
  };
}

/* The balls' shared shading: twelve spots at an icosahedron's corners, carried round as a ball rolls so its turning
   shows; the one where the 2D view's spin dot sits grows and darkens while spin is shown; and a glow fed per instance. */
/* The table's wrapped edges cut every ball there, so one half out through an edge shows only on the table, its other
   half coming back in at the opposite edge. Each vertex is carried into the table's own frame (uTabInv undoes the
   table's place in the scene, so the instanced balls and the tracer, a mesh of its own, land in the same frame), and
   a fragment past a wrapped edge is dropped: uClip holds the bed's half sizes, or a far reach where the edge bounces. */
function clipBall(sh, U) {
  sh.uniforms.uClip = U.uClip; sh.uniforms.uTabInv = U.uTabInv;
  sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
    varying vec3 vTab; uniform mat4 uTabInv;`).replace('#include <begin_vertex>', `#include <begin_vertex>
    vec4 tabP = vec4(transformed, 1.0);
    #ifdef USE_INSTANCING
    tabP = instanceMatrix * tabP;
    #endif
    vTab = (uTabInv * modelMatrix * tabP).xyz;`);
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
    varying vec3 vTab; uniform vec2 uClip;`).replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
    if (abs(vTab.x) > uClip.x || abs(vTab.z) > uClip.y) discard;`);
}
function shadeBall(mat, U) {
  mat.onBeforeCompile = sh => {
    clipBall(sh, U);
    sh.uniforms.uMark = U.uMark;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
      varying vec3 vBall; varying float vGlow;
      #ifdef USE_INSTANCING
      attribute float aGlow;
      #endif`).replace('#include <begin_vertex>', `#include <begin_vertex>
      vBall = position;
      #ifdef USE_INSTANCING
      vGlow = aGlow;
      #else
      vGlow = 0.0;
      #endif`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vBall; varying float vGlow; uniform float uMark;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec3 capC = diffuseColor.rgb;
      vec3 nb = normalize(vBall), ab = abs(nb);
      float spotC = sqrt(max(0.0, 2.0 - 2.0 * max(dot(ab, vec3(0.0, 0.5257, 0.8507)), max(dot(ab, vec3(0.5257, 0.8507, 0.0)), dot(ab, vec3(0.8507, 0.0, 0.5257)))))), spotW = fwidth(spotC) + 0.008;
      float markD = distance(nb, vec3(0.5257, 0.8507, 0.0)), markW = fwidth(markD) + 0.008;
      float markOn = max(0.42 * (1.0 - smoothstep(0.12 - spotW, 0.12 + spotW, spotC)), uMark * (1.0 - smoothstep(0.2 - markW, 0.2 + markW, markD)));
      // A billiard spot: cream on the dark end of the ramp, ink on the light end.
      diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.9, 0.82, 0.68), vec3(0.012, 0.016, 0.024), smoothstep(0.34, 0.52, dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1)))), markOn);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance += diffuseColor.rgb * vGlow;`)
      /* While an edge wraps the balls are drawn two-sided, so a cut ball's inside shows through the cut; shaded flat,
         in its own colour lit by the seam's light, the inside reads as the solid face of the cut, not a hollow shell. */
      .replace('#include <opaque_fragment>', `#ifdef DOUBLE_SIDED
      if (!gl_FrontFacing) outgoingLight = capC * (0.55 + vGlow) + vec3(0.3, 0.74, 0.84) * 0.14;
      #endif
      #include <opaque_fragment>`);
  };
}

export function createScene(E, lab) {
  const studio = createStudio(E, {
    keyPos: [9.5, 12, -5], keyTarget: [0, 2.2, 0], key: 880, keyAngle: 0.58, keyPenumbra: 0.9, shadowSpan: 36, fog: 0.016, envIntensity: 1.2, envLook: { top: 0xb4bac4, wall: 0x22262d },
    dome: { glowDir: [0.1, 0.2, -1], glow: 0x22364e, glowPow: 4 }, floor: { repeat: 6, reflect: 1, f0: 0.09, color: 0x2b323d, roughness: 0.62, env: 0.035 },
  });
  const { scene } = studio, M = E.mats, H = lab.rig3.height;
  // Lean the softboxes back, so flat brass and rail tops have something to reflect from the home camera.
  scene.environmentRotation.x = -0.32;
  // The key rakes in from behind so the table's sheen never swings into the home camera as it tilts; a hemisphere lifts the near side and leaves no highlight of its own.
  const fill = new THREE.HemisphereLight(0x9dbbdc, 0x241c16, 0.55); scene.add(fill);
  /* Local axes follow the sim: x along its x, z along its y, y out of the bed; the origin is the trunnion axis. */
  const table = new THREE.Group(), stand = new THREE.Group();
  scene.add(table, stand);
  const solid = o => { o.castShadow = true; o.receiveShadow = true; return o; };
  const blacked = new THREE.MeshPhysicalMaterial({ color: 0x2c3139, metalness: 0.72, roughness: 0.46, roughnessMap: M.map('smudge', 512, { repeat: 2 }), clearcoat: 0.25, clearcoatRoughness: 0.4 });
  const none = new THREE.BufferGeometry();
  const walnut = M.walnut().clone(); walnut.clearcoat = 0.42; walnut.clearcoatRoughness = 0.44; walnut.roughness = 0.54;
  // Flat brass mirrors a dark room as black, so the trim keeps a little of its own colour at every angle.
  const trimBrass = M.brass().clone(); trimBrass.roughnessMap = null; trimBrass.roughness = 0.34; trimBrass.envMapIntensity = 1.3; trimBrass.emissive.set(0x4a3212); trimBrass.emissiveIntensity = 0.32;
  // The corner caps and the trunnion blocks are satin. Polished, a cap's curved face and flat top caught the key's
  // highlight at almost any angle, a white glare that the bloom spread; turning the key off cleared it, and the room's
  // reflections did not. Roughness 0.6 without a clear coat spreads that highlight out and keeps the brass looking metal.
  const capBrass = trimBrass.clone(); capBrass.roughness = 0.6; capBrass.clearcoat = 0;
  const woodMesh = solid(new THREE.Mesh(none, walnut)), trimMesh = solid(new THREE.Mesh(none, trimBrass)), capMesh = solid(new THREE.Mesh(none, capBrass)), steelMesh = solid(new THREE.Mesh(none, blacked));
  const bedMat = new THREE.MeshPhysicalMaterial({ emissive: 0xffffff, emissiveIntensity: 0.5, roughness: 0.68, metalness: 0.05, specularIntensity: 0.16, envMapIntensity: 0.7 });
  const bedU = { uLabK: { value: 1 }, uLabC: { value: new THREE.Vector2() }, uKeyL: { value: new THREE.Vector3(0, 10, 0) } };
  drillBed(bedMat, bedU);
  const bed = new THREE.Mesh(none, bedMat); bed.receiveShadow = true;
  table.add(woodMesh, trimMesh, capMesh, steelMesh, bed);
  const standSteel = solid(new THREE.Mesh(none, blacked)), standBrass = solid(new THREE.Mesh(none, trimBrass));
  stand.add(standSteel, standBrass);
  // The tilt lever turns with the table, so it carries its own brass, which warms while it is under the pointer or held.
  const leverBrass = trimBrass.clone(), leverRest = trimBrass.emissive.clone(), leverHot = new THREE.Color(0xf2a541);
  const lever = solid(new THREE.Mesh(none, leverBrass)); table.add(lever);
  const LV = { x: 0, kx: 0, kr: 0.98 };   // the arm's plane, the knob's middle along x, and the knob's reach from the axle
  let leverGlow = 0;
  // A soft pool under the stand, so it stands on the floor with or without a shadow map.
  const poolTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d'), r = g.createRadialGradient(128, 128, 20, 128, 128, 128);
    r.addColorStop(0, 'rgba(0,0,0,0.75)'); r.addColorStop(0.6, 'rgba(0,0,0,0.42)'); r.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = r; g.fillRect(0, 0, 256, 256);
    return new THREE.CanvasTexture(c);
  })();
  const poolMat = new THREE.MeshBasicMaterial({ color: 0xffffff, map: poolTex, transparent: true, depthWrite: false });
  const poolGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const pool = new THREE.Mesh(poolGeo, poolMat); pool.position.y = 0.004; stand.add(pool);

  const bedTex = { map: null, lines: null };
  let layoutKey = '';
  function layout() {
    const W = { w: lab.w, h: lab.h }, key = `${W.w}x${W.h}`;
    if (key === layoutKey) return;
    layoutKey = key;
    const P = lab.plane3(), hw = P.hw, hh = P.hh, w = 2 * hw, h = 2 * hh, wi = w + 2 * LINER, hi = h + 2 * LINER;
    for (const m of [woodMesh, trimMesh, capMesh, steelMesh, bed, standSteel, standBrass, lever]) if (m.geometry !== none) m.geometry.dispose();
    if (bedTex.map) { bedTex.map.dispose(); bedTex.lines.dispose(); }
    Object.assign(bedTex, paintBed(E.renderer, W));
    bedMat.map = bedTex.map; bedMat.emissiveMap = bedTex.lines; bedMat.needsUpdate = true;
    bed.geometry = new THREE.PlaneGeometry(w, h).rotateX(-Math.PI / 2);

    const top = mitreGrain(rail(wi, hi, RAIL, -0.02, TOP, CORNER, 0.036), wi, hi), skirt = mitreGrain(rail(wi, hi, RAIL + STEP, -SKIRT, 0.03, CORNER, 0.04), wi, hi);
    woodMesh.geometry = bake([[top, frameAt(-0.02, TOP)], [skirt, frameAt(-SKIRT, 0.03)]]);
    top.dispose(); skirt.dispose();

    const Rc = CORNER + RAIL + STEP + 0.014, cx = wi / 2 - CORNER, cz = hi / 2 - CORNER, Xp = hw + OUT, Xt = Xp + 0.34;
    const cap = new THREE.ExtrudeGeometry(capShape(Rc, 0.3, 0.42), { depth: TOP + SKIRT + 0.012 - 0.03, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelOffset: -0.012, bevelSegments: 3, curveSegments: 20 });
    cap.translate(0, 0, -SKIRT);
    const inlay = rail(wi + 2 * RAIL * 0.46, hi + 2 * RAIL * 0.46, 0.04, TOP - 0.012, TOP + 0.002, CORNER + RAIL * 0.46, 0.002), head = screw(0.03);
    // Each trunnion runs out of a block let into the table's end: from behind the top rail's face out past the
    // skirt's, flush with the rail's top and centred on the axle. A plate on the skirt alone stood above the skirt in
    // front of the set-back rail, with a gap behind it, and the axle rose above the skirt's top.
    const BK = { back: Xp - 0.16, front: Xp + 0.04, half: TOP + 0.006 }, block = roundedBox(BK.front - BK.back, 2 * BK.half, 1, 0.02, 3);
    const trim = [[inlay, frameAt(TOP - 0.012, TOP + 0.002)]], caps = [];
    // The cap's shape lies in +x, +y, which lands on the table's +x, -z corner; each corner turns it about the normal.
    // The top rail covers the cap inside its own outer radius, CORNER + RAIL about the arc centre, so the cap's top
    // shows between there and its eased outer edge: the rivets run round the middle of that band, on the cap's top.
    const capTop = TOP - 0.006, band = (CORNER + RAIL + Rc - 0.012) / 2;
    for (const [sx, sz, a] of [[1, -1, 0], [1, 1, -Math.PI / 2], [-1, 1, Math.PI], [-1, -1, Math.PI / 2]]) {
      caps.push([cap, place(cx * sx, 0, cz * sz, 0, a, 0).multiply(place(0, 0, 0, -Math.PI / 2))]);
      for (const d of [15, 45, 75]) { const t = d * Math.PI / 180; trim.push([head, place(sx * (cx + band * Math.cos(t)), capTop - 0.001, sz * (cz + band * Math.sin(t)))]); }
    }
    for (const s of [-1, 1]) {
      caps.push([block, place(s * (BK.back + BK.front) / 2, 0, 0)]);
      for (const [y, z] of [[-0.11, -0.38], [0.11, -0.38], [-0.11, 0.38], [0.11, 0.38]]) trim.push([head, place(s * (BK.front - 0.001), y, z, 0, 0, -s * Math.PI / 2)]);
    }

    const liner = rail(w, h, LINER, -0.03, LINER_TOP, 0.014, 0.008), pan = slab(w + 2 * (OUT - 0.08), h + 2 * (OUT - 0.08), OUT - 0.08 - LINER + CORNER, 0.1, 0.02);
    const ribX = roundedBox(w + 2 * OUT - 0.5, 0.12, 0.14, 0.03, 2), ribZ = roundedBox(0.14, 0.12, h + 2 * OUT - 0.5, 0.03, 2), boss = turned([[0.3, 0], [0.31, 0.02], [0.24, 0.05], [0.16, 0.08], [0.15, 0.2], [0.17, 0.22], [0.17, 0.27], [0.12, 0.29], [0, 0.29]], 28, 4);
    const axle = new THREE.CylinderGeometry(0.1, 0.1, 0.82, 28), dome = turned([[0.13, 0], [0.135, 0.03], [0.11, 0.07], [0.06, 0.1], [0, 0.11]], 28, 5);
    // The pan sits 0.08 inside the skirt all round: its corners are arcs about the same centres as the brass caps',
    // so none of it reaches out from under a cap; square, they stood 0.1 proud of each cap's curve.
    const steel = [[liner, frameAt(-0.03, LINER_TOP)], [pan, place(0, -SKIRT - 0.03, 0)]];
    for (const z of [-0.5, 0, 0.5]) steel.push([ribX, place(0, -SKIRT - 0.13, z * h * 0.92)]);
    for (const x of [-0.5, -0.25, 0.25, 0.5]) steel.push([ribZ, place(x * w * 0.96, -SKIRT - 0.13, 0)]);
    trim.push([boss, place(0, -SKIRT - 0.08, 0, Math.PI)]);
    for (const s of [-1, 1]) { steel.push([axle, place(s * (Xp + 0.4), 0, 0, 0, 0, Math.PI / 2)]); trim.push([dome, place(s * (Xt + 0.42), 0, 0, 0, 0, -s * Math.PI / 2)]); }
    steelMesh.geometry = bake(steel); trimMesh.geometry = bake(trim); capMesh.geometry = bake(caps);
    for (const g of [cap, inlay, head, block, liner, pan, ribX, ribZ, boss, axle, dome]) g.dispose();
    // The tilt lever on the right trunnion: a hub on the axle, an arm that reads the quadrant, and a knob to hold.
    const XL = Xt + 0.3, hub = turned([[0.1, 0], [0.13, 0.006], [0.14, 0.02], [0.14, 0.04], [0.13, 0.054], [0.1, 0.06]], 32, 4);
    const arm = roundedBox(0.026, 0.05, 1.02, 0.01, 2), knob = turned([[0.026, 0], [0.026, 0.05], [0.042, 0.075], [0.064, 0.115], [0.07, 0.16], [0.062, 0.205], [0.036, 0.232], [0, 0.24]], 28, 5);
    lever.geometry = bake([[hub, place(XL - 0.03, 0, 0, 0, 0, -Math.PI / 2)], [arm, place(XL, 0, 0.51)], [knob, place(XL + 0.012, 0, LV.kr, 0, 0, -Math.PI / 2)]]);
    for (const g of [hub, arm, knob]) g.dispose();
    LV.x = XL; LV.kx = XL + 0.012 + 0.14;

    // The stand: two end castings on foot beams, tied by two tubes, with a quadrant on the right bearing.
    const cast = trestle(H), beam = roundedBox(0.52, 0.2, 3.5, 0.05, 4), tube = new THREE.CylinderGeometry(0.085, 0.085, 2 * Xt, 24);
    const stud = new THREE.CylinderGeometry(0.042, 0.042, 0.16, 16), pad = turned([[0, 0], [0.17, 0], [0.18, 0.022], [0.15, 0.05], [0.06, 0.075], [0.046, 0.09]], 32, 5);
    const nut = new THREE.CylinderGeometry(0.085, 0.085, 0.036, 6), collar = turned([[0.09, 0], [0.11, 0.008], [0.115, 0.03], [0.115, 0.09], [0.11, 0.112], [0.09, 0.12]], 28, 4);
    const bush = turned([[0.11, 0], [0.2, 0.004], [0.22, 0.02], [0.22, 0.05], [0.2, 0.066], [0.11, 0.07]], 32, 4), flange = turned([[0.16, 0], [0.33, 0.004], [0.345, 0.02], [0.345, 0.05], [0.33, 0.066], [0.16, 0.07]], 40, 4);
    const standBolt = screw(0.03), sector = new THREE.Shape(), tick = roundedBox(0.01, 0.012, 0.09, 0.003, 1), ticks = [];
    sector.absarc(0, 0, 0.84, -0.86, 0.1, false); sector.absarc(0, 0, 0.42, 0.1, -0.86, true);
    const plateQ = new THREE.ExtrudeGeometry(sector, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelOffset: -0.008, bevelSegments: 2, curveSegments: 24 }).rotateY(-Math.PI / 2);
    const standS = [], standB = [];
    // Each bearing's flanges and bushes face away from its casting, the left one's mirrored: turned the same way on
    // both sides, the left bearing's sank into its casting with its bolt heads.
    for (const s of [-1, 1]) {
      standS.push([cast, place(s * Xt, 0, 0)], [beam, place(s * Xt, 0.22, 0)], [flange, place(s * (Xt + 0.14), H, 0, 0, 0, -s * Math.PI / 2)], [flange, place(s * (Xt - 0.14), H, 0, 0, 0, s * Math.PI / 2)]);
      standB.push([bush, place(s * (Xt + 0.19), H, 0, 0, 0, -s * Math.PI / 2)], [bush, place(s * (Xt - 0.19), H, 0, 0, 0, s * Math.PI / 2)]);
      for (const z of [-1.5, 1.5]) { standS.push([pad, place(s * Xt, 0, z)], [stud, place(s * Xt, 0.09, z)]); standB.push([nut, place(s * Xt, 0.092, z)]); }
      for (let k = 0; k < 6; k++) { const a = (k + 0.5) * Math.PI / 3; standB.push([standBolt, place(s * (Xt + 0.21), H + 0.265 * Math.sin(a), 0.265 * Math.cos(a), 0, 0, -s * Math.PI / 2)]); }
    }
    // The two tubes tie the castings where each casting's solid band is widest for its height, measured off trestle():
    // at 1.25 the band holds a circle of 0.135 about |z| 0.435, so a collar of 0.115 sits wholly on the casting's face.
    // Lower down the band narrows, and at 0.98 a collar of 0.14 hung past its outer edge and over the window.
    for (const z of [-BAR.z, BAR.z]) { standS.push([tube, place(0, BAR.y, z, 0, 0, Math.PI / 2)]); for (const s of [-1, 1]) standB.push([collar, place(s * (Xt - 0.11), BAR.y, z, 0, 0, s * Math.PI / 2)]); }
    standB.push([plateQ, place(Xt + 0.27, H, 0)]);
    // Degrees of tilt, from level down to 45, read by the needle on the axle.
    for (let d = 0; d <= 45; d += 5) { const a = d * Math.PI / 180, r = d % 15 === 0 ? 0.74 : 0.77; ticks.push([tick, place(Xt + 0.274, H - Math.sin(a) * r, Math.cos(a) * r, a, 0, 0, 1, 1, d % 15 === 0 ? 1.5 : 0.8)]); }
    for (const a of [0.2, 0.62]) standB.push([standBolt, place(Xt + 0.276, H - Math.sin(a) * 0.5, Math.cos(a) * 0.5, 0, 0, -Math.PI / 2)]);
    standSteel.geometry = bake([...standS, ...ticks]);
    standBrass.geometry = bake(standB);
    for (const g of [cast, beam, tube, stud, pad, nut, collar, bush, flange, standBolt, plateQ, tick]) g.dispose();
    pool.scale.set(2 * Xt + 3.4, 1, 6.4);
  }

  /* ---------- balls ---------- */
  // A ball across a wrapped edge is drawn again at the opposite edge, so the instances can outnumber the balls.
  const U = { uMark: { value: 0 }, uClip: { value: new THREE.Vector2(1e6, 1e6) }, uTabInv: { value: new THREE.Matrix4() } }, IMG_CAP = 2 * COLL_CAP;
  const resin = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.3, metalness: 0, specularIntensity: 0.6, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 0.95 });
  shadeBall(resin, U); resin.customProgramCacheKey = () => 'collisions-resin';
  // Shadows keep the back faces whether or not the balls are drawn two-sided, so a ball never shades itself.
  resin.shadowSide = THREE.BackSide;
  const glow = new Float32Array(IMG_CAP), aGlow = new THREE.InstancedBufferAttribute(glow, 1).setUsage(THREE.DynamicDrawUsage);
  const spheres = new Map(), sphere = seg => {
    if (!spheres.has(seg)) { const g = new THREE.SphereGeometry(1, seg * 2, seg); g.setAttribute('aGlow', aGlow); spheres.set(seg, g); }
    return spheres.get(seg);
  };
  const balls = solid(new THREE.InstancedMesh(sphere(16), resin, IMG_CAP));
  balls.instanceMatrix.setUsage(THREE.DynamicDrawUsage); balls.frustumCulled = false; balls.count = 0;
  balls.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(IMG_CAP * 3), 3).setUsage(THREE.DynamicDrawUsage);
  // Their shadows are cut at a wrapped edge too, or a ball's hidden half would still shade the rail.
  const ballDepth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  ballDepth.onBeforeCompile = sh => clipBall(sh, U); ballDepth.customProgramCacheKey = () => 'collisions-ball-depth';
  balls.customDepthMaterial = ballDepth;
  table.add(balls);

  const brassBall = M.brass().clone(); brassBall.color.set(0xe0b463); brassBall.roughness = 0.17; brassBall.clearcoat = 0.7; brassBall.clearcoatRoughness = 0.05; brassBall.envMapIntensity = 1.5;
  shadeBall(brassBall, U); brassBall.customProgramCacheKey = () => 'collisions-brass'; brassBall.shadowSide = THREE.BackSide;
  // The tracer, finer and brass: up to four instances, itself and its copies across wrapped edges at a corner.
  const heroGeo = new THREE.SphereGeometry(1, 72, 48);
  heroGeo.setAttribute('aGlow', new THREE.InstancedBufferAttribute(new Float32Array(4), 1));
  const hero = solid(new THREE.InstancedMesh(heroGeo, brassBall, 4)); hero.count = 0; hero.frustumCulled = false; hero.customDepthMaterial = ballDepth;
  hero.instanceMatrix.setUsage(THREE.DynamicDrawUsage); table.add(hero);

  /* Contact decals: dark at the touch point, with the ball's colour bouncing off the bed around it. */
  const decalMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, toneMapped: false,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    uniforms: { uBleed: { value: 0 } },
    vertexShader: 'varying vec2 vQ; varying vec3 vC; void main(){ vQ = uv * 2.0 - 1.0; vC = instanceColor; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vQ; varying vec3 vC; uniform float uBleed;
      void main(){
        float d = length(vQ), f = 1.0 - smoothstep(0.72, 1.0, d);
        float a = (0.72 * exp(-d * d * 16.0) + 0.5 * exp(-d * d * 4.5)) * f;
        vec3 c = vC * uBleed * exp(-pow((d - 0.42) * 4.2, 2.0)) * f;
        gl_FragColor = vec4(c, min(a, 0.92));
        #include <colorspace_fragment>
      }`,
  });
  const decalGeo = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
  const decals = new THREE.InstancedMesh(decalGeo, decalMat, IMG_CAP);
  decals.instanceMatrix.setUsage(THREE.DynamicDrawUsage); decals.frustumCulled = false; decals.count = 0; decals.renderOrder = 1;
  decals.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(IMG_CAP * 3), 3).setUsage(THREE.DynamicDrawUsage);
  table.add(decals);

  /* The bed's reflection of the balls: each ball mirrored in the bed, then slid along the view ray onto it, so it
     lands exactly where a mirror would show it, tilted or not, and takes its depth from the bed. */
  const ghostMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, toneMapped: false, side: THREE.BackSide, blending: THREE.AdditiveBlending,
    uniforms: { uEye: { value: new THREE.Vector3() }, uGain: { value: 2.4 }, uClip: U.uClip },
    vertexShader: `uniform vec3 uEye; varying vec3 vC, vV, vP; varying float vH;
      void main(){
        vec4 p = instanceMatrix * vec4(position, 1.0); vP = p.xyz;
        vec3 m = vec3(p.x, -p.y, p.z), q = uEye + (m - uEye) * (uEye.y - 0.002) / (uEye.y - m.y);
        vC = instanceColor; vV = uEye - q; vH = p.y / length(instanceMatrix[0].xyz);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(q, 1.0);
      }`,
    fragmentShader: `uniform float uGain; uniform vec2 uClip; varying vec3 vC, vV, vP; varying float vH;
      void main(){
        // The reflection of a ball's half past a wrapped edge is cut with the ball.
        if (abs(vP.x) > uClip.x || abs(vP.z) > uClip.y) discard;
        float F = 0.05 + 0.95 * pow(1.0 - clamp(normalize(vV).y, 0.0, 1.0), 4.0);
        gl_FragColor = vec4(vC * min(0.3, uGain * F) * pow(smoothstep(1.7, 0.1, vH), 1.6), 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const ghosts = new THREE.InstancedMesh(sphere(10), ghostMat, 1);
  ghosts.instanceMatrix = balls.instanceMatrix; ghosts.instanceColor = balls.instanceColor;
  const heroGhost = new THREE.InstancedMesh(sphere(16), ghostMat, 4); heroGhost.count = 0;
  heroGhost.instanceMatrix = hero.instanceMatrix; heroGhost.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(12), 3);
  for (const g of [ghosts, heroGhost]) { g.frustumCulled = false; g.renderOrder = 0.5; table.add(g); }
  const eye = new THREE.Vector3();

  /* A wall hit shows as a glint on the steel liner, sized by the speed the ball took off the wall. */
  const glintMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 vQ; varying vec3 vC; void main(){ vQ = uv * 2.0 - 1.0; vC = instanceColor; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vQ; varying vec3 vC;
      void main(){
        float f = exp(-dot(vQ, vQ) * 5.0) - exp(-5.0);
        gl_FragColor = vec4(vC * max(f, 0.0), 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const glints = new THREE.InstancedMesh(decalGeo, glintMat, GLINTS);
  glints.instanceMatrix.setUsage(THREE.DynamicDrawUsage); glints.frustumCulled = false; glints.count = 0; glints.renderOrder = 2;
  glints.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(GLINTS * 3), 3).setUsage(THREE.DynamicDrawUsage);
  table.add(glints);
  const spark = new Float32Array(GLINTS * 5);    // x, z, x reach, z reach, life
  let sparkAt = 0, simT = 0;
  const emit = (x, z, along, p) => {
    const o = sparkAt * 5, L = 0.1 + 0.2 * p, W = 0.05;
    spark[o] = x; spark[o + 1] = z; spark[o + 2] = along ? L : W; spark[o + 3] = along ? W : L; spark[o + 4] = 0.35 + 0.65 * p;
    sparkAt = (sparkAt + 1) % GLINTS;
  };
  function syncGlints(P, dt) {
    const n = lab.n, X = lab.x, Y = lab.y, R = lab.r, VX = lab.vx, VY = lab.vy, k = P.k, w = lab.w, h = lab.h, step = lab.t - simT, F = lab.fence(), fx = F ? (F.x - P.cx) * k : 0;
    simT = lab.t;
    if (!reduceMotion && step > 0 && step < 0.2) {
      let vs = 0;
      for (let i = 0; i < n; i++) vs += VX[i] * VX[i] + VY[i] * VY[i];
      const ref = 2.2 * Math.sqrt(vs / Math.max(1, n)) || 1, floor = Math.max(30, ref * 0.2), hw = P.hw + LINER / 2, hh = P.hh + LINER / 2;
      const wx = lab.wrapX(), wy = lab.wrapY();
      for (let i = 0; i < n; i++) {
        const r = R[i], vx = VX[i], vy = VY[i], x = (X[i] - P.cx) * k, z = (Y[i] - P.cy) * k;
        // Moving off a wall it could have reached since the last frame: the bounce itself is not recorded. A wrapped
        // edge has no wall, and a ball just in through it is moving away from it.
        if (!wx && vx > floor && X[i] - r < vx * step) emit(-hw, z, false, Math.min(1, vx / ref));
        else if (!wx && -vx > floor && w - X[i] - r < -vx * step) emit(hw, z, false, Math.min(1, -vx / ref));
        if (!wy && vy > floor && Y[i] - r < vy * step) emit(x, -hh, true, Math.min(1, vy / ref));
        else if (!wy && -vy > floor && h - Y[i] - r < -vy * step) emit(x, hh, true, Math.min(1, -vy / ref));
        // Off the divider's rail, or off the demon's door when it turned the ball away.
        if (F) {
          const dx = X[i] - F.x;
          if (Y[i] > F.y1 && Y[i] < F.y2 && !(F.demon && lab.gate[i] === 2)) continue;
          if (dx > 0 && vx > floor && dx - r - DIV_T < vx * step) emit(fx + DIV_T * k, z, false, Math.min(1, vx / ref));
          else if (dx < 0 && -vx > floor && -dx - r - DIV_T < -vx * step) emit(fx - DIV_T * k, z, false, Math.min(1, -vx / ref));
        }
      }
    }
    const m = glints.instanceMatrix.array, c = glints.instanceColor.array;
    let live = 0;
    for (let g = 0; g < GLINTS; g++) {
      const o = g * 5;
      if (spark[o + 4] <= 0) continue;
      spark[o + 4] = Math.max(0, spark[o + 4] - dt / GLINT_LIFE);
      const a = spark[o + 4], b = a * a * 1.1, q = live * 16;
      m[q] = spark[o + 2]; m[q + 5] = 1; m[q + 10] = spark[o + 3]; m[q + 12] = spark[o]; m[q + 13] = LINER_TOP + 0.002; m[q + 14] = spark[o + 1]; m[q + 15] = 1;
      c[live * 3] = b; c[live * 3 + 1] = b * 0.82; c[live * 3 + 2] = b * 0.55;
      live++;
    }
    // The heat and cool brushes warm or chill the bed under them while they are held.
    const B = lab.brush, tool = lab.p.tool;
    if (B && (tool === 'heat' || tool === 'cool') && live < GLINTS) {
      const q = live * 16, s = 92 * k;
      m[q] = s; m[q + 5] = 1; m[q + 10] = s; m[q + 12] = (B.x - P.cx) * k; m[q + 13] = 0.006; m[q + 14] = (B.y - P.cy) * k; m[q + 15] = 1;
      if (tool === 'heat') { c[live * 3] = 0.34; c[live * 3 + 1] = 0.15; c[live * 3 + 2] = 0.03; } else { c[live * 3] = 0.05; c[live * 3 + 1] = 0.2; c[live * 3 + 2] = 0.27; }
      live++;
    }
    glints.count = live;
    flag(glints.instanceMatrix, live * 16); flag(glints.instanceColor, live * 3);
  }

  const trail = createRibbons(TRAIL_POINTS, { width: 1.7 }); trail.mesh.renderOrder = 2; table.add(trail.mesh);

  /* ---------- the seams ---------- */
  /* A wrapped edge is open: a curtain of faint light stands on it, brightest at the bed and fading upward, and the
     balls pass into it and out of the curtain at the opposite edge, cut where they cross (clipBall). */
  const seamMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 vQ; void main(){ vQ = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vQ;
      void main(){
        float a = (0.5 * exp(-vQ.y * 9.0) + 0.16 * exp(-vQ.y * 2.4)) * smoothstep(0.0, 0.03, min(vQ.x, 1.0 - vQ.x));
        gl_FragColor = vec4(vec3(0.3, 0.74, 0.84) * a, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const seamGeo = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
  const seams = [0, 1, 2, 3].map(() => { const m = new THREE.Mesh(seamGeo, seamMat); m.visible = false; m.renderOrder = 3; table.add(m); return m; });
  function syncSeams(P) {
    const wx = lab.wrapX(), wy = lab.wrapY();
    for (let s = 0; s < 4; s++) {
      const m = seams[s], across = s < 2, sg = s % 2 ? 1 : -1;
      m.visible = across ? wx : wy;
      if (!m.visible) continue;
      // Just inside the liner, so the curtain lies on the steel's face rather than in it.
      if (across) { m.position.set(sg * (P.hw - 0.002), 0, 0); m.rotation.set(0, Math.PI / 2, 0); m.scale.set(2 * P.hh, SEAM_H, 1); }
      else { m.position.set(0, 0, sg * (P.hh - 0.002)); m.rotation.set(0, 0, 0); m.scale.set(2 * P.hw, SEAM_H, 1); }
    }
  }

  /* ---------- the divider ---------- */
  // Two lengths of blackened rail across the bed, brass posts at the opening's ends, and for the demon a lintel and a
  // brass door that lifts like a guillotine while a ball it chose goes through. Unit pieces, scaled to the lab's
  // divider every frame, so the opening can be widened or closed live.
  const unitBox = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), unitPost = new THREE.CylinderGeometry(1, 1, 1, 20).translate(0, 0.5, 0);
  const doorBrass = trimBrass.clone(); doorBrass.emissive.set(0xf2a541); doorBrass.emissiveIntensity = 0;
  const railA = solid(new THREE.Mesh(unitBox, blacked)), railB = solid(new THREE.Mesh(unitBox, blacked));
  const postA = solid(new THREE.Mesh(unitPost, trimBrass)), postB = solid(new THREE.Mesh(unitPost, trimBrass));
  const lintel = solid(new THREE.Mesh(unitBox, trimBrass)), door = solid(new THREE.Mesh(unitBox, doorBrass));
  const fenceParts = [railA, railB, postA, postB, lintel, door];
  for (const m of fenceParts) { m.visible = false; table.add(m); }
  let lift = 0;
  /* A box from z0 to z1 along the sim's y, w wide, from y0 up h tall, centred on x. */
  const span = (m, x, z0, z1, w, y0, h) => { m.visible = z1 - z0 > 1e-4; m.position.set(x, y0, (z0 + z1) / 2); m.scale.set(w, h, Math.max(1e-4, z1 - z0)); };
  function syncFence(P, dt) {
    const F = lab.fence();
    if (!F) { for (const m of fenceParts) m.visible = false; return; }
    const k = P.k, x = (F.x - P.cx) * k, t = DIV_T * k, z1 = (F.y1 - P.cy) * k, z2 = (F.y2 - P.cy) * k;
    span(railA, x, -P.hh, z1, 2 * t, 0, FENCE_H); span(railB, x, z2, P.hh, 2 * t, 0, FENCE_H);
    const ph = F.demon ? POST_H : FENCE_H * 1.12;
    for (const [m, z] of [[postA, z1], [postB, z2]]) { m.visible = true; m.position.set(x, 0, z); m.scale.set(t * 1.15, ph, t * 1.15); }
    // The door is up while a ball the demon let through is passing, and drops behind it.
    const want = F.demon && lab.gateT >= 0 && lab.t - lab.gateT < DOOR_HOLD ? 1 : 0;
    lift = reduceMotion ? want : lift + (want - lift) * (1 - Math.exp(-dt * (want > lift ? 40 : 14)));
    if (F.demon) {
      span(lintel, x, z1, z2, 2.2 * t, ph - 0.2 * FENCE_H, 0.2 * FENCE_H);
      span(door, x, z1 + t, z2 - t, 1.3 * t, lift * (ph - 1.2 * FENCE_H), FENCE_H);
      doorBrass.emissiveIntensity = 0.12 + 0.9 * lift;
    } else lintel.visible = door.visible = false;
  }

  /* The lab's 24 heat bins as linear colours, and the bins themselves: draw() is not called here, so nothing it writes can be read. */
  const BINS = COLL_RGB.length, rampL = new Float32Array(BINS * 3), c0 = new THREE.Color();
  COLL_RGB.forEach((c, i) => { c0.setRGB(c[0] / 255, c[1] / 255, c[2] / 255, THREE.SRGBColorSpace); rampL[i * 3] = c0.r; rampL[i * 3 + 1] = c0.g; rampL[i * 3 + 2] = c0.b; });
  const heroL = c0.setRGB(242 / 255, 165 / 255, 65 / 255, THREE.SRGBColorSpace).toArray([]);
  const sideL = SIDE_RGB.map(c => c0.setRGB(c[0] / 255, c[1] / 255, c[2] / 255, THREE.SRGBColorSpace).toArray([]));
  /* Rolling: each ball's orientation, turned by the ground it has covered since the last frame as a ball rolls without
     slipping, and about the vertical by the lab's own spin. Cosmetic: the sim's discs slide on air. Kept by slot, and
     by uid, so a ball moved into a removed one's slot keeps its own turn. */
  const quat = new Float32Array(COLL_CAP * 4), was = new Float64Array(COLL_CAP * 3), wasUid = new Int32Array(COLL_CAP).fill(-1);
  let wasN = 0;
  const turn = (o, x, y, z) => {
    const th = Math.sqrt(x * x + y * y + z * z);
    if (th < 1e-7) return;
    const s = Math.sin(th / 2) / th, ax = x * s, ay = y * s, az = z * s, aw = Math.cos(th / 2), bx = quat[o], by = quat[o + 1], bz = quat[o + 2], bw = quat[o + 3];
    const qx = aw * bx + ax * bw + ay * bz - az * by, qy = aw * by - ax * bz + ay * bw + az * bx, qz = aw * bz + ax * by - ay * bx + az * bw, qw = aw * bw - ax * bx - ay * by - az * bz;
    const m = 1 / Math.sqrt(qx * qx + qy * qy + qz * qz + qw * qw);
    quat[o] = qx * m; quat[o + 1] = qy * m; quat[o + 2] = qz * m; quat[o + 3] = qw * m;
  };
  function roll(i, X, Y, A) {
    const u = lab.uid[i], q = i * 4, w = i * 3;
    if (wasUid[i] !== u) {
      let j = -1;
      for (let s = lab.n; s < wasN; s++) if (wasUid[s] === u) { j = s; break; }
      if (j >= 0) { quat.copyWithin(q, j * 4, j * 4 + 4); was.copyWithin(w, j * 3, j * 3 + 3); }
      else {
        // Shoemake's uniform random turn, so the spots never line up ball to ball.
        const a = Math.random(), b = Math.random() * 2 * Math.PI, c = Math.random() * 2 * Math.PI, p = Math.sqrt(1 - a), r = Math.sqrt(a);
        quat[q] = p * Math.sin(b); quat[q + 1] = p * Math.cos(b); quat[q + 2] = r * Math.sin(c); quat[q + 3] = r * Math.cos(c);
        was[w] = X[i]; was[w + 1] = Y[i]; was[w + 2] = A[i];
      }
      wasUid[i] = u;
    }
    const ir = 1 / lab.r[i], dx = X[i] - was[w], dz = Y[i] - was[w + 1], da = A[i] - was[w + 2];
    was[w] = X[i]; was[w + 1] = Y[i]; was[w + 2] = A[i];
    // Rolling on the bed (y up): ω × (r ŷ) = v, so the axis is (v_z, 0, -v_x) / r; the 2D spin turns about -y.
    turn(q, dz * ir, -da, -dx * ir);
  }
  let seg = 0, reflective = false;
  const IMG = new Float64Array(8);
  function pickDetail(n, rmax) {
    const want = (rmax * 0.6 + 7.5) * (0.4 + 0.75 * E.tier.detail), cap = Math.sqrt(300000 * E.tier.detail / Math.max(40, n) / 4);
    let s = LOD[0];
    for (const v of LOD) if (v <= Math.min(want, cap)) s = v;
    // The reflection is a faint tint under a rough bed, so a coarser sphere serves it: 8 rings at most, about half the vertices of 12.
    if (s !== seg) { seg = s; balls.geometry = sphere(s); ghosts.geometry = sphere(Math.min(s, 8)); }
  }
  function syncBalls(P) {
    const n = lab.n, X = lab.x, Y = lab.y, R = lab.r, VX = lab.vx, VY = lab.vy, OM = lab.om, A = lab.ang, tr = lab.tracer, mode = lab.p.colorBy, k = P.k, cx = P.cx, cy = P.cy;
    let rmin = Infinity, rmax = 0, rtop = 1, v2 = 0, s2 = 0, ke = 0;
    for (let i = 0; i < n; i++) {
      const r = R[i], sp = VX[i] * VX[i] + VY[i] * VY[i];
      if (r < rmin) rmin = r;
      if (r > rmax) rmax = r;
      if (i !== tr && r > rtop) rtop = r;
      v2 += sp; s2 += (OM[i] * r) ** 2; ke += r * r * sp;
    }
    pickDetail(n, rtop);
    const vref = 2.2 * Math.sqrt(v2 / Math.max(1, n)) || 1, sref = 2.2 * Math.sqrt(s2 / Math.max(1, n)) || 1, eref = 5 * ke / Math.max(1, n) || 1;
    U.uMark.value = lab.p.mu > 0 || s2 / Math.max(1, n) > 4 ? 1 : 0;
    const mb = balls.instanceMatrix.array, cb = balls.instanceColor.array, md = decals.instanceMatrix.array, cd = decals.instanceColor.array, mh = hero.instanceMatrix.array;
    // Each ball's images: itself, and with wrapped edges a copy across each edge it overlaps (offsets in the lab's px).
    const wx = lab.wrapX(), wy = lab.wrapY(), W = lab.w, H = lab.h;
    let c = 0, e = 0, h = 0;
    for (let i = 0; i < n; i++) {
      const r = R[i] * k, x = (X[i] - cx) * k, z = (Y[i] - cy) * k, sp = Math.hypot(VX[i], VY[i]);
      const t = mode === 'speed' ? sp / vref : mode === 'spin' ? Math.abs(OM[i] * R[i]) / sref : (rmax > rmin ? (R[i] - rmin) / (rmax - rmin) : 0.5);
      const b = Math.min(BINS - 1, (t * BINS) | 0) * 3, hot = i === tr, sc = mode === 'side' ? sideL[lab.kind[i]] : null;
      const cr = hot ? heroL[0] : sc ? sc[0] : rampL[b], cg = hot ? heroL[1] : sc ? sc[1] : rampL[b + 1], cl = hot ? heroL[2] : sc ? sc[2] : rampL[b + 2];
      const ox = wx ? (X[i] < R[i] ? W : X[i] > W - R[i] ? -W : 0) : 0, oy = wy ? (Y[i] < R[i] ? H : Y[i] > H - R[i] ? -H : 0) : 0;
      let m = 2; IMG[0] = 0; IMG[1] = 0;
      if (ox) { IMG[m++] = ox * k; IMG[m++] = 0; }
      if (oy) { IMG[m++] = 0; IMG[m++] = oy * k; }
      if (ox && oy) { IMG[m++] = ox * k; IMG[m++] = oy * k; }
      roll(i, X, Y, A);
      const qi = i * 4, a = quat[qi], bq = quat[qi + 1], cq = quat[qi + 2], d = quat[qi + 3];
      const a2 = a + a, b2 = bq + bq, c2 = cq + cq, aa = a * a2, ab = a * b2, ac = a * c2, bb = bq * b2, bc = bq * c2, cc = cq * c2, da = d * a2, db = d * b2, dc = d * c2;
      const gl = Math.min(1, R[i] * R[i] * sp * sp / eref) * 0.32, s = r * DECAL_REACH;
      for (let g = 0; g < m; g += 2) {
        const ix = x + IMG[g], iz = z + IMG[g + 1];
        if (e < IMG_CAP) {
          const q = e * 16;
          md[q] = s; md[q + 5] = 1; md[q + 10] = s; md[q + 12] = ix - 0.1 * r; md[q + 13] = 0.004; md[q + 14] = iz + 0.06 * r; md[q + 15] = 1;
          cd[e * 3] = cr; cd[e * 3 + 1] = cg; cd[e * 3 + 2] = cl; e++;
        }
        let M = mb, o = c * 16;
        if (hot) { M = mh; o = h * 16; h++; } else if (c >= IMG_CAP) continue; else { cb[c * 3] = cr; cb[c * 3 + 1] = cg; cb[c * 3 + 2] = cl; glow[c] = gl; c++; }
        M[o] = (1 - bb - cc) * r; M[o + 1] = (ab + dc) * r; M[o + 2] = (ac - db) * r; M[o + 3] = 0;
        M[o + 4] = (ab - dc) * r; M[o + 5] = (1 - aa - cc) * r; M[o + 6] = (bc + da) * r; M[o + 7] = 0;
        M[o + 8] = (ac + db) * r; M[o + 9] = (bc - da) * r; M[o + 10] = (1 - aa - bb) * r; M[o + 11] = 0; M[o + 12] = ix; M[o + 13] = r; M[o + 14] = iz; M[o + 15] = 1;
      }
    }
    wasN = n;
    balls.count = ghosts.count = c; decals.count = e; hero.count = heroGhost.count = h;
    if (h) { flag(hero.instanceMatrix, h * 16); for (let g = 0; g < h; g++) heroGhost.instanceColor.array.set(heroL, g * 3); heroGhost.instanceColor.needsUpdate = true; }
    flag(balls.instanceMatrix, c * 16); flag(balls.instanceColor, c * 3); flag(aGlow, c); flag(decals.instanceMatrix, e * 16); flag(decals.instanceColor, e * 3);
  }
  function syncTrail(view, P) {
    trail.setResolution(view.w * view.pr, view.h * view.pr); trail.begin();
    const tn = lab.tn, T = lab.trail, k = P.k, W = lab.w / 2, H = lab.h / 2;
    if (lab.tracer >= 0 && tn > 1) {
      // A new strip wherever the tracer went out through a wrapped edge and came back in at the other.
      let lx = NaN, ly = NaN;
      const at = (x, y, a, wd) => {
        if (Math.abs(x - lx) > W || Math.abs(y - ly) > H) trail.strip();
        trail.point((x - P.cx) * k, 0.012, (y - P.cy) * k, 1.1, 0.62, 0.2, a, wd); lx = x; ly = y;
      };
      for (let c = 0; c < tn; c++) {
        const i = (lab.th - tn + c + 900) % 900, f = c / (tn - 1);
        at(T[i * 2], T[i * 2 + 1], 0.2 + 0.65 * f * f, 0.7 + 0.8 * f);
      }
      at(lab.x[lab.tracer], lab.y[lab.tracer], 0.85, 1.5);
      trail.strip();
    }
    trail.end();
  }

  /* ---------- the lever, for the lab's pointer ---------- */
  // The lab drags the lever through these (labs/collisions.js grip3): whether a stage point takes hold of it, the
  // tilt that would bring its knob nearest a stage point, and where the knob is on the stage now. They read the camera
  // of the last frame drawn, which is the one the pointer sees.
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), kp = new THREE.Vector3(), kq = new THREE.Vector3(), grip = new THREE.Sphere();
  const blockers = [woodMesh, trimMesh, capMesh, steelMesh, standSteel, standBrass];
  let cam = null, vw = 1, vh = 1;
  const onStage = v => { kq.copy(v).project(cam); return kq.z < 1 ? { x: (kq.x + 1) / 2 * vw, y: (1 - kq.y) / 2 * vh } : null; };
  // The knob's middle in the scene, with the table turned to angle a about the trunnions.
  const knobAt = a => kp.set(LV.kx, -LV.kr * Math.sin(a), LV.kr * Math.cos(a)).add(table.position);
  lab.lever3 = {
    hit(s, reach) {
      if (!cam || !layoutKey) return false;
      ndc.set(s.x / vw * 2 - 1, 1 - s.y / vh * 2); ray.setFromCamera(ndc, cam);
      // Struck by the ray: the knob, or the arm out past the hub. Else near enough the knob on the stage, which from
      // far off is only a few pixels across; then the ray is aimed at the knob itself to see whether it shows.
      let t = Infinity;
      for (const [r, f, x] of [[0.13, 1, LV.kx], [0.08, 0.8, LV.x], [0.08, 0.62, LV.x], [0.08, 0.44, LV.x]]) {
        grip.center.set(x, 0, LV.kr * f); table.localToWorld(grip.center); grip.radius = r;
        if (ray.ray.intersectSphere(grip, kq)) t = Math.min(t, kq.distanceTo(ray.ray.origin));
      }
      if (t === Infinity) {
        const q = onStage(knobAt(table.rotation.x));
        if (!q || Math.hypot(q.x - s.x, q.y - s.y) > reach) return false;
        t = kp.distanceTo(ray.ray.origin); ray.ray.direction.copy(kp).sub(ray.ray.origin).normalize();
      }
      // Behind the table or the stand from here: not there to take.
      ray.near = 0; ray.far = Math.max(0, t - 0.04);
      const hidden = ray.intersectObjects(blockers, false).length > 0;
      ray.far = Infinity;
      return !hidden;
    },
    angle(s) {
      if (!cam) return table.rotation.x;
      let best = Infinity, at = table.rotation.x, prev = null, pa = 0;
      for (let d = -14; d <= 64; d += 2) {
        const a = d * Math.PI / 180, q = onStage(knobAt(a));
        if (q && prev) {
          const ex = q.x - prev.x, ey = q.y - prev.y, f = Math.max(0, Math.min(1, ((s.x - prev.x) * ex + (s.y - prev.y) * ey) / (ex * ex + ey * ey || 1)));
          const dx = prev.x + ex * f - s.x, dy = prev.y + ey * f - s.y;
          if (dx * dx + dy * dy < best) { best = dx * dx + dy * dy; at = pa + (a - pa) * f; }
        }
        prev = q; pa = a;
      }
      return at;
    },
    knob() { return cam && layoutKey ? onStage(knobAt(table.rotation.x)) : null; },
  };
  const lever3 = lab.lever3;
  // Under the table nothing on the bed can be seen in the floor's mirror, so the mirror pass leaves it all out: with
  // a crowded table it was redrawing every ball, decal and reflection a second time for nothing.
  if (studio.floor) studio.floor.hide.push(balls, hero, decals, ghosts, heroGhost, glints, trail.mesh, ...fenceParts, ...seams);

  return {
    scene, studio, exposure: 1, bloom: { strength: 0.12, radius: 0.5, threshold: 1 },
    sync(l, view) {
      lab.ease3(view.dt);
      layout();
      const P = lab.plane3();
      table.position.set(P.o[0], P.o[1], P.o[2]); table.rotation.x = P.a; table.updateMatrixWorld();
      cam = view.camera; vw = view.w; vh = view.h;
      eye.copy(view.camera.position); table.worldToLocal(eye); ghostMat.uniforms.uEye.value.copy(eye);
      // The bores read the lab's pixels and where the lamp stands, in the table's own frame.
      bedU.uLabK.value = P.k; bedU.uLabC.value.set(P.cx, P.cy); table.worldToLocal(studio.key.getWorldPosition(bedU.uKeyL.value));
      ghosts.visible = heroGhost.visible = reflective && eye.y > 0.05;
      // A wrapped edge cuts the balls at the bed's edge; a bouncing one never needs to.
      U.uTabInv.value.copy(table.matrixWorld).invert(); U.uClip.value.set(lab.wrapX() ? P.hw : 1e6, lab.wrapY() ? P.hh : 1e6);
      // Two-sided only while an edge wraps, so a bouncing table pays nothing for the cut balls' faces.
      const side = lab.wrapX() || lab.wrapY() ? THREE.DoubleSide : THREE.FrontSide;
      if (resin.side !== side) { resin.side = brassBall.side = side; resin.needsUpdate = brassBall.needsUpdate = true; }
      const want = lab.lever ? 1 : lab.leverHot ? 0.6 : 0;
      leverGlow = reduceMotion ? want : leverGlow + (want - leverGlow) * (1 - Math.exp(-view.dt * 14));
      leverBrass.emissive.copy(leverRest).lerp(leverHot, leverGlow); leverBrass.emissiveIntensity = 0.32 + 0.4 * leverGlow;
      syncBalls(P); syncGlints(P, view.dt); syncTrail(view, P); syncFence(P, view.dt); syncSeams(P);
    },
    onTier(tier) { reflective = tier.reflect > 0; decalMat.uniforms.uBleed.value = reflective ? 0.22 : 0.14; },
    dispose() {
      if (lab.lever3 === lever3) { lab.lever3 = null; lab.leverHot = false; }
      studio.dispose(); fill.dispose(); trail.dispose(); resin.dispose(); leverBrass.dispose(); capBrass.dispose(); brassBall.dispose(); blacked.dispose(); bedMat.dispose(); walnut.dispose(); trimBrass.dispose(); decalMat.dispose(); glintMat.dispose(); ghostMat.dispose(); poolMat.dispose(); poolTex.dispose();
      for (const g of spheres.values()) g.dispose();
      for (const m of [woodMesh, trimMesh, capMesh, steelMesh, bed, standSteel, standBrass, lever]) if (m.geometry !== none) m.geometry.dispose();
      heroGeo.dispose(); decalGeo.dispose(); seamGeo.dispose(); seamMat.dispose(); ballDepth.dispose(); poolGeo.dispose(); none.dispose(); unitBox.dispose(); unitPost.dispose(); doorBrass.dispose();
      if (bedTex.map) { bedTex.map.dispose(); bedTex.lines.dispose(); }
      heroGhost.dispose(); hero.dispose(); balls.dispose(); decals.dispose(); glints.dispose();
    },
  };
}
