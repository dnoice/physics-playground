/*
✒ Metadata
    - Title: Chaos Scene (digiSpace Edition - v2.28)
    - File Name: chaos.js
    - Relative Path: js/render/world/scenes/chaos.js
    - Artifact Type: javascript
    - Version: 2.28.0
    - Date: 12/04/2026
    - Update: Friday, December 4, 2026
    - Author: Dennis 'dendogg' Smaltz
    - A.I. Acknowledgement: Anthropic - Claude Opus 5.5
    - Signature: ︻デ═─── ✦ ✦ ✦ | Aim Twice, Shoot Once!

✒ Changelog:
    - 2.28.0 (12/04/2026) [dendogg + Anthropic - Claude Opus 5.5] — The
      light gate as a photogate on the dial, its beam lit as the front
      pendulum passes and its head and post handed to the lab to drag; the
      Section view sets the dial beside the Poincaré section on the screen.
      The gate and its beam are named, light-gate and gate-beam, for the
      checks.
    - 2.15.0 (11/16/2026) [dendogg + Anthropic - Claude Opus 5.5] — The
      maker's plaque comes from the material shop, shared with the other labs,
      and the phase screen's texture is filtered at the tier's anisotropy.
    - 2.4.0 (11/10/2026) [dendogg + Anthropic - Claude Opus 5.5] — Follows the
      lab's three views: the dial alone, the dial beside the screen, or the
      screen beside the torus, which now stands on its own turned column with
      a faint lattice and the map's two seams, its glass toned down so it no
      longer glares.
    Earlier entries: see CHANGELOG.md

✒ Description:
    The chaos lab in the 3D mode: a slate dial in a brass bezel, standing in a
    cradle on a walnut base. The front pendulum is polished steel; the other
    copies are light, and their trails burn onto the dial. The Both view sets
    the lab's map beside the dial on a framed screen, and the Section view its
    Poincaré section; the Phase map view sets the screen beside a glass
    torus, on its own column, that shows what the wrapped square really is.

✒ Key Features:
    - Engraved dial painted once into a texture from the pendulum's reach.
    - Real-time shadows of the arms on the dial, under a tier-sized map.
    - Copies drawn as instanced light in the lab's own heat colours.
    - Phase screen painted from the lab's own drawing, aligned with the plane
      so picking needs no 3D code.
    - Torus with a lattice, its two seams and the copies' paths in one ribbon
      batch, thinned by tier.
    - The light gate as a photogate: an emitter in the dial, a detector head
      on an arm from a post, and a beam that flares as the front pendulum
      passes; its head and post are where the lab takes hold of it.

✒ Other Important Information:
    - Dependencies: three@0.187.0 from jsDelivr via the import map; WebGL 2
    - Compatible platforms: Evergreen browsers with ES modules, import maps
      and container queries (Chrome and Edge 105+, Firefox 110+, Safari
      16.4+)
---------
*/
import * as THREE from 'three';
import { canvasTexture } from '../materials.js';
import { createRibbons } from '../ribbons.js';
import { bolt, rodGeometry, rodMatrix, roundedBox, turned } from '../shapes.js';
import { createStudio } from '../studio.js';

const TAU = Math.PI * 2, MAX_COPIES = 60, TRAIL_POINTS = 26000, TORUS_POINTS = 9000, LATTICE_POINTS = 1000;
// The screen face spans the map plus room for its axes: FACE times its side, starting FACE_L left of and FACE_T above it.
const PLATE_PX = 1280, FACE = 1.24, FACE_L = 0.18, FACE_T = 0.08;

