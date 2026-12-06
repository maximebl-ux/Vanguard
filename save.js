'use strict';
/* ==================== Local Player Identity & Versioned Save System ==================== */
const SaveSys = {
  KEY: 'vanguard_strike_profile_v1',
  VERSION: 1,
  data: null,

  genId() {
    const seg = () => Math.random().toString(36).slice(2, 6).toUpperCase();
    return `VG-${seg()}-${seg()}`;
  },

  defaults(username = '') {
    return {
      version: this.VERSION,
      playerId: this.genId(),
      username,
      createdAt: Date.now(),
      lastDaily: 0,
      dailyStreak: 0,
      level: 1,
      xp: 0,
      credits: 1200, // Starter credits so player can try a case or unlock a weapon soon
      stats: { kills: 0, deaths: 0, headshots: 0, matches: 0, wins: 0, shots: 0, hits: 0 },
      weaponStats: {}, // { weaponId: { kills, headshots } }
      unlockedWeapons: ['vx47', 'mp9', 'uspx', 'aw50'],
      ownedSkins: ['vx47_slate', 'mp9_slate', 'uspx_slate', 'aw50_slate', 'vx47_carbon'],
      equipped: { primary: 'vx47', secondary: 'uspx', skins: { vx47: 'vx47_carbon', mp9: 'mp9_slate', uspx: 'uspx_slate', aw50: 'aw50_slate' } },
      achievements: {},
      challenges: null,
      matchHistory: [],
      settings: {
        graphics: 'medium', // low | medium | high | ultra
        resScale: 1.0,
        shadows: true,
        fov: 78,
        mouseSens: 1.0,
        touchSens: 1.0,
        touchHud: 'auto', // auto | on | off
        touchScale: 1.0,
        showFps: true,
        sfxVol: 0.7,
        muted: false
      }
    };
  },

  load() {
    let raw = null;
    try { raw = localStorage.getItem(this.KEY); } catch (e) { raw = null; }
    if (!raw) { this.data = this.defaults(''); return false; }
    try {
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || !parsed.playerId) throw new Error('corrupt');
      this.data = this.migrate(parsed);
      return !!this.data.username;
    } catch (e) {
      // Corruption recovery: preserve raw backup key and create fresh profile safely
      try { localStorage.setItem(this.KEY + '_corrupt_bak', raw); } catch (_) {}
      this.data = this.defaults('');
      return false;
    }
  },

  migrate(d) {
    const def = this.defaults(d.username || 'Operator');
    const out = Object.assign(def, d);
    out.stats = Object.assign(def.stats, d.stats || {});
    out.equipped = Object.assign(def.equipped, d.equipped || {});
    out.equipped.skins = Object.assign({}, def.equipped.skins, (d.equipped && d.equipped.skins) || {});
    out.settings = Object.assign(def.settings, d.settings || {});
    out.version = this.VERSION;
    return out;
  },

  save() {
    if (!this.data) return false;
    try { localStorage.setItem(this.KEY, JSON.stringify(this.data)); return true; }
    catch (e) { return false; }
  },

  exportCode() {
    return btoa(unescape(encodeURIComponent(JSON.stringify(this.data))));
  },

  importCode(str) {
    try {
      const s = (str || '').trim(); if (!s) return false;
      const json = s.startsWith('{') ? s : decodeURIComponent(escape(atob(s)));
      const parsed = JSON.parse(json);
      if (!parsed || !parsed.playerId) return false;
      this.data = this.migrate(parsed);
      this.save();
      return true;
    } catch (e) { return false; }
  },

  xpForNext(lvl) { return 250 + lvl * lvl * 90; },

  addXp(amt) {
    const d = this.data; d.xp += amt;
    let leveled = false;
    while (d.xp >= this.xpForNext(d.level)) {
      d.xp -= this.xpForNext(d.level); d.level++; d.credits += 250; leveled = true;
    }
    this.save();
    return leveled;
  }
};
