// Blocky avatar: bacon hair, smiley face, black open jacket over a graphic tee, hi-vis vest, tool belt, dark pants,
// work boots. Knees and elbows bend.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as T from './textures.js';
import { box, cyl, merge, paint } from './pieces.js';

export const SHIRTS = ['#2f6db5', '#c8322a', '#2f9a46', '#7a3fc0', '#e07b12', '#14a3a0', '#d9468f', '#d9b20f'];
const SKIN = 0xd6d6d6;

const shared = {};
function mats() {
  if (shared.skin) return shared;
  shared.skin = new THREE.MeshStandardMaterial({ color: SKIN, roughness: 0.6 });
  shared.jacket = new THREE.MeshStandardMaterial({ color: 0x151517, roughness: 0.75 });
  shared.pants = new THREE.MeshStandardMaterial({ map: T.pantsTexture(), roughness: 0.95 });
  shared.shoe = new THREE.MeshStandardMaterial({ color: 0xb98a4e, roughness: 0.8 }); // tan work boots
  shared.sole = new THREE.MeshStandardMaterial({ color: 0x1c1c1e, roughness: 0.9 });
  shared.glove = new THREE.MeshStandardMaterial({ color: 0xe8a21c, roughness: 0.85 });
  shared.hiVis = new THREE.MeshStandardMaterial({ color: 0xff6a00, roughness: 0.7, emissive: 0x401800, emissiveIntensity: 0.35 });
  shared.reflect = new THREE.MeshStandardMaterial({ color: 0xe6ebee, roughness: 0.25, metalness: 0.6, emissive: 0x30363a, emissiveIntensity: 0.4 });
  shared.leather = new THREE.MeshStandardMaterial({ color: 0x5a3b1e, roughness: 0.8 });
  shared.steel = new THREE.MeshStandardMaterial({ color: 0x9aa0a6, roughness: 0.35, metalness: 0.8 });
  shared.hair = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 });
  shared.face = new THREE.MeshBasicMaterial({ map: T.faceTexture(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  shared.hairGeo = baconHair();
  shared.head = new RoundedBoxGeometry(0.5, 0.5, 0.5, 4, 0.13);
  return shared;
}

function baconHair() {
  const parts = [];
  const cA = 0x8c4a1a, cB = 0xb8692a, cC = 0xd99045;
  const lock = (r, len, x, y, z, rx, ry, rz, col, sx = 1, sz = 1) => {
    const g = new THREE.CapsuleGeometry(r, len, 4, 10);
    g.scale(sx, 1, sz);
    g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)));
    g.translate(x, y, z);
    paint(g, col);
    parts.push(g);
  };
  // crown
  const cap = new THREE.SphereGeometry(0.29, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.62);
  cap.scale(1.0, 0.75, 1.06); cap.translate(0, 0.15, -0.01); paint(cap, cA); parts.push(cap);
  // wavy layered locks around the sides and back
  for (let i = 0; i < 11; i++) {
    const a = -Math.PI * 0.62 + (i / 10) * Math.PI * 1.24; // back and sides only: a = 0 is the back of the head
    const x = Math.sin(a) * 0.265, z = -Math.cos(a) * 0.265;
    lock(0.068, 0.18 + (i % 3) * 0.03, x, 0.07 - (i % 2) * 0.03, z, -Math.cos(a) * 0.3, 0, Math.sin(a) * 0.3, i % 2 ? cB : cA, 1, 0.8);
  }
  // swoopy fringe sweeping across the forehead, partly over one eye
  lock(0.075, 0.3, 0.02, 0.2, 0.225, 0.1, 0, 1.3, cB, 1, 0.6);
  lock(0.065, 0.24, -0.12, 0.16, 0.235, 0.15, 0, 1.05, cC, 1, 0.6);
  lock(0.055, 0.16, 0.16, 0.12, 0.235, 0.2, 0, 0.55, cA, 1, 0.6);
  lock(0.06, 0.22, -0.2, 0.22, 0.16, -0.3, 0, 1.4, cA, 1, 0.8);
  // tufts on top
  lock(0.07, 0.18, 0.08, 0.3, 0.02, 0.4, 0, -0.9, cC);
  lock(0.065, 0.16, -0.1, 0.29, -0.06, -0.3, 0, 0.9, cB);
  return merge(parts);
}

