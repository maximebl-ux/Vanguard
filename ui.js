'use strict';
/* ==================== CS2-Style Menus, 3D Skin Inspector, Case Roulette & HUD ==================== */
const UI = {
  page: 'play',
  selMap: 'urban', selMode: 'tdm', selDiff: 'normal', selBots: 8,
  invFilter: 'all',
  insp: { renderer: null, scene: null, cam: null, mesh: null, rotY: 0.4, rotX: 0.1, zoom: 1.05, drag: false, lx: 0, ly: 0, open: false },

  init() {
    document.getElementById('nav-links').addEventListener('click', e => {
      const b = e.target.closest('[data-page]'); if (!b) return;
      AudioSys.init(); AudioSys.ui(); this.openPage(b.dataset.page);
    });
    document.querySelector('.prof-pill').onclick = () => { AudioSys.ui(); this.openPage('profile'); };
    document.getElementById('btn-fullscreen').onclick = () => this.toggleFullscreen();
    document.getElementById('btn-hud-fs').onclick = () => this.toggleFullscreen();
    document.getElementById('btn-pause-fs').onclick = () => this.toggleFullscreen();
    document.getElementById('btn-hud-pause').onclick = () => Game.pauseMatch();
    document.getElementById('btn-resume').onclick = () => Game.resumeMatch();
    document.getElementById('btn-pause-settings').onclick = () => { Game.leaveMatch(); this.openPage('settings'); };
    document.getElementById('btn-leave').onclick = () => Game.leaveMatch();
    document.getElementById('btn-me-again').onclick = () => { document.getElementById('scr-match-end').classList.remove('show'); Game.startMatch(this.selMap, this.selMode, this.selDiff, this.selBots); };
    document.getElementById('btn-me-menu').onclick = () => { document.getElementById('scr-match-end').classList.remove('show'); Game.returnToMenu(); };
    document.getElementById('btn-insp-close').onclick = () => this.closeInspect();
    document.getElementById('btn-case-ok').onclick = () => { document.getElementById('scr-case').classList.remove('show'); this.refreshTopBar(); this.renderPage(); };
    document.getElementById('btn-onboard-go').onclick = () => {
      const nm = document.getElementById('onboard-name').value.trim() || 'Operator';
      SaveSys.data.username = nm; SaveSys.save();
      document.getElementById('scr-onboard').classList.remove('show');
      this.showMenu();
    };
    this.initInspector3D();
  },

  toast(msg) {
    const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
    document.getElementById('toasts').appendChild(t);
    setTimeout(() => { t.style.opacity = '0'; t.style.transition = 'opacity .3s'; setTimeout(() => t.remove(), 320); }, 2800);
  },

  toggleFullscreen() {
    const el = document.documentElement;
    const fallbackPopout = () => {
      try {
        const blob = new Blob(['<!DOCTYPE html>\n' + document.documentElement.outerHTML], { type: 'text/html' });
        const win = window.open(URL.createObjectURL(blob), '_blank');
        if (win) { this.toast('Opened in full-window tab (supports Fullscreen & Pointer Lock)!'); return; }
      } catch (_) {}
      this.toast('Google Sites blocks iframe fullscreen — press F11 to fullscreen your browser!');
    };
    if (!document.fullscreenElement) {
      if (el.requestFullscreen) {
        el.requestFullscreen().catch(fallbackPopout);
      } else if (el.webkitRequestFullscreen) {
        try { el.webkitRequestFullscreen(); } catch (_) { fallbackPopout(); }
      } else {
        fallbackPopout();
      }
    } else {
      document.exitFullscreen && document.exitFullscreen();
    }
  },

  showMenu() {
    document.getElementById('scr-menu').classList.remove('hidden');
    document.getElementById('hud').classList.add('hidden');
    this.refreshTopBar();
    this.openPage(this.page);
    Game.updateMenuShowcase();
  },

  refreshTopBar() {
    const d = SaveSys.data;
    document.getElementById('nav-credits').textContent = d.credits;
    document.getElementById('nav-lvl').textContent = d.level;
    document.getElementById('nav-user').textContent = d.username || 'Operator';
    document.getElementById('nav-xp').style.width = Math.min(100, d.xp / SaveSys.xpForNext(d.level) * 100) + '%';
  },

  openPage(p) {
    this.page = p;
    document.querySelectorAll('.ntab').forEach(b => b.classList.toggle('act', b.dataset.page === p));
    this.renderPage();
  },

  renderPage() {
    const c = document.getElementById('menu-content'); c.innerHTML = '';
    if (this.page === 'play') this.renderPlay(c);
    else if (this.page === 'loadout') this.renderLoadout(c);
    else if (this.page === 'inventory') this.renderInventory(c);
    else if (this.page === 'armoury') this.renderArmoury(c);
    else if (this.page === 'missions') this.renderMissions(c);
    else if (this.page === 'profile') this.renderProfile(c);
    else if (this.page === 'settings') this.renderSettings(c);
  },

  /* ---------- PLAY ---------- */
  renderPlay(c) {
    const wrap = document.createElement('div'); wrap.className = 'play-layout';
    const left = document.createElement('div'); left.className = 'panel';
    left.innerHTML = `<h3>MATCH CONFIGURATION</h3>
      <div class="dim" style="margin-bottom:6px">GAME MODE</div><div class="opt-grid" id="p-modes"></div>
      <div class="dim" style="margin-bottom:6px">MAP SELECTION</div><div class="opt-grid" id="p-maps"></div>
      <div class="set-row"><span>Bot Difficulty</span>
        <select id="p-diff"><option value="easy">Easy</option><option value="normal">Normal (Default)</option><option value="hard">Hard</option></select>
      </div>
      <div class="set-row"><span>Bot Count: <b id="p-bot-v">${this.selBots}</b></span>
        <input id="p-bots" type="range" min="2" max="10" step="2" value="${this.selBots}">
      </div>
      <button class="vbtn primary" id="btn-deploy" style="width:100%;margin-top:12px">DEPLOY INTO MATCH</button>
      <div class="dim" style="font-size:13px;margin-top:8px">Desktop: WASD + Mouse (Click to Lock) • iPad: Multitouch HUD auto-enabled</div>`;
    const mBox = left.querySelector('#p-modes');
    for (const m of MODES) {
      const d = document.createElement('div'); d.className = 'sel-card' + (this.selMode === m.id ? ' act' : '');
      d.innerHTML = `<div class="st">${m.name}</div><div class="sd">${m.desc}</div>`;
      d.onclick = () => { this.selMode = m.id; AudioSys.ui(); this.renderPage(); };
      mBox.appendChild(d);
    }
    const mapBox = left.querySelector('#p-maps');
    for (const m of MAPS) {
      const d = document.createElement('div'); d.className = 'sel-card' + (this.selMap === m.id ? ' act' : '');
      d.innerHTML = `<div class="st">${m.name}</div><div class="sd">${m.desc}</div>`;
      d.onclick = () => { this.selMap = m.id; AudioSys.ui(); this.renderPage(); };
      mapBox.appendChild(d);
    }
    const selD = left.querySelector('#p-diff'); selD.value = this.selDiff;
    selD.onchange = () => { this.selDiff = selD.value; };
    const slB = left.querySelector('#p-bots');
    slB.oninput = () => { this.selBots = parseInt(slB.value); left.querySelector('#p-bot-v').textContent = this.selBots; };
    left.querySelector('#btn-deploy').onclick = () => { AudioSys.init(); Game.startMatch(this.selMap, this.selMode, this.selDiff, this.selBots); };
    wrap.appendChild(left);
    c.appendChild(wrap);
  },

  /* ---------- LOADOUT ---------- */
  renderLoadout(c) {
    const d = SaveSys.data, panel = document.createElement('div'); panel.className = 'panel';
    panel.innerHTML = `<h3>ACTIVE LOADOUT</h3><div class="dim" style="margin-bottom:10px">Equip your Primary &amp; Secondary weapons. Unlock additional weapons in the Armoury.</div><div class="inv-grid" id="lo-grid"></div>`;
    const g = panel.querySelector('#lo-grid');
    for (const id in WEAPONS) {
      const w = WEAPONS[id], owned = d.unlockedWeapons.includes(id);
      const eq = d.equipped.primary === id || d.equipped.secondary === id;
      const skinId = d.equipped.skins[id] || (id + '_slate');
      const card = document.createElement('div'); card.className = 'skin-card' + (eq ? ' equipped' : '');
      card.style.borderTopColor = RARITIES[SKINS[skinId].rar].col;
      card.innerHTML = `<div style="display:flex;justify-content:space-between"><b>${w.name}</b><span class="dim">${w.cat}</span></div>
        <div class="skin-swatch" style="background:url('${SkinEngine.swatchUrl(skinId)}') center/cover"></div>
        <div class="stat-line"><span style="width:40px">DMG</span><i><b style="width:${Math.min(100, w.dmg)}%"></b></i></div>
        <div class="stat-line"><span style="width:40px">RPM</span><i><b style="width:${Math.min(100, w.rpm / 10)}%"></b></i></div>
        <div class="row-gap" style="margin-top:4px">
          ${owned ? `<button class="vbtn sm ${eq ? 'primary' : ''}" data-eq>${eq ? 'EQUIPPED' : 'EQUIP ' + w.slot.toUpperCase()}</button>` : `<button class="vbtn sm" data-buy>UNLOCK ◈${w.cost}</button>`}
          <button class="vbtn sm" data-insp>3D</button>
        </div>`;
      const bEq = card.querySelector('[data-eq]');
      if (bEq) bEq.onclick = () => { d.equipped[w.slot] = id; SaveSys.save(); AudioSys.ui(); Game.updateMenuShowcase(); this.renderPage(); };
      const bBuy = card.querySelector('[data-buy]');
      if (bBuy) bBuy.onclick = () => {
        if (d.credits < w.cost) { this.toast('Not enough Credits! Play matches or complete Missions.'); return; }
        d.credits -= w.cost; d.unlockedWeapons.push(id); d.ownedSkins.push(id + '_slate'); d.equipped.skins[id] = id + '_slate';
        SaveSys.save(); AudioSys.reveal(false); this.refreshTopBar(); this.renderPage();
        this.toast(`Unlocked ${w.name}!`);
      };
      card.querySelector('[data-insp]').onclick = () => this.openInspect(id, skinId);
      g.appendChild(card);
    }
    c.appendChild(panel);
  },

  /* ---------- INVENTORY (CS2-Style Skin Collection) ---------- */
  renderInventory(c) {
    const d = SaveSys.data, panel = document.createElement('div'); panel.className = 'panel';
    panel.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px">
      <h3 style="margin:0;border:none">SKIN INVENTORY (${d.ownedSkins.length} OWNED)</h3>
      <select id="inv-flt" style="background:#0f172a;color:#fff;border:1px solid #475569;padding:6px 10px">
        <option value="all">All Weapons</option>${Object.values(WEAPONS).map(w => `<option value="${w.id}">${w.name}</option>`).join('')}
      </select>
    </div><div class="inv-grid" id="inv-cards"></div>`;
    const flt = panel.querySelector('#inv-flt'); flt.value = this.invFilter;
    flt.onchange = () => { this.invFilter = flt.value; this.renderPage(); };
    const g = panel.querySelector('#inv-cards');
    const list = d.ownedSkins.map(id => SKINS[id]).filter(s => s && (this.invFilter === 'all' || s.weaponId === this.invFilter));
    const rarOrder = { mythic: 0, legendary: 1, epic: 2, rare: 3, uncommon: 4, common: 5 };
    list.sort((a, b) => rarOrder[a.rar] - rarOrder[b.rar]);
    for (const s of list) {
      const rar = RARITIES[s.rar], eq = d.equipped.skins[s.weaponId] === s.id;
      const card = document.createElement('div'); card.className = 'skin-card' + (eq ? ' equipped' : '');
      card.style.borderTopColor = rar.col;
      card.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center"><span class="rar-tag" style="color:${rar.col}">${rar.name}</span>${eq ? '<span style="color:#22c55e;font-size:12px;font-weight:700">EQUIPPED</span>' : ''}</div>
        <b>${s.name}</b><div class="dim" style="font-size:13px">${WEAPONS[s.weaponId].name}</div>
        <div class="skin-swatch" style="background:url('${SkinEngine.swatchUrl(s.id)}') center/cover"></div>`;
      card.onclick = () => this.openInspect(s.weaponId, s.id);
      g.appendChild(card);
    }
    c.appendChild(panel);
  },

  /* ---------- ARMOURY (Cases + Weapon Unlocks — Earned Credits Only!) ---------- */
  renderArmoury(c) {
    const d = SaveSys.data, panel = document.createElement('div'); panel.className = 'panel';
    panel.innerHTML = `<h3>WEAPON CASES (EARNED IN-GAME CREDITS ONLY)</h3>
      <div class="dim" style="margin-bottom:12px">Earn Credits from matches, level-ups, daily rewards &amp; missions. Duplicates automatically convert to Credits.</div>
      <div class="inv-grid" id="case-grid"></div>`;
    const g = panel.querySelector('#case-grid');
    for (const cs of CASES) {
      const card = document.createElement('div'); card.className = 'skin-card'; card.style.borderTopColor = '#f59e0b';
      card.innerHTML = `<div class="rar-tag" style="color:#fde68a">WEAPON CASE</div><b>${cs.name}</b>
        <div class="dim" style="font-size:14px">${cs.desc}</div>
        <button class="vbtn primary sm" style="margin-top:auto" ${d.credits < cs.cost ? 'disabled' : ''}>OPEN CASE • ◈${cs.cost} CR</button>`;
      card.querySelector('button').onclick = () => this.openCase(cs);
      g.appendChild(card);
    }
    c.appendChild(panel);
  },

  openCase(cs) {
    const d = SaveSys.data;
    if (d.credits < cs.cost) return;
    d.credits -= cs.cost; SaveSys.save(); this.refreshTopBar();

    // Roll weighted rarity + skin
    const rollOne = () => {
      const pool = [];
      for (const wid of cs.weapons) for (const k of cs.keys) { const s = SKINS[`${wid}_${k}`]; if (s) pool.push(s); }
      let tot = 0; for (const s of pool) tot += RARITIES[s.rar].weight;
      let r = Math.random() * tot;
      for (const s of pool) { r -= RARITIES[s.rar].weight; if (r <= 0) return s; }
      return pool[0];
    };
    const items = []; for (let i = 0; i < 42; i++) items.push(rollOne());
    const winIdx = 35, winner = items[winIdx];

    const strip = document.getElementById('roulette-strip');
    strip.style.transition = 'none'; strip.style.transform = 'translateX(0px)';
    strip.innerHTML = items.map(s => `<div class="r-item" style="border-bottom-color:${RARITIES[s.rar].col}">
      <div style="height:46px;background:url('${SkinEngine.swatchUrl(s.id)}') center/cover;border-radius:2px"></div>
      <b style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${s.name}</b>
      <span class="dim">${WEAPONS[s.weaponId].name}</span></div>`).join('');

    document.getElementById('case-title').textContent = `OPENING ${cs.name.toUpperCase()}...`;
    document.getElementById('case-result').classList.add('hidden');
    document.getElementById('btn-case-ok').classList.add('hidden');
    document.getElementById('scr-case').classList.add('show');

    // Animate roulette landing on winIdx
    const itemW = 122, wrapW = document.querySelector('.roulette-wrap').clientWidth || 680;
    const targetX = -(winIdx * itemW + itemW / 2 - wrapW / 2 + (Math.random() - 0.5) * 60);
    let ticks = 0;
    const tickInt = setInterval(() => { AudioSys.tick(); if (++ticks > 22) clearInterval(tickInt); }, 135);
    requestAnimationFrame(() => {
      strip.style.transition = 'transform 3.6s cubic-bezier(.12,.82,.18,1)';
      strip.style.transform = `translateX(${targetX}px)`;
    });

    setTimeout(() => {
      clearInterval(tickInt);
      const isDup = d.ownedSkins.includes(winner.id);
      const rar = RARITIES[winner.rar];
      if (isDup) d.credits += rar.dupCr;
      else {
        d.ownedSkins.push(winner.id);
        if (!d.unlockedWeapons.includes(winner.weaponId)) d.unlockedWeapons.push(winner.weaponId);
        if (winner.rar === 'legendary' || winner.rar === 'mythic') Game.unlockAch('mythic_pull');
        if (d.ownedSkins.length >= 8) Game.unlockAch('collector');
      }
      SaveSys.save();
      AudioSys.reveal(winner.rar === 'legendary' || winner.rar === 'mythic');
      const res = document.getElementById('case-result');
      res.innerHTML = `<div class="rar-tag" style="color:${rar.col};font-size:15px">${rar.name}</div>
        <h2 style="color:${rar.col};margin:4px 0">${winner.fullName}</h2>
        <div class="dim">${isDup ? `Duplicate converted to +◈${rar.dupCr} CR!` : 'Added to your Inventory!'}</div>`;
      res.classList.remove('hidden');
      document.getElementById('btn-case-ok').classList.remove('hidden');
    }, 3750);
  },

  /* ---------- 3D SKIN INSPECTOR ---------- */
  initInspector3D() {
    const cv = document.getElementById('insp-canvas');
    const wrap = document.getElementById('insp-canvas-wrap');
    this.insp.scene = new THREE.Scene();
    this.insp.cam = new THREE.PerspectiveCamera(42, 2, 0.1, 20);
    this.insp.cam.position.set(0, 0.05, 1.05);
    this.insp.scene.add(new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 1.2));
    const dl = new THREE.DirectionalLight(0xfff7ed, 1.8); dl.position.set(2, 3, 2); this.insp.scene.add(dl);
    const rim = new THREE.DirectionalLight(0x38bdf8, 1.1); rim.position.set(-2, 1, -2); this.insp.scene.add(rim);

    const onDown = (x, y) => { this.insp.drag = true; this.insp.lx = x; this.insp.ly = y; };
    const onMove = (x, y) => {
      if (!this.insp.drag) return;
      this.insp.rotY += (x - this.insp.lx) * 0.012;
      this.insp.rotX = Math.max(-0.8, Math.min(0.8, this.insp.rotX + (y - this.insp.ly) * 0.01));
      this.insp.lx = x; this.insp.ly = y;
    };
    wrap.addEventListener('mousedown', e => onDown(e.clientX, e.clientY));
    window.addEventListener('mousemove', e => onMove(e.clientX, e.clientY));
    window.addEventListener('mouseup', () => { this.insp.drag = false; });
    wrap.addEventListener('touchstart', e => { const t = e.touches[0]; onDown(t.clientX, t.clientY); }, { passive: true });
    wrap.addEventListener('touchmove', e => { const t = e.touches[0]; onMove(t.clientX, t.clientY); }, { passive: true });
    wrap.addEventListener('touchend', () => { this.insp.drag = false; });
    wrap.addEventListener('wheel', e => { this.insp.zoom = Math.max(0.65, Math.min(1.6, this.insp.zoom + e.deltaY * 0.001)); }, { passive: true });
  },

  openInspect(weaponId, skinId) {
    const s = SKINS[skinId], rar = RARITIES[s.rar], d = SaveSys.data;
    document.getElementById('insp-rarity').textContent = rar.name;
    document.getElementById('insp-rarity').style.color = rar.col;
    document.getElementById('insp-name').textContent = s.fullName;
    document.getElementById('insp-desc').textContent = `${WEAPONS[weaponId].desc} • Finish: ${s.pat.toUpperCase()}${s.anim ? ' (Animated Mythic Shader)' : ''}`;
    const acts = document.getElementById('insp-actions'); acts.innerHTML = '';
    if (d.ownedSkins.includes(skinId)) {
      const eq = d.equipped.skins[weaponId] === skinId;
      const b = document.createElement('button'); b.className = 'vbtn primary sm'; b.textContent = eq ? 'EQUIPPED' : 'EQUIP SKIN'; b.disabled = eq;
      b.onclick = () => { d.equipped.skins[weaponId] = skinId; SaveSys.save(); Game.updateMenuShowcase(); this.openInspect(weaponId, skinId); this.renderPage(); };
      acts.appendChild(b);
    }
    if (!this.insp.renderer) {
      this.insp.renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('insp-canvas'), antialias: true, alpha: true });
    }
    if (this.insp.mesh) this.insp.scene.remove(this.insp.mesh);
    this.insp.mesh = SkinEngine.buildWeaponMesh(weaponId, skinId);
    this.insp.mesh.scale.setScalar(1.35);
    this.insp.scene.add(this.insp.mesh);
    this.insp.rotY = Math.PI / 2 - 0.35; this.insp.rotX = 0.08; this.insp.zoom = 1.05; this.insp.open = true;
    document.getElementById('scr-inspect').classList.add('show');
    const wrap = document.getElementById('insp-canvas-wrap');
    this.insp.renderer.setSize(wrap.clientWidth, wrap.clientHeight, false);
    this.insp.cam.aspect = wrap.clientWidth / wrap.clientHeight; this.insp.cam.updateProjectionMatrix();
  },
  closeInspect() { this.insp.open = false; document.getElementById('scr-inspect').classList.remove('show'); },
  tickInspector(dt) {
    if (!this.insp.open || !this.insp.mesh) return;
    if (!this.insp.drag) this.insp.rotY += dt * 0.45;
    this.insp.mesh.rotation.set(this.insp.rotX, this.insp.rotY, 0);
    this.insp.cam.position.z = this.insp.zoom;
    this.insp.renderer.render(this.insp.scene, this.insp.cam);
  },

  /* ---------- MISSIONS & DAILY REWARD ---------- */
  renderMissions(c) {
    const d = SaveSys.data;
    if (!d.challenges) d.challenges = CHALLENGE_POOL.map(x => Object.assign({ prog: 0, claimed: false }, x));
    const canDaily = (Date.now() - (d.lastDaily || 0)) > 20 * 3600 * 1000;
    const panel = document.createElement('div'); panel.className = 'panel';
    panel.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px">
      <div><h3 style="margin:0;border:none">OPERATIONS &amp; DAILY REWARDS</h3><div class="dim">Daily Streak: <b>${d.dailyStreak}</b> days</div></div>
      <button class="vbtn primary" id="btn-daily" ${canDaily ? '' : 'disabled'}>${canDaily ? 'CLAIM DAILY REWARD (+◈250 CR)' : 'DAILY CLAIMED ✓'}</button>
    </div><div class="inv-grid" id="ch-grid"></div>`;
    panel.querySelector('#btn-daily').onclick = () => {
      d.lastDaily = Date.now(); d.dailyStreak++; d.credits += 250; SaveSys.save(); AudioSys.reveal(false);
      this.refreshTopBar(); this.renderPage(); this.toast('Daily Reward claimed: +◈250 CR!');
    };
    const g = panel.querySelector('#ch-grid');
    for (const ch of d.challenges) {
      const done = ch.prog >= ch.target;
      const card = document.createElement('div'); card.className = 'skin-card';
      card.style.borderTopColor = ch.type === 'weekly' ? '#a855f7' : '#38bdf8';
      card.innerHTML = `<div class="rar-tag">${ch.type.toUpperCase()}</div><b>${ch.title}</b><div class="dim">${ch.desc}</div>
        <div class="stat-line"><span>${Math.min(ch.prog, ch.target)}/${ch.target}</span><i><b style="width:${Math.min(100, ch.prog / ch.target * 100)}%"></b></i></div>
        <div class="dim">Reward: ◈${ch.cr} CR • +${ch.xp} XP</div>
        <button class="vbtn sm ${done && !ch.claimed ? 'primary' : ''}" ${done && !ch.claimed ? '' : 'disabled'}>${ch.claimed ? 'CLAIMED ✓' : done ? 'CLAIM REWARD' : 'IN PROGRESS'}</button>`;
      card.querySelector('button').onclick = () => {
        if (!done || ch.claimed) return;
        ch.claimed = true; d.credits += ch.cr; SaveSys.addXp(ch.xp); AudioSys.reveal(false);
        this.refreshTopBar(); this.renderPage(); this.toast(`Claimed +◈${ch.cr} CR & +${ch.xp} XP!`);
      };
      g.appendChild(card);
    }
    c.appendChild(panel);
  },

  /* ---------- PROFILE ---------- */
  renderProfile(c) {
    const d = SaveSys.data, s = d.stats;
    const kd = (s.kills / Math.max(1, s.deaths)).toFixed(2);
    const acc = s.shots ? Math.round(s.hits / s.shots * 100) : 0;
    const panel = document.createElement('div'); panel.className = 'panel';
    panel.innerHTML = `<h3>OPERATOR PROFILE — ${d.username} <span class="dim" style="font-size:16px">(${d.playerId})</span></h3>
      <div class="me-grid" style="margin-bottom:14px">
        <div class="me-stat"><span class="dim">LEVEL</span><b>${d.level}</b></div>
        <div class="me-stat"><span class="dim">KILLS / K:D</span><b>${s.kills} (${kd})</b></div>
        <div class="me-stat"><span class="dim">HEADSHOTS</span><b>${s.headshots}</b></div>
        <div class="me-stat"><span class="dim">ACCURACY</span><b>${acc}%</b></div>
      </div>
      <h3>ACHIEVEMENTS (${Object.keys(d.achievements).length}/${ACHIEVEMENTS.length})</h3>
      <div class="inv-grid" style="margin-bottom:14px">${ACHIEVEMENTS.map(a => `<div class="sel-card ${d.achievements[a.id] ? 'act' : ''}">
        <div class="st">${d.achievements[a.id] ? '🏆 ' : '🔒 '}${a.name}</div><div class="sd">${a.desc}</div></div>`).join('')}</div>
      <h3>RECENT MATCHES</h3>
      <div class="dim">${d.matchHistory.slice(0, 5).map(m => `${m.result} • ${m.mode} on ${m.map} — ${m.kills}K/${m.deaths}D`).join('<br>') || 'No matches played yet.'}</div>`;
    c.appendChild(panel);
  },

  /* ---------- SETTINGS & LOCAL SAVE BACKUP ---------- */
  renderSettings(c) {
    const st = SaveSys.data.settings, panel = document.createElement('div'); panel.className = 'panel';
    panel.innerHTML = `<h3>GRAPHICS, CONTROLS &amp; LOCAL SAVE</h3>
      <div class="set-row"><span>Graphics Quality</span><select id="s-gfx"><option value="low">Low (Best for older iPads)</option><option value="medium">Medium</option><option value="high">High</option><option value="ultra">Ultra</option></select></div>
      <div class="set-row"><span>Resolution Scale (<b id="v-res">${Math.round(st.resScale * 100)}%</b>)</span><input id="s-res" type="range" min="0.5" max="1.25" step="0.05" value="${st.resScale}"></div>
      <div class="set-row"><span>Field of View (<b id="v-fov">${st.fov}°</b>)</span><input id="s-fov" type="range" min="65" max="105" step="1" value="${st.fov}"></div>
      <div class="set-row"><span>Mouse Sensitivity (<b id="v-ms">${st.mouseSens.toFixed(1)}</b>)</span><input id="s-ms" type="range" min="0.3" max="2.5" step="0.1" value="${st.mouseSens}"></div>
      <div class="set-row"><span>Touch Aim Sensitivity (<b id="v-ts">${st.touchSens.toFixed(1)}</b>)</span><input id="s-ts" type="range" min="0.4" max="2.5" step="0.1" value="${st.touchSens}"></div>
      <div class="set-row"><span>iPad / Touch HUD</span><select id="s-th"><option value="auto">Auto-Detect</option><option value="on">Always On</option><option value="off">Off</option></select></div>
      <div class="set-row"><span>Sound Volume (<b id="v-vol">${Math.round(st.sfxVol * 100)}%</b>)</span><input id="s-vol" type="range" min="0" max="1" step="0.05" value="${st.sfxVol}"></div>
      <div class="set-row"><span>Show FPS Counter</span><input id="s-fps" type="checkbox" ${st.showFps ? 'checked' : ''}></div>
      <div class="set-row"><span>Dynamic Shadows</span><input id="s-sh" type="checkbox" ${st.shadows ? 'checked' : ''}></div>
      <h3 style="margin-top:14px">LOCAL DEVICE SAVE BACKUP</h3>
      <div class="dim" style="margin-bottom:8px;font-size:14px">Progress is stored locally in this browser (cannot sync automatically across devices). Export a backup code to transfer or protect your profile on Google Sites.</div>
      <div class="row-gap" style="justify-content:flex-start">
        <button class="vbtn sm" id="s-exp">COPY SAVE CODE</button>
        <button class="vbtn sm" id="s-imp">IMPORT SAVE CODE</button>
        <button class="vbtn sm" id="s-rename">CHANGE CALLSIGN</button>
      </div>`;
    const bindSel = (id, key, cb) => { const e = panel.querySelector(id); e.value = st[key]; e.onchange = () => { st[key] = e.value; SaveSys.save(); cb && cb(); }; };
    const bindRng = (id, vid, key, fmt, cb) => { const e = panel.querySelector(id); e.oninput = () => { st[key] = parseFloat(e.value); panel.querySelector(vid).textContent = fmt(st[key]); SaveSys.save(); cb && cb(); }; };
    bindSel('#s-gfx', 'graphics', () => Game.applyGraphics());
    bindSel('#s-th', 'touchHud', () => Game.applyTouchHud());
    bindRng('#s-res', '#v-res', 'resScale', v => Math.round(v * 100) + '%', () => Game.applyGraphics());
    bindRng('#s-fov', '#v-fov', 'fov', v => v + '°', () => { Game.camera.fov = st.fov; Game.camera.updateProjectionMatrix(); });
    bindRng('#s-ms', '#v-ms', 'mouseSens', v => v.toFixed(1));
    bindRng('#s-ts', '#v-ts', 'touchSens', v => v.toFixed(1));
    bindRng('#s-vol', '#v-vol', 'sfxVol', v => Math.round(v * 100) + '%');
    panel.querySelector('#s-fps').onchange = e => { st.showFps = e.target.checked; SaveSys.save(); document.getElementById('hud-fps').classList.toggle('hidden', !st.showFps); };
    panel.querySelector('#s-sh').onchange = e => { st.shadows = e.target.checked; SaveSys.save(); Game.applyGraphics(); };
    panel.querySelector('#s-exp').onclick = () => {
      const code = SaveSys.exportCode();
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(code).then(() => this.toast('Save code copied!')).catch(() => prompt('Copy Save Code:', code));
      else prompt('Copy Save Code:', code);
    };
    panel.querySelector('#s-imp').onclick = () => {
      const code = prompt('Paste your Vanguard Save Code:');
      if (code && SaveSys.importCode(code)) { this.refreshTopBar(); this.renderPage(); this.toast('Profile restored!'); }
      else if (code) this.toast('Invalid save code.');
    };
    panel.querySelector('#s-rename').onclick = () => {
      const nm = prompt('New Callsign:', SaveSys.data.username);
      if (nm && nm.trim()) { SaveSys.data.username = nm.trim().slice(0, 16); SaveSys.save(); this.refreshTopBar(); this.renderPage(); }
    };
    c.appendChild(panel);
  },

  /* ---------- IN-GAME HUD HELPERS ---------- */
  showHitmarker(hs) {
    const hm = document.getElementById('hitmarker');
    hm.classList.toggle('hs', !!hs); hm.style.opacity = '1';
    clearTimeout(this._hmt); this._hmt = setTimeout(() => { hm.style.opacity = '0'; }, 110);
  },
  addKillFeed(killer, victim, hs) {
    const kf = document.getElementById('kill-feed');
    const r = document.createElement('div'); r.className = 'kf-row';
    r.innerHTML = `<b>${killer}</b> ${hs ? '🎯' : '✕'} <span>${victim}</span>`;
    kf.appendChild(r);
    while (kf.children.length > 5) kf.firstChild.remove();
    setTimeout(() => r.remove(), 4500);
  },
  showBanner(txt, sec = 1.4) {
    const b = document.getElementById('kill-banner');
    b.textContent = txt; b.style.opacity = '1';
    clearTimeout(this._bt); this._bt = setTimeout(() => { b.style.opacity = '0'; }, sec * 1000);
  },
  showScoreboard(show) {
    const el = document.getElementById('scr-score');
    el.classList.toggle('show', show);
    if (!show) return;
    const rows = [{ name: SaveSys.data.username + ' (YOU)', team: 1, kills: Player.matchStats.kills, deaths: Player.matchStats.deaths }]
      .concat(BotSys.bots.map(b => ({ name: b.name, team: b.team, kills: b.kills, deaths: b.deaths })))
      .sort((a, b) => b.kills - a.kills);
    document.getElementById('sb-body').innerHTML = `<table class="sb-table"><tr><th>OPERATOR</th><th>TEAM</th><th>KILLS</th><th>DEATHS</th></tr>` +
      rows.map(r => `<tr><td><b>${r.name}</b></td><td style="color:${r.team === 1 ? '#38bdf8' : '#ef4444'}">${Game.mode.teams ? (r.team === 1 ? 'VANGUARD' : 'PHANTOM') : 'FFA'}</td><td>${r.kills}</td><td>${r.deaths}</td></tr>`).join('') + `</table>`;
  }
};