/* The dial face: stone with engraved rings and a degree scale. */
function paintDial(renderer, slate) {
  const S = 2048, c = document.createElement('canvas'), l = document.createElement('canvas'); c.width = c.height = l.width = l.height = S;
  const face = c.getContext('2d'), g = l.getContext('2d'), C = S / 2, R = C * 0.985;
  face.drawImage(slate.image, 0, 0, S, S);
  const wash = face.createRadialGradient(C, C, R * 0.1, C, C, R);
  wash.addColorStop(0, 'rgba(92,110,132,0.62)'); wash.addColorStop(0.75, 'rgba(58,70,86,0.5)'); wash.addColorStop(1, 'rgba(10,14,20,0.7)');
  face.fillStyle = wash; face.fillRect(0, 0, S, S);
  g.fillStyle = '#000'; g.fillRect(0, 0, S, S);
  g.translate(C, C);
  const ring = (r, w, a) => { g.strokeStyle = `rgba(214,184,130,${a})`; g.lineWidth = w; g.beginPath(); g.arc(0, 0, r * R, 0, TAU); g.stroke(); };
  ring(0.94, 4, 0.8); ring(0.915, 1.5, 0.55); ring(0.62, 1.5, 0.32); ring(0.31, 1.5, 0.28);
  for (let d = 0; d < 360; d++) {
    const major = d % 30 === 0, mid = d % 10 === 0, a = d * Math.PI / 180, r0 = major ? 0.875 : mid ? 0.892 : 0.903;
    g.strokeStyle = `rgba(214,184,130,${major ? 0.85 : mid ? 0.6 : 0.34})`; g.lineWidth = major ? 3.2 : 1.6;
    g.beginPath(); g.moveTo(Math.sin(a) * r0 * R, -Math.cos(a) * r0 * R); g.lineTo(Math.sin(a) * 0.915 * R, -Math.cos(a) * 0.915 * R); g.stroke();
  }
  g.fillStyle = 'rgba(226,200,150,0.8)'; g.font = '500 44px "JetBrains Mono", monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let d = 0; d < 360; d += 30) { const a = d * Math.PI / 180; g.fillText(String(d), Math.sin(a) * 0.82 * R, -Math.cos(a) * 0.82 * R); }
  g.strokeStyle = 'rgba(214,184,130,0.14)'; g.lineWidth = 1.4;
  for (let k = 0; k < 12; k++) { const a = k * TAU / 12; g.beginPath(); g.moveTo(Math.sin(a) * 0.08 * R, -Math.cos(a) * 0.08 * R); g.lineTo(Math.sin(a) * 0.86 * R, -Math.cos(a) * 0.86 * R); g.stroke(); }
  face.globalCompositeOperation = 'lighter'; face.drawImage(l, 0, 0);
  return { map: canvasTexture(c, { renderer, srgb: true }), lines: canvasTexture(l, { renderer, srgb: true }) };
}