export class Avatar {
  constructor(scene, { shirt = SHIRTS[0], name = null } = {}) {
    const m = mats();
    this.scene = scene;
    const g = this.group = new THREE.Group(); scene.add(g);
    const sh = new THREE.MeshStandardMaterial({ map: T.shirtTexture(shirt), roughness: 0.8 });
    const front = sh.map.clone(); front.repeat.set(0.5, 1); front.offset.set(0, 0); front.needsUpdate = true;
    const backT = sh.map.clone(); backT.repeat.set(0.5, 1); backT.offset.set(0.5, 0); backT.needsUpdate = true;
    const fMat = new THREE.MeshStandardMaterial({ map: front, roughness: 0.8 });
    const bMat = new THREE.MeshStandardMaterial({ map: backT, roughness: 0.8 });
    const C = (o) => { o.castShadow = true; o.receiveShadow = true; return o; };
    const R = (w, h, d, y, r = 0.035) => new RoundedBoxGeometry(w, h, d, 2, r).translate(0, y, 0);
    // legs: thigh, knee, shin with a reflective band, laced work boot
    this.legs = [];
    for (const s of [-1, 1]) {
      const hip = new THREE.Group(); hip.position.set(s * 0.155, 0.62, 0); g.add(hip);
      hip.add(C(new THREE.Mesh(R(0.3, 0.3, 0.3, -0.13), m.pants)));
      const knee = new THREE.Group(); knee.position.y = -0.26; hip.add(knee);
      knee.add(C(new THREE.Mesh(R(0.29, 0.3, 0.29, -0.11), m.pants)));
      knee.add(new THREE.Mesh(box(0.3, 0.035, 0.3, 0, -0.12, 0), m.reflect));
      knee.add(C(new THREE.Mesh(merge([new RoundedBoxGeometry(0.31, 0.13, 0.36, 2, 0.04).translate(0, -0.295, 0.025), box(0.3, 0.07, 0.3, 0, -0.22, 0)]), m.shoe)));
      knee.add(new THREE.Mesh(merge([box(0.32, 0.035, 0.38, 0, -0.35, 0.025), box(0.32, 0.03, 0.1, 0, -0.325, -0.11)]), m.sole));
      hip.knee = knee;
      this.legs.push(hip);
    }
    // torso: front shows the tee with the open jacket, the rest is jacket
    this.torso = new THREE.Group(); this.torso.position.y = 0.62; g.add(this.torso);
    this.torso.add(C(new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.62, 0.31).translate(0, 0.31, 0), [bMat, bMat, m.jacket, m.jacket, fMat, bMat])));
    // jacket collar + open lapels in 3D
    this.torso.add(C(new THREE.Mesh(merge([box(0.18, 0.08, 0.04, -0.17, 0.6, 0.15, null, 0, 0, 0.25), box(0.18, 0.08, 0.04, 0.17, 0.6, 0.15, null, 0, 0, -0.25), box(0.62, 0.06, 0.05, 0, 0.61, -0.14)]), m.jacket)));
    // hi-vis vest: back panel, shoulder straps down the front edges (the tee stays visible), reflective bands
    this.torso.add(C(new THREE.Mesh(merge([box(0.6, 0.5, 0.02, 0, 0.33, -0.165), box(0.13, 0.5, 0.02, -0.245, 0.33, 0.165), box(0.13, 0.5, 0.02, 0.245, 0.33, 0.165),
      box(0.13, 0.02, 0.34, -0.245, 0.63, 0), box(0.13, 0.02, 0.34, 0.245, 0.63, 0), box(0.02, 0.2, 0.33, -0.32, 0.18, 0), box(0.02, 0.2, 0.33, 0.32, 0.18, 0)]), m.hiVis)));
    this.torso.add(new THREE.Mesh(merge([box(0.6, 0.045, 0.008, 0, 0.26, -0.178), box(0.6, 0.045, 0.008, 0, 0.42, -0.178), box(0.045, 0.5, 0.008, -0.2, 0.33, -0.179), box(0.045, 0.5, 0.008, 0.2, 0.33, -0.179),
      box(0.13, 0.045, 0.008, -0.245, 0.26, 0.178), box(0.13, 0.045, 0.008, 0.245, 0.26, 0.178), box(0.13, 0.045, 0.008, -0.245, 0.42, 0.178), box(0.13, 0.045, 0.008, 0.245, 0.42, 0.178)]), m.reflect));
    // tool belt: leather band, buckle, two pouches, tape measure
    this.torso.add(C(new THREE.Mesh(merge([box(0.65, 0.075, 0.34, 0, 0.035, 0), box(0.13, 0.15, 0.07, -0.26, -0.03, 0.19), box(0.11, 0.13, 0.07, 0.33, -0.03, -0.04), box(0.13, 0.04, 0.08, -0.26, 0.055, 0.19)]), m.leather)));
    this.torso.add(new THREE.Mesh(merge([box(0.09, 0.06, 0.012, 0, 0.035, 0.172), box(0.07, 0.07, 0.035, 0.2, 0.0, 0.185), cyl(0.012, 0.012, 0.16, 6, -0.26, 0.06, 0.2)]), m.steel));
    // arms: black sleeve, elbow, grey forearm, work glove
    this.arms = [];
    for (const s of [-1, 1]) {
      const shp = new THREE.Group(); shp.position.set(s * 0.465, 0.5, 0); this.torso.add(shp);
      shp.add(C(new THREE.Mesh(R(0.31, 0.3, 0.31, -0.02), m.jacket)));
      shp.add(new THREE.Mesh(box(0.32, 0.04, 0.32, 0, -0.1, 0), m.reflect));
      const el = new THREE.Group(); el.position.y = -0.17; shp.add(el);
      el.add(C(new THREE.Mesh(R(0.28, 0.27, 0.28, -0.115), m.skin)));
      el.add(C(new THREE.Mesh(merge([new RoundedBoxGeometry(0.3, 0.15, 0.3, 2, 0.05).translate(0, -0.3, 0), box(0.2, 0.06, 0.12, 0, -0.37, 0.07), box(0.3, 0.03, 0.3, 0, -0.235, 0)]), m.glove)));
      const hand = new THREE.Object3D(); hand.position.set(0, -0.33, 0.05); el.add(hand);
      this.arms.push({ sh: shp, el, hand });
    }
    // head + face + hair
    this.head = new THREE.Group(); this.head.position.y = 0.62 + 0.27; this.torso.add(this.head);
    this.head.position.y = 0.62 + 0.25;
    this.head.add(C(new THREE.Mesh(m.head, m.skin)));
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.42), m.face); face.position.set(0, -0.02, 0.252); this.head.add(face);
    this.head.add(C(new THREE.Mesh(m.hairGeo, m.hair)));
    // radio remote for cab-less demolition robots: a chest-pack box with two stubby joysticks (hidden until used)
    this.remoteBox = new THREE.Group(); this.remoteBox.position.set(0, 0.3, 0.3); this.remoteBox.visible = false; this.torso.add(this.remoteBox);
    this.remoteBox.add(C(new THREE.Mesh(merge([box(0.36, 0.09, 0.2, 0, 0, 0), box(0.04, 0.02, 0.24, -0.2, 0.02, -0.04), box(0.04, 0.02, 0.24, 0.2, 0.02, -0.04)]), m.sole)));
    this.remoteBox.add(new THREE.Mesh(merge([cyl(0.014, 0.014, 0.07, 6, -0.1, 0.08, 0.02), cyl(0.014, 0.014, 0.07, 6, 0.1, 0.08, 0.02), box(0.05, 0.02, 0.03, 0, 0.055, -0.05)]), m.hiVis));
    // tools
    this.hammer = new THREE.Group(); this.arms[1].hand.add(this.hammer);
    this.bucket = new THREE.Group(); this.arms[0].hand.add(this.bucket); this.bucket.visible = false;
    const pail = new THREE.CylinderGeometry(0.17, 0.13, 0.3, 20, 1, true);
    this.bucket.add(C(new THREE.Mesh(pail, new THREE.MeshStandardMaterial({ color: 0x9aa0a6, metalness: 0.7, roughness: 0.35, side: THREE.DoubleSide }))));
    this.bucket.add(new THREE.Mesh(new THREE.CircleGeometry(0.13, 20).rotateX(-Math.PI / 2).translate(0, -0.15, 0), new THREE.MeshStandardMaterial({ color: 0x777777 })));
    const handle = new THREE.TorusGeometry(0.17, 0.01, 6, 20, Math.PI); this.bucket.add(new THREE.Mesh(handle, new THREE.MeshStandardMaterial({ color: 0x333333 })));
    this.bucketFill = new THREE.Mesh(new THREE.CircleGeometry(0.16, 20).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x888888, roughness: 0.4 }));
    this.bucket.add(this.bucketFill);
    this.bucket.position.set(0, -0.25, 0);
    this.bucketPivot = this.bucket;
    // cement trowel (shown instead of the hammer when it is selected): wooden handle, steel ferrule, pointed blade with cement
    this.trowel = new THREE.Group(); this.arms[1].hand.add(this.trowel); this.trowel.visible = false;
    const tH = new THREE.Mesh(cyl(0.024, 0.02, 0.2, 10, 0, 0, 0, null, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x9a6a3a, roughness: 0.6 }));
    tH.position.z = 0.04;
    const tF = new THREE.Mesh(cyl(0.012, 0.012, 0.12, 8, 0, 0, 0, null, -0.6), new THREE.MeshStandardMaterial({ color: 0x8e9499, metalness: 0.8, roughness: 0.3 }));
    tF.position.set(0, -0.03, 0.17);
    const bs = new THREE.Shape(); bs.moveTo(-0.07, 0); bs.lineTo(0.07, 0); bs.lineTo(0, 0.22); bs.closePath();
    const tB = new THREE.Mesh(new THREE.ExtrudeGeometry(bs, { depth: 0.006, bevelEnabled: false }).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xb8bec4, metalness: 0.85, roughness: 0.25 }));
    tB.position.set(0, -0.07, 0.18); tB.castShadow = true;
    this.trowelLoad = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x9a9a95, roughness: 0.9 }));
    this.trowelLoad.scale.set(1, 0.5, 1.4); this.trowelLoad.position.set(0, -0.064, 0.25);
    this.trowel.add(tH, tF, tB, this.trowelLoad);
    this.tool = 'hammer';
    this.setHammer(1);
    if (name) this.setName(name);
    this.phase = 0; this.t = Math.random() * 10; this.wasGrounded = true; this.land = 0; this.amp = 0; this.lean = 0; this.headYaw = 0;
  }

  setHammer(level) {
    while (this.hammer.children.length) this.hammer.remove(this.hammer.children[0]);
    const M = mats();
    const len = [0.62, 0.8, 0.9, 0.95][level] || 0.8;
    const head = [[0.16, 0.07, 0.07], [0.22, 0.09, 0.09], [0.28, 0.12, 0.12], [0.32, 0.14, 0.14]][level] || [0.22, 0.09, 0.09];
    const handle = new THREE.Mesh(cyl(0.022, 0.026, len, 10, 0, 0, 0, null, Math.PI / 2), new THREE.MeshStandardMaterial({ color: level >= 2 ? 0x1b1b1b : 0x9a6a3a, roughness: 0.7 }));
    handle.position.z = len / 2 - 0.12; handle.castShadow = true;
    const hm = new THREE.Mesh(new THREE.BoxGeometry(head[1], head[0], head[2]), new THREE.MeshStandardMaterial({ color: level === 3 ? 0xf2b200 : 0x2c2e31, metalness: 0.6, roughness: 0.45 }));
    hm.position.set(0, 0, len - 0.12); hm.castShadow = true;
    this.hammer.add(handle, hm);
  }

  setTool(t, color = null) {
    this.tool = t;
    if (color) this.trowelLoad.material.color.copy(color);
  }

  setName(name, color = '#ffffff') {
    if (this.tag) { this.group.remove(this.tag); this.tag.material.map.dispose(); }
    const c = document.createElement('canvas'); c.width = 512; c.height = 128;
    const x = c.getContext('2d');
    x.font = 'bold 64px Arial'; const w = Math.min(500, x.measureText(name).width + 50);
    x.fillStyle = 'rgba(0,0,0,0.55)'; x.beginPath(); x.roundRect((512 - w) / 2, 18, w, 92, 30); x.fill();
    x.fillStyle = color; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(name, 256, 66);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    this.tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: true, transparent: true }));
    this.tag.scale.set(1.6, 0.4, 1); this.tag.position.y = 2.25;
    this.group.add(this.tag);
  }

  setBucket(kind, kg, color) {
    this.bucket.visible = !!kind && kg > 0.01;
    if (!this.bucket.visible) return;
    this.bucketFill.position.y = -0.13 + Math.min(1, kg / 25) * 0.25;
    this.bucketFill.material.color.copy(kind === 'water' ? new THREE.Color(0x3d7080) : color);
    this.bucketFill.material.roughness = kind === 'dust' ? 0.95 : 0.25;
  }

  // state: {speed, grounded, swingT, carrying, bucket, pitch?, seated?, joy?: [boom, swing, stick, curl], drive?}
  animate(dt, st) {
    const lerp = THREE.MathUtils.lerp, k = (r) => 1 - Math.exp(-dt * r);
    this.t += dt;
    const [L, R] = this.legs, [AL, AR] = this.arms;
    const busy = st.carrying || st.seated || st.remote;
    this.hammer.visible = !busy && this.tool === 'hammer';
    this.trowel.visible = !busy && this.tool === 'trowel';
    this.remoteBox.visible = !!st.remote;
    if (st.remote) return this.remoteStand(dt, st);
    if (st.seated) return this.sit(dt, st);
    this.amp = lerp(this.amp, st.grounded ? Math.min(1, st.speed / 5) : 0, k(10));
    const amp = this.amp, run = Math.min(1, Math.max(0, (st.speed - 3.5) / 3));
    if (st.grounded && st.speed > 0.3) this.phase += dt * (3 + st.speed * 1.4);
    const s = Math.sin(this.phase), c = Math.cos(this.phase);
    // touch-down: a short crouch that springs back
    if (st.grounded && !this.wasGrounded) this.land = 1;
    this.wasGrounded = st.grounded; this.land = Math.max(0, this.land - dt * 4.5);
    const squash = Math.sin(this.land * Math.PI) * 0.5;
    // idle life: breathing, a slow weight shift, the head looking around
    const idle = 1 - amp, breath = Math.sin(this.t * 1.7) * idle, shift = Math.sin(this.t * 0.45) * idle;
    // legs: the trailing leg folds at the knee, more when running
    const swing = 0.75 + run * 0.25;
    for (const [leg, sg, cg] of [[L, s, c], [R, -s, -c]]) {
      leg.rotation.x = lerp(leg.rotation.x, st.grounded ? sg * swing * amp - squash * 0.9 : -0.55, k(18));
      // the knee folds while the leg swings through to the front
      leg.knee.rotation.x = lerp(leg.knee.rotation.x, st.grounded ? Math.max(0, -cg) * (0.9 + run * 0.5) * amp + squash * 1.7 : 0.95, k(18));
      leg.rotation.z = lerp(leg.rotation.z, (leg === L ? -1 : 1) * shift * 0.02, k(6));
    }
    this.torso.position.y = 0.62 + Math.abs(c) * 0.035 * amp - squash * 0.16 + breath * 0.004;
    this.torso.position.x = shift * 0.012;
    this.lean = lerp(this.lean, st.carrying ? -0.1 : amp * (0.07 + run * 0.1), k(8));
    this.torso.rotation.set(this.lean, s * 0.09 * amp, shift * 0.012);
    this.torso.scale.set(1, 1 + breath * 0.008, 1 + breath * 0.012);
    // head: follows where you look, glances about when standing still
    const look = st.pitch !== undefined ? THREE.MathUtils.clamp(st.pitch * 0.55, -0.5, 0.6) : 0;
    this.headYaw = lerp(this.headYaw, idle > 0.9 && st.swingT < 0 ? Math.sin(this.t * 0.31) * Math.max(0, Math.sin(this.t * 0.13)) * 0.5 : 0, k(3));
    this.head.rotation.set(look - this.lean * 0.8, this.headYaw - s * 0.09 * amp, 0);
    this.trowel.rotation.x = st.swingT >= 0 ? -0.6 : -0.2;
    let al, ar, el = 0.12, er = 0.12, alz = 0, arz = 0;
    if (st.carrying) {
      al = ar = -1.05 + s * 0.04 * amp; el = er = -0.55; alz = 0.1; arz = -0.1;
    } else if (st.swingT >= 0) {
      const t = st.swingT;
      let a;
      if (t < 0.45) a = lerp(-0.3, -3.0, 1 - (1 - t / 0.45) ** 2);
      else if (t < 0.6) a = lerp(-3.0, -0.9, (t - 0.45) / 0.15);
      else a = lerp(-0.9, -0.3, (t - 0.6) / 0.4);
      ar = a; al = a * 0.9; alz = 0.25;
      // wind up with bent elbows, straighten through the hit
      er = el = t < 0.45 ? -0.9 * (t / 0.45) : t < 0.6 ? lerp(-0.9, -0.1, (t - 0.45) / 0.15) : -0.1;
      this.torso.rotation.x = t < 0.45 ? lerp(0, -0.16, t / 0.45) : t < 0.6 ? lerp(-0.16, 0.26, (t - 0.45) / 0.15) : lerp(0.26, 0, (t - 0.6) / 0.4);
      this.torso.rotation.y = t < 0.45 ? -0.18 * (t / 0.45) : lerp(-0.18, 0.1, Math.min(1, (t - 0.45) / 0.2));
      this.hammer.rotation.x = -1.2;
    } else {
      al = -s * (0.6 + run * 0.35) * amp + (st.bucket ? -0.25 : 0) + breath * 0.015; alz = (st.bucket ? 0.15 : 0.03) + breath * 0.01;
      ar = s * (0.6 + run * 0.35) * amp - 0.15 + breath * 0.015; arz = -0.03 - breath * 0.01;
      el = -(0.15 + run * 0.9 + Math.max(0, -s) * 0.35) * (st.bucket ? 0.2 : 1) * (0.25 + amp * 0.75);
      er = -(0.25 + run * 0.9 + Math.max(0, s) * 0.35) * (0.25 + amp * 0.75);
      this.hammer.rotation.x = -0.3;
      if (!st.grounded) { al = ar = -2.3; el = er = -0.5; alz = 0.35; arz = -0.35; }
    }
    const ka = st.swingT >= 0 ? 1 : k(20);
    AL.sh.rotation.x = lerp(AL.sh.rotation.x, al, ka); AL.sh.rotation.z = lerp(AL.sh.rotation.z, alz, ka); AL.sh.rotation.y = 0;
    AR.sh.rotation.x = lerp(AR.sh.rotation.x, ar, ka); AR.sh.rotation.z = lerp(AR.sh.rotation.z, arz, ka); AR.sh.rotation.y = 0;
    AL.el.rotation.x = lerp(AL.el.rotation.x, el, ka); AR.el.rotation.x = lerp(AR.el.rotation.x, er, ka);
    this.bucket.rotation.x = -(AL.sh.rotation.x + AL.el.rotation.x + this.torso.rotation.x);
  }

  // standing beside a cab-less robot, thumbs on the radio remote
  remoteStand(dt, st) {
    const k = 1 - Math.exp(-dt * 12), lerp = THREE.MathUtils.lerp, j = st.joy || [0, 0, 0, 0];
    const [L, R] = this.legs, [AL, AR] = this.arms, idle = Math.sin(this.t * 1.7), shift = Math.sin(this.t * 0.45);
    for (const leg of [L, R]) { leg.rotation.x = lerp(leg.rotation.x, 0, k); leg.knee.rotation.x = lerp(leg.knee.rotation.x, 0, k); leg.rotation.z = (leg === L ? -1 : 1) * (0.05 + shift * 0.015); }
    this.torso.position.set(shift * 0.012, 0.62, 0); this.torso.scale.set(1, 1 + idle * 0.008, 1); this.torso.rotation.set(0.05, 0, 0);
    this.head.rotation.set(lerp(this.head.rotation.x, -0.08 - j[0] * 0.1, k * 0.3), lerp(this.head.rotation.y, -j[1] * 0.3, k * 0.25), 0);
    AL.sh.rotation.set(lerp(AL.sh.rotation.x, -0.25, k), 0, lerp(AL.sh.rotation.z, -0.3, k));
    AR.sh.rotation.set(lerp(AR.sh.rotation.x, -0.25, k), 0, lerp(AR.sh.rotation.z, 0.3, k));
    AL.el.rotation.x = lerp(AL.el.rotation.x, -1.2 + j[0] * 0.06, k); AR.el.rotation.x = lerp(AR.el.rotation.x, -1.2 + j[2] * 0.06, k);
    this.bucket.rotation.x = 0;
  }

  // in a machine's seat: thighs level, hands on the two joysticks (they move with the controls), head turns with the work
  sit(dt, st) {
    const k = 1 - Math.exp(-dt * 14), lerp = THREE.MathUtils.lerp, j = st.joy || [0, 0, 0, 0];
    const [L, R] = this.legs, [AL, AR] = this.arms;
    const idle = Math.sin(this.t * 1.7);
    for (const leg of [L, R]) { leg.rotation.x = lerp(leg.rotation.x, -1.5, k); leg.knee.rotation.x = lerp(leg.knee.rotation.x, 1.45, k); leg.rotation.z = leg === L ? -0.12 : 0.12; }
    this.torso.position.set(0, 0.62, 0); this.torso.scale.set(1, 1 + idle * 0.006, 1);
    this.torso.rotation.set(0.04 - (st.drive || 0) * 0.03, 0, 0);
    this.head.rotation.set(lerp(this.head.rotation.x, 0.12 - j[0] * 0.12, k * 0.3), lerp(this.head.rotation.y, -j[1] * 0.35, k * 0.25), 0);
    AL.sh.rotation.set(lerp(AL.sh.rotation.x, -0.55 - j[0] * 0.14, k), 0, lerp(AL.sh.rotation.z, 0.08 + j[1] * 0.1, k));
    AR.sh.rotation.set(lerp(AR.sh.rotation.x, -0.55 - j[2] * 0.14, k), 0, lerp(AR.sh.rotation.z, -0.08 + j[3] * 0.1, k));
    AL.el.rotation.x = lerp(AL.el.rotation.x, -0.95 + j[0] * 0.1, k); AR.el.rotation.x = lerp(AR.el.rotation.x, -0.95 + j[2] * 0.1, k);
    this.bucket.rotation.x = 0;
  }

  dispose() { this.scene.remove(this.group); }
}
