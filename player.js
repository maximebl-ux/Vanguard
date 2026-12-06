'use strict';
/* ==================== First-Person Controller, Combat & iPad Multitouch ==================== */
const Player = {
  pos: null,
  vel: null,
  yaw: 0, pitch: 0,
  hp: 100, maxHp: 100, alive: true, respawnT: 0,
  grounded: true, crouching: false, sprinting: false, sliding: 0, ads: false,
  eyeH: 1.65, bobT: 0, stepT: 0,
  slot: 0, // 0 = primary, 1 = secondary
  loadout: [], // [{ id, ammo, reserve }]
  fireCd: 0, reloadT: 0, inspectT: 0, recoilKick: 0, recoilPitch: 0, flashT: 0,
  vmGroup: null, vmMesh: null,
  keys: {}, mouseDown: false, locked: false,
  lastMouseX: null, lastMouseY: null, edgeTurn: 0,
  touch: { active: false, joyId: null, joyX: 0, joyY: 0, aimId: null, aimLastX: 0, aimLastY: 0, fire: false, sprint: false },
  matchStats: { kills: 0, deaths: 0, headshots: 0, shots: 0, hits: 0 },

  init(camera) {
    this.pos = new THREE.Vector3(0, 0, 0);
    this.vel = new THREE.Vector3(0, 0, 0);
    this.vmGroup = new THREE.Group();
    camera.add(this.vmGroup);
    this.bindInputs();
  },

  setupMatch() {
    const eq = SaveSys.data.equipped;
    const w1 = WEAPONS[eq.primary] || WEAPONS.vx47;
    const w2 = WEAPONS[eq.secondary] || WEAPONS.uspx;
    this.loadout = [
      { id: w1.id, ammo: w1.mag, reserve: w1.reserve },
      { id: w2.id, ammo: w2.mag, reserve: w2.reserve }
    ];
    this.slot = 0;
    this.matchStats = { kills: 0, deaths: 0, headshots: 0, shots: 0, hits: 0 };
    this.equipSlot(0);
    this.spawn();
  },

  spawn() {
    const sp = MapSys.spawns.t1[Math.floor(Math.random() * MapSys.spawns.t1.length)] || new THREE.Vector3(-36, 0, 0);
    this.pos.set(sp.x, 0, sp.z);
    this.vel.set(0, 0, 0);
    this.yaw = -Math.PI / 2; this.pitch = 0;
    this.hp = this.maxHp; this.alive = true; this.respawnT = 0;
    this.reloadT = 0; this.ads = false; this.sliding = 0;
    for (const l of this.loadout) { const w = WEAPONS[l.id]; l.ammo = w.mag; l.reserve = w.reserve; }
    this.updateAmmoHud();
    document.getElementById('hud-hp').textContent = '100';
    document.getElementById('hud-hp-fill').style.width = '100%';
  },

  curState() { return this.loadout[this.slot]; },
  curDef() { return WEAPONS[this.curState().id]; },

  equipSlot(idx) {
    this.slot = idx; this.reloadT = 0; this.inspectT = 0; this.ads = false;
    if (this.vmMesh) this.vmGroup.remove(this.vmMesh);
    const id = this.curState().id;
    const skinId = SaveSys.data.equipped.skins[id] || (id + '_slate');
    this.vmMesh = SkinEngine.buildWeaponMesh(id, skinId);
    this.vmGroup.add(this.vmMesh);
    document.getElementById('hud-wname').textContent = WEAPONS[id].name.toUpperCase();
    document.getElementById('slot-1').classList.toggle('act', idx === 0);
    document.getElementById('slot-2').classList.toggle('act', idx === 1);
    this.updateAmmoHud();
  },

  updateAmmoHud() {
    const st = this.curState(); if (!st) return;
    document.getElementById('hud-ammo').textContent = this.reloadT > 0 ? 'RLD' : st.ammo;
    document.getElementById('hud-reserve').textContent = st.reserve;
  },

  startReload() {
    const st = this.curState(), w = this.curDef();
    if (this.reloadT > 0 || st.ammo >= w.mag || st.reserve <= 0) return;
    this.reloadT = w.reload; this.ads = false; this.inspectT = 0;
    AudioSys.reload(); this.updateAmmoHud();
  },

  bindInputs() {
    window.addEventListener('keydown', e => {
      this.keys[e.code] = true;
      if (Game.state !== 'match') return;
      if (e.code === 'Tab') { e.preventDefault(); UI.showScoreboard(true); }
      if (e.code === 'KeyR') this.startReload();
      if (e.code === 'KeyF') this.inspectT = 1.6;
      if (e.code === 'Digit1') this.equipSlot(0);
      if (e.code === 'Digit2') this.equipSlot(1);
      if (e.code === 'Space' && this.grounded && this.alive) { this.vel.y = 7.2; this.grounded = false; }
      if ((e.code === 'ControlLeft' || e.code === 'KeyC') && this.sprinting && this.grounded && this.sliding <= 0) {
        this.sliding = 0.45;
      }
      if (e.code === 'Escape') Game.pauseMatch();
    });
    window.addEventListener('keyup', e => {
      this.keys[e.code] = false;
      if (e.code === 'Tab') UI.showScoreboard(false);
    });
    window.addEventListener('wheel', e => {
      if (Game.state !== 'match' || !this.alive) return;
      this.equipSlot(this.slot === 0 ? 1 : 0);
    }, { passive: true });

    const cv = document.getElementById('game-canvas');
    cv.addEventListener('mousedown', e => {
      if (Game.state !== 'match') return;
      AudioSys.init();
      if (!this.locked && !this.isTouchMode()) {
        try { cv.requestPointerLock && cv.requestPointerLock(); } catch (_) {}
      }
      if (e.button === 0) { this.mouseDown = true; if (!this.curDef().auto) this.tryFire(); }
      if (e.button === 2) this.ads = true;
    });
    window.addEventListener('mouseup', e => {
      if (e.button === 0) this.mouseDown = false;
      if (e.button === 2) this.ads = false;
    });
    cv.addEventListener('contextmenu', e => e.preventDefault());

    document.addEventListener('pointerlockchange', () => {
      this.locked = document.pointerLockElement === cv;
      if (this.locked) this.edgeTurn = 0;
      const hint = document.getElementById('lock-hint');
      if (hint) hint.classList.toggle('hidden', this.locked || this.isTouchMode() || Game.state !== 'match');
    });
    document.addEventListener('mousemove', e => {
      if (Game.state !== 'match' || !this.alive) { this.lastMouseX = null; this.lastMouseY = null; return; }
      const sens = 0.0024 * SaveSys.data.settings.mouseSens * (this.ads ? 0.55 : 1);
      let dx = 0, dy = 0;
      if (this.locked) {
        dx = e.movementX || 0; dy = e.movementY || 0;
        this.edgeTurn = 0;
      } else {
        if (this.lastMouseX !== null) {
          dx = e.clientX - this.lastMouseX;
          dy = e.clientY - this.lastMouseY;
        }
        this.lastMouseX = e.clientX; this.lastMouseY = e.clientY;
        // Hide lock hint once mouse aiming is active in Google Sites iframe
        const hint = document.getElementById('lock-hint');
        if (hint && (Math.abs(dx) > 2 || Math.abs(dy) > 2)) hint.classList.add('hidden');
        // Smooth edge-turn so you can spin 360° even when Google Sites blocks Pointer Lock
        const w = window.innerWidth || 1, edge = w * 0.10;
        if (e.clientX < edge) this.edgeTurn = (edge - e.clientX) / edge;
        else if (e.clientX > w - edge) this.edgeTurn = -(e.clientX - (w - edge)) / edge;
        else this.edgeTurn = 0;
      }
      this.yaw -= dx * sens * (this.locked ? 1 : 1.45);
      this.pitch = Math.max(-1.42, Math.min(1.42, this.pitch - dy * sens * (this.locked ? 1 : 1.25)));
    });
    window.addEventListener('mouseleave', () => { this.lastMouseX = null; this.lastMouseY = null; this.edgeTurn = 0; });

    this.bindTouchControls();
  },

  isTouchMode() {
    const pref = SaveSys.data.settings.touchHud;
    if (pref === 'on') return true;
    if (pref === 'off') return false;
    return this.touch.active || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  },

  bindTouchControls() {
    const joyZone = document.getElementById('touch-joy-zone');
    const knob = document.getElementById('touch-joy-knob');
    const aimZone = document.getElementById('touch-aim-zone');

    window.addEventListener('touchstart', () => {
      if (!this.touch.active) { this.touch.active = true; Game.applyTouchHud(); }
    }, { passive: true, once: true });

    joyZone.addEventListener('touchstart', e => {
      e.preventDefault(); AudioSys.init();
      const t = e.changedTouches[0]; this.touch.joyId = t.identifier;
      this.updateJoy(t, joyZone, knob);
    }, { passive: false });
    joyZone.addEventListener('touchmove', e => {
      e.preventDefault();
      for (const t of e.changedTouches) if (t.identifier === this.touch.joyId) this.updateJoy(t, joyZone, knob);
    }, { passive: false });
    const endJoy = e => {
      for (const t of e.changedTouches) if (t.identifier === this.touch.joyId) {
        this.touch.joyId = null; this.touch.joyX = 0; this.touch.joyY = 0;
        knob.style.transform = 'translate(0px,0px)';
      }
    };
    joyZone.addEventListener('touchend', endJoy); joyZone.addEventListener('touchcancel', endJoy);

    aimZone.addEventListener('touchstart', e => {
      e.preventDefault(); AudioSys.init();
      const t = e.changedTouches[0]; this.touch.aimId = t.identifier;
      this.touch.aimLastX = t.clientX; this.touch.aimLastY = t.clientY;
    }, { passive: false });
    aimZone.addEventListener('touchmove', e => {
      e.preventDefault();
      for (const t of e.changedTouches) if (t.identifier === this.touch.aimId) {
        const dx = t.clientX - this.touch.aimLastX, dy = t.clientY - this.touch.aimLastY;
        this.touch.aimLastX = t.clientX; this.touch.aimLastY = t.clientY;
        const sens = 0.0045 * SaveSys.data.settings.touchSens * (this.ads ? 0.5 : 1);
        this.yaw -= dx * sens; this.pitch = Math.max(-1.42, Math.min(1.42, this.pitch - dy * sens));
      }
    }, { passive: false });
    const endAim = e => { for (const t of e.changedTouches) if (t.identifier === this.touch.aimId) this.touch.aimId = null; };
    aimZone.addEventListener('touchend', endAim); aimZone.addEventListener('touchcancel', endAim);

    const holdBtn = (id, onDown, onUp) => {
      const b = document.getElementById(id);
      b.addEventListener('touchstart', e => { e.preventDefault(); AudioSys.init(); b.classList.add('on'); onDown(); }, { passive: false });
      b.addEventListener('touchend', e => { e.preventDefault(); b.classList.remove('on'); onUp && onUp(); }, { passive: false });
    };
    holdBtn('tb-fire', () => { this.touch.fire = true; if (!this.curDef().auto) this.tryFire(); }, () => { this.touch.fire = false; });
    holdBtn('tb-ads', () => { this.ads = !this.ads; });
    holdBtn('tb-jump', () => { if (this.grounded && this.alive) { this.vel.y = 7.2; this.grounded = false; } });
    holdBtn('tb-crouch', () => { this.crouching = !this.crouching; });
    holdBtn('tb-reload', () => { this.startReload(); });
    holdBtn('tb-sprint', () => { this.touch.sprint = !this.touch.sprint; });
    holdBtn('tb-swap', () => { this.equipSlot(this.slot === 0 ? 1 : 0); });
  },

  updateJoy(t, zone, knob) {
    const base = document.getElementById('touch-joy-base').getBoundingClientRect();
    const cx = base.left + base.width / 2, cy = base.top + base.height / 2;
    let dx = t.clientX - cx, dy = t.clientY - cy;
    const maxR = 45, d = Math.hypot(dx, dy);
    if (d > maxR) { dx = dx / d * maxR; dy = dy / d * maxR; }
    this.touch.joyX = dx / maxR; this.touch.joyY = dy / maxR;
    knob.style.transform = `translate(${dx}px,${dy}px)`;
  },

  tryFire() {
    if (!this.alive || this.fireCd > 0 || this.reloadT > 0) return;
    const st = this.curState(), w = this.curDef();
    if (st.ammo <= 0) { this.startReload(); return; }
    st.ammo--; this.fireCd = 60 / w.rpm; this.inspectT = 0;
    this.recoilKick = 1; this.flashT = 0.045;
    this.pitch = Math.min(1.42, this.pitch + w.recoilY * (this.ads ? 0.65 : 1));
    this.yaw += (Math.random() - 0.5) * w.recoilX;
    AudioSys.shoot(w.cat, 1);
    this.matchStats.shots++;
    SaveSys.data.stats.shots++;
    this.updateAmmoHud();

    // Hitscan pellets
    const cam = Game.camera;
    const origin = new THREE.Vector3(); cam.getWorldPosition(origin);
    const spread = (this.ads ? w.adsSpread : w.spread) * (this.grounded ? 1 : 2.1);
    const ray = new THREE.Raycaster(); ray.far = w.range;

    for (let p = 0; p < w.pellets; p++) {
      const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion);
      dir.x += (Math.random() - 0.5) * spread;
      dir.y += (Math.random() - 0.5) * spread;
      dir.z += (Math.random() - 0.5) * spread;
      dir.normalize();
      ray.set(origin, dir);

      const wallHits = ray.intersectObjects(MapSys.wallMeshes, false);
      const wallDist = wallHits.length ? wallHits[0].distance : w.range;
      const hitBot = BotSys.raycastHit(ray, wallDist, 1); // player is team 1

      if (hitBot) {
        const dmg = Math.round(w.dmg * (hitBot.head ? w.hsMul : 1));
        Game.spawnTracer(origin.clone().add(dir.clone().multiplyScalar(0.8)), hitBot.point, 0x38bdf8);
        Game.spawnImpact(hitBot.point, 0xef4444);
        this.matchStats.hits++; SaveSys.data.stats.hits++;
        UI.showHitmarker(hitBot.head);
        AudioSys.hit(hitBot.head);
        BotSys.damageBot(hitBot.bot, dmg, { name: SaveSys.data.username, team: 1, isPlayer: true, weaponId: w.id, head: hitBot.head });
      } else if (wallHits.length) {
        Game.spawnTracer(origin.clone().add(dir.clone().multiplyScalar(0.8)), wallHits[0].point, 0xfde047);
        Game.spawnImpact(wallHits[0].point, 0xf59e0b);
      } else {
        Game.spawnTracer(origin.clone().add(dir.clone().multiplyScalar(0.8)), origin.clone().add(dir.clone().multiplyScalar(w.range)), 0xfde047);
      }
    }
    if (st.ammo === 0) this.startReload();
  },

  takeDamage(dmg, attackerName) {
    if (!this.alive) return;
    this.hp = Math.max(0, this.hp - dmg);
    document.getElementById('hud-hp').textContent = Math.ceil(this.hp);
    document.getElementById('hud-hp-fill').style.width = (this.hp / this.maxHp * 100) + '%';
    const vig = document.getElementById('dmg-vignette');
    vig.style.opacity = '0.9'; setTimeout(() => { vig.style.opacity = '0'; }, 160);
    if (this.hp <= 0) {
      this.alive = false; this.ads = false; this.respawnT = Game.modeId === 'elim' ? 999 : 3.2;
      this.matchStats.deaths++; SaveSys.data.stats.deaths++;
      UI.addKillFeed(attackerName, SaveSys.data.username, false);
      UI.showBanner(`ELIMINATED BY ${attackerName.toUpperCase()}`, 2.2);
      if (Game.modeId === 'tdm') Game.scores.t2++;
    }
  },

  update(dt, camera) {
    if (!this.alive) {
      this.respawnT -= dt;
      if (this.respawnT <= 0 && Game.modeId !== 'elim') this.spawn();
      return;
    }
    // Reload timer
    if (this.reloadT > 0) {
      this.reloadT -= dt;
      if (this.reloadT <= 0) {
        const st = this.curState(), w = this.curDef();
        const need = Math.min(w.mag - st.ammo, st.reserve);
        st.ammo += need; st.reserve -= need; this.reloadT = 0; this.updateAmmoHud();
      }
    }
    this.fireCd = Math.max(0, this.fireCd - dt);
    if ((this.mouseDown || this.touch.fire) && this.curDef().auto) this.tryFire();

    // Smooth edge-turn + optional Q/E turning when Pointer Lock is blocked (e.g. Google Sites)
    if (!this.locked && this.edgeTurn !== 0) {
      this.yaw += this.edgeTurn * 2.4 * SaveSys.data.settings.mouseSens * dt;
    }
    if (this.keys.KeyQ) this.yaw += 2.2 * dt;
    if (this.keys.KeyE) this.yaw -= 2.2 * dt;

    // Movement input (Keyboard + Touch Joystick)
    let fwd = (this.keys.KeyW || this.keys.ArrowUp ? 1 : 0) - (this.keys.KeyS || this.keys.ArrowDown ? 1 : 0) - this.touch.joyY;
    let strafe = (this.keys.KeyD || this.keys.ArrowRight ? 1 : 0) - (this.keys.KeyA || this.keys.ArrowLeft ? 1 : 0) + this.touch.joyX;
    const len = Math.hypot(fwd, strafe); if (len > 1) { fwd /= len; strafe /= len; }

    const crouchKey = !!(this.keys.ControlLeft || this.keys.KeyC);
    if (!this.isTouchMode()) this.crouching = crouchKey || this.sliding > 0;
    this.sprinting = (this.keys.ShiftLeft || this.touch.sprint) && fwd > 0.3 && !this.crouching && !this.ads;
    if (this.sliding > 0) { this.sliding -= dt; fwd = 1; }

    const speed = this.sliding > 0 ? 11.2 : this.crouching ? 3.8 : this.ads ? 4.4 : this.sprinting ? 9.2 : 6.4;
    const sin = Math.sin(this.yaw), cos = Math.cos(this.yaw);
    const wishX = (-sin * fwd + cos * strafe) * speed;
    const wishZ = (-cos * fwd - sin * strafe) * speed;
    const accel = this.grounded ? 14 : 4;
    this.vel.x += (wishX - this.vel.x) * Math.min(1, accel * dt);
    this.vel.z += (wishZ - this.vel.z) * Math.min(1, accel * dt);
    this.vel.y -= 20 * dt;

    // AABB Collision resolution (separate X and Z for smooth wall sliding)
    const nx = this.pos.x + this.vel.x * dt;
    if (!MapSys.pointBlocked(nx, this.pos.z, 0.48, this.pos.y, this.pos.y + 1.6)) this.pos.x = nx; else this.vel.x = 0;
    const nz = this.pos.z + this.vel.z * dt;
    if (!MapSys.pointBlocked(this.pos.x, nz, 0.48, this.pos.y, this.pos.y + 1.6)) this.pos.z = nz; else this.vel.z = 0;
    this.pos.y += this.vel.y * dt;
    if (this.pos.y <= 0) { this.pos.y = 0; this.vel.y = 0; this.grounded = true; }

    // Camera & Eye Height
    const targetEye = this.crouching ? 1.08 : 1.65;
    this.eyeH += (targetEye - this.eyeH) * Math.min(1, 14 * dt);
    const moveSpd = Math.hypot(this.vel.x, this.vel.z);
    if (this.grounded && moveSpd > 0.8) {
      this.bobT += dt * moveSpd * 1.45; this.stepT -= dt;
      if (this.stepT <= 0) { AudioSys.step(); this.stepT = this.sprinting ? 0.32 : 0.48; }
    }
    camera.position.set(this.pos.x, this.pos.y + this.eyeH + Math.sin(this.bobT) * 0.04, this.pos.z);
    camera.rotation.order = 'YXZ';
    camera.rotation.y = this.yaw; camera.rotation.x = this.pitch;

    // ADS FOV & Sniper Scope
    const w = this.curDef();
    const targetFov = this.ads ? w.adsFov : SaveSys.data.settings.fov;
    if (Math.abs(camera.fov - targetFov) > 0.1) { camera.fov += (targetFov - camera.fov) * Math.min(1, 14 * dt); camera.updateProjectionMatrix(); }
    const scoped = this.ads && w.scoped;
    document.getElementById('scope-overlay').classList.toggle('hidden', !scoped);
    document.getElementById('crosshair').classList.toggle('hidden', scoped);
    document.getElementById('hud-stance').textContent = this.sliding > 0 ? 'SLIDE' : this.crouching ? 'CROUCH' : this.sprinting ? 'SPRINT' : 'STAND';

    // Viewmodel positioning, recoil, reload & inspect animation
    this.recoilKick = Math.max(0, this.recoilKick - dt * 8);
    this.flashT = Math.max(0, this.flashT - dt);
    if (this.inspectT > 0) this.inspectT = Math.max(0, this.inspectT - dt);
    if (this.vmMesh) {
      this.vmMesh.visible = !scoped;
      const vx = this.ads ? 0 : 0.24;
      const vy = this.ads ? -0.145 : -0.22 + Math.sin(this.bobT * 2) * 0.008 - (this.reloadT > 0 ? 0.14 : 0);
      const vz = (this.ads ? -0.34 : -0.46) + this.recoilKick * 0.08;
      this.vmGroup.position.lerp(new THREE.Vector3(vx, vy, vz), Math.min(1, 18 * dt));
      this.vmGroup.rotation.set(
        this.recoilKick * 0.18 + (this.reloadT > 0 ? -0.45 : 0),
        this.inspectT > 0 ? Math.sin(this.inspectT * Math.PI * 1.25) * 0.9 : 0,
        this.inspectT > 0 ? 0.45 : (this.reloadT > 0 ? 0.35 : 0)
      );
      const fl = this.vmMesh.getObjectByName('muzzleFlash');
      if (fl) { fl.material.opacity = this.flashT > 0 ? 0.95 : 0; fl.rotation.z += dt * 30; }
    }
  }
};
