// Wash bay: a concrete pad with a spray gantry. Park a dirty machine on it and the arches rinse the mud off.
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { mergeG, rbox, bx, cy, tubeAB, hose, label, bakeDeep } from './detail.js';

const PAD_W = 8.4, PAD_D = 13, POST_X = 3.9, ARCH_H = 6.4;

export class WashBay {
  constructor(game, pos, yaw = 0) {
    this.g = game; this.pos = pos.clone(); this.yaw = yaw;
    const M = game.M, root = this.root = new THREE.Group(); root.position.copy(pos); root.rotation.y = yaw; game.scene.add(root);
    const fixed = new THREE.Group(); root.add(fixed);
    const A = (geo, mat, cast = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = true; fixed.add(m); return m; };
    const conc = new THREE.MeshStandardMaterial({ color: 0xa9aaa6, roughness: 0.82 });
    const wetConc = new THREE.MeshStandardMaterial({ color: 0x6f7476, roughness: 0.28, metalness: 0.1 });
    const blue = new THREE.MeshStandardMaterial({ color: 0x1d5aa6, roughness: 0.5, metalness: 0.3 });
    const steel = M.galv || new THREE.MeshStandardMaterial({ color: 0xb0b6bb, roughness: 0.4, metalness: 0.8 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x25272a, roughness: 0.6, metalness: 0.5 });
    const yellow = new THREE.MeshStandardMaterial({ color: 0xf2b200, roughness: 0.6 });
    // pad with a kerb on the long sides, a darker wet strip and a drain channel down the middle
    A(bx(PAD_W, 0.08, PAD_D, 0, 0.04, 0), conc, false);
    A(mergeG([bx(0.25, 0.22, PAD_D, -PAD_W / 2 + 0.125, 0.11, 0), bx(0.25, 0.22, PAD_D, PAD_W / 2 - 0.125, 0.11, 0)]), conc);
    A(bx(PAD_W - 1.6, 0.012, PAD_D - 1.2, 0, 0.086, 0), wetConc, false);
    const grate = []; for (let z = -PAD_D / 2 + 0.6; z < PAD_D / 2 - 0.5; z += 0.12) grate.push(bx(0.5, 0.02, 0.05, 0, 0.1, z));
    A(mergeG([...grate, bx(0.04, 0.025, PAD_D - 1, -0.27, 0.1, 0), bx(0.04, 0.025, PAD_D - 1, 0.27, 0.1, 0)]), dark, false);
    // hazard stripes at both ends of the kerbs
    const hz = []; for (const sx of [-1, 1]) for (const sz of [-1, 1]) hz.push(bx(0.27, 0.24, 0.9, sx * (PAD_W / 2 - 0.125), 0.12, sz * (PAD_D / 2 - 0.45)));
    A(mergeG(hz), yellow);
    // two spray arches: box-section posts on base plates, a top beam, and spray bars with nozzles down both posts
    const frame = [], pipes = [], nozz = [];
    this.nozzles = [];
    for (const z of [-2.2, 2.2]) {
      for (const sx of [-1, 1]) {
        frame.push(rbox(0.22, ARCH_H, 0.22, 0.03, sx * POST_X, ARCH_H / 2, z), bx(0.5, 0.04, 0.5, sx * POST_X, 0.02, z), bx(0.02, 0.45, 0.3, sx * (POST_X - 0.12), 0.3, z, 0, 0, sx * 0.5));
        pipes.push(cy(0.03, 0.03, ARCH_H - 1.2, 10, sx * (POST_X - 0.18), ARCH_H / 2, z));
        for (let y = 0.9; y < ARCH_H - 0.5; y += 0.75) { nozz.push(cy(0.035, 0.02, 0.1, 8, sx * (POST_X - 0.26), y, z, 0, 0, sx * Math.PI / 2)); this.nozzles.push(new THREE.Vector3(sx * (POST_X - 0.3), y, z)); }
      }
      frame.push(rbox(POST_X * 2 + 0.22, 0.24, 0.22, 0.03, 0, ARCH_H, z));
      pipes.push(cy(0.03, 0.03, POST_X * 2 - 0.5, 10, 0, ARCH_H - 0.2, z, 0, 0, Math.PI / 2));
      for (let x = -POST_X + 0.7; x < POST_X - 0.5; x += 0.8) { nozz.push(cy(0.035, 0.02, 0.1, 8, x, ARCH_H - 0.27, z)); this.nozzles.push(new THREE.Vector3(x, ARCH_H - 0.32, z)); }
    }
    frame.push(rbox(0.16, 0.16, 4.4, 0.02, -POST_X, ARCH_H - 0.5, 0), rbox(0.16, 0.16, 4.4, 0.02, POST_X, ARCH_H - 0.5, 0));
    A(mergeG(frame), blue); A(mergeG(pipes), steel); A(mergeG(nozz), dark);
    // water tank, pump skid and the hose up to the gantry
    const tx = -POST_X - 1.7;
    A(mergeG([cy(0.95, 0.95, 2.3, 28, tx, 1.45, 0), cy(0.98, 0.98, 0.06, 28, tx, 0.9, 0), cy(0.98, 0.98, 0.06, 28, tx, 2.0, 0)]), new THREE.MeshStandardMaterial({ color: 0x2d76c8, roughness: 0.45, metalness: 0.1 }));
    A(mergeG([cy(0.3, 0.3, 0.08, 16, tx, 2.64, 0), bx(1.9, 0.3, 1.9, tx, 0.15, 0), rbox(0.7, 0.55, 0.9, 0.04, tx + 0.1, 0.42, 1.7), cy(0.16, 0.16, 0.5, 14, tx + 0.1, 0.5, 2.25, Math.PI / 2)]), dark);
    A(mergeG([tubeAB(new THREE.Vector3(tx + 0.4, 0.55, 1.9), new THREE.Vector3(-POST_X, 0.6, 2.2), 0.04), hose([[tx + 0.3, 0.6, 0.9], [tx + 0.6, 0.35, 1.3], [tx + 0.2, 0.5, 1.5]], 0.035, 12)]), steel);
    // sign on the top beam, both ways
    for (const [z, ry] of [[-2.2 - 0.12, Math.PI], [2.2 + 0.12, 0]]) {
      const s = label('WASH BAY', 3.4, 0.6, '#ffffff', '#1d5aa6'); s.position.set(0, ARCH_H + 0.45, z); s.rotation.y = ry; fixed.add(s);
      A(bx(3.5, 0.7, 0.05, 0, ARCH_H + 0.45, z - Math.sign(z) * 0.03), blue);
    }
    // status lamp: amber while washing, green when clean
    this.lamp = new THREE.Mesh(cy(0.09, 0.09, 0.16, 14, POST_X, ARCH_H + 0.22, 2.2), new THREE.MeshStandardMaterial({ color: 0x29ff6a, emissive: 0x18c040, emissiveIntensity: 0.3 }));
    this.lamp.userData.keep = true; root.add(this.lamp);
    bakeDeep(fixed);
    root.updateMatrixWorld(true);
    // posts and tank are solid
    if (game.physics) {
      const w = game.physics.world, body = w.createRigidBody(RAPIER.RigidBodyDesc.fixed());
      const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
      const add = (hx, hy, hz, x, y, z) => { const p = new THREE.Vector3(x, y, z).applyQuaternion(q).add(pos); w.createCollider(RAPIER.ColliderDesc.cuboid(hx, hy, hz).setTranslation(p.x, p.y, p.z).setRotation(q), body); };
      for (const z of [-2.2, 2.2]) for (const sx of [-1, 1]) add(0.14, ARCH_H / 2, 0.14, sx * POST_X, ARCH_H / 2, z);
      add(0.95, 1.3, 0.95, tx, 1.3, 0); add(0.4, 0.35, 0.5, tx + 0.1, 0.4, 1.75);
    }
    this.washing = null; this.t = 0; this.sprayT = 0; this._v = new THREE.Vector3(); this._l = new THREE.Vector3();
  }

