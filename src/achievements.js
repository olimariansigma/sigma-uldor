// Achievements: goals tracked from what you do (crushing, driving, washing, building...). Kept per player in the
// browser, across worlds and modes. Unlocking one pops a banner; in progression it also pays a small bonus.
const KEY = 'wy_achievements_v1';
const BONUS = 250;

export const ACHIEVEMENTS = [
  { id: 'crush1', icon: '⛏️', name: 'First load', desc: 'Crush your first rubble', stat: 'crushKg', need: 1 },
  { id: 'crush1t', icon: '🪨', name: 'One tonne down', desc: 'Crush 1,000 kg', stat: 'crushKg', need: 1000, unit: 'kg' },
  { id: 'crush10t', icon: '🏗️', name: 'Heavy hitter', desc: 'Crush 10,000 kg', stat: 'crushKg', need: 10000, unit: 'kg' },
  { id: 'crush50t', icon: '👑', name: 'Demolition boss', desc: 'Crush 50,000 kg', stat: 'crushKg', need: 50000, unit: 'kg' },
  { id: 'drive3', icon: '🚜', name: 'Test driver', desc: 'Drive 3 different machines', stat: 'drove', need: 3 },
  { id: 'drive12', icon: '🔑', name: 'Fleet manager', desc: 'Drive 12 different machines', stat: 'drove', need: 12 },
  { id: 'driveAll', icon: '🏆', name: 'Seen it all', desc: 'Drive every machine in the game', stat: 'drove', need: 'all' },
  { id: 'dist', icon: '🛣️', name: 'Road trip', desc: 'Drive 2 km in total', stat: 'dist', need: 2000, unit: 'm' },
  { id: 'wash', icon: '🚿', name: 'Squeaky clean', desc: 'Wash a machine spotless in the wash bay', stat: 'washes', need: 1 },
  { id: 'boom', icon: '💥', name: 'Fire in the hole', desc: 'Set off a demolition charge', stat: 'charges', need: 1 },
  { id: 'boom25', icon: '🧨', name: 'Blast master', desc: 'Set off 25 demolition charges', stat: 'charges', need: 25 },
  { id: 'bricks20', icon: '🧱', name: 'Bricklayer', desc: 'Have 20 pressed blocks laid in mortar', stat: 'laid', need: 20 },
  { id: 'bricks150', icon: '🏠', name: 'Master builder', desc: 'Have 150 pressed blocks laid in mortar', stat: 'laid', need: 150 },
  { id: 'accident', icon: '🚨', name: 'First responder', desc: 'Clear an accident and rebuild the wall', stat: 'accidents', need: 1 },
  { id: 'accident5', icon: '🚑', name: 'Emergency crew', desc: 'Clear 5 accidents', stat: 'accidents', need: 5 },
  { id: 'roads', icon: '🕳️', name: 'Road crew', desc: 'Fill and compact 5 potholes', stat: 'holes', need: 5 },
  { id: 'night', icon: '🌙', name: 'Night shift', desc: 'Work a machine for a minute after dark', stat: 'nightWork', need: 60, unit: 's' },
  { id: 'photo', icon: '📸', name: 'Site photographer', desc: 'Open photo mode', stat: 'photos', need: 1 },
];

export class Achievements {
  constructor(game) {
    this.g = game; this.t = 0; this.lastCrush = null; this.lastHoles = null;
    let d = null; try { d = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* fresh */ }
    this.stats = Object.assign({ crushKg: 0, drove: {}, dist: 0, washes: 0, charges: 0, laid: 0, accidents: 0, holes: 0, nightWork: 0, photos: 0 }, d && d.stats);
    this.done = (d && d.done) || {};
    this.dirty = false; this.saveT = 0;
  }
  need(a) { return a.need === 'all' ? this.g.machineSpecs().length : a.need; }
  value(a) { const v = this.stats[a.stat]; return typeof v === 'object' ? Object.keys(v).length : v; }
  get count() { return ACHIEVEMENTS.filter((a) => this.done[a.id]).length; }
  bump(stat, n = 1) { this.stats[stat] = (this.stats[stat] || 0) + n; this.dirty = true; this.check(); }

  update(dt) {
    const g = this.g, s = this.stats;
    const m = g.driving;
    if (m) {
      if (!s.drove[m.spec.id]) { s.drove[m.spec.id] = 1; this.dirty = true; }
      const sp = Math.abs(m.speed);
      if (sp > 0.3) { s.dist += sp * dt; this.dirty = true; }
      if (g.dn && g.dn.night > 0.7 && m.hyd > 0.25) { s.nightWork += dt; this.dirty = true; }
    }
    this.t -= dt;
    if (this.t > 0) return;
    this.t = 1;
    // crusher total and repaired potholes: count what was added since the last look (a new world starts lower)
    const ck = g.crusher.totalKg;
    if (this.lastCrush != null && ck > this.lastCrush) { s.crushKg += ck - this.lastCrush; this.dirty = true; }
    this.lastCrush = ck;
    const hc = g.road.compacted;
    if (this.lastHoles != null && hc > this.lastHoles) { s.holes += hc - this.lastHoles; this.dirty = true; }
    this.lastHoles = hc;
    // pressed blocks standing in mortar right now, not counting accident-site walls (your best so far counts)
    let laid = 0; const inc = g.incidents; for (const p of g.demo.pieces) if (p.brick && p.state === 0 && !(inc && inc.atSite(p.pos))) laid++;
    if (laid > s.laid) { s.laid = laid; this.dirty = true; }
    if (document.body.classList.contains('photo') && !s.photos) { s.photos = 1; this.dirty = true; }
    if (this.dirty) this.check();
    this.saveT -= 1;
    if (this.dirty && this.saveT <= 0) { this.saveT = 5; this.save(); }
  }

  check() {
    const g = this.g;
    for (const a of ACHIEVEMENTS) {
      if (this.done[a.id] || this.value(a) < this.need(a)) continue;
      this.done[a.id] = Date.now();
      const paid = g.prog && !g.prog.remote;
      if (paid) g.prog.earn(BONUS, false);
      g.ui.bigPop(`<b>${a.icon} ${a.name}</b><small>Achievement unlocked · ${a.desc}${paid ? ` · +$${BONUS}` : ''}</small>`, 'job');
      if (g.audio.bigCash) g.audio.bigCash();
      this.save();
    }
  }
  save() { this.dirty = false; try { localStorage.setItem(KEY, JSON.stringify({ stats: this.stats, done: this.done })); } catch (e) { /* private mode */ } }
}
