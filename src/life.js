// Ambient life: wind in the trees, ripples drifting over the lake, a flock of birds circling over the yard.
import * as THREE from 'three';

// shared wind clock + strength (the tree materials read these as uniforms)
export const WIND = { t: { value: 0 }, s: { value: 1 } };

// make a vertex-coloured foliage material sway: crowns lean with slow gusts and flutter a little, more the higher up
export function windSway(mat, from = 1.5) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uWindT = WIND.t; sh.uniforms.uWindS = WIND.s;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uWindT, uWindS;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        {
          #ifdef USE_INSTANCING
            vec3 wO = instanceMatrix[3].xyz;
          #else
            vec3 wO = vec3(0.0);
          #endif
          float wHt = max(0.0, transformed.y - ${from.toFixed(2)});
          float wPh = wO.x * 0.13 + wO.z * 0.17;
          float gust = sin(uWindT * 0.9 + wPh) * 0.6 + sin(uWindT * 0.37 + wPh * 0.5) * 0.4;
          transformed.x += (gust * 0.022 + sin(uWindT * 3.3 + wPh * 3.0 + transformed.y * 1.7 + transformed.z * 2.1) * 0.006) * wHt * uWindS;
          transformed.z += (cos(uWindT * 0.75 + wPh * 1.3) * 0.014 + cos(uWindT * 2.9 + wPh * 2.0 + transformed.x * 2.3) * 0.006) * wHt * uWindS;
        }`);
  };
  mat.customProgramCacheKey = () => 'windSway' + from;
  return mat;
}

const N_BIRDS = 14;
export class Life {
  constructor(game) {
    this.g = game;
    // birds: a body and two wings each, three instanced meshes for the whole flock
    const mat = new THREE.MeshStandardMaterial({ color: 0x2b2a2e, roughness: 0.8, side: THREE.DoubleSide });
    const body = new THREE.ConeGeometry(0.09, 0.5, 6).rotateX(Math.PI / 2); // nose toward +z
    const tail = new THREE.BufferGeometry(); tail.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.2, -0.12, 0, -0.42, 0.12, 0, -0.42], 3)); tail.computeVertexNormals();
    const wing = (s) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.14, 0, 0, -0.12, s * 0.62, 0, -0.06, 0, 0, 0.14, s * 0.62, 0, -0.06, s * 0.5, 0, 0.1], 3)); g.computeVertexNormals(); return g; };
    this.body = new THREE.InstancedMesh(body, mat, N_BIRDS); this.tail = new THREE.InstancedMesh(tail, mat, N_BIRDS);
    this.wl = new THREE.InstancedMesh(wing(-1), mat, N_BIRDS); this.wr = new THREE.InstancedMesh(wing(1), mat, N_BIRDS);
    for (const m of [this.body, this.tail, this.wl, this.wr]) { m.frustumCulled = false; m.castShadow = false; m.raycast = () => {}; game.scene.add(m); }
    this.birds = [];
    for (let i = 0; i < N_BIRDS; i++) this.birds.push({ flock: i < 9 ? 0 : 1, a: Math.random() * 6.28, r: 0.75 + Math.random() * 0.5, h: (Math.random() - 0.5) * 7, ph: Math.random() * 6.28, sp: 0.9 + Math.random() * 0.2, lag: Math.random() * 0.9 });
    this.flocks = [{ c: new THREE.Vector3(-10, 34, -40), R: 62, w: 0.17, a: 0 }, { c: new THREE.Vector3(40, 46, 30), R: 85, w: -0.11, a: 2 }];
    this.t = 0; this.vis = 1;
    this._m = new THREE.Matrix4(); this._w = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._e = new THREE.Euler(); this._p = new THREE.Vector3(); this._s = new THREE.Vector3(1, 1, 1);
  }

  update(dt) {
    const g = this.g, wx = g.weather ? g.weather.amount : 0;
    WIND.t.value += dt * (1 + wx * 0.8); WIND.s.value += ((1 + wx * 2.2) - WIND.s.value) * Math.min(1, dt * 0.5);
    // ripples drift across the lake
    const wn = g.env.water && g.env.water.material.normalMap;
    if (wn) { wn.offset.x = (wn.offset.x + dt * 0.012 * WIND.s.value) % 1; wn.offset.y = (wn.offset.y + dt * 0.007) % 1; }
    // birds are out by day in dry weather
    const day = g.dn ? g.dn.day : 1;
    const want = day > 0.25 && wx < 0.45 ? 1 : 0;
    this.vis += (want - this.vis) * Math.min(1, dt * 0.4);
    const show = this.vis > 0.02;
    this.body.visible = this.tail.visible = this.wl.visible = this.wr.visible = show;
    if (!show) return;
    this.t += dt;
    for (const f of this.flocks) f.a += dt * f.w;
    for (let i = 0; i < N_BIRDS; i++) {
      const b = this.birds[i], f = this.flocks[b.flock], dir = Math.sign(f.w);
      const a = f.a - dir * b.lag + Math.sin(this.t * 0.21 + b.ph) * 0.12, R = f.R * b.r + Math.sin(this.t * 0.33 + b.ph * 2) * 5;
      // when the flock leaves (dusk, rain) it climbs away and shrinks out of sight
      const away = 1 - this.vis;
      this._p.set(f.c.x + Math.cos(a) * R, f.c.y + b.h + Math.sin(this.t * 0.4 + b.ph) * 2.5 + away * 60, f.c.z + Math.sin(a) * R);
      // heading: tangent of the circle; bank into the turn
      const hx = -Math.sin(a) * dir, hz = Math.cos(a) * dir;
      this._e.set(Math.sin(this.t * 0.4 + b.ph + 1.5) * 0.12, Math.atan2(hx, hz), -dir * 0.32, 'YXZ');
      this._q.setFromEuler(this._e);
      this._s.setScalar(1.5 * (1 - away * 0.9));
      this._m.compose(this._p, this._q, this._s);
      this.body.setMatrixAt(i, this._m); this.tail.setMatrixAt(i, this._m);
      // flap in bursts, glide in between
      const cyc = (this.t * 0.23 * b.sp + b.ph) % 1, flap = cyc < 0.68 ? Math.sin(this.t * 13 * b.sp + b.ph) * 0.75 : 0.12;
      this.wl.setMatrixAt(i, this._w.makeRotationZ(-flap).premultiply(this._m));
      this.wr.setMatrixAt(i, this._w.makeRotationZ(flap).premultiply(this._m));
    }
    this.body.instanceMatrix.needsUpdate = this.tail.instanceMatrix.needsUpdate = this.wl.instanceMatrix.needsUpdate = this.wr.instanceMatrix.needsUpdate = true;
  }
}