  // is this point on the pad (between the arches)?
  onPad(p) {
    this._l.copy(p).sub(this.pos).applyAxisAngle(THREE.Object3D.DEFAULT_UP, -this.yaw);
    return Math.abs(this._l.x) < PAD_W / 2 - 0.6 && Math.abs(this._l.z) < PAD_D / 2 - 1.5;
  }

  update(dt, machines) {
    const g = this.g;
    let m = null;
    for (const c of machines) if (Math.abs(c.speed) < 0.6 && c.dirt > 0.02 && this.onPad(c.root.position)) { m = c; break; }
    if (m !== this.washing) {
      if (m && m === g.driving) g.ui.toast('🚿 Washing… stay on the pad', true, 2500);
      this.washing = m;
    }
    this.lamp.material.color.setHex(m ? 0xffa316 : 0x29ff6a); this.lamp.material.emissive.setHex(m ? 0xff8a00 : 0x18c040);
    this.lamp.material.emissiveIntensity = m ? (Math.sin(performance.now() * 0.014) > 0 ? 2.6 : 0.4) : 0.5;
    if (!m) return;
    const before = m.dirt;
    m.dirt = before - dt * 0.14; // caked to spotless in about 7 seconds
    if (before > 0.02 && m.dirt <= 0.02) { m.dirt = 0; if (m === g.driving) { g.ui.toast('✨ Spotless!', true, 2500); g.audio.click(); g.ach.bump('washes'); } }
    // jets from the nozzles toward the machine, mist and run-off
    this.sprayT -= dt * 130 * g.fx.quality;
    while (this.sprayT <= 0) {
      this.sprayT += 1;
      const n = this.nozzles[(Math.random() * this.nozzles.length) | 0];
      this._v.copy(n).applyAxisAngle(THREE.Object3D.DEFAULT_UP, this.yaw).add(this.pos);
      this._l.set(m.root.position.x + (Math.random() - 0.5) * 2, 0.6 + Math.random() * 2.4, m.root.position.z + (Math.random() - 0.5) * 3).sub(this._v).normalize();
      g.fx.sparks(this._v, 0xcfe9ff, 1, 9, { life: 0.5, gravity: 5, drag: 0.2, up: 0 }, this._l);
      if (Math.random() < 0.25) { this._v.addScaledVector(this._l, 2 + Math.random() * 1.5); g.fx.dust(this._v, 0xdfeeff, 1, 0.8, { alpha: 0.22, size: 0.6, life: 0.9, speed: 0.4 }); }
    }
    this.t -= dt;
    if (this.t <= 0) { this.t = 0.35; g.audio.splash(m.root.position, 0.25); }
  }
}
