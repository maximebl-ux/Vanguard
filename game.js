'use strict';
/* ==================== VANGUARD // STRIKE — Main Three.js Engine & Match Loop ==================== */
const Game = {
  state: 'loading', // loading | menu | match | pause | end
  renderer: null, scene: null, camera: null,
  menuScene: null, menuCam: null, showcaseMesh: null,
  mapId: 'urban', modeId: 'tdm', mode: MODES[0],
  scores: { t1: 0, t2: 0 }, timeLeft: 300, domTick: 0,
  tracers: [], impacts: [],
  fps: 60, fpsAcc: 0, fpsFrames: 0, clockT: 0,

  boot() {
    const fill = document.getElementById('load-fill'), st = document.getElementById('load-status');
    if (typeof THREE === 'undefined') {
      st.textContent = 'WebGL / Three.js failed to load (offline or CDN blocked). Please connect to the internet or host three.min.js locally.';
      return;
    }
    fill.style.width = '40%'; st.textContent = 'Loading local operator profile...';
    const hasProfile = SaveSys.load();
    if (!SaveSys.data.challenges) SaveSys.data.challenges = CHALLENGE_POOL.map(x => Object.assign({ prog: 0, claimed: false }, x));

    fill.style.width = '75%'; st.textContent = 'Initialising Three.js WebGL renderer...';
    const cv = document.getElementById('game-canvas');
    this.renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: SaveSys.data.settings.graphics !== 'low', powerPreference: 'high-performance' });
    this.renderer.shadowMap.enabled = SaveSys.data.settings.shadows;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // Gameplay scene
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(SaveSys.data.settings.fov, window.innerWidth / window.innerHeight, 0.08, 260);
    this.scene.add(this.camera);

    // 3D Menu Weapon Showcase scene
    this.menuScene = new THREE.Scene();
    this.menuScene.background = new THREE.Color(0x0b0f17);
    this.menuCam = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 30);
    this.menuCam.position.set(-0.32, 0.14, 1.35);
    this.menuScene.add(new THREE.HemisphereLight(0xdbeafe, 0x0f172a, 1.1));
    const ml = new THREE.DirectionalLight(0xfff7ed, 1.9); ml.position.set(3, 4, 3); this.menuScene.add(ml);
    const ml2 = new THREE.DirectionalLight(0x38bdf8, 1.2); ml2.position.set(-3, 1, -2); this.menuScene.add(ml2);
    // Floor grid in menu showcase
    const grid = new THREE.GridHelper(12, 24, 0x38bdf8, 0x1e293b); grid.position.y = -0.32; this.menuScene.add(grid);

    Player.init(this.camera);
    BotSys.init(this.scene);
    UI.init();
    this.applyGraphics();
    window.addEventListener('resize', () => this.onResize());
    this.onResize();

    // Periodic auto-save every 30s
    setInterval(() => { if (SaveSys.data && SaveSys.data.username) SaveSys.save(); }, 30000);

    fill.style.width = '100%'; st.textContent = 'Ready.';
    setTimeout(() => {
      document.getElementById('scr-loading').classList.remove('show');
      this.state = 'menu';
      this.updateMenuShowcase();
      if (!hasProfile) document.getElementById('scr-onboard').classList.add('show');
      else UI.showMenu();
    }, 320);

    let last = performance.now();
    const tick = now => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      this.update(dt);
      this.render();
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  },

  applyGraphics() {
    const s = SaveSys.data.settings;
    const dprCap = s.graphics === 'low' ? 1 : s.graphics === 'medium' ? 1.5 : 2;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap) * s.resScale);
    this.renderer.shadowMap.enabled = s.shadows && s.graphics !== 'low';
    this.onResize();
  },

  applyTouchHud() {
    const show = this.state === 'match' && Player.isTouchMode();
    document.getElementById('touch-hud').classList.toggle('hidden', !show);
  },

  onResize() {
    const w = window.innerWidth, h = window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    this.menuCam.aspect = w / h; this.menuCam.updateProjectionMatrix();
  },

  updateMenuShowcase() {
    if (!this.menuScene) return;
    if (this.showcaseMesh) this.menuScene.remove(this.showcaseMesh);
    const wid = SaveSys.data.equipped.primary || 'vx47';
    const sid = SaveSys.data.equipped.skins[wid] || (wid + '_slate');
    this.showcaseMesh = SkinEngine.buildWeaponMesh(wid, sid);
    this.showcaseMesh.position.set(0.18, 0.02, 0);
    this.showcaseMesh.scale.setScalar(1.3);
    this.menuScene.add(this.showcaseMesh);
  },

  startMatch(mapId, modeId, diffKey, botCount) {
    this.mapId = mapId; this.modeId = modeId;
    this.mode = MODES.find(m => m.id === modeId) || MODES[0];
    this.scores = { t1: 0, t2: 0 };
    this.timeLeft = this.mode.time;
    this.clearFx();

    MapSys.load(this.scene, mapId, modeId);
    Player.setupMatch();
    BotSys.populate(modeId, diffKey, botCount);

    document.getElementById('scr-menu').classList.add('hidden');
    document.getElementById('scr-pause').classList.remove('show');
    document.getElementById('hud').classList.remove('hidden');
    document.getElementById('hud-mode').textContent = this.mode.name.toUpperCase();
    document.getElementById('hud-t1-lbl').textContent = this.mode.teams ? 'VANGUARD' : SaveSys.data.username.toUpperCase();
    document.getElementById('hud-t2-lbl').textContent = this.mode.teams ? 'PHANTOM' : 'LEADER';
    document.getElementById('hud-dom').classList.toggle('hidden', modeId !== 'dom');
    document.getElementById('hud-fps').classList.toggle('hidden', !SaveSys.data.settings.showFps);
    document.getElementById('kill-feed').innerHTML = '';

    this.state = 'match';
    this.applyTouchHud();
    document.getElementById('lock-hint').classList.toggle('hidden', Player.isTouchMode());
    UI.showBanner(`${this.mode.name.toUpperCase()} — DEPLOYED`, 2.0);
  },

  pauseMatch() {
    if (this.state !== 'match') return;
    this.state = 'pause';
    if (document.pointerLockElement) document.exitPointerLock();
    document.getElementById('scr-pause').classList.add('show');
  },
  resumeMatch() {
    if (this.state !== 'pause') return;
    document.getElementById('scr-pause').classList.remove('show');
    this.state = 'match';
    const cv = document.getElementById('game-canvas');
    if (!Player.isTouchMode()) { try { cv.requestPointerLock && cv.requestPointerLock(); } catch (_) {} }
  },
  leaveMatch() {
    document.getElementById('scr-pause').classList.remove('show');
    this.returnToMenu();
  },
  returnToMenu() {
    if (document.pointerLockElement) document.exitPointerLock();
    this.state = 'menu';
    document.getElementById('scope-overlay').classList.add('hidden');
    document.getElementById('touch-hud').classList.add('hidden');
    UI.showMenu();
  },

  /* ---------- Pooled / Lightweight Bullet Tracers & Impact Sparks ---------- */
  spawnTracer(from, to, color) {
    const geo = new THREE.BufferGeometry().setFromPoints([from, to]);
    const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.9 });
    const line = new THREE.Line(geo, mat);
    this.scene.add(line);
    this.tracers.push({ mesh: line, life: 0.09 });
  },
  spawnImpact(pos, color) {
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.11, 0.11),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95 })
    );
    m.position.copy(pos); this.scene.add(m);
    this.impacts.push({ mesh: m, life: 0.25 });
  },
  clearFx() {
    for (const t of this.tracers) { this.scene.remove(t.mesh); t.mesh.geometry.dispose(); t.mesh.material.dispose(); }
    for (const p of this.impacts) { this.scene.remove(p.mesh); p.mesh.geometry.dispose(); p.mesh.material.dispose(); }
    this.tracers = []; this.impacts = [];
  },

  /* ---------- Progression Hooks ---------- */
  onPlayerKill(headshot) {
    const d = SaveSys.data;
    this.unlockAch('first_blood');
    if (d.stats.kills >= 50) this.unlockAch('veteran');
    if (d.stats.headshots >= 10) this.unlockAch('sharpshooter');
    for (const ch of (d.challenges || [])) {
      if (ch.metric === 'kills') ch.prog++;
      if (headshot && ch.metric === 'headshots') ch.prog++;
    }
  },
  unlockAch(id) {
    if (SaveSys.data.achievements[id]) return;
    SaveSys.data.achievements[id] = true;
    const a = ACHIEVEMENTS.find(x => x.id === id);
    if (a) { SaveSys.data.credits += 150; UI.toast(`🏆 Achievement: ${a.name} (+◈150 CR)`); }
    SaveSys.save();
  },

  finishMatch(victory) {
    if (this.state === 'end') return;
    this.state = 'end';
    if (document.pointerLockElement) document.exitPointerLock();
    document.getElementById('scope-overlay').classList.add('hidden');
    document.getElementById('touch-hud').classList.add('hidden');

    const d = SaveSys.data, ms = Player.matchStats;
    d.stats.matches++;
    if (victory) { d.stats.wins++; this.unlockAch('winner'); }
    if (ms.deaths <= 3) this.unlockAch('survivor');
    if (d.unlockedWeapons.length >= 6) this.unlockAch('arsenal');
    for (const ch of (d.challenges || [])) {
      if (ch.metric === 'matches') ch.prog++;
      if (victory && ch.metric === 'wins') ch.prog++;
    }
    const xpGain = 80 + ms.kills * 22 + ms.headshots * 12 + (victory ? 120 : 0);
    const crGain = 110 + ms.kills * 18 + (victory ? 160 : 0);
    d.credits += crGain;
    const leveled = SaveSys.addXp(xpGain);
    d.matchHistory.unshift({ result: victory ? 'VICTORY' : 'DEFEAT', mode: this.mode.name, map: (MAPS.find(m => m.id === this.mapId) || MAPS[0]).name, kills: ms.kills, deaths: ms.deaths });
    if (d.matchHistory.length > 20) d.matchHistory.length = 20;
    SaveSys.save();

    document.getElementById('me-result').textContent = victory ? 'VICTORY' : 'DEFEAT';
    document.getElementById('me-stats').innerHTML = `
      <div class="me-stat"><span class="dim">KILLS</span><b>${ms.kills}</b></div>
      <div class="me-stat"><span class="dim">DEATHS</span><b>${ms.deaths}</b></div>
      <div class="me-stat"><span class="dim">HEADSHOTS</span><b>${ms.headshots}</b></div>
      <div class="me-stat"><span class="dim">ACCURACY</span><b>${ms.shots ? Math.round(ms.hits / ms.shots * 100) : 0}%</b></div>`;
    document.getElementById('me-rewards').textContent = `REWARDS: +${xpGain} XP  •  +◈${crGain} CR${leveled ? '  •  LEVEL UP (+◈250 CR)!' : ''}`;
    document.getElementById('scr-match-end').classList.add('show');
  },

  /* ---------- Update & Render ---------- */
  update(dt) {
    this.clockT += dt;
    SkinEngine.updateAnimated(this.clockT);

    // FPS tracker
    this.fpsAcc += dt; this.fpsFrames++;
    if (this.fpsAcc >= 0.5) {
      this.fps = Math.round(this.fpsFrames / this.fpsAcc);
      this.fpsAcc = 0; this.fpsFrames = 0;
      document.getElementById('hud-fps').textContent = `${this.fps} FPS`;
    }

    if (this.state === 'menu') {
      if (this.showcaseMesh) {
        this.showcaseMesh.rotation.y = Math.PI / 2 - 0.35 + Math.sin(this.clockT * 0.55) * 0.45;
        this.showcaseMesh.position.y = 0.02 + Math.sin(this.clockT * 1.4) * 0.02;
      }
      UI.tickInspector(dt);
      return;
    }
    if (this.state !== 'match') return;

    Player.update(dt, this.camera);
    BotSys.update(dt);

    // FX decay
    for (let i = this.tracers.length - 1; i >= 0; i--) {
      const t = this.tracers[i]; t.life -= dt; t.mesh.material.opacity = Math.max(0, t.life / 0.09);
      if (t.life <= 0) { this.scene.remove(t.mesh); t.mesh.geometry.dispose(); t.mesh.material.dispose(); this.tracers.splice(i, 1); }
    }
    for (let i = this.impacts.length - 1; i >= 0; i--) {
      const p = this.impacts[i]; p.life -= dt; p.mesh.scale.setScalar(1 + (0.25 - p.life) * 4); p.mesh.material.opacity = Math.max(0, p.life / 0.25);
      if (p.life <= 0) { this.scene.remove(p.mesh); p.mesh.geometry.dispose(); p.mesh.material.dispose(); this.impacts.splice(i, 1); }
    }

    // Mode Rules & Scoreboard HUD
    if (this.modeId !== 'range') {
      this.timeLeft = Math.max(0, this.timeLeft - dt);
      const m = Math.floor(this.timeLeft / 60), s = Math.floor(this.timeLeft % 60);
      document.getElementById('hud-clock').textContent = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;

      if (this.modeId === 'dom') {
        this.domTick += dt;
        for (const z of MapSys.domZones) {
          let t1 = Player.alive && Math.hypot(Player.pos.x - z.x, Player.pos.z - z.z) < 4 ? 1 : 0, t2 = 0;
          for (const b of BotSys.bots) if (b.alive && Math.hypot(b.pos.x - z.x, b.pos.z - z.z) < 4) { if (b.team === 1) t1++; else t2++; }
          if (t1 > t2) z.owner = 1; else if (t2 > t1) z.owner = 2;
          z.ring.material.color.setHex(z.owner === 1 ? 0x0ea5e9 : z.owner === 2 ? 0xef4444 : 0x94a3b8);
        }
        if (this.domTick >= 1) {
          this.domTick -= 1;
          for (const z of MapSys.domZones) { if (z.owner === 1) this.scores.t1 += 2; else if (z.owner === 2) this.scores.t2 += 2; }
        }
        document.getElementById('hud-dom').innerHTML = MapSys.domZones.map(z => `<span class="dom-pt ${z.owner === 1 ? 'blue' : z.owner === 2 ? 'red' : ''}">${z.id}</span>`).join('');
      } else if (this.modeId === 'elim') {
        const a1 = (Player.alive ? 1 : 0) + BotSys.bots.filter(b => b.team === 1 && b.alive).length;
        const a2 = BotSys.bots.filter(b => b.team === 2 && b.alive).length;
        if (a1 === 0 || a2 === 0) {
          if (a2 === 0) this.scores.t1++; else this.scores.t2++;
          if (this.scores.t1 >= this.mode.target || this.scores.t2 >= this.mode.target) { this.finishMatch(this.scores.t1 >= this.scores.t2); return; }
          UI.showBanner(a2 === 0 ? 'ROUND WON — NEXT ROUND' : 'ROUND LOST — NEXT ROUND', 2);
          Player.spawn(); BotSys.bots.forEach(b => BotSys.spawnBot(b));
        }
      }

      const s1 = this.mode.teams ? this.scores.t1 : Player.matchStats.kills;
      const s2 = this.mode.teams ? this.scores.t2 : Math.max(0, ...BotSys.bots.map(b => b.kills));
      document.getElementById('hud-t1').textContent = s1;
      document.getElementById('hud-t2').textContent = s2;
      if (s1 >= this.mode.target || s2 >= this.mode.target || this.timeLeft <= 0) {
        this.finishMatch(s1 >= s2);
      }
    } else {
      document.getElementById('hud-clock').textContent = 'RANGE';
      document.getElementById('hud-t1').textContent = Player.matchStats.kills;
      document.getElementById('hud-t2').textContent = Player.matchStats.headshots;
    }
  },

  render() {
    if (this.state === 'menu') this.renderer.render(this.menuScene, this.menuCam);
    else if (this.state === 'match' || this.state === 'pause' || this.state === 'end') this.renderer.render(this.scene, this.camera);
  }
};

window.addEventListener('DOMContentLoaded', () => Game.boot());