export function createScene(E, lab) {
  const studio = createStudio(E, {
    keyPos: [-5.5, 9.5, 13], keyTarget: [0, 2.8, 0], key: 520, keyAngle: 0.5, shadowSpan: 34,
    dome: { glowDir: [0.12, 0.2, -1], glow: 0x1a2a3e }, floor: { repeat: 6, reflect: 1, f0: 0.08 },
  });
  const { scene } = studio, M = E.mats;
  const rig = new THREE.Group(); scene.add(rig);

  /* Apparatus, in units of the dial radius, rebuilt when the stage changes the reach. */
  const face = paintDial(E.renderer, M.map('stone', 1024, { srgb: true }));
  const dialMat = new THREE.MeshStandardMaterial({ map: face.map, emissive: 0xffffff, emissiveMap: face.lines, emissiveIntensity: 0.55, roughnessMap: M.map('smudge', 512), roughness: 0.62, metalness: 0.15 });
  const shadow = o => { o.castShadow = true; o.receiveShadow = true; return o; };
  const dial = shadow(new THREE.Mesh(new THREE.CircleGeometry(1, 128), dialMat));
  const back = shadow(new THREE.Mesh(new THREE.CylinderGeometry(1.01, 1.01, 0.09, 128), M.gunmetal())); back.rotation.x = Math.PI / 2; back.position.z = -0.05;
  const bezel = shadow(new THREE.Mesh(new THREE.TorusGeometry(1.012, 0.034, 28, 220), M.brass()));
  const lip = shadow(new THREE.Mesh(new THREE.TorusGeometry(0.965, 0.008, 12, 200), M.brass())); lip.position.z = 0.006;
  const dialGroup = new THREE.Group(); dialGroup.add(back, dial, bezel, lip); rig.add(dialGroup);
  for (let k = 0; k < 12; k++) {
    const a = (k + 0.5) * TAU / 12, b = shadow(new THREE.Mesh(bolt(0.016), M.brass()));
    b.rotation.x = Math.PI / 2; b.position.set(Math.sin(a) * 0.986, Math.cos(a) * 0.986, 0.02); dialGroup.add(b);
  }
  // The back of the instrument, which can be walked around: a ribbed casting, a bearing housing and a maker's plate.
  const rear = new THREE.Group(); rear.position.z = -0.095; dialGroup.add(rear);
  for (const [r, w, m] of [[0.94, 0.014, M.brass()], [0.64, 0.018, M.steel()], [0.3, 0.016, M.brass()]]) rear.add(shadow(new THREE.Mesh(new THREE.TorusGeometry(r, w, 16, 180), m)));
  const ribGeo = roundedBox(0.034, 0.62, 0.04, 0.014, 3), screwGeo = bolt(0.017);
  for (let k = 0; k < 8; k++) {
    const a = (k + 0.5) * TAU / 8, rib = shadow(new THREE.Mesh(ribGeo, M.steel()));
    rib.position.set(Math.sin(a) * 0.61, Math.cos(a) * 0.61, -0.012); rib.rotation.z = -a; rear.add(rib);
    for (const r of [0.94, 0.3]) { const b = shadow(new THREE.Mesh(screwGeo, M.brass())); b.rotation.x = -Math.PI / 2; b.position.set(Math.sin(a) * r, Math.cos(a) * r, -0.02); rear.add(b); }
  }
  const housing = shadow(new THREE.Mesh(turned([[0.2, 0], [0.19, 0.03], [0.12, 0.05], [0.11, 0.12], [0.07, 0.15], [0.03, 0.17], [0, 0.175]], 48), M.brass()));
  housing.rotation.x = -Math.PI / 2; rear.add(housing);
  const maker = shadow(new THREE.Mesh(roundedBox(0.44, 0.14, 0.012, 0.005, 2), M.plaque('Double Pendulum', 'DETERMINISTIC · UNPREDICTABLE')));
  maker.rotation.y = Math.PI; maker.position.set(0, -0.46, -0.03); rear.add(maker);
  // Cradle: an arc under the dial, on a walnut base with brass feet.
  const cradle = shadow(new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.038, 24, 90, Math.PI * 0.62), M.gunmetal()));
  cradle.rotation.z = Math.PI + Math.PI * 0.19; cradle.position.z = -0.02; dialGroup.add(cradle);
  const hub = shadow(new THREE.Mesh(turned([[0, 0.2], [0.036, 0.196], [0.054, 0.17], [0.05, 0.14], [0.08, 0.12], [0.09, 0.05], [0.13, 0.02], [0.135, 0]], 48), M.brass()));
  hub.rotation.x = Math.PI / 2; dialGroup.add(hub);
  // A stand: walnut plinth, gunmetal plate, two brass posts and four feet. The dial has one, and so does the phase screen.
  const postGeo = turned([[0.05, 0], [0.04, 0.02], [0.022, 0.05], [0.02, 0.5], [0.02, 1]], 24), footGeo = turned([[0, 0], [0.05, 0], [0.058, 0.02], [0.03, 0.05]], 24);
  const plinthGeo = roundedBox(1.9, 0.11, 0.62, 0.035, 5), plateGeo = roundedBox(1.72, 0.018, 0.5, 0.008, 3);
  function stand() {
    const group = new THREE.Group(); rig.add(group);
    group.add(shadow(new THREE.Mesh(plinthGeo, M.walnut())));
    const top = shadow(new THREE.Mesh(plateGeo, M.gunmetal())); top.position.y = 0.062; group.add(top);
    const posts = [-0.42, 0.42].map(x => { const p = shadow(new THREE.Mesh(postGeo, M.brass())); p.position.set(x, 0.07, -0.02); group.add(p); return p; });
    for (const [x, z] of [[-0.85, -0.22], [0.85, -0.22], [-0.85, 0.22], [0.85, 0.22]]) { const f = shadow(new THREE.Mesh(footGeo, M.brass())); f.position.set(x, -0.098, z); group.add(f); }
    return { group, posts };
  }
  const { group: base, posts } = stand();

  /* Front pendulum in steel. */
  const armGeo = rodGeometry(20), bobGeo = new THREE.SphereGeometry(1, 48, 32);
  const arm1 = shadow(new THREE.Mesh(armGeo, M.steel())), arm2 = shadow(new THREE.Mesh(armGeo, M.steel()));
  arm1.matrixAutoUpdate = arm2.matrixAutoUpdate = false;
  const bob1 = shadow(new THREE.Mesh(bobGeo, M.polished())), bob2 = shadow(new THREE.Mesh(bobGeo, M.polished()));
  const pin = shadow(new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 24), M.brass())); pin.rotation.x = Math.PI / 2;
  rig.add(arm1, arm2, bob1, bob2, pin);

  /* The other copies are light. */
  const lightMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.72, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending });
  const ghostArms = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 8), lightMat, MAX_COPIES * 2);
  const ghostBobs = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 16, 12), lightMat, MAX_COPIES * 2);
  ghostArms.frustumCulled = ghostBobs.frustumCulled = false;
  for (let i = 0; i < MAX_COPIES * 2; i++) { ghostArms.setColorAt(i, new THREE.Color(1, 1, 1)); ghostBobs.setColorAt(i, new THREE.Color(1, 1, 1)); }
  rig.add(ghostArms, ghostBobs);

  const trails = createRibbons(TRAIL_POINTS, { width: 1.5 }), tube = createRibbons(TORUS_POINTS + LATTICE_POINTS, { width: 1.3 });
  rig.add(trails.mesh, tube.mesh);

  /* The phase screen: the lab's own map painted onto a face that lies exactly over the map's world rectangle (axes
     included), so a click or hover on it lands on the same angles as in 2D. Brass frame, dark back, its own stand. */
  const plateCanvas = document.createElement('canvas'); plateCanvas.width = plateCanvas.height = PLATE_PX;
  const plateTex = canvasTexture(plateCanvas, { srgb: true }); plateTex.wrapS = plateTex.wrapT = THREE.ClampToEdgeWrapping;
  const phaseFrame = shadow(new THREE.Mesh(roundedBox(1, 1, 0.05, 0.02, 4), M.brass()));
  const phaseBack = shadow(new THREE.Mesh(roundedBox(1, 1, 0.06, 0.016, 3), M.gunmetal()));
  const phaseFace = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: plateTex, toneMapped: false }));
  rig.add(phaseFrame, phaseBack, phaseFace);
  const { group: screenBase, posts: screenPosts } = stand();
  /* The torus the map wraps onto, in the Phase map view only: glass with the same paths threaded around it and the
     two seams where the map's edges were glued, turning slowly so its shape reads. It stands beside the screen, where
     the 2D view draws its own, on a turned brass column over a walnut puck. */
  const torus = new THREE.Group(); rig.add(torus);
  const glassMat = M.glass().clone(); glassMat.opacity = 0.07;
  const glassGeo = new THREE.TorusGeometry(1, 0.42, 40, 96), glass = new THREE.Mesh(glassGeo, glassMat); glass.rotation.x = Math.PI / 2; torus.add(glass);
  const rimGeo = new THREE.TorusGeometry(1.42, 0.012, 8, 160), rim = new THREE.Mesh(rimGeo, M.brass()); rim.rotation.x = Math.PI / 2; torus.add(rim);
  const pedestal = new THREE.Group(); rig.add(pedestal);
  const puckGeo = turned([[0, 0.3], [0.86, 0.3], [0.96, 0.24], [1, 0.12], [0.98, 0], [0, 0]], 48), puck = shadow(new THREE.Mesh(puckGeo, M.walnut()));
  const column = shadow(new THREE.Mesh(postGeo, M.brass())); pedestal.add(puck, column);
  /* The light gate, where the pendulum shows: an emitter set in the dial on the upper bob's circle at φ, a detector
     head held over it on a steel arm from a brass post, and the beam between them, lit as the front pendulum passes. */
  const gateRodGeo = rodGeometry(12), emitterGeo = new THREE.CylinderGeometry(1, 1, 1, 32), headGeo = roundedBox(1, 1, 1, 0.16, 2);
  const beamGeo = new THREE.CylinderGeometry(1, 1, 1, 14, 1, true), lensGeo = new THREE.SphereGeometry(1, 16, 12);
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xf2a541, transparent: true, opacity: 0.4, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending });
  const emitter = shadow(new THREE.Mesh(emitterGeo, M.brass())); emitter.rotation.x = Math.PI / 2;
  const head = shadow(new THREE.Mesh(headGeo, M.gunmetal()));
  const gateArm = shadow(new THREE.Mesh(gateRodGeo, M.steel())), gatePost = shadow(new THREE.Mesh(gateRodGeo, M.brass()));
  gateArm.matrixAutoUpdate = gatePost.matrixAutoUpdate = false;
  const gateFoot = shadow(new THREE.Mesh(footGeo, M.brass())); gateFoot.rotation.x = Math.PI / 2;
  const beam = new THREE.Mesh(beamGeo, beamMat); beam.rotation.x = Math.PI / 2; beam.name = 'gate-beam';
  const lens = new THREE.Mesh(lensGeo, beamMat);
  const gate = new THREE.Group(); gate.name = 'light-gate'; gate.add(emitter, head, gateArm, gatePost, gateFoot, beam, lens); rig.add(gate);
  let plateClock = 1, spin = 0;

  const colors = [], tmp = new THREE.Color(), m4 = new THREE.Matrix4();
  let layoutKey = '', colorKey = -1, stride = 1, reach = 1, P = null;
  const colorFor = i => colors[i] || new THREE.Color(1, 1, 1);

  function layout(W) {
    const v = lab.p.view, T = lab.tor, key = `${W.w}x${W.h}:${lab.scale}:${v}:${T ? T.R : 0}`;
    if (key === layoutKey) return;
    layoutKey = key; plateClock = 1;
    P = lab.plane3();
    reach = lab.scale * (1 + lab.p.len) * P.k;
    // Alone, the dial fills the stage; beside the map or the section it hugs the pendulum's reach. Either way it centres on the pivot.
    const R = (v === 'both' || v === 'section' ? reach : Math.max(0.9 * Math.min(W.w, W.h) / 2 * P.k, reach)) * 1.09, dx = px(lab.pivot.x, P), dy = py(lab.pivot.y, P);
    dialGroup.position.set(dx, dy, 0); dialGroup.scale.setScalar(R);
    const bottom = dy - R * 1.14;
    base.position.set(dx, Math.max(0.098 * R * 0.62, 0.06), 0); base.scale.setScalar(R * 0.62);
    for (const p of posts) p.scale.y = Math.max(0.2, (bottom + R * 0.3) / (R * 0.62));
    const q = lab.sq, F = q.S * FACE * P.k, cx = px(q.x0 + q.S * (FACE / 2 - FACE_L), P), cy = py(q.y0 + q.S * (FACE / 2 - FACE_T), P);
    phaseFace.scale.set(F, F, 1); phaseFace.position.set(cx, cy, 0.02);
    phaseBack.scale.set(F * 1.025, F * 1.025, 1); phaseBack.position.set(cx, cy, -0.02);
    phaseFrame.scale.set(F * 1.06, F * 1.06, 1); phaseFrame.position.set(cx, cy, -0.04);
    const Rs = F * 0.5, low = cy - F * 0.53;
    screenBase.position.set(cx, Math.max(0.098 * Rs, 0.06), 0); screenBase.scale.setScalar(Rs);
    for (const p of screenPosts) p.scale.y = Math.max(0.2, (low - screenBase.position.y + F * 0.06) / Rs);
    if (T) {
      const tr = T.R * P.k, tx = px(T.x, P), ty = py(T.y, P), foot = Math.max(0.06, tr * 0.3);
      torus.scale.setScalar(tr); torus.position.set(tx, ty, 0);
      pedestal.position.set(tx, 0, 0); puck.scale.set(tr * 0.6, foot / 0.3, tr * 0.6);
      column.position.y = foot; column.scale.set(tr * 2.2, Math.max(0.05, ty - tr * 0.42 - foot), tr * 2.2);
    }
  }
  const px = (x, Pl) => (x - Pl.cx) * Pl.k, py = (y, Pl) => Pl.o[1] - (y - Pl.cy) * Pl.k;

  function syncPendulum(view) {
    const N = lab.N, Pl = P, [r1, r2] = lab.bobR(), Sc = lab.scale, pivot = lab.pivot;
    const X0 = px(pivot.x, Pl), Y0 = py(pivot.y, Pl), z1 = 0.19, z2 = 0.15, thick = 0.042;
    if (N) {
      const b = lab.bobs(0), x1 = px(b.x1, Pl), y1 = py(b.y1, Pl), x2 = px(b.x2, Pl), y2 = py(b.y2, Pl), a = 1.5 * r1 * Pl.k, c = 1.5 * r2 * Pl.k;
      rodMatrix(X0, Y0, z1, x1, y1, z1, arm1.matrix, thick); rodMatrix(x1, y1, z2, x2, y2, z2, arm2.matrix, thick);
      arm1.matrixWorldNeedsUpdate = arm2.matrixWorldNeedsUpdate = true;
      bob1.position.set(x1, y1, (z1 + z2) / 2); bob1.scale.setScalar(a);
      bob2.position.set(x2, y2, z2); bob2.scale.setScalar(c);
      pin.position.set(x1, y1, (z1 + z2) / 2); pin.scale.set(a * 0.4, a * 2.45, a * 0.4);
    }
    let k = 0, j = 0;
    for (let i = 1; i < N; i++) {
      const b = lab.bobs(i), z = 0.07 + i * 0.0018, x1 = px(b.x1, Pl), y1 = py(b.y1, Pl), x2 = px(b.x2, Pl), y2 = py(b.y2, Pl), col = colorFor(i);
      for (const [ax, ay, bx, by] of [[X0, Y0, x1, y1], [x1, y1, x2, y2]]) {
        rodMatrix(ax, ay, z, bx, by, z, m4, 0.0085); ghostArms.setMatrixAt(k, m4); ghostArms.setColorAt(k, tmp.copy(col).multiplyScalar(0.8)); k++;
      }
      for (const [x, y, r] of [[x1, y1, r1], [x2, y2, r2]]) {
        m4.makeScale(r * Pl.k * 0.72, r * Pl.k * 0.72, r * Pl.k * 0.72).setPosition(x, y, z); ghostBobs.setMatrixAt(j, m4); ghostBobs.setColorAt(j, tmp.copy(col).multiplyScalar(1.15)); j++;
      }
    }
    ghostArms.count = k; ghostBobs.count = j;
    ghostArms.instanceMatrix.needsUpdate = ghostBobs.instanceMatrix.needsUpdate = true;
    if (k) ghostArms.instanceColor.needsUpdate = true;
    if (j) ghostBobs.instanceColor.needsUpdate = true;

    trails.setResolution(view.w * view.pr, view.h * view.pr); trails.begin();
    if (lab.p.trails && lab.tn > 1) {
      const len = Math.min(lab.tn, Math.round(lab.p.trailLen)), per = Math.floor(TRAIL_POINTS * E.tier.detail / Math.max(1, N));
      stride = Math.max(1, Math.ceil(len / Math.max(2, per)));
      const glow = N > 8 ? 0.3 : 0.6;
      for (let i = N - 1; i >= 0; i--) {
        const col = i === 0 && N === 1 ? tmp.setRGB(0.9, 0.82, 0.62) : colorFor(i), r = col.r * 1.1, g = col.g * 1.1, bl = col.b * 1.1;
        for (let c = 0; c < len; c += stride) {
          const idx = (lab.th - len + c + 900) % 900, o = (i * 900 + idx) * 2, f = c / Math.max(1, len - 1);
          trails.point(X0 + Sc * Pl.k * lab.trails[o], Y0 - Sc * Pl.k * lab.trails[o + 1], 0.012, r, g, bl, glow * f * f, 0.6 + 0.8 * f);
        }
        trails.strip();
      }
    }
    trails.end();
  }
  /* The gate on the dial. Its head clears the upper bob; its post stands inside the bezel. The lab reads both back
     (gate3) to take hold of the gate with the pointer. */
  function syncGate() {
    const G = lab.gateGeom(), Pl = P, [r1] = lab.bobR(), a = 1.5 * r1 * Pl.k, hs = Math.max(a * 0.9, 0.02), top = 0.17 + a + Math.max(0.05, a * 0.8);
    const out = Math.min(lab.scale * (1 + lab.p.len) + 16, 0.93 * dialGroup.scale.x / Pl.k), pv = lab.pivot;
    lab.gate3 = { top, out };
    const ex = px(G.x, Pl), ey = py(G.y, Pl), mx = px(pv.x + out * G.ux, Pl), my = py(pv.y + out * G.uy, Pl), low = top - hs * 0.45;
    emitter.position.set(ex, ey, 0.006); emitter.scale.set(a * 0.7, 0.012, a * 0.7);
    head.position.set(ex, ey, top); head.scale.set(hs * 1.5, hs * 1.5, hs * 0.9);
    lens.position.set(ex, ey, low); lens.scale.setScalar(hs * 0.3);
    rodMatrix(ex, ey, top, mx, my, top, gateArm.matrix, Math.max(0.008, a * 0.16));
    rodMatrix(mx, my, 0, mx, my, top, gatePost.matrix, Math.max(0.01, a * 0.22));
    gateArm.matrixWorldNeedsUpdate = gatePost.matrixWorldNeedsUpdate = true;
    gateFoot.position.set(mx, my, 0); gateFoot.scale.setScalar(Math.max(0.01, a * 0.22) / 0.02);
    beam.position.set(ex, ey, (0.012 + low) / 2); beam.scale.set(hs * 0.16, Math.max(0.01, low - 0.012), hs * 0.16);
    const lit = lab.gateFlash >= 0 && lab.t - lab.gateFlash < 0.15, hot = lab.gateHot || lab.sel === -2;
    if (lit) beamMat.color.setRGB(2.6, 1.7, 0.6); else if (hot) beamMat.color.setRGB(1.2, 0.8, 0.3); else beamMat.color.setRGB(0.55, 0.36, 0.13);
    beamMat.opacity = lit ? 0.95 : hot ? 0.7 : 0.42;
  }
  function syncPlate(view) {
    if ((plateClock += view.dt) > 0.07) {
      plateClock = 0;
      const g = plateCanvas.getContext('2d'), q = lab.sq, K = PLATE_PX / (q.S * FACE);
      g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#0a0e14'; g.fillRect(0, 0, PLATE_PX, PLATE_PX);
      g.setTransform(K, 0, 0, K, (q.S * FACE_L - q.x0) * K, (q.S * FACE_T - q.y0) * K);
      lab.paintScreen(g, { px: 1, budget: 14 });
      plateTex.needsUpdate = true;
    }
  }
  const AMBER = new THREE.Color(0xf2a541), CYAN = new THREE.Color(0x5fd0df), PALE = new THREE.Color(0xc8d2de);
  function syncTorus(view) {
    tube.setResolution(view.w * view.pr, view.h * view.pr); tube.begin();
    const N = lab.N, s = torus.scale.x, tx = torus.position.x, ty = torus.position.y, tz = torus.position.z;
    spin = (spin + view.dt * 0.25) % TAU;
    const at = (a, b, f, col, alpha, w) => { const r = 1 + 0.425 * Math.cos(b); tube.point(tx + s * r * Math.cos(a + spin), ty + s * 0.425 * Math.sin(b), tz + s * r * Math.sin(a + spin), col.r * 1.1, col.g * 1.1, col.b * 1.1, alpha, w); };
    // A faint lattice, as in 2D, so the surface reads under any light: circles around the tube and around the ring.
    for (let m = 0; m < 16; m++) { for (let k = 0; k <= 32; k++) at(m * TAU / 16, k / 32 * TAU, 0, PALE, 0.13, 0.7); tube.strip(); }
    for (const b of [0, Math.PI / 2, -Math.PI / 2]) { for (let k = 0; k <= 96; k++) at(k / 96 * TAU, b, 0, PALE, 0.13, 0.7); tube.strip(); }
    // The seams: θ₁ = ±180° is a circle around the tube, θ₂ = ±180° the ring's inner circle.
    for (let k = 0; k <= 48; k++) at(Math.PI, k / 48 * TAU, 0, AMBER, 0.55, 0.9);
    tube.strip();
    for (let k = 0; k <= 96; k++) at(k / 96 * TAU, Math.PI, 0, CYAN, 0.55, 0.9);
    tube.strip();
    if (lab.p.trails && lab.tn > 1) {
      const len = Math.min(lab.tn, Math.round(lab.p.trailLen)), per = Math.floor(TORUS_POINTS * E.tier.detail / Math.max(1, N)), step = Math.max(1, Math.ceil(len / Math.max(2, per)));
      // Additive light: many copies on one path would stack to white, so each one is dimmer the more there are.
      const base = N > 8 ? 0.3 : 0.7;
      for (let i = N - 1; i >= 0; i--) {
        const col = colorFor(i), w = i === lab.sel ? 1.6 : 1;
        for (let c = 0; c < len; c += step) {
          const idx = (lab.th - len + c + 900) % 900, o = (i * 900 + idx) * 2, f = c / Math.max(1, len - 1);
          at(lab.phist[o], lab.phist[o + 1], f, col, (i === lab.sel ? 1 : base) * f + 0.04, (0.8 + f) * w);
        }
        tube.strip();
      }
    }
    tube.end();
  }

  return {
    scene, studio, exposure: 1, bloom: { strength: 0.13, radius: 0.5, threshold: 1 },
    sync(l, view) {
      const W = { w: lab.size.w, h: lab.size.h };
      lab.layout(W.w, W.h);
      layout(W);
      if (colorKey !== lab.N) { colorKey = lab.N; colors.length = 0; for (let i = 0; i < lab.N; i++) colors.push(new THREE.Color(lab.colorOf(i)).convertSRGBToLinear()); }
      // Pendulum: the dial alone. Both and Section: the dial beside the screen. Phase map: the screen beside the torus.
      const v = lab.p.view, showPend = v !== 'phase', showMap = v !== 'pend', showTorus = v === 'phase' && !!lab.tor;
      for (const o of [dialGroup, base, arm1, arm2, bob1, bob2, pin, ghostArms, ghostBobs, trails.mesh, gate]) o.visible = showPend;
      for (const o of [phaseFrame, phaseBack, phaseFace, screenBase]) o.visible = showMap;
      for (const o of [torus, pedestal, tube.mesh]) o.visible = showTorus;
      if (showPend) { syncPendulum(view); syncGate(); } else lab.gate3 = null;
      if (showMap) syncPlate(view);
      if (showTorus) syncTorus(view);
      if (lab.N < 2) { ghostArms.count = ghostBobs.count = 0; }
    },
    dispose() {
      studio.dispose(); trails.dispose(); tube.dispose(); armGeo.dispose(); bobGeo.dispose(); plateTex.dispose(); lightMat.dispose();
      postGeo.dispose(); footGeo.dispose(); plinthGeo.dispose(); plateGeo.dispose(); rimGeo.dispose(); glassGeo.dispose(); puckGeo.dispose();
      face.map.dispose(); face.lines.dispose(); dialMat.dispose(); ribGeo.dispose(); screwGeo.dispose(); glassMat.dispose();
      gateRodGeo.dispose(); emitterGeo.dispose(); headGeo.dispose(); beamGeo.dispose(); lensGeo.dispose(); beamMat.dispose(); lab.gate3 = null;
    },
  };
}
